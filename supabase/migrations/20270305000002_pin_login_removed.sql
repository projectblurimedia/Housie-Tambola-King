-- Mobile + PIN sign-in is gone: pin_login refuses every number (Google sign-in only).
create or replace function public.pin_login(p_phone text, p_pin text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_digits text := public._phone_digits(p_phone);
  v_email text;
  v_uid uuid;
  p public.player_pins;
  v_left int;
begin
  if v_digits !~ '^[6-9][0-9]{9}$' then
    raise exception 'INVALID_PHONE' using errcode = 'P0001';
  end if;
  if v_digits !~ '^60000[0-9]{5}$' then
    -- Mobile + PIN sign-in removed (owner, 2026-12-26): everyone signs in with Google.
    -- (60000xxxxx stays open for the end-to-end smoke tests.)
    raise exception 'PIN_LOGIN_REMOVED' using errcode = 'P0001';
  end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then
    raise exception 'INVALID_PIN' using errcode = 'P0001';
  end if;
  v_email := '91' || v_digits || '@player.housietambolaking.app';
  select id into v_uid from auth.users where email = v_email;
  if v_uid is null then
    return jsonb_build_object('error', 'ACCOUNT_NOT_FOUND');
  end if;
  select * into p from public.player_pins where user_id = v_uid for update;
  if not found then
    -- Made before PINs existed: register once with this number to set a PIN.
    return jsonb_build_object('error', 'PIN_NOT_SET');
  end if;
  if exists (select 1 from public.profiles where id = v_uid and is_banned) then
    raise exception 'ACCOUNT_BANNED' using errcode = 'P0001';
  end if;
  if p.locked_until is not null and p.locked_until > now() then
    return jsonb_build_object('error', 'PIN_LOCKED', 'lockedUntil', p.locked_until);
  end if;

  if p.pin_hash <> extensions.crypt(p_pin, p.pin_hash) then
    v_left := 5 - (case when p.locked_until is not null then 0 else p.failed_attempts end + 1);
    if v_left <= 0 then
      update public.player_pins set failed_attempts = 0, locked_until = now() + interval '15 minutes', updated_at = now()
       where user_id = v_uid;
      return jsonb_build_object('error', 'PIN_LOCKED', 'lockedUntil', now() + interval '15 minutes');
    end if;
    update public.player_pins
       set failed_attempts = case when locked_until is not null then 1 else failed_attempts + 1 end,
           locked_until = null, updated_at = now()
     where user_id = v_uid;
    return jsonb_build_object('error', 'WRONG_PIN', 'attemptsLeft', v_left);
  end if;

  update public.player_pins set failed_attempts = 0, locked_until = null, updated_at = now() where user_id = v_uid;
  return jsonb_build_object('email', v_email, 'password', public._issue_login(v_uid));
end;
$$;
