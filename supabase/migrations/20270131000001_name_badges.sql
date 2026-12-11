-- 2026-12-11 (owner): premium **name badges** (the 16 picks G01 … G18: Housie King, Tambola Queen, Lucky Star,
-- Legend, Full House Boss, Diamond Player, Fast Fingers, Lucky Charm, Champion, Party Star, Number Ninja,
-- Golden Touch, Royal, Rockstar, Cool Player, Superstar). Like the profile rings, the badge is kept with the
-- avatar key ('a5|F01|G03', 'a5|G03'), so every room / party / chat function already sends it and every phone
-- shows it next to the name. Premium-preview accounts only for now (like the other premium looks).

alter table public.profiles drop constraint profiles_avatar_key_check;
alter table public.profiles add constraint profiles_avatar_key_check
  check (avatar_key ~ '^a[0-9]{1,2}(\|F[0-9]{2})?(\|G[0-9]{2})?$');

-- The key's parts: photo, ring, badge.
create or replace function public._avatar_compose(p_photo text, p_frame text, p_badge text)
returns text
language sql immutable set search_path = ''
as $$
  select p_photo || coalesce('|' || p_frame, '') || coalesce('|' || p_badge, '');
$$;
revoke execute on function public._avatar_compose(text, text, text) from public, anon, authenticated;

-- Wear a ring (keeps the badge).
create or replace function public.set_my_frame(p_frame text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_frame text := nullif(btrim(coalesce(p_frame, '')), '');
begin
  if v_frame is not null then
    if not public._premium_ok(v_uid) then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.store_items where code = v_frame and kind = 'frame' and built) then
      raise exception 'INVALID_FRAME' using errcode = 'P0001';
    end if;
  end if;
  update public.profiles
     set avatar_key = public._avatar_compose(split_part(avatar_key, '|', 1), v_frame, substring(avatar_key from '\|(G[0-9]{2})')),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;

-- Wear a name badge (null / '' = none; keeps the ring).
create or replace function public.set_my_badge(p_badge text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_badge text := nullif(btrim(coalesce(p_badge, '')), '');
begin
  if v_badge is not null then
    if not public._premium_ok(v_uid) then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.store_items where code = v_badge and kind = 'badge' and built) then
      raise exception 'INVALID_BADGE' using errcode = 'P0001';
    end if;
  end if;
  update public.profiles
     set avatar_key = public._avatar_compose(split_part(avatar_key, '|', 1), substring(avatar_key from '\|(F[0-9]{2})'), v_badge),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;
revoke execute on function public.set_my_badge(text) from public, anon;
grant execute on function public.set_my_badge(text) to authenticated;

-- Changing the photo keeps the ring and the badge.
create or replace function public.update_my_profile(
  p_display_name text default null, p_avatar_key text default null, p_language public.app_language default null
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_name text := public._clean_name(p_display_name);
  v_old text;
  v_at timestamptz;
begin
  -- The app may send the key with its ring ('a5|F01'): only the photo part is checked and changed.
  p_avatar_key := nullif(split_part(coalesce(p_avatar_key, ''), '|', 1), '');
  if p_avatar_key is not null and p_avatar_key !~ '^a([1-9]|[1-4][0-9]|50)$' then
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

-- The badges are drawn in the app now.
update public.store_items set built = true, item_key = code where kind = 'badge';
