-- Separate, server-only share mutation. Uses the same owner mutex/revision
-- as project writes. Does not expose a route or change existing shares.
begin;
create function vdcrafts_project_private.share_locked(
  p_user_id uuid,p_project_id text,p_revision timestamptz,p_mode text,p_viewers jsonb,p_expires_at timestamptz
) returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare
  account_role text; old_project public.projects%rowtype; stamp timestamptz;
  new_token text; result public.projects%rowtype; viewer jsonb;
begin
  if p_user_id is null or p_project_id is null or p_project_id !~ '^[A-Za-z0-9_-]{1,80}$'
    or p_revision is null or not isfinite(p_revision) or p_mode is null or p_mode not in ('none','view','present')
    or jsonb_typeof(p_viewers) is distinct from 'array' then
    raise exception using errcode='22023',message='INVALID_INPUT';
  end if;
  if jsonb_array_length(p_viewers)>20 or
     (p_mode='none' and (p_viewers<>'[]'::jsonb or p_expires_at is not null)) or
     (p_expires_at is not null and (not isfinite(p_expires_at) or p_expires_at<=clock_timestamp())) then
    raise exception using errcode='22023',message='INVALID_INPUT';
  end if;
  for viewer in select value from jsonb_array_elements(p_viewers) loop
    if jsonb_typeof(viewer)<>'string' or (viewer #>> '{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode='22023',message='INVALID_INPUT';
    end if;
  end loop;
  if (select count(distinct value) from jsonb_array_elements(p_viewers))<>jsonb_array_length(p_viewers) then
    raise exception using errcode='22023',message='INVALID_INPUT';
  end if;

  select role into account_role from public.profiles where id=p_user_id for update;
  if not found or account_role not in ('user','admin') then raise exception using errcode='42501',message='FORBIDDEN'; end if;
  select * into old_project from public.projects where id=p_project_id and owner_id=p_user_id for update;
  if not found or old_project.deleted_at is not null then raise exception using errcode='42501',message='FORBIDDEN'; end if;
  if old_project.updated_date is distinct from p_revision then raise exception using errcode='PT409',message='STALE_REVISION'; end if;
  if exists(select 1 from jsonb_array_elements_text(p_viewers) v(id)
       where not exists(select 1 from public.profiles where id=v.id::uuid and role in ('user','admin'))) then
    raise exception using errcode='22023',message='INVALID_INPUT';
  end if;

  stamp=greatest(clock_timestamp(),old_project.updated_date+interval '1 microsecond');
  if p_expires_at is not null and p_expires_at<=stamp then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
  -- Rotate the bearer capability on EVERY activation/settings change. The
  -- previous link immediately fails on subsequent requests. Unique index
  -- prevents collisions; no caller ever supplies the token.
  if p_mode<>'none' then
    new_token=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  end if;
  update public.projects set share_mode=p_mode,share_token=new_token,share_viewers=p_viewers,
    share_expires_at=p_expires_at,updated_date=stamp
    where id=p_project_id and owner_id=p_user_id returning * into result;
  return jsonb_build_object('id',result.id,'updated_date',result.updated_date,
    'share_mode',result.share_mode,'share_token',result.share_token,
    'share_viewers',result.share_viewers,'share_expires_at',result.share_expires_at);
end; $$;

create function public.vdcrafts_write_share(
  p_user_id uuid,p_session_id uuid,p_project_id text,p_revision timestamptz,p_mode text,p_viewers jsonb,p_expires_at timestamptz
) returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare result jsonb;
begin
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  result=vdcrafts_project_private.share_locked(p_user_id,p_project_id,p_revision,p_mode,p_viewers,p_expires_at);
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  return result;
end; $$;

revoke all on function vdcrafts_project_private.share_locked(uuid,text,timestamptz,text,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function vdcrafts_project_private.share_locked(uuid,text,timestamptz,text,jsonb,timestamptz) to service_role;
revoke all on function public.vdcrafts_write_share(uuid,uuid,text,timestamptz,text,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.vdcrafts_write_share(uuid,uuid,text,timestamptz,text,jsonb,timestamptz) to service_role;
commit;
