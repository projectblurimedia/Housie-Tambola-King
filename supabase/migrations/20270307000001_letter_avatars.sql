-- Letter avatars (owner, 2026-12-27): a player shows the first letter of their name instead of a random emoji.
-- The avatar part of profiles.avatar_key may now be 'L' + one character (the letter is kept in the key so every
-- existing RPC already sends it). Clients ask for it with 'a0'; a trigger turns 'a0' / 'L…' into 'L' + the first
-- letter of the display name, also after a name change. Everyone switches to the letter now (they can still
-- pick an emoji in Edit profile); rings, badges and card backs after '|' are kept.

alter table public.profiles drop constraint if exists profiles_avatar_key_check;
alter table public.profiles add constraint profiles_avatar_key_check
  check (avatar_key ~ '^(a[0-9]{1,2}|L[^|])(\|F[0-9]{2})?(\|G[0-9]{2})?(\|B(K[0-9]{2}|PK[0-9]{2}))?$');

create or replace function public._letter_avatar(p_name text)
returns text language sql immutable set search_path = '' as $$
  select 'L' || coalesce(nullif(replace(upper(left(btrim(coalesce(p_name, '')), 1)), '|', ''), ''), '?');
$$;
revoke execute on function public._letter_avatar(text) from public, anon, authenticated;

create or replace function public._profiles_letter_avatar()
returns trigger language plpgsql set search_path = '' as $$
begin
  if split_part(new.avatar_key, '|', 1) = 'a0' or new.avatar_key ~ '^L' then
    new.avatar_key := public._letter_avatar(new.display_name) || coalesce(substring(new.avatar_key from '(\|.*)$'), '');
  end if;
  return new;
end;
$$;
revoke execute on function public._profiles_letter_avatar() from public, anon, authenticated;

drop trigger if exists profiles_letter_avatar on public.profiles;
create trigger profiles_letter_avatar before insert or update of avatar_key, display_name on public.profiles
  for each row execute function public._profiles_letter_avatar();

-- update_my_profile: 'a0' (or a letter key sent back by the app) = the letter avatar
create or replace function public.update_my_profile(p_display_name text default null, p_avatar_key text default null, p_language public.app_language default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  v_name text := public._clean_name(p_display_name);
  v_old text;
  v_at timestamptz;
begin
  -- The app may send the key with its ring ('a5|F01'): only the photo part is checked and changed.
  p_avatar_key := nullif(split_part(coalesce(p_avatar_key, ''), '|', 1), '');
  if p_avatar_key ~ '^L' then p_avatar_key := 'a0'; end if;
  if p_avatar_key is not null and p_avatar_key !~ '^a([0-9]|[1-4][0-9]|50)$' then
    raise exception 'INVALID_AVATAR' using errcode = 'P0001';
  end if;
  select display_name, name_changed_at into v_old, v_at from public.profiles where id = v_uid for update;
  if v_name is not null and v_name is distinct from v_old then
    if v_at is not null and v_at > now() - interval '24 hours' then
      raise exception 'NAME_CHANGE_TOO_SOON' using errcode = 'P0001';
    end if;
  else
    v_name := null;
  end if;
  update public.profiles
     set display_name = coalesce(v_name, display_name),
         name_changed_at = case when v_name is not null then now() else name_changed_at end,
         avatar_key = case when p_avatar_key is null then avatar_key
                           else p_avatar_key || coalesce(substring(avatar_key from '(\|.*)$'), '') end,
         language = coalesce(p_language, language),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;
grant execute on function public.update_my_profile(text, text, public.app_language) to authenticated;

-- new players start with their letter
create or replace function public._on_auth_user_created()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_lang public.app_language := 'en';
  v_name text;
  v_google boolean := coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google';
begin
  if (new.raw_user_meta_data ->> 'language') = 'te' then
    v_lang := 'te';
  end if;
  begin
    v_name := public._clean_name(coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'));
  exception when others then
    v_name := null;
  end;

  insert into public.profiles (id, display_name, phone, is_guest, language, avatar_key)
  values (
    new.id,
    coalesce(v_name, 'Player' || lpad((floor(random() * 10000))::int::text, 4, '0')),
    nullif(new.phone, ''),
    not v_google and (coalesce(new.is_anonymous, false) or nullif(new.phone, '') is null),
    v_lang,
    'a0'
  );
  return new;
end;
$$;

-- everyone switches to their letter now
update public.profiles set avatar_key = 'a0' || coalesce(substring(avatar_key from '(\|.*)$'), '');
