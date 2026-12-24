-- Isolated synthetic preproduction library. Existing records are untouched.
-- RLS already enabled on personal_components; do not grant browser access.
begin;
create function vdcrafts_project_private.preview_library_locked(p_user_id uuid,p_action text,p_id text,p_title text,p_content jsonb)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare result jsonb; item_count bigint; objects integer;
begin
  if p_user_id is null or p_action is null or p_action not in ('list','read','save','delete') then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
  perform 1 from public.profiles where id=p_user_id and role='user' for update;
  if not found then raise exception using errcode='42501',message='FORBIDDEN'; end if;
  if p_action='list' then
    if p_id is not null or p_title is not null or p_content is not null then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'objectCount',object_count) order by updated_date desc,id),'[]'::jsonb) into result
    from public.personal_components where owner_id=p_user_id and is_sample;
    return result;
  end if;
  if p_action='save' then
    if p_id is not null or p_title is null or length(btrim(p_title)) not between 1 and 100 or
       jsonb_typeof(p_content) is distinct from 'object' or jsonb_typeof(p_content->'elements') is distinct from 'array' or
       octet_length(p_content::text)>100000 then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    objects=jsonb_array_length(p_content->'elements');
    if objects not between 1 and 50 then raise exception using errcode='22023',message='INVALID_INPUT'; end if;
    select count(*) into item_count from public.personal_components where owner_id=p_user_id and is_sample;
    if item_count>=50 then raise exception using errcode='42501',message='LIBRARY_QUOTA'; end if;
    insert into public.personal_components(owner_id,title,content,object_count,is_sample)
      values(p_user_id,btrim(p_title),p_content,objects,true);
    return 'true'::jsonb;
  end if;
  if p_id is null or p_id !~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' or p_title is not null or p_content is not null then
    raise exception using errcode='22023',message='INVALID_INPUT';
  end if;
  if p_action='read' then
    select content into result from public.personal_components where id=p_id and owner_id=p_user_id and is_sample;
    if not found then raise exception using errcode='42501',message='FORBIDDEN'; end if;
    return result;
  end if;
  -- Only a selected synthetic library snapshot, never a project or real record.
  delete from public.personal_components where id=p_id and owner_id=p_user_id and is_sample;
  if not found then raise exception using errcode='42501',message='FORBIDDEN'; end if;
  return 'true'::jsonb;
end; $$;
create function public.vdcrafts_preview_library(p_user_id uuid,p_session_id uuid,p_action text,p_id text,p_title text,p_content jsonb)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare result jsonb;
begin
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  result=vdcrafts_project_private.preview_library_locked(p_user_id,p_action,p_id,p_title,p_content);
  if public.vdcrafts_active_session(p_session_id,p_user_id) is not true then raise exception using errcode='PT401',message='SESSION_REQUIRED'; end if;
  return result;
end; $$;
revoke all on function vdcrafts_project_private.preview_library_locked(uuid,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function vdcrafts_project_private.preview_library_locked(uuid,text,text,text,jsonb) to service_role;
revoke all on function public.vdcrafts_preview_library(uuid,uuid,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.vdcrafts_preview_library(uuid,uuid,text,text,text,jsonb) to service_role;
commit;
