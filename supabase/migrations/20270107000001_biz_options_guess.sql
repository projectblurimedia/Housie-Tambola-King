-- Business: board design (grout / gold) and Mortgage options (off = sell places back to the bank
-- for half); Draw & Guess: a guess counts only letters + digits ("candle." is right).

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
      'maxRounds', least(60, greatest(0, coalesce((p_options ->> 'maxRounds')::int, 25))),
      'vacationCash', coalesce((p_options ->> 'vacationCash')::boolean, true),
      'jailRent', coalesce((p_options ->> 'jailRent')::boolean, true),
      'mortgage', coalesce((p_options ->> 'mortgage')::boolean, true),
      'board', case when p_options ->> 'board' = 'gold' then 'gold' else 'grout' end);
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

create or replace function public.biz_mortgage(p_game uuid, p_tile int, p_on boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board(g.state ->> 'map') -> p_tile;
  v_price int;
  v_houses int;
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if t is null or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  v_price := (t ->> 'price')::int;
  -- Mortgage off for this game: places can only be sold back to the bank (biz_sell).
  if p_on and not coalesce((g.options ->> 'mortgage')::boolean, true) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_on then
    if coalesce((g.state -> 'mort' ->> p_tile::text)::boolean, false) then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    select coalesce(sum(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0)), 0) into v_houses
      from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
     where t ->> 'k' = 'city' and b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
    if v_houses > 0 then
      raise exception 'SELL_HOUSES_FIRST' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, -(v_price / 2));
    update public.party_games set state = jsonb_set(state, array['mort', p_tile::text], 'true'::jsonb) where id = p_game;
  else
    if not coalesce((g.state -> 'mort' ->> p_tile::text)::boolean, false) then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < ceil(v_price * 0.55) then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, ceil(v_price * 0.55)::int);
    update public.party_games set state = jsonb_set(state, '{mort}', (state -> 'mort') - p_tile::text) where id = p_game;
  end if;
  update public.party_games set updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public.draw_guess(p_game uuid, p_text text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_word text;
  -- Only letters and digits count: 'Candle.', 'candle ' and 'CANDLE' are all right (owner, 2026-12-03).
  v_guess text := regexp_replace(lower(coalesce(p_text, '')), '[^[:alnum:]]', '', 'g');
  v_order int;
  v_pts int;
  v_left int;
  v_frac numeric;
  v_dpts int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'draw' or g.status <> 'playing' or g.phase <> 'draw' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'drawer' = v_uid::text or (g.state -> 'guessed') ? v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid and active) then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  if v_guess = '' or length(v_guess) > 40 then
    return jsonb_build_object('result', 'wrong');
  end if;
  v_word := regexp_replace(lower(g.secret ->> 'word'), '[^[:alnum:]]', '', 'g');
  if v_guess = v_word then
    -- Faster = more (owner, 2026-12-03): by order (200, 160, 130, 110, then 100) plus up to 200 for the
    -- time left; the drawer gets 40 + up to 60 for each right guess, also by time left.
    v_order := jsonb_array_length(g.state -> 'guessed') + 1;
    v_frac := greatest(0, least(1, ((g.state ->> 'ends')::numeric - extract(epoch from now())) / greatest(1, coalesce((g.state ->> 'drawTime')::numeric, 80))));
    v_pts := (case v_order when 1 then 200 when 2 then 160 when 3 then 130 when 4 then 110 else 100 end) + round(200 * v_frac)::int;
    v_dpts := 40 + round(60 * v_frac)::int;
    update public.party_players set score = score + v_pts where game_id = p_game and user_id = v_uid;
    update public.party_players set score = score + v_dpts where game_id = p_game and user_id = (g.state ->> 'drawer')::uuid;
    update public.party_secrets set role = g.secret ->> 'word' where game_id = p_game and user_id = v_uid;
    update public.party_games
       set state = state || jsonb_build_object(
             'guessed', (state -> 'guessed') || to_jsonb(v_uid::text),
             'points', coalesce(state -> 'points', '{}'::jsonb) || jsonb_build_object(v_uid::text, v_pts, state ->> 'drawer', coalesce((state -> 'points' ->> (state ->> 'drawer'))::int, 0) + v_dpts)),
           updated_at = now()
     where id = p_game
    returning * into g;
    perform public._party_broadcast(p_game, 'guessed', jsonb_build_object('userId', v_uid, 'order', v_order, 'points', v_pts));
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and p.user_id::text <> g.state ->> 'drawer'
       and not ((g.state -> 'guessed') ? p.user_id::text);
    if v_left = 0 then
      perform public._draw_reveal(p_game);
    end if;
    return jsonb_build_object('result', 'correct', 'points', v_pts, 'word', g.secret ->> 'word');
  end if;
  if length(v_word) >= 4 and extensions.levenshtein(v_guess, v_word) = 1 then
    -- Everyone sees that this player is very close (not what they typed).
    perform public._party_broadcast(p_game, 'close', jsonb_build_object('userId', v_uid));
    return jsonb_build_object('result', 'close');
  end if;
  perform public._party_broadcast(p_game, 'guess', jsonb_build_object('userId', v_uid, 'text', left(btrim(p_text), 40)));
  return jsonb_build_object('result', 'wrong');
end;
$$;

-- Mortgage off: sell a place back to the bank for half its price (no houses in its country).
create or replace function public.biz_sell(p_game uuid, p_tile int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board(g.state ->> 'map') -> p_tile;
  v_houses int;
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if coalesce((g.options ->> 'mortgage')::boolean, true) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if t is null or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  select coalesce(sum(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0)), 0) into v_houses
    from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
   where t ->> 'k' = 'city' and b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
  if v_houses > 0 then
    raise exception 'SELL_HOUSES_FIRST' using errcode = 'P0001';
  end if;
  perform public._biz_pay(p_game, v_uid::text, null, -((t ->> 'price')::int / 2));
  update public.party_games
     set state = jsonb_set(jsonb_set(jsonb_set(state, '{owner}', coalesce(state -> 'owner', '{}'::jsonb) - p_tile::text),
                 '{level}', coalesce(state -> 'level', '{}'::jsonb) - p_tile::text),
                 '{mort}', coalesce(state -> 'mort', '{}'::jsonb) - p_tile::text),
         updated_at = now()
   where id = p_game;
  perform public._biz_log(p_game, jsonb_build_object('t', 'sell', 'u', v_uid, 'tile', p_tile, 'n', (t ->> 'price')::int / 2));
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;
revoke execute on function public.biz_sell(uuid, int) from public, anon;
grant execute on function public.biz_sell(uuid, int) to authenticated;
