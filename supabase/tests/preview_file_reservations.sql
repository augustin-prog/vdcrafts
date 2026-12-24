-- Only the isolated preproduction database; rollback every synthetic reservation.
begin;
set local role service_role;
do $$
declare a uuid; b uuid; p text; p2 text; f text;
begin
  select owner_id into strict a from public.projects where id='vdcrafts-preprod-fixture-a' and is_sample;
  select owner_id into strict b from public.projects where id='vdcrafts-preprod-fixture-b' and is_sample;
  if a=b or (select count(*) from public.profiles)<>2 or exists(select 1 from public.projects where not (is_sample or title like '[PRÉPROD] %')) or exists(select 1 from vdcrafts_project_private.preview_file_reservations) then raise exception 'Unexpected preproduction state'; end if;
  insert into public.projects(owner_id,title,share_mode,content) values(a,'[PRÉPROD] Temporary upload test','none','{}') returning id into p;
  insert into public.projects(owner_id,title,share_mode,content) values(a,'[PRÉPROD] Temporary upload test 2','none','{}') returning id into p2;
  f=gen_random_uuid()::text||'.png';
  begin
    perform public.vdcrafts_reserve_preview_file(a,gen_random_uuid(),p,f,1);
    raise exception 'Missing session accepted';
  exception when sqlstate 'PT401' then null; end;
  begin
    perform vdcrafts_project_private.reserve_preview_file_locked(b,p,f,1);
    raise exception 'Foreign project accepted';
  exception when sqlstate '42501' then if sqlerrm<>'FORBIDDEN' then raise; end if; end;
  begin
    perform vdcrafts_project_private.reserve_preview_file_locked(a,p,'../../bad.png',1);
    raise exception 'Invalid path accepted';
  exception when sqlstate '22023' then null; end;
  begin
    perform vdcrafts_project_private.reserve_preview_file_locked(a,p,f,10000001);
    raise exception 'Oversized file accepted';
  exception when sqlstate '22023' then null; end;
  perform vdcrafts_project_private.reserve_preview_file_locked(a,p,f,10000000);
  begin
    perform vdcrafts_project_private.reserve_preview_file_locked(a,p,f,1);
    raise exception 'Duplicate reservation accepted';
  exception when unique_violation then null; end;
  perform vdcrafts_project_private.reserve_preview_file_locked(a,p,gen_random_uuid()::text||'.jpg',10000000);
  perform vdcrafts_project_private.reserve_preview_file_locked(a,p2,gen_random_uuid()::text||'.webp',10000000);
  update public.projects set deleted_at=now() where id=p;
  begin
    perform vdcrafts_project_private.reserve_preview_file_locked(a,p,gen_random_uuid()::text||'.png',1);
    raise exception 'Trashed project accepted';
  exception when sqlstate '42501' then if sqlerrm<>'FORBIDDEN' then raise; end if; end;
  begin
    perform vdcrafts_project_private.reserve_preview_file_locked(a,p2,gen_random_uuid()::text||'.png',1);
    raise exception 'Storage quota ignored trashed project';
  exception when sqlstate '42501' then if sqlerrm<>'STORAGE_QUOTA' then raise; end if; end;
  -- Separate owner with a count limit, distinct from the byte limit.
  insert into public.projects(owner_id,title,share_mode,content) values(b,'[PRÉPROD] Temporary count test','none','{}') returning id into p2;
  for i in 1..12 loop
    perform vdcrafts_project_private.reserve_preview_file_locked(b,p2,gen_random_uuid()::text||'.png',1);
  end loop;
  begin
    perform vdcrafts_project_private.reserve_preview_file_locked(b,p2,gen_random_uuid()::text||'.png',1);
    raise exception 'Count quota ignored';
  exception when sqlstate '42501' then if sqlerrm<>'STORAGE_QUOTA' then raise; end if; end;
  if (select count(*) from vdcrafts_project_private.preview_file_reservations)<>15 then raise exception 'Reservation count mismatch'; end if;
  if has_function_privilege('anon','public.vdcrafts_reserve_preview_file(uuid,uuid,text,text,integer)','EXECUTE') or
     has_function_privilege('authenticated','public.vdcrafts_reserve_preview_file(uuid,uuid,text,text,integer)','EXECUTE') or
     has_table_privilege('authenticated','vdcrafts_project_private.preview_file_reservations','SELECT') or
     has_table_privilege('anon','vdcrafts_project_private.preview_file_reservations','INSERT') then raise exception 'Public privileges exposed'; end if;
end $$;
reset role;
select true as preview_file_reservation_tests_passed;
rollback;
