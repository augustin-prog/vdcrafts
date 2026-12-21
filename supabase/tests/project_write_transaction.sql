-- Preproduction only. Everything in this test, including quota changes and
-- dummy rows, is rolled back. No credentials, real data or Auth writes.
begin;
set local role service_role;
do $$
declare a uuid; b uuid; initial text:='vdcrafts-preprod-fixture-a'; r jsonb; id1 text; rev timestamptz;
  latest timestamptz; big_content text; failure text;
begin
  select owner_id into strict a from public.projects where id=initial and is_sample and content='{"diagnostic":"owner-isolation-v1"}'::jsonb;
  select owner_id into strict b from public.projects where id='vdcrafts-preprod-fixture-b' and is_sample and content='{"diagnostic":"owner-isolation-v1"}'::jsonb;
  if a=b or (select count(*) from public.projects)<>2 or exists(select 1 from public.platform_config) or exists(select 1 from public.subscriptions) then raise exception 'Unexpected preproduction state'; end if;
  update public.projects set content_bytes=octet_length('{"diagnostic":"owner-isolation-v1"}'),folder='Existing' where id in (initial,'vdcrafts-preprod-fixture-b') and is_sample;
  insert into public.platform_config(key,plans) values('quotas','{"free":{"quotas":{"projects":2,"folders":1,"pages_per_project":1,"objects_per_project":1,"layers_per_project":1,"storage_mb":1}}}'::jsonb);

  -- Unknown session must fail even with a privileged key.
  begin perform public.vdcrafts_write_project(a,'00000000-0000-0000-0000-000000000001','create',null,null,'{"title":"Rejected"}','{}'); raise exception 'Missing session accepted'; exception when sqlstate 'PT401' then null; end;
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Rejected","owner_id":"foreign"}','{}'); raise exception 'Owner override accepted'; exception when sqlstate '22023' then null; end;
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Rejected","tags":["ok",1]}','{}'); raise exception 'Invalid tags accepted'; exception when sqlstate '22023' then null; end;

  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Wrong folder","folder":"Other"}','{}'); raise exception 'Folder quota accepted'; exception when sqlstate '42501' then if sqlerrm<>'FOLDER_QUOTA' then raise; end if; end;
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Too many pages","folder":"Existing"}','{"pages":[{},{}]}'); raise exception 'Content quota accepted'; exception when sqlstate '42501' then if sqlerrm<>'CONTENT_QUOTA' then raise; end if; end;
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Invalid page"}','{"pages":[null]}'); raise exception 'Invalid content accepted'; exception when sqlstate '22023' then null; end;

  r=vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"  Synthetic test  ","folder":"Existing","allow_copy":false}','{"pages":[{"elements":[{}],"layers":[{}]}],"title":"Été"}');
  id1=r->>'id'; rev=(r->>'updated_date')::timestamptz;
  if not exists(select 1 from public.projects where id=id1 and owner_id=a and title='Synthetic test' and folder='Existing' and allow_copy=false and page_count=1 and content_bytes=octet_length('{"pages":[{"elements":[{}],"layers":[{}]}],"title":"Été"}')) then raise exception 'Create or UTF8 measurement failed'; end if;
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Over quota"}','{}'); raise exception 'Project quota accepted'; exception when sqlstate '42501' then if sqlerrm<>'PROJECT_QUOTA' then raise; end if; end;
  begin perform vdcrafts_project_private.write_locked(b,'save',id1,rev,'{}','{}'); raise exception 'Foreign update accepted'; exception when sqlstate '42501' then if sqlerrm<>'FORBIDDEN' then raise; end if; end;
  begin perform vdcrafts_project_private.write_locked(a,'save',id1,rev-interval '1 second','{}','{}'); raise exception 'Stale update accepted'; exception when sqlstate 'PT409' then null; end;
  begin perform vdcrafts_project_private.write_locked(a,'metadata',id1,rev,'{"share_mode":"edit"}',null); raise exception 'Share enabled by metadata'; exception when sqlstate '22023' then null; end;
  begin perform vdcrafts_project_private.write_locked(a,'save',id1,rev,'{}','{"pages":[{"elements":[{},{}]}]}'); raise exception 'Object quota accepted'; exception when sqlstate '42501' then if sqlerrm<>'CONTENT_QUOTA' then raise; end if; end;
  begin perform vdcrafts_project_private.write_locked(a,'save',id1,rev,'{}','{"pages":[{"layers":[{},{}]}]}'); raise exception 'Layer quota accepted'; exception when sqlstate '42501' then if sqlerrm<>'CONTENT_QUOTA' then raise; end if; end;
  r=vdcrafts_project_private.write_locked(a,'metadata',id1,rev,'{"title":"Renamed","favorite":true}',null);
  latest=(r->>'updated_date')::timestamptz;
  if latest<=rev or not exists(select 1 from public.projects where id=id1 and favorite and title='Renamed') then raise exception 'Metadata or revision failed'; end if;
  rev=latest;

  -- Reduced/equal content allowed even after quota reduction, growth refused.
  update public.platform_config set plans=jsonb_set(jsonb_set(plans,'{free,quotas,pages_per_project}','0'),'{free,quotas,storage_mb}','0') where key='quotas';
  r=vdcrafts_project_private.write_locked(a,'save',id1,rev,'{}','{"pages":[{}]}');
  rev=(r->>'updated_date')::timestamptz;
  begin perform vdcrafts_project_private.write_locked(a,'save',id1,rev,'{}','{"pages":[{}],"extra":"growth"}'); raise exception 'Storage growth accepted'; exception when sqlstate '42501' then if sqlerrm<>'STORAGE_QUOTA' then raise; end if; end;
  update public.projects set share_mode='view',share_token='synthetic-test-only',share_expires_at=clock_timestamp()+interval '1 day',share_viewers='["fake@example.com"]' where id=id1 and owner_id=a;
  r=vdcrafts_project_private.write_locked(a,'trash',id1,rev,'{}',null); rev=(r->>'updated_date')::timestamptz;
  if not exists(select 1 from public.projects where id=id1 and deleted_at is not null and share_mode='none' and share_token is null and share_expires_at is null and share_viewers='[]') then raise exception 'Trash did not revoke sharing'; end if;
  begin perform vdcrafts_project_private.write_locked(a,'save',id1,rev,'{}','{}'); raise exception 'Trashed write accepted'; exception when sqlstate '42501' then if sqlerrm<>'TRASH_STATE' then raise; end if; end;
  update public.platform_config set plans=jsonb_set(plans,'{free,quotas,projects}','1') where key='quotas';
  begin perform vdcrafts_project_private.write_locked(a,'restore',id1,rev,'{}',null); raise exception 'Restore above quota accepted'; exception when sqlstate '42501' then if sqlerrm<>'PROJECT_QUOTA' then raise; end if; end;
  update public.platform_config set plans=jsonb_set(plans,'{free,quotas,projects}','2') where key='quotas';
  r=vdcrafts_project_private.write_locked(a,'restore',id1,rev,'{}',null);
  if not exists(select 1 from public.projects where id=id1 and deleted_at is null and content='{"pages":[{}]}') then raise exception 'Restore failed'; end if;

  -- A stored trashed project's bytes still count. Test large synthetic JSON.
  update public.platform_config set plans='{"free":{"quotas":{"projects":10,"storage_mb":1}}}' where key='quotas';
  big_content=jsonb_build_object('blob',repeat('x',600000))::text;
  r=vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Large temporary"}',big_content);
  perform vdcrafts_project_private.write_locked(a,'trash',r->>'id',(r->>'updated_date')::timestamptz,'{}',null);
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Excess temporary"}',big_content); raise exception 'Trash incorrectly excluded from storage'; exception when sqlstate '42501' then if sqlerrm<>'STORAGE_QUOTA' then raise; end if; end;

  -- Expired and unauthorized simulated subscriptions do not unlock Pro.
  update public.platform_config set plans='{"free":{"quotas":{"projects":0}},"plus":{"quotas":{"projects":10}}}',billing='{"sandbox_checkout_enabled":true}' where key='quotas';
  insert into public.subscriptions(user_id,plan,status,sandbox,provider,current_period_end) values(a,'plus','active',false,'test',clock_timestamp()-interval '1 day');
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Expired subscription"}','{}'); raise exception 'Expired subscription accepted'; exception when sqlstate '42501' then if sqlerrm<>'PROJECT_QUOTA' then raise; end if; end;
  update public.subscriptions set current_period_end=clock_timestamp()+interval '1 day',sandbox=true where user_id=a;
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Ordinary sandbox"}','{}'); raise exception 'Ordinary sandbox accepted'; exception when sqlstate '42501' then if sqlerrm<>'PROJECT_QUOTA' then raise; end if; end;
  update public.subscriptions set provider='manual' where user_id=a;
  r=vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Manual active"}','{}');
  if r->>'id' is null then raise exception 'Active manual plan rejected'; end if;
  update public.projects set content_bytes=null where id=initial and owner_id=a;
  begin perform vdcrafts_project_private.write_locked(a,'create',null,null,'{"title":"Unknown measurement"}','{}'); raise exception 'Unmeasured storage accepted'; exception when sqlstate 'PT503' then if sqlerrm<>'STORAGE_MEASUREMENT_REQUIRED' then raise; end if; end;
end $$;
select true as transactional_policy_tests_passed;
rollback;
