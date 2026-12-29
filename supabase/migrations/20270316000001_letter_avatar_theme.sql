-- Letter avatars in their owner's own app theme (owner, 2026-12-29): the player's app theme rides inside
-- avatar_key as a '|T<theme>' segment straight after the letter, e.g. 'LM|Tpk_uhearts|F54|G81'. Every phone
-- then draws that letter disc in that player's theme colours. The trigger keeps the segment in step with
-- profiles.app_theme, so the functions that rebuild avatar_key (rings, badges, card backs, expiry) need no change.
-- Older apps ignore unknown segments (they look only for F.., G.. and B..).

alter table public.profiles drop constraint if exists profiles_avatar_key_check;
alter table public.profiles add constraint profiles_avatar_key_check
  check (avatar_key ~ '^(a[0-9]{1,2}|L[^|])(\|T[A-Za-z0-9_]{1,40})?(\|F[0-9]{2})?(\|G[0-9]{2})?(\|B(K[0-9]{2}|PK[0-9]{2}))?$');

create or replace function public._profiles_letter_avatar()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_rest text;
begin
  if split_part(new.avatar_key, '|', 1) = 'a0' or new.avatar_key ~ '^L' then
    new.avatar_key := public._letter_avatar(new.display_name) || coalesce(substring(new.avatar_key from '(\|.*)$'), '');
  end if;
  -- the theme segment: dropped, then put back right after the photo part (letter avatars only)
  v_rest := regexp_replace(coalesce(substring(new.avatar_key from '(\|.*)$'), ''), '\|T[A-Za-z0-9_]{1,40}', '', 'g');
  new.avatar_key := split_part(new.avatar_key, '|', 1)
    || case when new.avatar_key ~ '^L' and new.app_theme ~ '^[A-Za-z0-9_]{1,40}$' then '|T' || new.app_theme else '' end
    || v_rest;
  return new;
end;
$$;
revoke execute on function public._profiles_letter_avatar() from public, anon, authenticated;

drop trigger if exists profiles_letter_avatar on public.profiles;
create trigger profiles_letter_avatar before insert or update of avatar_key, display_name, app_theme on public.profiles
  for each row execute function public._profiles_letter_avatar();

-- everyone with a letter + a theme gets the segment now
update public.profiles set avatar_key = avatar_key where avatar_key ~ '^L' and app_theme is not null;
