-- Rollback-only synthetic preproduction tests.
begin;
set local role service_role;
do $$
declare a uuid; b uuid; id1 text; c jsonb:='{"elements":[{"type":"shape","id":"one","x":0,"y":0,"w":1,"h":1,"style":{}}]}'; r jsonb;
begin
  select owner_id into strict a from public.projects where id='vdcrafts-preprod-fixture-a' and is_sample;
  select owner_id into strict b from public.projects where id='vdcrafts-preprod-fixture-b' and is_sample;
  if a=b or (select count(*) from public.profiles)<>2 or exists(select 1 from public.personal_components) then raise exception 'Unexpected preproduction state'; end if;
  begin
    perform public.vdcrafts_preview_library(a,gen_random_uuid(),'list',null,null,null);
    raise exception 'Missing session accepted';
  exception when sqlstate 'PT401' then null; end;
  perform vdcrafts_project_private.preview_library_locked(a,'save',null,'Synthetic component',c);
  select id into strict id1 from public.personal_components where owner_id=a and is_sample;
  r=vdcrafts_project_private.preview_library_locked(a,'list',null,null,null);
  if jsonb_array_length(r)<>1 or r->0->>'id'<>id1 or r->0?'content' then raise exception 'Incorrect list metadata'; end if;
  if vdcrafts_project_private.preview_library_locked(b,'list',null,null,null)<>'[]'::jsonb then raise exception 'Foreign list'; end if;
  if vdcrafts_project_private.preview_library_locked(a,'read',id1,null,null)<>c then raise exception 'Wrong content'; end if;
  begin
    perform vdcrafts_project_private.preview_library_locked(b,'read',id1,null,null);
    raise exception 'Cross-account read accepted';
  exception when sqlstate '42501' then null; end;
  begin
    perform vdcrafts_project_private.preview_library_locked(b,'delete',id1,null,null);
    raise exception 'Cross-account deletion accepted';
  exception when sqlstate '42501' then null; end;
  if not exists(select 1 from public.personal_components where id=id1) then raise exception 'Owner record lost'; end if;
  for i in 2..50 loop
    perform vdcrafts_project_private.preview_library_locked(a,'save',null,'Synthetic '||i,c);
  end loop;
  begin
    perform vdcrafts_project_private.preview_library_locked(a,'save',null,'Too many',c);
    raise exception 'Quota ignored';
  exception when sqlstate '42501' then if sqlerrm<>'LIBRARY_QUOTA' then raise; end if; end;
  perform vdcrafts_project_private.preview_library_locked(a,'delete',id1,null,null);
  if exists(select 1 from public.personal_components where id=id1) then raise exception 'Synthetic deletion failed'; end if;
  if has_function_privilege('authenticated','public.vdcrafts_preview_library(uuid,uuid,text,text,text,jsonb)','EXECUTE') or has_function_privilege('anon','public.vdcrafts_preview_library(uuid,uuid,text,text,text,jsonb)','EXECUTE') then raise exception 'Direct RPC grant'; end if;
end $$;
reset role;
select true as preview_library_tests_passed;
rollback;
