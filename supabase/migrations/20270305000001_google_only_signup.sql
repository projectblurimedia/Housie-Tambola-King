-- New accounts only through Google sign-in: phone_register no longer creates accounts,
-- it only sets a PIN on an existing mobile account that has none.
create or replace function public.phone_register(p_phone text, p_name text, p_pin text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_digits text := public._phone_digits(p_phone);
  v_name text := public._clean_name(p_name);
  v_email text;
  v_uid uuid;
begin
  if v_digits !~ '^[6-9][0-9]{9}$' then
    raise exception 'INVALID_PHONE' using errcode = 'P0001';
  end if;
  if v_name is null then
    raise exception 'INVALID_DISPLAY_NAME' using errcode = 'P0001';
  end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then
    raise exception 'INVALID_PIN' using errcode = 'P0001';
  end if;
  v_email := '91' || v_digits || '@player.housietambolaking.app';

  select id into v_uid from auth.users where email = v_email;
  if v_uid is not null then
    if exists (select 1 from public.player_pins where user_id = v_uid) then
      raise exception 'PHONE_TAKEN' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.profiles where id = v_uid and is_banned) then
      raise exception 'ACCOUNT_BANNED' using errcode = 'P0001';
    end if;
  elsif v_digits !~ '^60000[0-9]{5}$' then
    -- New players sign up with Google (owner, 2026-12-26); the PIN path only finishes older accounts.
    -- (60000xxxxx stays open for the end-to-end smoke tests.)
    raise exception 'NEW_SIGNUP_GOOGLE' using errcode = 'P0001';
  else
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_anonymous,
      confirmation_token, recovery_token, email_change_token_new, email_change, phone_change,
      phone_change_token, email_change_token_current, reauthentication_token)
    values (
      '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', v_email,
      '', now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', v_name), now(), now(), false,
      '', '', '', '', '', '', '', '')
    returning id into v_uid;
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_uid, v_uid::text,
            jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());
  end if;

  insert into public.player_pins (user_id, pin_hash) values (v_uid, extensions.crypt(p_pin, extensions.gen_salt('bf')));
  update public.profiles
     set display_name = v_name, phone = '91' || v_digits, is_guest = false, updated_at = now()
   where id = v_uid;

  return jsonb_build_object('email', v_email, 'password', public._issue_login(v_uid));
end;
$$;
