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
