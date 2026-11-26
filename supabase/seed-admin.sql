-- Promote an existing authenticated account to admin.
-- 1. Register the account in the app and confirm the email.
-- 2. Replace the email below.
-- 3. Run this entire block in the Supabase SQL editor.
--
-- This does not create a password and does not expose a secret key.

do $$
declare
  v_email text := 'admin@example.com';
  v_user_id uuid;
begin
  select id into v_user_id
  from auth.users
  where lower(email) = lower(v_email);

  if v_user_id is null then
    raise exception 'Tidak ada akun dengan email %. Daftarkan akun lebih dahulu.', v_email;
  end if;

  perform set_config('app.allow_role_change', 'on', true);

  update public.profiles
  set role = 'admin'::public.user_role
  where id = v_user_id;

  perform set_config('app.allow_role_change', 'off', true);
end
$$;
