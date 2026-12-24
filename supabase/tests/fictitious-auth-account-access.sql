-- Run only against an isolated preproduction with the two confirmed fictitious accounts.
-- No actual authentication request: sub/role/metadata claims are simulated in SQL.
begin;
do $$
declare a uuid; b uuid;
begin
  select id into a from auth.users where email='test-a@example.com' and email_confirmed_at is not null;
  select id into b from auth.users where email='test-b@example.com' and email_confirmed_at is not null;
  if a is null or b is null or a=b then raise exception 'Missing distinct test identities'; end if;
  if (select count(*) from public.profiles where id in (a,b) and role='user' and legacy_id is null) <> 2 then
    raise exception 'Incorrect test profiles';
  end if;
  perform set_config('vdcrafts.test_a', a::text, true);
  perform set_config('vdcrafts.test_b', b::text, true);
  perform set_config('vdcrafts.fixture_a', gen_random_uuid()::text, true);
  perform set_config('vdcrafts.fixture_b', gen_random_uuid()::text, true);
  insert into public.projects(id,title,owner_id)
    values (current_setting('vdcrafts.fixture_a'),'Synthetic fixture A',a),
           (current_setting('vdcrafts.fixture_b'),'Synthetic fixture B',b);
end $$;
set local role service_role;
do $$
begin
  if (select count(*) from public.projects where id in (current_setting('vdcrafts.fixture_a'), current_setting('vdcrafts.fixture_b'))) <> 2 then
    raise exception 'Backend service cannot read synthetic fixtures';
  end if;
  if (select count(*) from public.projects where id in (current_setting('vdcrafts.fixture_a'), current_setting('vdcrafts.fixture_b')) 
      and owner_id=current_setting('vdcrafts.test_a')::uuid) <> 1 then
    raise exception 'Owner-scoped read failed';
  end if;
end $$;
reset role;
set local role authenticated;
do $$
declare s text; uid uuid;
begin
  foreach s in array array['vdcrafts.test_a','vdcrafts.test_b'] loop
    uid := current_setting(s)::uuid;
    perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated','user_metadata',jsonb_build_object('role','admin'))::text,true);
    if auth.uid() is distinct from uid then raise exception 'Simulated identity invalid'; end if;
    begin
      perform 1 from public.projects where id in (current_setting('vdcrafts.fixture_a'),current_setting('vdcrafts.fixture_b'));
      raise exception 'Unexpected authenticated project read';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.profiles set role='admin' where id=uid;
      raise exception 'Unexpected self-promotion';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.projects set title='Unauthorised' where id in (current_setting('vdcrafts.fixture_a'),current_setting('vdcrafts.fixture_b'));
      raise exception 'Unexpected authenticated project update';
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;
set local role anon;
do $$
begin
  perform set_config('request.jwt.claims','{"role":"anon"}',true);
  begin
    perform 1 from public.projects where id=current_setting('vdcrafts.fixture_a');
    raise exception 'Unexpected anonymous project read';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
rollback;
