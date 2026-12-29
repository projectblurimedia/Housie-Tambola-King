-- Players who already use the app get no ads for now (owner, 2026-12-29);
-- accounts made after this keep ads. profiles.ads_free is the switch.
alter table public.profiles add column if not exists ads_free boolean not null default false;
update public.profiles set ads_free = true;

create or replace function public._no_ads(p_uid uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select public._is_premium(p_uid) or public._owns(p_uid, 'NOADS')
      or coalesce((select ads_free from public.profiles where id = p_uid), false);
$function$;
revoke execute on function public._no_ads(uuid) from public, anon, authenticated;
