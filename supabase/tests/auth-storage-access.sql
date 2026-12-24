-- Preconditions for the server-only auth and storage design.
-- Run after the initial schema, Auth migrations and private bucket setup.
do $$
declare
  fn oid := to_regprocedure('vdcrafts_private.provision_auth_profile()');
begin
  if fn is null then raise exception 'Missing profile provisioning function'; end if;
  if not exists (
    select 1 from pg_proc where oid = fn and prosecdef
      and 'search_path=""' = any(proconfig)
  ) then raise exception 'Unsafe profile provisioning function'; end if;
  if has_function_privilege('anon', fn, 'EXECUTE')
    or has_function_privilege('authenticated', fn, 'EXECUTE')
    or has_function_privilege('service_role', fn, 'EXECUTE')
    or not has_function_privilege('supabase_auth_admin', fn, 'EXECUTE') then
    raise exception 'Unexpected profile provisioning grants';
  end if;
  if has_schema_privilege('anon', 'vdcrafts_private', 'USAGE')
    or has_schema_privilege('authenticated', 'vdcrafts_private', 'USAGE') then
    raise exception 'Private provisioning schema accessible to client roles';
  end if;
  if not exists (
    select 1 from pg_trigger where tgrelid = 'auth.users'::regclass
      and tgfoid = fn and tgname = 'vdcrafts_provision_profile_on_auth_insert'
      and tgenabled = 'O' and not tgisinternal
  ) then raise exception 'Missing or disabled Auth profile trigger'; end if;
  if not exists (
    select 1 from storage.buckets where id = 'project-files' and name = id
      and not public and file_size_limit = 10000000
      and allowed_mime_types @> array['image/png','image/jpeg','image/webp']::text[]
      and cardinality(allowed_mime_types) = 3
  ) then raise exception 'Incorrect private image bucket configuration'; end if;
  if not exists (select 1 from pg_class where oid = 'storage.objects'::regclass and relrowsecurity) then
    raise exception 'Storage object RLS disabled';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects') then
    raise exception 'Unexpected object policy in baseline preproduction';
  end if;
  if exists (
    select 1 from pg_event_trigger e join pg_proc p on e.evtfoid = p.oid
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
      and (e.evtenabled <> 'O' or has_function_privilege('anon', p.oid, 'EXECUTE')
        or has_function_privilege('authenticated', p.oid, 'EXECUTE'))
  ) then raise exception 'Automatic RLS event trigger disabled or directly executable by client roles'; end if;
end $$;
