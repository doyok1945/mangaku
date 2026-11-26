-- Atomic admin and reader workflows.

create or replace function public.get_latest_chapters(p_manga_ids uuid[])
returns setof public.chapters
language sql
stable
security invoker
set search_path = public
as $$
  select distinct on (c.manga_id) c.*
  from public.chapters c
  where c.manga_id = any (p_manga_ids)
  order by c.manga_id, c.chapter_number desc, c.published_at desc;
$$;

revoke all on function public.get_latest_chapters(uuid[]) from public;
grant execute on function public.get_latest_chapters(uuid[]) to anon, authenticated, service_role;

create or replace function public.get_genre_counts()
returns table (id uuid, name text, slug text, manga_count bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select g.id, g.name, g.slug, count(mg.manga_id)::bigint as manga_count
  from public.genres g
  left join public.manga_genres mg on mg.genre_id = g.id
  group by g.id, g.name, g.slug
  order by manga_count desc, g.name asc;
$$;

revoke all on function public.get_genre_counts() from public;
grant execute on function public.get_genre_counts() to anon, authenticated, service_role;

create or replace function public.create_chapter_with_pages(
  p_manga_id uuid,
  p_chapter_number numeric,
  p_title text,
  p_slug text,
  p_pages jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chapter_id uuid;
  v_page_count integer;
begin
  if not (public.is_admin() or auth.role() = 'service_role') then
    raise exception 'Akses admin diperlukan.';
  end if;

  if p_manga_id is null or not exists (select 1 from public.mangas where id = p_manga_id) then
    raise exception 'Manga tidak ditemukan.';
  end if;

  if p_chapter_number is null or p_chapter_number < 0 then
    raise exception 'Nomor chapter tidak valid.';
  end if;

  if p_pages is null or jsonb_typeof(p_pages) <> 'array' then
    raise exception 'Daftar halaman tidak valid.';
  end if;

  v_page_count := jsonb_array_length(p_pages);
  if v_page_count = 0 then
    raise exception 'Unggah minimal satu halaman.';
  end if;

  insert into public.chapters (manga_id, chapter_number, title, slug)
  values (
    p_manga_id,
    p_chapter_number,
    nullif(trim(coalesce(p_title, '')), ''),
    p_slug
  )
  returning id into v_chapter_id;

  insert into public.chapter_pages (chapter_id, page_number, image_path, width, height)
  select
    v_chapter_id,
    item.ordinality::integer,
    item.value ->> 'image_path',
    nullif(item.value ->> 'width', '')::integer,
    nullif(item.value ->> 'height', '')::integer
  from jsonb_array_elements(p_pages) with ordinality as item(value, ordinality);

  return v_chapter_id;
end;
$$;

revoke all on function public.create_chapter_with_pages(uuid, numeric, text, text, jsonb)
  from public, anon;
grant execute on function public.create_chapter_with_pages(uuid, numeric, text, text, jsonb)
  to authenticated, service_role;

create or replace function public.reorder_chapter_pages(
  p_chapter_id uuid,
  p_page_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
  v_input integer;
  i integer;
begin
  if not (public.is_admin() or auth.role() = 'service_role') then
    raise exception 'Akses admin diperlukan.';
  end if;

  select count(*) into v_total from public.chapter_pages where chapter_id = p_chapter_id;
  v_input := coalesce(array_length(p_page_ids, 1), 0);

  if v_total = 0 or v_total <> v_input then
    raise exception 'Daftar halaman tidak lengkap.';
  end if;

  if exists (
    select 1
    from unnest(p_page_ids) as input(id)
    where not exists (
      select 1 from public.chapter_pages p
      where p.id = input.id and p.chapter_id = p_chapter_id
    )
  ) then
    raise exception 'Ada halaman yang bukan milik chapter ini.';
  end if;

  update public.chapter_pages
  set page_number = page_number + 100000
  where chapter_id = p_chapter_id;

  for i in 1..v_input loop
    update public.chapter_pages
    set page_number = i
    where id = p_page_ids[i] and chapter_id = p_chapter_id;
  end loop;
end;
$$;

revoke all on function public.reorder_chapter_pages(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_chapter_pages(uuid, uuid[])
  to authenticated, service_role;

create or replace function public.record_reading_progress(
  p_manga_id uuid,
  p_chapter_id uuid,
  p_page integer,
  p_percentage numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_total integer;
  v_page integer;
  v_percentage numeric;
begin
  if v_user is null then
    raise exception 'Silakan masuk terlebih dahulu.';
  end if;

  if not exists (
    select 1 from public.chapters
    where id = p_chapter_id and manga_id = p_manga_id
  ) then
    raise exception 'Chapter tidak berasal dari manga ini.';
  end if;

  select count(*) into v_total from public.chapter_pages where chapter_id = p_chapter_id;
  v_page := greatest(coalesce(p_page, 1), 1);
  if v_total > 0 then
    v_page := least(v_page, v_total);
  end if;

  v_percentage := least(greatest(coalesce(p_percentage, 0), 0), 100);

  insert into public.reading_progress (
    user_id, manga_id, chapter_id, page_number, progress_percentage, updated_at
  )
  values (v_user, p_manga_id, p_chapter_id, v_page, v_percentage, now())
  on conflict (user_id, manga_id) do update
  set chapter_id = excluded.chapter_id,
      page_number = excluded.page_number,
      progress_percentage = excluded.progress_percentage,
      updated_at = now();

  insert into public.reading_history (user_id, manga_id, chapter_id, last_read_at)
  values (v_user, p_manga_id, p_chapter_id, now())
  on conflict (user_id, manga_id) do update
  set chapter_id = excluded.chapter_id,
      last_read_at = now();

  insert into public.bookmarks (user_id, manga_id, status)
  values (
    v_user,
    p_manga_id,
    case when v_percentage >= 99.5
      then 'completed'::public.library_status
      else 'reading'::public.library_status
    end
  )
  on conflict (user_id, manga_id) do update
  set status = case
    when v_percentage >= 99.5 then 'completed'::public.library_status
    else 'reading'::public.library_status
  end;
end;
$$;

revoke all on function public.record_reading_progress(uuid, uuid, integer, numeric) from public, anon;
grant execute on function public.record_reading_progress(uuid, uuid, integer, numeric)
  to authenticated, service_role;

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not (public.is_admin() or auth.role() = 'service_role') then
    raise exception 'Akses admin diperlukan.';
  end if;

  select jsonb_build_object(
    'totalMangas', (select count(*) from public.mangas),
    'totalChapters', (select count(*) from public.chapters),
    'totalUsers', (select count(*) from public.profiles),
    'totalReaders', (select count(distinct viewer_key) from public.manga_views),
    'totalComments', (select count(*) from public.comments),
    'openReports', (select count(*) from public.reports where status = 'open')
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_dashboard_stats() from public, anon;
grant execute on function public.admin_dashboard_stats() to authenticated, service_role;
