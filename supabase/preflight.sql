-- Run this BEFORE apply-all.sql when the project may already contain tables.
-- It only reads metadata. Nothing is modified.

select table_name
from information_schema.tables
where table_schema = 'public'
  and table_type = 'BASE TABLE'
order by table_name;

select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'profiles', 'mangas', 'genres', 'manga_genres', 'chapters', 'chapter_pages',
    'bookmarks', 'reading_progress', 'reading_history', 'ratings', 'comments',
    'notifications', 'reports', 'manga_views'
  )
order by table_name, ordinal_position;

select routine_name
from information_schema.routines
where routine_schema = 'public'
order by routine_name;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('manga-covers', 'manga-pages', 'user-avatars')
order by id;

select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname in ('public', 'storage')
order by schemaname, tablename, policyname;
