-- Preserve existing legacy tables without exposing them to the app.
-- Tables are moved to the private legacy schema, not deleted.
-- The guards prevent this block from touching the new schema on a later re-run.

create schema if not exists legacy;

revoke all on schema legacy from public, anon, authenticated;
revoke all on all tables in schema legacy from anon, authenticated;

do $$
declare
  v_guard record;
begin
  for v_guard in
    select * from (values
      ('mangas', 'type'),
      ('chapters', 'slug'),
      ('chapter_pages', 'image_path'),
      ('manga_genres', 'id'),
      ('genres', 'created_at'),
      ('bookmarks', 'id'),
      ('reading_progress', 'manga_id')
    ) as guarded(table_name, required_new_column)
  loop
    if to_regclass(format('public.%I', v_guard.table_name)) is not null
       and not exists (
         select 1
         from information_schema.columns
         where table_schema = 'public'
           and table_name = v_guard.table_name
           and column_name = v_guard.required_new_column
       )
    then
      if to_regclass(format('legacy.%I', v_guard.table_name)) is not null then
        raise exception 'legacy.% sudah ada. Periksa data lama sebelum melanjutkan.', v_guard.table_name;
      end if;

      execute format('alter table public.%I set schema legacy', v_guard.table_name);
      raise notice 'Tabel public.% dipindahkan ke legacy.%', v_guard.table_name, v_guard.table_name;
    end if;
  end loop;

  -- The empty singular manga table is also preserved when present.
  if to_regclass('public.manga') is not null then
    if to_regclass('legacy.manga') is not null then
      raise exception 'legacy.manga sudah ada. Periksa data lama sebelum melanjutkan.';
    end if;
    execute 'alter table public.manga set schema legacy';
    raise notice 'Tabel public.manga dipindahkan ke legacy.manga';
  end if;
end
$$;

revoke all on all tables in schema legacy from anon, authenticated;

comment on schema legacy is
  'Arsip tabel sebelum MANGAKU memakai schema public yang baru. Tidak diekspos ke API aplikasi.';
