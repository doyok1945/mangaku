-- Run this AFTER apply-all.sql. It raises an exception when a required object
-- is missing, and prints counts for a quick sanity check.

do $$
declare
  v_missing text;
begin
  select string_agg(required.name, ', ' order by required.name)
  into v_missing
  from (
    values
      ('profiles'), ('mangas'), ('genres'), ('manga_genres'), ('chapters'),
      ('chapter_pages'), ('bookmarks'), ('reading_progress'), ('reading_history'),
      ('ratings'), ('comments'), ('notifications'), ('reports'), ('manga_views')
  ) as required(name)
  where not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = required.name
  );

  if v_missing is not null then
    raise exception 'Tabel wajib belum ada: %', v_missing;
  end if;

  select string_agg(required.name, ', ' order by required.name)
  into v_missing
  from (
    values
      ('is_admin'), ('record_manga_view'), ('record_reading_progress'),
      ('create_chapter_with_pages'), ('reorder_chapter_pages'),
      ('admin_dashboard_stats'), ('get_latest_chapters'), ('get_genre_counts'),
      ('get_similar_mangas'), ('admin_set_user_role')
  ) as required(name)
  where not exists (
    select 1 from information_schema.routines
    where routine_schema = 'public' and routine_name = required.name
  );

  if v_missing is not null then
    raise exception 'Fungsi wajib belum ada: %', v_missing;
  end if;

  select string_agg(required.name, ', ' order by required.name)
  into v_missing
  from (
    values
      ('profiles'), ('mangas'), ('genres'), ('manga_genres'), ('chapters'),
      ('chapter_pages'), ('bookmarks'), ('reading_progress'), ('reading_history'),
      ('ratings'), ('comments'), ('notifications'), ('reports'), ('manga_views')
  ) as required(name)
  where not exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = required.name and c.relrowsecurity
  );

  if v_missing is not null then
    raise exception 'RLS belum aktif pada: %', v_missing;
  end if;

  select string_agg(required.id, ', ' order by required.id)
  into v_missing
  from (values ('manga-covers'), ('manga-pages'), ('user-avatars')) as required(id)
  where not exists (select 1 from storage.buckets where id = required.id);

  if v_missing is not null then
    raise exception 'Bucket wajib belum ada: %', v_missing;
  end if;
end
$$;

select 'tables' as section, count(*)::text as value
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
union all
select 'genres', count(*)::text from public.genres
union all
select 'mangas', count(*)::text from public.mangas
union all
select 'chapters', count(*)::text from public.chapters
union all
select 'profiles', count(*)::text from public.profiles
union all
select 'storage_objects', count(*)::text from storage.objects
order by section;
