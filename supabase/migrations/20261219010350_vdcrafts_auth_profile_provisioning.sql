-- Auth profile provisioning, isolated from the exposed Data API.
create schema vdcrafts_private;
revoke all on schema vdcrafts_private from public, anon, authenticated, service_role;
grant usage on schema vdcrafts_private to supabase_auth_admin;

create function vdcrafts_private.provision_auth_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' or tg_table_schema <> 'auth' or tg_table_name <> 'users' then
    raise exception 'Unexpected profile provisioning context';
  end if;
  -- Ignore all caller-controlled metadata and never set an elevated role.
  insert into public.profiles (id, role)
  values (new.id, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function vdcrafts_private.provision_auth_profile() from public, anon, authenticated, service_role;
grant execute on function vdcrafts_private.provision_auth_profile() to supabase_auth_admin;

create trigger vdcrafts_provision_profile_on_auth_insert
after insert on auth.users
for each row execute function vdcrafts_private.provision_auth_profile();

