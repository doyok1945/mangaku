-- MANGAKU complete schema, security policies, storage, and seed data.
-- Generated from supabase/archive-legacy.sql and supabase/migrations/*.sql.
--
-- How to use:
-- 1. Open Supabase Dashboard > SQL Editor.
-- 2. Paste this entire file.
-- 3. Run once. The script is wrapped in a transaction.
--
-- Existing legacy tables are moved to the private schema `legacy`, NOT deleted.
-- Old rows remain available for inspection while the app uses a clean public
-- schema. Existing rows are never dropped by this script.

begin;
-- Source: supabase/archive-legacy.sql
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


-- Source: supabase/migrations/0001_schema.sql
-- MANGAKU schema
-- Safe to run once in the Supabase SQL editor. Existing content is never dropped.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('user', 'admin');
  end if;

  if not exists (select 1 from pg_type where typname = 'manga_type') then
    create type public.manga_type as enum ('manga', 'manhwa', 'manhua', 'comic');
  end if;

  if not exists (select 1 from pg_type where typname = 'manga_status') then
    create type public.manga_status as enum ('ongoing', 'completed', 'hiatus', 'cancelled');
  end if;

  if not exists (select 1 from pg_type where typname = 'library_status') then
    create type public.library_status as enum ('reading', 'completed', 'plan_to_read', 'on_hold');
  end if;

  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type public.report_status as enum ('open', 'reviewed', 'dismissed');
  end if;

  if not exists (select 1 from pg_type where typname = 'notification_type') then
    create type public.notification_type as enum ('new_chapter', 'system');
  end if;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  full_name text,
  avatar_url text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  constraint profiles_full_name_length check (full_name is null or char_length(full_name) <= 100)
);

create unique index if not exists profiles_username_lower_idx
  on public.profiles (lower(username));
create index if not exists profiles_role_idx on public.profiles (role);

create table if not exists public.mangas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  alternative_title text,
  slug text not null unique,
  synopsis text,
  cover_url text,
  author text,
  artist text,
  type public.manga_type not null default 'manga',
  status public.manga_status not null default 'ongoing',
  release_year smallint,
  rating numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  views bigint not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mangas_title_length check (char_length(title) between 1 and 200),
  constraint mangas_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint mangas_release_year_range check (release_year is null or release_year between 1900 and 2100),
  constraint mangas_rating_range check (rating between 0 and 5),
  constraint mangas_rating_count_positive check (rating_count >= 0),
  constraint mangas_views_positive check (views >= 0)
);

create index if not exists mangas_title_trgm_idx on public.mangas using gin (title gin_trgm_ops);
create index if not exists mangas_alt_title_trgm_idx on public.mangas using gin (alternative_title gin_trgm_ops);
create index if not exists mangas_updated_at_idx on public.mangas (updated_at desc);
create index if not exists mangas_views_idx on public.mangas (views desc);
create index if not exists mangas_rating_idx on public.mangas (rating desc, rating_count desc);
create index if not exists mangas_type_status_idx on public.mangas (type, status);
create index if not exists mangas_featured_idx on public.mangas (is_featured) where is_featured;

create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now(),
  constraint genres_name_length check (char_length(name) between 1 and 60),
  constraint genres_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create index if not exists genres_name_lower_idx on public.genres (lower(name));

create table if not exists public.manga_genres (
  id uuid primary key default gen_random_uuid(),
  manga_id uuid not null references public.mangas (id) on delete cascade,
  genre_id uuid not null references public.genres (id) on delete cascade,
  unique (manga_id, genre_id)
);

create index if not exists manga_genres_manga_idx on public.manga_genres (manga_id);
create index if not exists manga_genres_genre_idx on public.manga_genres (genre_id);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  manga_id uuid not null references public.mangas (id) on delete cascade,
  chapter_number numeric(10, 2) not null,
  title text,
  slug text not null unique,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chapters_number_positive check (chapter_number >= 0),
  constraint chapters_title_length check (title is null or char_length(title) <= 200),
  constraint chapters_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  unique (manga_id, chapter_number)
);

create index if not exists chapters_manga_published_idx
  on public.chapters (manga_id, published_at desc);
create index if not exists chapters_published_idx on public.chapters (published_at desc);
create index if not exists chapters_number_idx on public.chapters (manga_id, chapter_number desc);

create table if not exists public.chapter_pages (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  page_number integer not null,
  image_path text not null,
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  constraint chapter_pages_number_positive check (page_number > 0),
  constraint chapter_pages_width_positive check (width is null or width > 0),
  constraint chapter_pages_height_positive check (height is null or height > 0),
  unique (chapter_id, page_number),
  unique (chapter_id, image_path)
);

create index if not exists chapter_pages_chapter_idx on public.chapter_pages (chapter_id, page_number);

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  manga_id uuid not null references public.mangas (id) on delete cascade,
  status public.library_status not null default 'plan_to_read',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, manga_id)
);

create index if not exists bookmarks_user_status_idx on public.bookmarks (user_id, status);
create index if not exists bookmarks_manga_idx on public.bookmarks (manga_id);

create table if not exists public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  manga_id uuid not null references public.mangas (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete set null,
  page_number integer not null default 1,
  progress_percentage numeric(5, 2) not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, manga_id),
  constraint reading_progress_page_positive check (page_number > 0),
  constraint reading_progress_percentage_range check (progress_percentage between 0 and 100)
);

create index if not exists reading_progress_user_idx on public.reading_progress (user_id, updated_at desc);
create index if not exists reading_progress_chapter_idx on public.reading_progress (chapter_id);

create table if not exists public.reading_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  manga_id uuid not null references public.mangas (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete set null,
  last_read_at timestamptz not null default now(),
  unique (user_id, manga_id)
);

create index if not exists reading_history_user_idx on public.reading_history (user_id, last_read_at desc);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  manga_id uuid not null references public.mangas (id) on delete cascade,
  rating smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, manga_id),
  constraint ratings_value_range check (rating between 1 and 5)
);

create index if not exists ratings_manga_idx on public.ratings (manga_id);
create index if not exists ratings_user_idx on public.ratings (user_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  manga_id uuid not null references public.mangas (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete set null,
  content text not null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint comments_content_length check (char_length(content) between 1 and 2000)
);

create index if not exists comments_manga_created_idx on public.comments (manga_id, created_at desc);
create index if not exists comments_chapter_idx on public.comments (chapter_id);
create index if not exists comments_user_idx on public.comments (user_id, created_at desc);
create index if not exists comments_hidden_idx on public.comments (is_hidden);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  manga_id uuid references public.mangas (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete cascade,
  type public.notification_type not null default 'system',
  title text not null,
  body text,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint notifications_title_length check (char_length(title) between 1 and 160),
  constraint notifications_body_length check (body is null or char_length(body) <= 500),
  unique (user_id, chapter_id, type)
);

create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where not is_read;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  manga_id uuid references public.mangas (id) on delete set null,
  comment_id uuid references public.comments (id) on delete set null,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  constraint reports_reason_length check (char_length(reason) between 3 and 500),
  constraint reports_details_length check (details is null or char_length(details) <= 2000),
  constraint reports_target_present check (manga_id is not null or comment_id is not null),
  unique (reporter_id, comment_id)
);

create index if not exists reports_status_created_idx on public.reports (status, created_at desc);
create index if not exists reports_reporter_idx on public.reports (reporter_id);

create table if not exists public.manga_views (
  id bigint generated always as identity primary key,
  manga_id uuid not null references public.mangas (id) on delete cascade,
  viewer_key uuid not null,
  viewed_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique (manga_id, viewer_key, viewed_on)
);

create index if not exists manga_views_manga_idx on public.manga_views (manga_id, viewed_on desc);

comment on table public.profiles is 'Public reader profile linked one-to-one with auth.users.';
comment on table public.mangas is 'Published comic titles. Images live in Supabase Storage.';
comment on table public.chapter_pages is 'Ordered page metadata. image_path points into the manga-pages bucket.';
comment on table public.bookmarks is 'Reader library entries. The row existing means saved, status tracks the shelf.';
comment on table public.manga_views is 'Deduplicated daily view records used for real reader counts.';


-- Source: supabase/migrations/0002_functions.sql
-- MANGAKU functions, triggers, and guarded role management.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'::public.user_role
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

create or replace function public.create_profile_for_auth_user(
  p_user_id uuid,
  p_email text,
  p_meta jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_base text;
  v_candidate text;
  v_full_name text;
begin
  if exists (select 1 from public.profiles where id = p_user_id) then
    return;
  end if;

  v_base := lower(
    regexp_replace(
      coalesce(
        nullif(p_meta ->> 'username', ''),
        split_part(coalesce(p_email, ''), '@', 1),
        'pembaca'
      ),
      '[^a-zA-Z0-9_]',
      '',
      'g'
    )
  );

  v_base := left(v_base, 24);
  if char_length(v_base) < 3 then
    v_base := 'pembaca';
  end if;

  v_candidate := v_base;
  for _ in 1..30 loop
    exit when not exists (
      select 1 from public.profiles where lower(username) = lower(v_candidate)
    );
    v_candidate := left(v_base, 19) || '_' || substr(md5(random()::text), 1, 4);
  end loop;

  v_full_name := nullif(left(coalesce(p_meta ->> 'full_name', ''), 100), '');

  insert into public.profiles (id, username, full_name)
  values (p_user_id, v_candidate, v_full_name)
  on conflict (id) do nothing;
end;
$$;

revoke all on function public.create_profile_for_auth_user(uuid, text, jsonb) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.create_profile_for_auth_user(
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data, '{}'::jsonb)
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.sync_missing_profiles()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
  v_user record;
begin
  for v_user in
    select u.id, u.email, u.raw_user_meta_data
    from auth.users u
    left join public.profiles p on p.id = u.id
    where p.id is null
  loop
    perform public.create_profile_for_auth_user(
      v_user.id,
      v_user.email,
      coalesce(v_user.raw_user_meta_data, '{}'::jsonb)
    );
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke all on function public.sync_missing_profiles() from public, anon, authenticated;

select public.sync_missing_profiles();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and coalesce(current_setting('app.allow_role_change', true), 'off') <> 'on' then
    raise exception 'Role hanya dapat diubah melalui dashboard admin.';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_profile_role() from public, anon, authenticated;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update of role on public.profiles
  for each row execute function public.protect_profile_role();

create or replace function public.admin_set_user_role(
  p_user_id uuid,
  p_role public.user_role
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_admin() or auth.role() = 'service_role') then
    raise exception 'Akses admin diperlukan.';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Admin tidak dapat mengubah role akunnya sendiri.';
  end if;

  perform set_config('app.allow_role_change', 'on', true);

  update public.profiles
  set role = p_role
  where id = p_user_id;

  if not found then
    raise exception 'Profil pengguna tidak ditemukan.';
  end if;

  perform set_config('app.allow_role_change', 'off', true);
end;
$$;

revoke all on function public.admin_set_user_role(uuid, public.user_role) from public, anon;
grant execute on function public.admin_set_user_role(uuid, public.user_role) to authenticated, service_role;

create or replace function public.recalculate_manga_rating(p_manga_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_average numeric(3, 2);
  v_count integer;
begin
  select coalesce(round(avg(rating)::numeric, 2), 0), count(*)
  into v_average, v_count
  from public.ratings
  where manga_id = p_manga_id;

  update public.mangas
  set rating = v_average,
      rating_count = v_count
  where id = p_manga_id;
end;
$$;

revoke all on function public.recalculate_manga_rating(uuid) from public, anon, authenticated;

create or replace function public.sync_manga_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalculate_manga_rating(old.manga_id);
    return old;
  end if;

  if tg_op = 'UPDATE' and old.manga_id is distinct from new.manga_id then
    perform public.recalculate_manga_rating(old.manga_id);
  end if;

  perform public.recalculate_manga_rating(new.manga_id);
  return new;
end;
$$;

revoke all on function public.sync_manga_rating() from public, anon, authenticated;

drop trigger if exists ratings_sync_manga on public.ratings;
create trigger ratings_sync_manga
  after insert or update or delete on public.ratings
  for each row execute function public.sync_manga_rating();

create or replace function public.validate_chapter_scope()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.chapter_id is not null and not exists (
    select 1
    from public.chapters c
    where c.id = new.chapter_id
      and c.manga_id = new.manga_id
  ) then
    raise exception 'Chapter tidak berasal dari manga yang dipilih.';
  end if;
  return new;
end;
$$;

drop trigger if exists comments_validate_scope on public.comments;
create trigger comments_validate_scope
  before insert or update of chapter_id, manga_id on public.comments
  for each row execute function public.validate_chapter_scope();

drop trigger if exists progress_validate_scope on public.reading_progress;
create trigger progress_validate_scope
  before insert or update of chapter_id, manga_id on public.reading_progress
  for each row execute function public.validate_chapter_scope();

drop trigger if exists history_validate_scope on public.reading_history;
create trigger history_validate_scope
  before insert or update of chapter_id, manga_id on public.reading_history
  for each row execute function public.validate_chapter_scope();

create or replace function public.notify_new_chapter()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_manga_title text;
  v_number text;
begin
  select title into v_manga_title from public.mangas where id = new.manga_id;
  v_number := regexp_replace(new.chapter_number::text, '\.?0+$', '');

  insert into public.notifications (user_id, manga_id, chapter_id, type, title, body)
  select
    b.user_id,
    new.manga_id,
    new.id,
    'new_chapter'::public.notification_type,
    'Chapter baru: ' || coalesce(v_manga_title, 'Manga'),
    'Chapter ' || v_number || ' sudah bisa dibaca.'
  from public.bookmarks b
  where b.manga_id = new.manga_id
  on conflict (user_id, chapter_id, type) do nothing;

  return new;
end;
$$;

revoke all on function public.notify_new_chapter() from public, anon, authenticated;

drop trigger if exists chapters_notify_readers on public.chapters;
create trigger chapters_notify_readers
  after insert on public.chapters
  for each row execute function public.notify_new_chapter();

create or replace function public.record_manga_view(
  p_manga_id uuid,
  p_viewer_key uuid
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted integer := 0;
  v_views bigint;
begin
  if p_manga_id is null or p_viewer_key is null then
    raise exception 'Manga dan viewer wajib diisi.';
  end if;

  if not exists (select 1 from public.mangas where id = p_manga_id) then
    raise exception 'Manga tidak ditemukan.';
  end if;

  insert into public.manga_views (manga_id, viewer_key)
  values (p_manga_id, p_viewer_key)
  on conflict (manga_id, viewer_key, viewed_on) do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted > 0 then
    update public.mangas
    set views = views + 1
    where id = p_manga_id;
  end if;

  select views into v_views from public.mangas where id = p_manga_id;
  return coalesce(v_views, 0);
end;
$$;

revoke all on function public.record_manga_view(uuid, uuid) from public;
grant execute on function public.record_manga_view(uuid, uuid) to anon, authenticated, service_role;

create or replace function public.get_similar_mangas(
  p_manga_id uuid,
  p_limit integer default 6
)
returns setof public.mangas
language sql
stable
security invoker
set search_path = public
as $$
  with target_genres as (
    select genre_id
    from public.manga_genres
    where manga_id = p_manga_id
  ),
  scores as (
    select mg.manga_id, count(*) as shared_genres
    from public.manga_genres mg
    where mg.genre_id in (select genre_id from target_genres)
      and mg.manga_id <> p_manga_id
    group by mg.manga_id
  )
  select m.*
  from public.mangas m
  join scores s on s.manga_id = m.id
  order by s.shared_genres desc, m.rating desc, m.views desc
  limit least(greatest(coalesce(p_limit, 6), 1), 12);
$$;

revoke all on function public.get_similar_mangas(uuid, integer) from public;
grant execute on function public.get_similar_mangas(uuid, integer) to anon, authenticated, service_role;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists mangas_set_updated_at on public.mangas;
create trigger mangas_set_updated_at
  before update on public.mangas
  for each row execute function public.set_updated_at();

drop trigger if exists chapters_set_updated_at on public.chapters;
create trigger chapters_set_updated_at
  before update on public.chapters
  for each row execute function public.set_updated_at();

drop trigger if exists bookmarks_set_updated_at on public.bookmarks;
create trigger bookmarks_set_updated_at
  before update on public.bookmarks
  for each row execute function public.set_updated_at();

drop trigger if exists progress_set_updated_at on public.reading_progress;
create trigger progress_set_updated_at
  before update on public.reading_progress
  for each row execute function public.set_updated_at();

drop trigger if exists comments_set_updated_at on public.comments;
create trigger comments_set_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

drop trigger if exists ratings_set_updated_at on public.ratings;
create trigger ratings_set_updated_at
  before update on public.ratings
  for each row execute function public.set_updated_at();


-- Source: supabase/migrations/0003_rls.sql
-- MANGAKU row level security and column privileges.

alter table public.profiles enable row level security;
alter table public.mangas enable row level security;
alter table public.genres enable row level security;
alter table public.manga_genres enable row level security;
alter table public.chapters enable row level security;
alter table public.chapter_pages enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reading_progress enable row level security;
alter table public.reading_history enable row level security;
alter table public.ratings enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.manga_views enable row level security;

revoke all on public.profiles, public.mangas, public.genres, public.manga_genres,
  public.chapters, public.chapter_pages, public.bookmarks, public.reading_progress,
  public.reading_history, public.ratings, public.comments, public.notifications,
  public.reports, public.manga_views
from anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.mangas, public.genres, public.manga_genres,
  public.chapters, public.chapter_pages to anon, authenticated;
grant select on public.comments to anon, authenticated;

grant update (username, full_name, avatar_url, updated_at)
  on public.profiles to authenticated;

grant insert, update, delete on public.mangas, public.genres, public.manga_genres,
  public.chapters, public.chapter_pages to authenticated;

grant select, insert, delete on public.bookmarks to authenticated;
grant update (status) on public.bookmarks to authenticated;

grant select, insert, delete on public.reading_progress to authenticated;
grant update (chapter_id, page_number, progress_percentage, updated_at)
  on public.reading_progress to authenticated;

grant select, insert, delete on public.reading_history to authenticated;
grant update (chapter_id, last_read_at) on public.reading_history to authenticated;

grant select, insert, delete on public.ratings to authenticated;
grant update (rating) on public.ratings to authenticated;

grant insert, delete on public.comments to authenticated;
grant update (content) on public.comments to authenticated;

grant select, delete on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

grant select, insert on public.reports to authenticated;

-- Profiles

drop policy if exists "Profiles are readable" on public.profiles;
create policy "Profiles are readable"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Catalog

drop policy if exists "Mangas are readable" on public.mangas;
create policy "Mangas are readable"
  on public.mangas for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins insert mangas" on public.mangas;
create policy "Admins insert mangas"
  on public.mangas for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins update mangas" on public.mangas;
create policy "Admins update mangas"
  on public.mangas for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete mangas" on public.mangas;
create policy "Admins delete mangas"
  on public.mangas for delete
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Genres are readable" on public.genres;
create policy "Genres are readable"
  on public.genres for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins insert genres" on public.genres;
create policy "Admins insert genres"
  on public.genres for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins update genres" on public.genres;
create policy "Admins update genres"
  on public.genres for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete genres" on public.genres;
create policy "Admins delete genres"
  on public.genres for delete
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Manga genres are readable" on public.manga_genres;
create policy "Manga genres are readable"
  on public.manga_genres for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins insert manga genres" on public.manga_genres;
create policy "Admins insert manga genres"
  on public.manga_genres for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins update manga genres" on public.manga_genres;
create policy "Admins update manga genres"
  on public.manga_genres for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete manga genres" on public.manga_genres;
create policy "Admins delete manga genres"
  on public.manga_genres for delete
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Chapters are readable" on public.chapters;
create policy "Chapters are readable"
  on public.chapters for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins insert chapters" on public.chapters;
create policy "Admins insert chapters"
  on public.chapters for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins update chapters" on public.chapters;
create policy "Admins update chapters"
  on public.chapters for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete chapters" on public.chapters;
create policy "Admins delete chapters"
  on public.chapters for delete
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Chapter pages are readable" on public.chapter_pages;
create policy "Chapter pages are readable"
  on public.chapter_pages for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins insert chapter pages" on public.chapter_pages;
create policy "Admins insert chapter pages"
  on public.chapter_pages for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins update chapter pages" on public.chapter_pages;
create policy "Admins update chapter pages"
  on public.chapter_pages for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete chapter pages" on public.chapter_pages;
create policy "Admins delete chapter pages"
  on public.chapter_pages for delete
  to authenticated
  using ((select public.is_admin()));

-- Reader library

drop policy if exists "Users read their own bookmarks" on public.bookmarks;
create policy "Users read their own bookmarks"
  on public.bookmarks for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert their own bookmarks" on public.bookmarks;
create policy "Users insert their own bookmarks"
  on public.bookmarks for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own bookmarks" on public.bookmarks;
create policy "Users update their own bookmarks"
  on public.bookmarks for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own bookmarks" on public.bookmarks;
create policy "Users delete their own bookmarks"
  on public.bookmarks for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users read their own progress" on public.reading_progress;
create policy "Users read their own progress"
  on public.reading_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert their own progress" on public.reading_progress;
create policy "Users insert their own progress"
  on public.reading_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own progress" on public.reading_progress;
create policy "Users update their own progress"
  on public.reading_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own progress" on public.reading_progress;
create policy "Users delete their own progress"
  on public.reading_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users read their own history" on public.reading_history;
create policy "Users read their own history"
  on public.reading_history for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert their own history" on public.reading_history;
create policy "Users insert their own history"
  on public.reading_history for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own history" on public.reading_history;
create policy "Users update their own history"
  on public.reading_history for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own history" on public.reading_history;
create policy "Users delete their own history"
  on public.reading_history for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users read their own rating" on public.ratings;
create policy "Users read their own rating"
  on public.ratings for select
  to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

drop policy if exists "Users insert their own rating" on public.ratings;
create policy "Users insert their own rating"
  on public.ratings for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own rating" on public.ratings;
create policy "Users update their own rating"
  on public.ratings for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own rating" on public.ratings;
create policy "Users delete their own rating"
  on public.ratings for delete
  to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

-- Community

drop policy if exists "Visible comments are readable" on public.comments;
create policy "Visible comments are readable"
  on public.comments for select
  to anon, authenticated
  using (not is_hidden or (select public.is_admin()));

drop policy if exists "Users insert their own comments" on public.comments;
create policy "Users insert their own comments"
  on public.comments for insert
  to authenticated
  with check ((select auth.uid()) = user_id and not is_hidden);

drop policy if exists "Users update their own comments" on public.comments;
create policy "Users update their own comments"
  on public.comments for update
  to authenticated
  using ((select auth.uid()) = user_id and not is_hidden)
  with check ((select auth.uid()) = user_id and not is_hidden);

drop policy if exists "Admins moderate comments" on public.comments;
create policy "Admins moderate comments"
  on public.comments for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Users delete their own comments" on public.comments;
create policy "Users delete their own comments"
  on public.comments for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Admins delete comments" on public.comments;
create policy "Admins delete comments"
  on public.comments for delete
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Users read their notifications" on public.notifications;
create policy "Users read their notifications"
  on public.notifications for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users update their notifications" on public.notifications;
create policy "Users update their notifications"
  on public.notifications for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their notifications" on public.notifications;
create policy "Users delete their notifications"
  on public.notifications for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users create reports" on public.reports;
create policy "Users create reports"
  on public.reports for insert
  to authenticated
  with check ((select auth.uid()) = reporter_id);

drop policy if exists "Admins read reports" on public.reports;
create policy "Admins read reports"
  on public.reports for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins update reports" on public.reports;
create policy "Admins update reports"
  on public.reports for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- View records are only reachable through the security definer function.
drop policy if exists "No direct view access" on public.manga_views;

grant all on public.profiles, public.mangas, public.genres, public.manga_genres,
  public.chapters, public.chapter_pages, public.bookmarks, public.reading_progress,
  public.reading_history, public.ratings, public.comments, public.notifications,
  public.reports, public.manga_views
to service_role;

grant usage, select on all sequences in schema public to service_role;


-- Source: supabase/migrations/0004_storage.sql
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


-- Source: supabase/migrations/0005_seed_genres.sql
-- Taxonomy only. No fictional manga, chapters, or users are seeded.

insert into public.genres (name, slug)
values
  ('Action', 'action'),
  ('Adventure', 'adventure'),
  ('Comedy', 'comedy'),
  ('Drama', 'drama'),
  ('Fantasy', 'fantasy'),
  ('Historical', 'historical'),
  ('Horror', 'horror'),
  ('Isekai', 'isekai'),
  ('Josei', 'josei'),
  ('Martial Arts', 'martial-arts'),
  ('Mecha', 'mecha'),
  ('Mystery', 'mystery'),
  ('Psychological', 'psychological'),
  ('Romance', 'romance'),
  ('School Life', 'school-life'),
  ('Sci-Fi', 'sci-fi'),
  ('Seinen', 'seinen'),
  ('Shoujo', 'shoujo'),
  ('Shounen', 'shounen'),
  ('Slice of Life', 'slice-of-life'),
  ('Sports', 'sports'),
  ('Supernatural', 'supernatural'),
  ('Thriller', 'thriller')
on conflict (slug) do nothing;


-- Source: supabase/migrations/0006_workflows.sql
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


commit;