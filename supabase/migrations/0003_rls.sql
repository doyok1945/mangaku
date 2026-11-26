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
