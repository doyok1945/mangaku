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
