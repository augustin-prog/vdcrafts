begin;
do $$
begin
  if has_function_privilege('anon','public.vdcrafts_preview_ai_reserve(uuid,uuid,uuid)','execute')
    or has_function_privilege('authenticated','public.vdcrafts_preview_ai_reserve(uuid,uuid,uuid)','execute')
    or has_table_privilege('authenticated','vdcrafts_project_private.preview_ai_usage','select')
    or has_table_privilege('anon','vdcrafts_project_private.preview_ai_usage','insert') then raise exception 'Unexpected grants'; end if;
end $$;
-- Reset only within this rolled-back transaction. Exclude concurrent writes.
lock table vdcrafts_project_private.preview_ai_usage in access exclusive mode;
delete from vdcrafts_project_private.preview_ai_usage;
set local role service_role;
do $$
declare a uuid; b uuid; k uuid:=gen_random_uuid(); r jsonb;
begin
  select owner_id into strict a from public.projects where id='vdcrafts-preprod-fixture-a' and is_sample;
  select owner_id into strict b from public.projects where id='vdcrafts-preprod-fixture-b' and is_sample;
  if a=b then raise exception 'Fixture mismatch'; end if;
  begin perform public.vdcrafts_preview_ai_reserve(a,gen_random_uuid(),k); raise exception 'Invalid session accepted'; exception when sqlstate 'PT401' then null; end;
  begin perform vdcrafts_project_private.reserve_preview_ai(gen_random_uuid(),k,2,5,500,1); raise exception 'Unknown actor'; exception when sqlstate '42501' then null; end;
  r=vdcrafts_project_private.reserve_preview_ai(a,k,2,5,500,1);
  if r is distinct from '{"reason":"ok","limit":2,"remaining":1}'::jsonb then raise exception 'First reservation'; end if;
  if vdcrafts_project_private.reserve_preview_ai(a,k,2,5,500,1)->>'reason' is distinct from 'duplicate' then raise exception 'Replay'; end if;
  if vdcrafts_project_private.reserve_preview_ai(a,gen_random_uuid(),2,1,500,1)->>'reason' is distinct from 'rate' then raise exception 'Minute'; end if;
  if vdcrafts_project_private.reserve_preview_ai(b,gen_random_uuid(),2,5,2,2)->>'reason' is distinct from 'budget' then raise exception 'Global cost'; end if;
  if vdcrafts_project_private.reserve_preview_ai(b,gen_random_uuid(),0,5,500,1)->>'reason' is distinct from 'no_quota' then raise exception 'Zero limit'; end if;
  if vdcrafts_project_private.reserve_preview_ai(a,gen_random_uuid(),2,5,500,1)->>'reason' is distinct from 'ok' then raise exception 'Second'; end if;
  if vdcrafts_project_private.reserve_preview_ai(a,gen_random_uuid(),2,5,500,1)->>'reason' is distinct from 'user_quota' then raise exception 'Monthly'; end if;
  if vdcrafts_project_private.reserve_preview_ai(b,gen_random_uuid(),2,5,3,1)->>'reason' is distinct from 'ok' then raise exception 'Budget boundary'; end if;
  if (select count(*) from vdcrafts_project_private.preview_ai_usage)<>3 then raise exception 'Unexpected debit'; end if;
end $$;
select true as preview_ai_passed;
rollback;
