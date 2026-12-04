-- Business (owner, 2026-12-04): "Even build" option (default on: in a country a city may go up only
-- when no other city of it is lower, and come down only when none is higher; off: any city up to the
-- 5th level as you like). Round limit removed from Create: new games play until one player is left.

create or replace function public.create_party(p_kind text, p_rounds int, p_entry int default 0, p_options jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind = 'draw' then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
begin
  if p_kind not in ('seeta', 'show', 'snakes', 'chamma', 'draw', 'biz') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20
     or (not public._party_board(p_kind) and p_kind not in ('draw', 'biz') and v_rounds < 3) then
    raise exception 'INVALID_ROUNDS' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) not between 0 and 10000 then
    raise exception 'INVALID_ENTRY' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) > 0 and (select coins from public.profiles where id = v_uid) < p_entry then
    raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_games where host_id = v_uid and status in ('lobby', 'playing')) >= 3 then
    raise exception 'TOO_MANY_OPEN_PARTIES' using errcode = 'P0001';
  end if;
  if p_kind = 'show' then
    v_opts := '{"category":"colors"}'::jsonb;
  elsif p_kind = 'snakes' then
    v_opts := jsonb_build_object(
      'board', least(14, greatest(0, coalesce((p_options ->> 'board')::int, 0))),
      'theme', least(8, greatest(0, coalesce((p_options ->> 'theme')::int, 0))),
      'icons', coalesce((p_options ->> 'icons')::boolean, true));
  elsif p_kind = 'chamma' then
    v_opts := jsonb_build_object(
      'start', case when p_options ->> 'start' = 'board' then 'board' else 'enter' end,
      'safe', case when p_options ->> 'safe' = 'straight' then 'straight' else 'corners' end,
      'teams', coalesce((p_options ->> 'teams')::boolean, false),
      'needCut', coalesce((p_options ->> 'needCut')::boolean, true));
  elsif p_kind = 'draw' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))));
  elsif p_kind = 'biz' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(6, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'map', case when p_options ->> 'map' in ('world', 'pairs', 'quads', 'sides') then p_options ->> 'map' else 'world' end,
      'auction', coalesce((p_options ->> 'auction')::boolean, true),
      'cash', least(5000, greatest(500, coalesce((p_options ->> 'cash')::int, 1500))),
      'maxRounds', least(60, greatest(0, coalesce((p_options ->> 'maxRounds')::int, 0))),
      'evenBuild', coalesce((p_options ->> 'evenBuild')::boolean, true),
      'vacationCash', coalesce((p_options ->> 'vacationCash')::boolean, true),
      'jailRent', coalesce((p_options ->> 'jailRent')::boolean, true),
      'mortgage', coalesce((p_options ->> 'mortgage')::boolean, true),
      'board', case when p_options ->> 'board' = 'gold' then 'gold' else 'grout' end,
      'shuffle', coalesce((p_options ->> 'shuffle')::boolean, true));
  end if;
  v_opts := v_opts || jsonb_build_object('public', coalesce((p_options ->> 'public')::boolean, false));
  if p_options ->> 'stake' = 'amount' then
    v_opts := v_opts || jsonb_build_object('stake', 'amount', 'amount', least(100000, greatest(0, coalesce((p_options ->> 'amount')::numeric, 0))));
    p_entry := 0;
  end if;
  loop
    v_code := public._random_code();
    exit when not exists (select 1 from public.party_games where code = v_code)
          and not exists (select 1 from public.rooms where code = v_code);
  end loop;
  insert into public.party_games (code, kind, host_id, rounds, options, entry_coins)
  values (v_code, p_kind, v_uid, v_rounds, v_opts, coalesce(p_entry, 0))
  returning id into v_id;
  insert into public.party_players (game_id, user_id, seat) values (v_id, v_uid, 0);
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;

create or replace function public.biz_build(p_game uuid, p_tile int, p_up boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board(g.state ->> 'map') -> p_tile;
  v_lv int;
  v_all boolean;
  v_mort boolean;
  v_min int;
  v_max int;
  v_even boolean := coalesce((g.options ->> 'evenBuild')::boolean, false);
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if t is null or t ->> 'k' <> 'city' or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  select bool_and(g.state -> 'owner' ->> (b.i - 1)::text = v_uid::text), bool_or(coalesce((g.state -> 'mort' ->> (b.i - 1)::text)::boolean, false))
    into v_all, v_mort
    from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
   where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
  v_lv := coalesce((g.state -> 'level' ->> p_tile::text)::int, 0);
  -- Lowest / highest level among the country's other cities (even build).
  select min(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0)), max(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0))
    into v_min, v_max
    from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
   where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g' and (b.i - 1) <> p_tile;
  if p_up then
    if not v_all or v_mort then
      raise exception 'NEED_WHOLE_COUNTRY' using errcode = 'P0001';
    end if;
    if v_lv >= 5 then
      raise exception 'MAX_LEVEL' using errcode = 'P0001';
    end if;
    if v_even and v_min is not null and v_lv > v_min then
      raise exception 'BUILD_EVENLY' using errcode = 'P0001';
    end if;
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < (t ->> 'house')::int then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, (t ->> 'house')::int);
    update public.party_games set state = jsonb_set(state, array['level', p_tile::text], to_jsonb(v_lv + 1)) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'build', 'u', v_uid, 'tile', p_tile, 'n', v_lv + 1));
  else
    if v_lv <= 0 then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    if v_even and v_max is not null and v_lv < v_max then
      raise exception 'SELL_EVENLY' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, -((t ->> 'house')::int / 2));
    update public.party_games set state = jsonb_set(state, array['level', p_tile::text], to_jsonb(v_lv - 1)) where id = p_game;
  end if;
  update public.party_games set updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;
