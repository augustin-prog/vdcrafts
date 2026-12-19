-- Create only if absent. Do not silently change a pre-existing bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-files', 'project-files', false, 10000000,
        array['image/png', 'image/jpeg', 'image/webp']::text[])
on conflict (id) do nothing;
-- Validate configuration immediately with supabase/tests/auth-storage-access.sql.

