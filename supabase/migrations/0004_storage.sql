-- MANGAKU storage buckets and object policies.
-- Covers and pages are public content. Avatars stay private and are served with short-lived signed URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('manga-covers', 'manga-covers', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('manga-pages', 'manga-pages', true, 15728640, array['image/webp', 'image/jpeg', 'image/png']),
  ('user-avatars', 'user-avatars', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public reads manga covers" on storage.objects;
create policy "Public reads manga covers"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'manga-covers');

drop policy if exists "Admins upload manga covers" on storage.objects;
create policy "Admins upload manga covers"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'manga-covers' and (select public.is_admin()));

drop policy if exists "Admins update manga covers" on storage.objects;
create policy "Admins update manga covers"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'manga-covers' and (select public.is_admin()))
  with check (bucket_id = 'manga-covers' and (select public.is_admin()));

drop policy if exists "Admins delete manga covers" on storage.objects;
create policy "Admins delete manga covers"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'manga-covers' and (select public.is_admin()));

drop policy if exists "Public reads manga pages" on storage.objects;
create policy "Public reads manga pages"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'manga-pages');

drop policy if exists "Admins upload manga pages" on storage.objects;
create policy "Admins upload manga pages"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'manga-pages' and (select public.is_admin()));

drop policy if exists "Admins update manga pages" on storage.objects;
create policy "Admins update manga pages"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'manga-pages' and (select public.is_admin()))
  with check (bucket_id = 'manga-pages' and (select public.is_admin()));

drop policy if exists "Admins delete manga pages" on storage.objects;
create policy "Admins delete manga pages"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'manga-pages' and (select public.is_admin()));

drop policy if exists "Users read their own avatar" on storage.objects;
create policy "Users read their own avatar"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'user-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'user-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'user-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'user-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'user-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
