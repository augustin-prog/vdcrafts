begin;
set local role service_role;
do $$
declare a uuid; p text; rev timestamptz; t text; r jsonb;
begin
  select owner_id into strict a from public.projects where id='vdcrafts-preprod-fixture-a' and is_sample and content='{"diagnostic":"owner-isolation-v1"}'::jsonb;
  insert into public.projects(owner_id,title,content,is_sample) values(a,'Temporary share read', '{"pages":[{}]}',true) returning id,updated_date into p,rev;
  r=vdcrafts_project_private.share_locked(a,p,rev,'view','[]',null);
  t=r->>'share_token'; rev=(r->>'updated_date')::timestamptz;
  r=public.vdcrafts_read_share(t);
  if jsonb_array_length(r)<>1 or r->0->>'id'<>p or r->0->>'share_token'<>t then raise exception 'Share read failed'; end if;
  if public.vdcrafts_read_share('bad')<>'[]' or public.vdcrafts_read_share(repeat('z',64))<>'[]' then raise exception 'Invalid share accepted'; end if;
  r=vdcrafts_project_private.share_locked(a,p,rev,'present','[]',null);
  if public.vdcrafts_read_share(t)<>'[]' then raise exception 'Rotated token accepted'; end if;
  t=r->>'share_token'; rev=(r->>'updated_date')::timestamptz;
  update public.projects set share_expires_at=clock_timestamp()-interval '1 hour' where id=p;
  if public.vdcrafts_read_share(t)<>'[]' then raise exception 'Expired share accepted'; end if;
  update public.projects set share_expires_at=null,deleted_at=clock_timestamp() where id=p;
  if public.vdcrafts_read_share(t)<>'[]' then raise exception 'Trashed share accepted'; end if;
  update public.projects set deleted_at=null where id=p;
  r=vdcrafts_project_private.share_locked(a,p,rev,'none','[]',null);
  if public.vdcrafts_read_share(t)<>'[]' then raise exception 'Revoked token accepted'; end if;
end $$;
reset role;
do $$
begin
  if has_function_privilege('anon','public.vdcrafts_read_share(text)','execute')
    or has_function_privilege('authenticated','public.vdcrafts_read_share(text)','execute')
    or not has_function_privilege('service_role','public.vdcrafts_read_share(text)','execute') then raise exception 'Unsafe grants'; end if;
end $$;
select true as share_read_tests_passed;
rollback;
