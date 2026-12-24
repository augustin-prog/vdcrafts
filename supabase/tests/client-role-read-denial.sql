-- Exercise each actual database role; this is not an authenticated HTTP test.
begin;
set local role anon;
do $$
declare t text;
begin
  foreach t in array array['profiles','projects','personal_components','learning_progress','community_profiles','community_templates','community_reactions','resources','contact_messages','platform_config','subscriptions','invoices','usage_counters','billing_events'] loop
    begin
      execute format('select 1 from public.%I limit 1', t);
      raise exception 'Unexpected anonymous SELECT on %', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;
set local role authenticated;
do $$
declare t text;
begin
  foreach t in array array['profiles','projects','personal_components','learning_progress','community_profiles','community_templates','community_reactions','resources','contact_messages','platform_config','subscriptions','invoices','usage_counters','billing_events'] loop
    begin
      execute format('select 1 from public.%I limit 1', t);
      raise exception 'Unexpected authenticated SELECT on %', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;
rollback;
