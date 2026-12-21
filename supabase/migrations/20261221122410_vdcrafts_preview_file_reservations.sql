-- Isolated preproduction only. The table records reserved bytes even if an
-- upload is ambiguous or the project is trashed; a reconciliation must verify
-- Storage before releasing a reservation. Never deploy this test quota to prod.
begin;
create table vdcrafts_project_private.preview_file_reservations (
  owner_id uuid not null,
  project_id text not null,
  file_id text not null,
  bytes integer not null check (bytes between 1 and 10000000),
  created_at timestamptz not null default now(),
  primary key(project_id,file_id),
  check (project_id ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'),
  check (file_id ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(png|jpg|webp)$')
);
create index preview_file_reservations_owner_idx on vdcrafts_project_private.preview_file_reservations(owner_id);
alter table vdcrafts_project_private.preview_file_reservations enable row level security;
revoke all on vdcrafts_project_private.preview_file_reservations from public,anon,authenticated,service_role;
grant select,insert on vdcrafts_project_private.preview_file_reservations to service_role;
create function vdcrafts_project_private.reserve_preview_file_locked(p_user_id uuid,p_project_id text,p_file_id text,p_bytes integer)
returns boolean language plpgsql volatile security invoker set search_path='' as $$
declare used_bytes bigint; used_files bigint;
begin
  if p_user_id is null or p_project_id is null or p_project_id !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    or p_file_id is null or p_file_id !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(png|jpg|webp)$'
    or p_bytes is null or p_bytes not between 1 and 10000000 then
    raise exception using errcode='22023',message='INVALID_INPUT';
  end if;
  -- Same owner lock as transactional project writes; serialize reservations
  -- even when uploads target different projects. No owner or role override.
  perform 1 from public.profiles where id=p_user_id and role='user' for update;
  if not found then raise exception using errcode='42501',message='FORBIDDEN'; end if;
  perform 1 from public.projects where id=p_project_id and owner_id=p_user_id
    and deleted_at is null and share_mode='none' and title like '[PRÉPROD] %' and length(title)>10 for update;
  if not found then raise exception using errcode='42501',message='FORBIDDEN'; end if;
  select count(*),coalesce(sum(bytes),0) into used_files,used_bytes
    from vdcrafts_project_private.preview_file_reservations where owner_id=p_user_id;
  if used_files>=12 or used_bytes+p_bytes>30000000 then
    raise exception using errcode='42501',message='STORAGE_QUOTA';
  end if;
  insert into vdcrafts_project_private.preview_file_reservations(owner_id,project_id,file_id,bytes)
  values(p_user_id,p_project_id,p_file_id,p_bytes);
  return true;
end; $$;
create function public.vdcrafts_reserve_preview_file(p_user_id uuid,p_session_id uuid,p_project_id text,p_file_id text,p_bytes integer)
returns boolean language plpgsql volatile security invoker set search_path='' as $$
declare result boolean;
begin
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then
    raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  result=vdcrafts_project_private.reserve_preview_file_locked(p_user_id,p_project_id,p_file_id,p_bytes);
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then
    raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  return result;
end; $$;
revoke all on function vdcrafts_project_private.reserve_preview_file_locked(uuid,text,text,integer) from public,anon,authenticated;
grant execute on function vdcrafts_project_private.reserve_preview_file_locked(uuid,text,text,integer) to service_role;
revoke all on function public.vdcrafts_reserve_preview_file(uuid,uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.vdcrafts_reserve_preview_file(uuid,uuid,text,text,integer) to service_role;
commit;
