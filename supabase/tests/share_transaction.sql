-- Isolated preproduction; all writes to a new synthetic project roll back.
begin;
set local role service_role;
do $$
declare a uuid; b uuid; project_id text; rev timestamptz; prev_token text; r jsonb; doc jsonb:='{"pages":[{}]}';
begin
  select owner_id into strict a from public.projects where id='vdcrafts-preprod-fixture-a' and is_sample and content='{"diagnostic":"owner-isolation-v1"}'::jsonb;
  select owner_id into strict b from public.projects where id='vdcrafts-preprod-fixture-b' and is_sample and content='{"diagnostic":"owner-isolation-v1"}'::jsonb;
  if a=b or (select count(*) from public.profiles)<>2 then raise exception 'Unexpected synthetic environment'; end if;
  insert into public.projects(owner_id,title,content,is_sample) values(a,'Temporary share test',doc,true) returning id,updated_date into project_id,rev;
  begin perform public.vdcrafts_write_share(a,'00000000-0000-0000-0000-000000000001',project_id,rev,'view','[]',null); raise exception 'Unknown session accepted'; exception when sqlstate 'PT401' then null; end;
  begin perform vdcrafts_project_private.share_locked(b,project_id,rev,'view','[]',null); raise exception 'Foreign owner accepted'; exception when sqlstate '42501' then null; end;
  begin perform vdcrafts_project_private.share_locked(a,project_id,rev,'edit','[]',null); raise exception 'Edit accepted'; exception when sqlstate '22023' then null; end;
  begin perform vdcrafts_project_private.share_locked(a,project_id,rev,'view',jsonb_build_array('unknown@example.com'),null); raise exception 'Unverified recipient accepted'; exception when sqlstate '22023' then null; end;
  begin perform vdcrafts_project_private.share_locked(a,project_id,rev,'view',jsonb_build_array(b,b),null); raise exception 'Duplicate recipient accepted'; exception when sqlstate '22023' then null; end;
  begin perform vdcrafts_project_private.share_locked(a,project_id,rev,'view','[]',clock_timestamp()-interval '1 hour'); raise exception 'Expired share accepted'; exception when sqlstate '22023' then null; end;
  r=vdcrafts_project_private.share_locked(a,project_id,rev,'view','[]',null);
  prev_token=r->>'share_token';
  if prev_token is null or prev_token !~ '^[a-f0-9]{64}$' or (r->>'updated_date')::timestamptz<=rev then raise exception 'Invalid activation'; end if;
  begin perform vdcrafts_project_private.share_locked(a,project_id,rev,'none','[]',null); raise exception 'Stale revocation accepted'; exception when sqlstate 'PT409' then null; end;
  rev=(r->>'updated_date')::timestamptz;
  r=vdcrafts_project_private.share_locked(a,project_id,rev,'present',jsonb_build_array(b),clock_timestamp()+interval '1 day');
  if r->>'share_token'=prev_token or r->'share_viewers'<>jsonb_build_array(b) or r->>'share_mode'<>'present' or
    exists(select 1 from public.projects where share_token=prev_token) then raise exception 'Rotation or recipient failed'; end if;
  rev=(r->>'updated_date')::timestamptz;
  prev_token=r->>'share_token';
  r=vdcrafts_project_private.share_locked(a,project_id,rev,'none','[]',null);
  if not exists(select 1 from public.projects where id=project_id and share_mode='none' and share_token is null and share_viewers='[]' and share_expires_at is null and content=doc)
     or exists(select 1 from public.projects where share_token=prev_token) then raise exception 'Revocation failed'; end if;
  rev=(r->>'updated_date')::timestamptz;
  update public.projects set deleted_at=clock_timestamp() where id=project_id;
  begin perform vdcrafts_project_private.share_locked(a,project_id,rev,'view','[]',null); raise exception 'Trashed share accepted'; exception when sqlstate '42501' then null; end;
end $$;
reset role;
do $$
begin
  if has_function_privilege('anon','public.vdcrafts_write_share(uuid,uuid,text,timestamptz,text,jsonb,timestamptz)','execute')
     or has_function_privilege('authenticated','public.vdcrafts_write_share(uuid,uuid,text,timestamptz,text,jsonb,timestamptz)','execute')
     or not has_function_privilege('service_role','public.vdcrafts_write_share(uuid,uuid,text,timestamptz,text,jsonb,timestamptz)','execute')
     or has_schema_privilege('anon','vdcrafts_project_private','usage') or has_schema_privilege('authenticated','vdcrafts_project_private','usage')
     or has_function_privilege('anon','vdcrafts_project_private.share_locked(uuid,text,timestamptz,text,jsonb,timestamptz)','execute')
     or has_function_privilege('authenticated','vdcrafts_project_private.share_locked(uuid,text,timestamptz,text,jsonb,timestamptz)','execute')
  then raise exception 'Unsafe grants'; end if;
end $$;
select true as share_transaction_tests_passed;
rollback;
