-- Keep bearer share tokens out of Data API URL query strings. The trusted
-- server must still apply guest/account/project policies, rate limits and
-- document sanitization; this function is not a public viewer endpoint.
begin;
create function public.vdcrafts_read_share(p_token text)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare result jsonb;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{24,80}$' then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) into result from (
    select id,owner_id,title,content,updated_date,cover_color,share_mode,share_token,
      share_viewers,share_expires_at,deleted_at
    from public.projects
    where share_token=p_token and deleted_at is null and share_mode in ('view','present')
      and (share_expires_at is null or share_expires_at>clock_timestamp())
    limit 2
  ) p;
  return result;
end; $$;
revoke all on function public.vdcrafts_read_share(text) from public,anon,authenticated;
grant execute on function public.vdcrafts_read_share(text) to service_role;
commit;
