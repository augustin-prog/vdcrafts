-- Run after the initial schema in an isolated Supabase project.
-- Verifies actual Postgres permissions, RLS status, and that no public policies were opened.
do $$
declare
  t text;
  p text;
  r text;
  rel regclass;
begin
  foreach t in array array['profiles', 'billing_events', 'community_profiles', 'community_reactions', 'community_templates', 'contact_messages', 'invoices', 'learning_progress', 'personal_components', 'platform_config', 'projects', 'resources', 'subscriptions', 'usage_counters'] loop
    rel := to_regclass(format('public.%I', t));
    if rel is null then raise exception 'Missing table: %', t; end if;
    if not exists (select 1 from pg_class where oid = rel and relrowsecurity) then
      raise exception 'RLS missing for table: %', t;
    end if;
    if exists (select 1 from pg_policies where schemaname = 'public' and tablename = t) then
      raise exception 'Unexpected policy on server-only table: %', t;
    end if;
    foreach r in array array['anon', 'authenticated'] loop
      foreach p in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] loop
        if has_table_privilege(r, rel, p) then
          raise exception 'Unexpected access: % % %', r, t, p;
        end if;
      end loop;
    end loop;
    foreach p in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE'] loop
      if not has_table_privilege('service_role', rel, p) then
        raise exception 'Missing server permission: % %', t, p;
      end if;
    end loop;
  end loop;
end $$;
