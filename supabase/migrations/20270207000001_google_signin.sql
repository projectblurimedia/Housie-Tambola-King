-- Google sign-in (owner, 2026-12-12). Players sign in with Google through Supabase OAuth (PKCE,
-- redirect housietambolaking://auth-callback); mobile + PIN accounts can link Google from Profile
-- (manual identity linking, enabled in the Auth settings).
--  * A new Google user's profile takes the Google name (full_name / name) and is not a guest.
--  * A ban also sets auth.users.banned_until, so Supabase Auth itself refuses every sign-in
--    (Google included); lifting the ban clears it.

create or replace function public._on_auth_user_created()
returns trigger
language plpgsql security definer set search_path = ''
as $$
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
    'a' || (1 + floor(random() * 12))::int
  );
  return new;
end;
$$;

-- Ban ↔ banned_until (Auth refuses sign-ins of a banned user, whatever the provider).
create or replace function public._sync_auth_ban()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.is_banned is distinct from old.is_banned then
    update auth.users
       set banned_until = case when new.is_banned then 'infinity'::timestamptz else null end
     where id = new.id;
  end if;
  return new;
end;
$$;
revoke execute on function public._sync_auth_ban() from public, anon, authenticated;

drop trigger if exists profiles_sync_auth_ban on public.profiles;
create trigger profiles_sync_auth_ban
  after update of is_banned on public.profiles
  for each row execute function public._sync_auth_ban();

-- Players banned before this change.
update auth.users u set banned_until = 'infinity'
  from public.profiles p
 where p.id = u.id and p.is_banned and u.banned_until is null;
