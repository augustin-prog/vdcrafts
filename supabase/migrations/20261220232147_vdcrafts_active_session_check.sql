-- Server-only boolean session check. No access to token material.
begin;
grant select (id, user_id, not_after) on auth.sessions to service_role;
create function public.vdcrafts_active_session(p_session_id uuid, p_user_id uuid)
returns boolean language sql stable security invoker
set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions s
    where s.id = p_session_id and s.user_id = p_user_id
      and (s.not_after is null or s.not_after > pg_catalog.now())
  );
$$;
revoke all on function public.vdcrafts_active_session(uuid, uuid) from public, anon, authenticated;
grant execute on function public.vdcrafts_active_session(uuid, uuid) to service_role;
commit;
