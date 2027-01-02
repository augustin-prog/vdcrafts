-- Synthetic reservations only. No charges or writes to business counters.
create table vdcrafts_project_private.preview_ai_usage (
  request_id uuid primary key,
  user_id uuid not null references public.profiles(id),
  reserved_at timestamptz not null,
  credits integer not null check (credits between 1 and 100)
);
alter table vdcrafts_project_private.preview_ai_usage enable row level security;
revoke all on vdcrafts_project_private.preview_ai_usage from public, anon, authenticated, service_role;
grant select,insert on vdcrafts_project_private.preview_ai_usage to service_role;
create index preview_ai_period on vdcrafts_project_private.preview_ai_usage(reserved_at,user_id);

create function vdcrafts_project_private.reserve_preview_ai(
  actor uuid, request_key uuid, monthly integer, per_minute integer, budget integer, cost integer
) returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare stamp timestamptz; month_start timestamptz; used bigint; recent bigint; total bigint; reason text;
begin
  if actor is null or request_key is null or monthly is null or monthly not between 0 and 1000000
    or per_minute is null or per_minute not between 1 and 1000000 or budget is null or budget not between 1 and 1000000
    or cost is null or cost not between 1 and 100 then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
  -- Single transaction lock across both accounts, including the first reservation.
  perform pg_catalog.pg_advisory_xact_lock(321045, 2201);
  if not exists(select 1 from public.projects p join public.profiles f on f.id=p.owner_id
    where p.owner_id=actor and f.role='user' and p.is_sample and p.id in ('vdcrafts-preprod-fixture-a','vdcrafts-preprod-fixture-b')
    and p.content='{"diagnostic":"owner-isolation-v1"}'::jsonb) then
    raise exception using errcode='42501',message='FORBIDDEN';
  end if;
  stamp=clock_timestamp();
  month_start=date_trunc('month',stamp,'UTC');
  select count(*) filter(where user_id=actor), count(*) filter(where user_id=actor and reserved_at>=date_trunc('minute',stamp,'UTC')),
    coalesce(sum(credits),0) into used,recent,total from vdcrafts_project_private.preview_ai_usage where reserved_at>=month_start;
  reason=case
    when exists(select 1 from vdcrafts_project_private.preview_ai_usage where request_id=request_key) then 'duplicate'
    when total+cost>budget then 'budget' when monthly=0 then 'no_quota'
    when used>=monthly then 'user_quota' when recent>=per_minute then 'rate' else 'ok' end;
  if reason='ok' then
    insert into vdcrafts_project_private.preview_ai_usage values(request_key,actor,stamp,cost);
    used=used+1;
  end if;
  return jsonb_build_object('reason',reason,'remaining',greatest(0,monthly-used),'limit',monthly);
end $$;

create function public.vdcrafts_preview_ai_reserve(p_user_id uuid,p_session_id uuid,p_request_id uuid)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare result jsonb;
begin
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  -- Fixed Free defaults for fictitious users. No price, role or plan from a caller.
  result=vdcrafts_project_private.reserve_preview_ai(p_user_id,p_request_id,2,5,500,1);
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  return result;
end $$;
revoke all on function vdcrafts_project_private.reserve_preview_ai(uuid,uuid,integer,integer,integer,integer) from public,anon,authenticated;
grant execute on function vdcrafts_project_private.reserve_preview_ai(uuid,uuid,integer,integer,integer,integer) to service_role;
revoke all on function public.vdcrafts_preview_ai_reserve(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.vdcrafts_preview_ai_reserve(uuid,uuid,uuid) to service_role;
