-- Only server roles may execute these operations. The private helpers are
-- not exposed to the Data API. The public RPC additionally requires a live
-- session matching the already verified account. No SECURITY DEFINER.
begin;
create schema vdcrafts_project_private;
revoke all on schema vdcrafts_project_private from public, anon, authenticated;
grant usage on schema vdcrafts_project_private to service_role;

create function vdcrafts_project_private.quota_number(value jsonb, fallback integer)
returns integer language plpgsql immutable security invoker set search_path='' as $$
declare n numeric;
begin
  if value is null then return fallback; end if;
  if value = 'null'::jsonb then return 0; end if;
  if jsonb_typeof(value)='boolean' then return case when value='true'::jsonb then 1 else 0 end; end if;
  if jsonb_typeof(value) not in ('number','string') then return fallback; end if;
  if length(value #>> '{}')>80 then return fallback; end if;
  if btrim(value #>> '{}')='' then return 0; end if;
  -- Match the normal numeric config format and bounded JS rounding.
  if btrim(value #>> '{}') !~ '^[+-]?([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]{1,3})?$' then return fallback; end if;
  begin n=(value #>> '{}')::numeric; exception when others then return fallback; end;
  return greatest(-1,least(1000000,floor(n+0.5)))::integer;
end; $$;

create function vdcrafts_project_private.effective_quota(p_plan jsonb,p_field text,p_default integer,p_technical integer)
returns integer language sql immutable security invoker set search_path='' as $$
  select case when vdcrafts_project_private.quota_number(p_plan->'quotas'->p_field,p_default)=-1
    then vdcrafts_project_private.quota_number(p_plan->'technical'->p_field,p_technical)
    else vdcrafts_project_private.quota_number(p_plan->'quotas'->p_field,p_default) end;
$$;

create function vdcrafts_project_private.content_counts(p_content jsonb)
returns bigint[] language plpgsql immutable security invoker set search_path='' as $$
declare pages jsonb; page jsonb; n_pages bigint; n_objects bigint:=0; n_layers bigint:=0;
begin
  if jsonb_typeof(p_content) is distinct from 'object' then raise exception using errcode='22023',message='INVALID_CONTENT'; end if;
  pages=coalesce(nullif(p_content->'pages','null'::jsonb),'[]'::jsonb);
  if jsonb_typeof(pages)<>'array' then raise exception using errcode='22023',message='INVALID_CONTENT'; end if;
  n_pages=jsonb_array_length(pages);
  for page in select value from jsonb_array_elements(pages) loop
    if jsonb_typeof(page)<>'object' or
      jsonb_typeof(coalesce(nullif(page->'elements','null'::jsonb),'[]'::jsonb))<>'array' or
      jsonb_typeof(coalesce(nullif(page->'layers','null'::jsonb),'[]'::jsonb))<>'array'
    then raise exception using errcode='22023',message='INVALID_CONTENT'; end if;
    n_objects=n_objects+jsonb_array_length(coalesce(nullif(page->'elements','null'::jsonb),'[]'::jsonb));
    n_layers=n_layers+jsonb_array_length(coalesce(nullif(page->'layers','null'::jsonb),'[]'::jsonb));
  end loop;
  return array[n_pages,n_objects,n_layers];
end; $$;

create function vdcrafts_project_private.write_locked(
  p_user_id uuid,p_action text,p_project_id text,p_revision timestamptz,p_metadata jsonb,p_content_json text
) returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare
  account_role text; old_project public.projects%rowtype; sub public.subscriptions%rowtype;
  cfg public.platform_config%rowtype; plan jsonb; plus boolean:=false;
  project_limit integer; folder_limit integer; storage_mb integer;
  limits bigint[]; counts bigint[]; previous_counts bigint[]:=array[0,0,0]::bigint[];
  bytes bigint; previous_bytes bigint:=0; others_bytes numeric; unknown_bytes bigint;
  active_count bigint; folder_count bigint; folder_exists boolean; target_folder text;
  allowed text[]; key text; value jsonb; new_content jsonb; result public.projects%rowtype;
  stamp timestamptz; i integer;
begin
  if p_user_id is null or p_action is null or p_action not in ('create','save','metadata','trash','restore')
    or jsonb_typeof(p_metadata) is distinct from 'object' then
    raise exception using errcode='22023',message='INVALID_INPUT';
  end if;
  if p_action='create' then
    if p_project_id is not null or p_revision is not null then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    allowed=array['title','description','subject','level','chapter','folder','tags','cover_color','allow_copy'];
  else
    if p_project_id is null or p_project_id !~ '^[a-zA-Z0-9_-]{1,80}$' or p_revision is null then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    allowed=case p_action when 'save' then array['title'] when 'metadata' then array['title','subject','folder','tags','favorite','allow_copy'] else array[]::text[] end;
  end if;
  if (p_action='metadata' and p_metadata='{}'::jsonb) or
     (p_action in ('create','save') and (p_content_json is null or octet_length(p_content_json)>10000000)) or
     (p_action not in ('create','save') and p_content_json is not null) then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
  for key,value in select * from jsonb_each(p_metadata) loop
    if not (key=any(allowed)) then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    if key in ('allow_copy','favorite') then
      if jsonb_typeof(value)<>'boolean' then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    elsif key='tags' then
      if jsonb_typeof(value)<>'array' then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
      if jsonb_array_length(value)>30 or exists(select 1 from jsonb_array_elements(value) t where jsonb_typeof(t)<>'string' or length(t #>> '{}')>60) then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    else
      if jsonb_typeof(value)<>'string' or length(value #>> '{}')>(case key when 'description' then 2000 when 'title' then 200 when 'chapter' then 200 when 'cover_color' then 40 else 120 end)
        or (key='title' and btrim(value #>> '{}')='') then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    end if;
  end loop;
  if p_action='create' and not (p_metadata?'title') then raise exception using errcode='22023',message='INVALID_INPUT'; end if;

  -- A single owner mutex serializes all project mutations and locks the
  -- subscription's parent. Global quota updates wait behind the share lock.
  select role into account_role from public.profiles where id=p_user_id for update;
  if not found or account_role not in ('user','admin') then raise exception using errcode='42501',message='FORBIDDEN'; end if;
  if p_action<>'create' then
    select * into old_project from public.projects where id=p_project_id and owner_id=p_user_id for update;
    if not found then raise exception using errcode='42501',message='FORBIDDEN'; end if;
    if old_project.updated_date is distinct from p_revision then raise exception using errcode='PT409',message='STALE_REVISION'; end if;
    if (p_action='restore') is distinct from (old_project.deleted_at is not null) then raise exception using errcode='42501',message='TRASH_STATE'; end if;
  end if;
  stamp=clock_timestamp();
  if p_action<>'create' then stamp=greatest(stamp,old_project.updated_date+interval '1 microsecond'); end if;
  -- Trash never increases usage and must remain usable while above quota.
  if p_action='trash' then
    update public.projects set deleted_at=stamp,share_mode='none',share_token=null,share_expires_at=null,share_viewers='[]'::jsonb,updated_date=stamp
      where id=p_project_id and owner_id=p_user_id returning * into result;
    return jsonb_build_object('id',result.id,'updated_date',result.updated_date,'page_count',result.page_count);
  end if;

  lock table public.platform_config in share mode;
  select pc.* into cfg from public.platform_config pc where pc.key='quotas';
  select * into sub from public.subscriptions where user_id=p_user_id for share;
  plus=coalesce(sub.plan='plus' and sub.status in ('active','trialing') and sub.current_period_end>clock_timestamp() and
    (sub.sandbox is not true or sub.provider='manual' or (account_role='admin' and cfg.billing->'sandbox_checkout_enabled'='true'::jsonb)),false);
  plan=cfg.plans->(case when plus then 'plus' else 'free' end);
  project_limit=vdcrafts_project_private.effective_quota(plan,'projects',case when plus then -1 else 10 end,case when plus then 500 else -1 end);
  folder_limit=vdcrafts_project_private.effective_quota(plan,'folders',case when plus then -1 else 5 end,case when plus then 200 else -1 end);
  storage_mb=vdcrafts_project_private.quota_number(plan->'quotas'->'storage_mb',case when plus then 5000 else 200 end);
  limits=array[
    vdcrafts_project_private.effective_quota(plan,'pages_per_project',case when plus then -1 else 20 end,case when plus then 300 else 20 end),
    vdcrafts_project_private.effective_quota(plan,'objects_per_project',case when plus then 5000 else 500 end,case when plus then -1 else 500 end),
    vdcrafts_project_private.effective_quota(plan,'layers_per_project',case when plus then -1 else 30 end,case when plus then 120 else 30 end)
  ]::bigint[];

  target_folder=case when p_metadata?'folder' then btrim(p_metadata->>'folder') when p_action='create' then '' else coalesce(old_project.folder,'') end;
  if p_action in ('create','restore') and project_limit>=0 then
    select count(*) into active_count from public.projects where owner_id=p_user_id and deleted_at is null;
    if active_count>=project_limit then raise exception using errcode='42501',message='PROJECT_QUOTA'; end if;
  end if;
  if target_folder<>'' and folder_limit>=0 and (p_action in ('create','restore') or (p_action='metadata' and target_folder is distinct from coalesce(old_project.folder,''))) then
    select count(distinct btrim(folder)),coalesce(bool_or(btrim(folder)=target_folder),false) into folder_count,folder_exists
      from public.projects where owner_id=p_user_id and deleted_at is null and id is distinct from p_project_id and nullif(btrim(folder),'') is not null;
    if not folder_exists and folder_count>=folder_limit then raise exception using errcode='42501',message='FOLDER_QUOTA'; end if;
  end if;

  if p_action in ('create','save') then
    new_content=p_content_json::jsonb;
    counts=vdcrafts_project_private.content_counts(new_content);
    bytes=octet_length(p_content_json);
    if p_action='save' then
      previous_counts=vdcrafts_project_private.content_counts(old_project.content);
      previous_bytes=old_project.content_bytes;
      if previous_bytes is null or previous_bytes<2 then raise exception using errcode='PT503',message='STORAGE_MEASUREMENT_REQUIRED'; end if;
    end if;
    for i in 1..3 loop
      if limits[i]>=0 and counts[i]>greatest(limits[i],previous_counts[i]) then raise exception using errcode='42501',message='CONTENT_QUOTA'; end if;
    end loop;
    if storage_mb<0 then raise exception using errcode='PT503',message='STORAGE_CONFIG_INVALID'; end if;
    if bytes>previous_bytes then
      select coalesce(sum(content_bytes),0),count(*) filter(where content_bytes is null or content_bytes<2) into others_bytes,unknown_bytes
        from public.projects where owner_id=p_user_id and id is distinct from p_project_id;
      if unknown_bytes<>0 then raise exception using errcode='PT503',message='STORAGE_MEASUREMENT_REQUIRED'; end if;
      if others_bytes+bytes>storage_mb::bigint*1000000 then raise exception using errcode='42501',message='STORAGE_QUOTA'; end if;
    end if;
  end if;
  if p_action='create' then
    insert into public.projects(owner_id,title,description,subject,level,chapter,folder,tags,content,content_bytes,page_count,cover_color,allow_copy,deleted_at,share_mode,updated_date)
    values(p_user_id,btrim(p_metadata->>'title'),coalesce(p_metadata->>'description',''),coalesce(p_metadata->>'subject',''),coalesce(p_metadata->>'level',''),coalesce(p_metadata->>'chapter',''),
    target_folder,coalesce(p_metadata->'tags','[]'::jsonb),new_content,bytes,counts[1],coalesce(nullif(p_metadata->>'cover_color',''),'#2475ED'),coalesce((p_metadata->>'allow_copy')::boolean,true),null,'none',stamp)
    returning * into result;
  elsif p_action='save' then
    update public.projects set content=new_content,content_bytes=bytes,page_count=counts[1],title=coalesce(btrim(p_metadata->>'title'),title),updated_date=stamp
      where id=p_project_id and owner_id=p_user_id returning * into result;
  elsif p_action='restore' then
    update public.projects set deleted_at=null,updated_date=stamp where id=p_project_id and owner_id=p_user_id returning * into result;
  else
    update public.projects set title=coalesce(btrim(p_metadata->>'title'),title),subject=coalesce(p_metadata->>'subject',subject),
      folder=case when p_metadata?'folder' then target_folder else folder end,tags=coalesce(p_metadata->'tags',tags),
      favorite=coalesce((p_metadata->>'favorite')::boolean,favorite),allow_copy=coalesce((p_metadata->>'allow_copy')::boolean,allow_copy),updated_date=stamp
      where id=p_project_id and owner_id=p_user_id returning * into result;
  end if;
  if result.id is null then raise exception using errcode='PT503',message='WRITE_UNAVAILABLE'; end if;
  return jsonb_build_object('id',result.id,'updated_date',result.updated_date,'page_count',result.page_count);
end; $$;

-- Internal helper has no session argument for SQL-only transactional tests,
-- but can never be invoked by a visitor or browser via the public Data API.
create function public.vdcrafts_write_project(p_user_id uuid,p_session_id uuid,p_action text,p_project_id text,p_revision timestamptz,p_metadata jsonb,p_content_json text)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare result jsonb;
begin
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  result=vdcrafts_project_private.write_locked(p_user_id,p_action,p_project_id,p_revision,p_metadata,p_content_json);
  -- Recheck after the owner lock and all waiting/writing. A revoked session
  -- aborts the transaction instead of committing a queued write.
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  return result;
end; $$;

revoke all on all functions in schema vdcrafts_project_private from public, anon, authenticated;
grant execute on all functions in schema vdcrafts_project_private to service_role;
revoke all on function public.vdcrafts_write_project(uuid,uuid,text,text,timestamptz,jsonb,text) from public,anon,authenticated;
grant execute on function public.vdcrafts_write_project(uuid,uuid,text,text,timestamptz,jsonb,text) to service_role;
commit;
