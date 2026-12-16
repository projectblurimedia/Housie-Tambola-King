-- Play limits by plan (owner, 2026-12-16): a free host may run Housie rooms of up to 10 players with
-- up to 4 tickets each and party games of up to 10 players; a Premium host (or admin / premium
-- preview) up to 20 players and 10 tickets. The admin site changes every number.

alter table public.app_settings
  add column if not exists limits jsonb not null default
    '{"housiePlayers": {"free": 10, "premium": 20}, "housieTickets": {"free": 4, "premium": 10}, "partyPlayers": {"free": 10, "premium": 20}}'::jsonb;

-- The numbers that apply to this player.
create or replace function public._play_limits(p_uid uuid)
returns jsonb
language sql
stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'premium', public._premium_ok(p_uid),
    'housiePlayers', (l #>> array['housiePlayers', t])::int,
    'housieTickets', (l #>> array['housieTickets', t])::int,
    'partyPlayers', (l #>> array['partyPlayers', t])::int)
  from (select limits as l, case when public._premium_ok(p_uid) then 'premium' else 'free' end as t
          from public.app_settings where id = 1) s
$$;
revoke execute on function public._play_limits(uuid) from public, anon, authenticated;

-- For the app's Create / room settings steppers.
create or replace function public.get_play_limits()
returns jsonb
language plpgsql
stable security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return public._play_limits(v_uid) || jsonb_build_object('all', (select limits from public.app_settings where id = 1));
end;
$$;
grant execute on function public.get_play_limits() to authenticated;

-- Housie: checked on every new room and whenever the host raises max players / tickets (existing
-- rooms keep their numbers; a hand-over to a free player does not break a bigger room).
create or replace function public._rooms_check_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  l jsonb;
begin
  if tg_op = 'UPDATE' and new.max_players <= old.max_players and coalesce(new.max_tickets, 0) <= coalesce(old.max_tickets, 0) then
    return new;
  end if;
  l := public._play_limits(new.host_id);
  if (tg_op = 'INSERT' or new.max_players > old.max_players) and new.max_players > (l ->> 'housiePlayers')::int then
    raise exception 'LIMIT_PLAYERS' using errcode = 'P0001';
  end if;
  if (tg_op = 'INSERT' or coalesce(new.max_tickets, 0) > coalesce(old.max_tickets, 0)) and coalesce(new.max_tickets, 0) > (l ->> 'housieTickets')::int then
    raise exception 'LIMIT_TICKETS' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public._rooms_check_limits() from public, anon, authenticated;
drop trigger if exists rooms_check_limits on public.rooms;
create trigger rooms_check_limits before insert or update of max_players, max_tickets on public.rooms
  for each row execute function public._rooms_check_limits();

-- Party games: the seat limit also follows the host's plan.
create or replace function public._party_cap(p_game uuid)
returns integer
language sql
stable security definer
set search_path = ''
as $$
  select least(public._party_max(g.kind),
               coalesce((g.options ->> 'maxPlayers')::int, public._party_max(g.kind)),
               coalesce((public._play_limits(g.host_id) ->> 'partyPlayers')::int, 100))
    from public.party_games g where g.id = p_game
$$;

-- Admin site.
create or replace function public.admin_get_limits()
returns jsonb
language plpgsql
stable security definer
set search_path = ''
as $$
begin
  perform public._require_admin();
  return (select limits from public.app_settings where id = 1);
end;
$$;
grant execute on function public.admin_get_limits() to authenticated;

create or replace function public.admin_set_limits(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text;
  v jsonb := '{}'::jsonb;
  f int;
  pr int;
  hi int;
begin
  perform public._require_admin();
  foreach k in array array['housiePlayers', 'housieTickets', 'partyPlayers'] loop
    hi := case when k = 'housieTickets' then 10 else 100 end;
    f := (p #>> array[k, 'free'])::int;
    pr := (p #>> array[k, 'premium'])::int;
    if f is null or pr is null or f not between (case when k = 'housieTickets' then 1 else 2 end) and hi or pr not between f and hi then
      raise exception 'INVALID_LIMITS' using errcode = 'P0001';
    end if;
    v := v || jsonb_build_object(k, jsonb_build_object('free', f, 'premium', pr));
  end loop;
  update public.app_settings set limits = v, updated_at = now() where id = 1;
  return v;
end;
$$;
grant execute on function public.admin_set_limits(jsonb) to authenticated;
