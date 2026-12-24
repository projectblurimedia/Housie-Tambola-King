-- The winner card in the WINNER's app theme on every phone (owner, 2026-12-24): each phone saves its
-- player's chosen app theme (set_my_app_theme, sent like the celebration pick) and the room reads its
-- players' theme + celebration in one call (get_player_looks). Cosmetic only: an ultra pack theme is
-- stored only for accounts with ultra access, anything that does not look like a theme key as none.
alter table public.profiles add column if not exists app_theme text;

create or replace function public.set_my_app_theme(p_key text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_key text := nullif(btrim(coalesce(p_key, '')), '');
begin
  if v_key is not null and (length(v_key) > 40 or v_key !~ '^[A-Za-z0-9_]+$') then
    v_key := null;
  end if;
  if v_key is not null and v_key like 'pk\_u%' and not public._ultra_ok(v_uid) then
    v_key := null;
  end if;
  update public.profiles set app_theme = v_key where id = v_uid and app_theme is distinct from v_key;
end;
$$;

create or replace function public.get_player_looks(p_ids uuid[])
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.id::text, jsonb_build_object('c', p.celebration, 't', p.app_theme)), '{}'::jsonb)
    from public.profiles p
   where p.id = any (p_ids[1:60]) and (p.celebration is not null or p.app_theme is not null) and auth.uid() is not null;
$$;

revoke execute on function public.set_my_app_theme(text) from public, anon;
revoke execute on function public.get_player_looks(uuid[]) from public, anon;
grant execute on function public.set_my_app_theme(text) to authenticated;
grant execute on function public.get_player_looks(uuid[]) to authenticated;
