-- Owner, 2026-12-03:
-- * Business maps by country size — World (3 cities a country), Pairs (2), Quads (4), Sides (one country
--   a side). The board's tiles stay; each map groups the 22 cities differently (_biz_board(map)).
-- * Auction (create option, default on): a place nobody buys goes to auction — everyone still in may
--   bid (more than the last bid, not more than their cash); 10 s, each bid adds time; the top bid buys.
-- * Tokens are 10 colours (c0–c9), one per player: picked any time from the header; whoever has none
--   at the start gets a free one at random.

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
      'jailRent', coalesce((p_options ->> 'jailRent')::boolean, true));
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

-- Each map's country for the 22 cities (in board order).
create or replace function public._biz_groups()
returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('world', '[0,0,1,1,1,2,2,2,3,3,3,4,4,4,5,5,5,6,6,6,7,7]'::jsonb, 'pairs', '[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10]'::jsonb, 'quads', '[0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,5,5,5]'::jsonb, 'sides', '[0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,3,3,3,3,3]'::jsonb) $$;

create or replace function public._biz_board(p_map text)
returns jsonb
language sql immutable set search_path = ''
as $$
  select coalesce(jsonb_agg(case when b.x ->> 'k' = 'city'
                                 then b.x || jsonb_build_object('g', (public._biz_groups() -> coalesce(nullif(p_map, ''), 'world') -> (
                                        (select count(*) from jsonb_array_elements(public._biz_board()) with ordinality c(y, j) where c.y ->> 'k' = 'city' and c.j < b.i)::int)))
                                 else b.x end order by b.i), public._biz_board())
    from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
   where public._biz_groups() ? coalesce(nullif(p_map, ''), 'world')
$$;

create or replace function public._biz_rent(p_state jsonb, p_tile int, p_dice int)
returns int
language plpgsql immutable set search_path = ''
as $$
declare
  t jsonb := public._biz_board(p_state ->> 'map') -> p_tile;
  v_owner text := p_state -> 'owner' ->> p_tile::text;
  v_lv int := coalesce((p_state -> 'level' ->> p_tile::text)::int, 0);
  v_n int;
  v_all boolean;
begin
  if v_owner is null or coalesce((p_state -> 'mort' ->> p_tile::text)::boolean, false) then
    return 0;
  end if;
  if t ->> 'k' = 'city' then
    if v_lv > 0 then
      return (t -> 'rent' ->> v_lv)::int;
    end if;
    select bool_and(p_state -> 'owner' ->> (b.i - 1)::text = v_owner) into v_all
      from jsonb_array_elements(public._biz_board(p_state ->> 'map')) with ordinality b(x, i)
     where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
    return (t -> 'rent' ->> 0)::int * case when v_all then 2 else 1 end;
  elsif t ->> 'k' = 'air' then
    select count(*) into v_n from jsonb_array_elements(public._biz_board(p_state ->> 'map')) with ordinality b(x, i)
     where b.x ->> 'k' = 'air' and p_state -> 'owner' ->> (b.i - 1)::text = v_owner;
    return 50 * v_n;
  elsif t ->> 'k' = 'util' then
    select count(*) into v_n from jsonb_array_elements(public._biz_board(p_state ->> 'map')) with ordinality b(x, i)
     where b.x ->> 'k' = 'util' and p_state -> 'owner' ->> (b.i - 1)::text = v_owner;
    return p_dice * case when v_n = 2 then 10 else 5 end;
  end if;
  return 0;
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
  if p_up then
    if not v_all or v_mort then
      raise exception 'NEED_WHOLE_COUNTRY' using errcode = 'P0001';
    end if;
    if v_lv >= 5 then
      raise exception 'MAX_LEVEL' using errcode = 'P0001';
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
    perform public._biz_pay(p_game, v_uid::text, null, -((t ->> 'house')::int / 2));
    update public.party_games set state = jsonb_set(state, array['level', p_tile::text], to_jsonb(v_lv - 1)) where id = p_game;
  end if;
  update public.party_games set updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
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

create or replace function public._biz_start(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order jsonb;
  v_cash int;
  v_col text;
  r record;
begin
  select * into g from public.party_games where id = p_game;
  v_cash := coalesce((g.options ->> 'cash')::int, 1500);
  select jsonb_agg(user_id::text order by seat) into v_order from public.party_players where game_id = p_game and active;
  update public.party_games
     set status = 'playing', round_no = 1, turn_no = 1, phase = 'roll',
         state = jsonb_build_object(
           'order', v_order, 'turn', v_order ->> 0, 'round', 1, 'maxRounds', coalesce((g.options ->> 'maxRounds')::int, 25),
           'pos', (select jsonb_object_agg(u, 0) from jsonb_array_elements_text(v_order) u),
           'cash', (select jsonb_object_agg(u, v_cash) from jsonb_array_elements_text(v_order) u),
           'jail', '{}'::jsonb, 'owner', '{}'::jsonb, 'level', '{}'::jsonb, 'mort', '{}'::jsonb,
           'out', '[]'::jsonb, 'outWhy', '{}'::jsonb, 'misses', '{}'::jsonb, 'kick', '{}'::jsonb, 'pot', 0,
           'map', coalesce(g.options ->> 'map', 'world'), 'auction', null,
           'dice', '[0,0]'::jsonb, 'doubles', 0, 'log', '[]'::jsonb, 'trade', null),
         deadline = now() + interval '25 seconds', updated_at = now()
   where id = p_game;
  -- Everyone without a colour gets a free one at random (each colour once).
  for r in select p.user_id from public.party_players p where p.game_id = p_game and p.active
             and not (coalesce(g.options -> 'tokens', '{}'::jsonb) ? p.user_id::text) order by random() loop
    select c into v_col from unnest(array['c0','c1','c2','c3','c4','c5','c6','c7','c8','c9']) c
     where not exists (select 1 from jsonb_each_text(coalesce(g.options -> 'tokens', '{}'::jsonb)) t where t.value = c)
     order by random() limit 1;
    g.options := g.options || jsonb_build_object('tokens', coalesce(g.options -> 'tokens', '{}'::jsonb) || jsonb_build_object(r.user_id::text, v_col));
  end loop;
  update public.party_games set options = g.options where id = p_game;
  perform public._biz_scores(p_game);
end;
$$;

create or replace function public.biz_buy(p_game uuid, p_buy boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  v_tile int;
  v_price int;
begin
  if g.phase <> 'buy' or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  v_tile := (g.state -> 'pos' ->> v_uid::text)::int;
  v_price := (public._biz_board() -> v_tile ->> 'price')::int;
  if p_buy then
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < v_price then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, v_price);
    update public.party_games set state = jsonb_set(state, array['owner', v_tile::text], to_jsonb(v_uid::text)) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'buy', 'u', v_uid, 'tile', v_tile, 'n', v_price));
  end if;
  if not p_buy and coalesce((g.options ->> 'auction')::boolean, false) then
    perform public._biz_auction_start(p_game, v_tile);
    return;
  end if;
  update public.party_games set phase = 'act', deadline = now() + interval '30 seconds', updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public._biz_auction_start(p_game uuid, p_tile int)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.party_games
     set phase = 'auction',
         state = state || jsonb_build_object('auction', jsonb_build_object('tile', p_tile, 'bid', 0, 'by', null, 'ends', extract(epoch from now()) + 10)),
         deadline = now() + interval '10 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public._biz_auction_end(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  a jsonb;
begin
  select * into g from public.party_games where id = p_game;
  a := g.state -> 'auction';
  if a ->> 'by' is not null and (a ->> 'bid')::int > 0 then
    perform public._biz_pay(p_game, a ->> 'by', null, (a ->> 'bid')::int);
    update public.party_games set state = jsonb_set(state, array['owner', a ->> 'tile'], to_jsonb(a ->> 'by')) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'auction', 'u', a ->> 'by', 'tile', (a ->> 'tile')::int, 'n', (a ->> 'bid')::int));
  end if;
  update public.party_games set phase = 'act', state = state || jsonb_build_object('auction', null),
         deadline = now() + interval '30 seconds', updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

-- Bid in the auction: more than the last bid, no more than my cash; every bid gives 4 s more.
create or replace function public.biz_bid(p_game uuid, p_amount int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  a jsonb := g.state -> 'auction';
  v_ends numeric;
begin
  if g.phase <> 'auction' or a is null or jsonb_typeof(a) <> 'object' or coalesce(g.state -> 'out', '[]'::jsonb) ? v_uid::text
     or not (g.state -> 'cash' ? v_uid::text) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_amount is null or p_amount <= coalesce((a ->> 'bid')::int, 0) then
    raise exception 'BID_TOO_LOW' using errcode = 'P0001';
  end if;
  if p_amount > coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) then
    raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
  end if;
  v_ends := greatest((a ->> 'ends')::numeric, extract(epoch from now()) + 4);
  update public.party_games
     set state = state || jsonb_build_object('auction', a || jsonb_build_object('bid', p_amount, 'by', v_uid, 'ends', v_ends)),
         deadline = to_timestamp(v_ends), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;
grant execute on function public.biz_bid(uuid, int) to authenticated;

create or replace function public._biz_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_turn text;
  v_miss int;
begin
  select * into g from public.party_games where id = p_game;
  v_turn := g.state ->> 'turn';
  if g.phase = 'roll' then
    v_miss := coalesce((g.state -> 'misses' ->> v_turn)::int, 0) + 1;
    update public.party_games set state = jsonb_set(state, array['misses', v_turn], to_jsonb(v_miss)) where id = p_game;
    if v_miss >= 3 then
      perform public._biz_out(p_game, v_turn, 'idle');
      perform public._biz_next(p_game);
      return;
    end if;
    perform public._biz_roll(p_game, v_turn);
  elsif g.phase = 'buy' then
    if coalesce((g.options ->> 'auction')::boolean, false) then
      perform public._biz_auction_start(p_game, (g.state -> 'pos' ->> v_turn)::int);
      return;
    end if;
    update public.party_games set phase = 'act', deadline = now() + interval '8 seconds' where id = p_game;
    perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
  elsif g.phase = 'auction' then
    perform public._biz_auction_end(p_game);
  elsif g.phase = 'act' then
    perform public._biz_next(p_game);
  end if;
end;
$$;

create or replace function public.biz_set_token(p_game uuid, p_token text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'biz' or g.status not in ('lobby', 'playing') then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  perform public._party_member(p_game, v_uid);
  if p_token not in ('c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9') then
    raise exception 'INVALID_TOKEN' using errcode = 'P0001';
  end if;
  if exists (select 1 from jsonb_each_text(coalesce(g.options -> 'tokens', '{}'::jsonb)) t where t.value = p_token and t.key <> v_uid::text) then
    raise exception 'TOKEN_TAKEN' using errcode = 'P0001';
  end if;
  update public.party_games
     set options = options || jsonb_build_object('tokens', coalesce(options -> 'tokens', '{}'::jsonb) || jsonb_build_object(v_uid::text, p_token)),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'players', '{}'::jsonb);
end;
$$;

revoke execute on function public._biz_groups() from public, anon, authenticated;
revoke execute on function public._biz_board(text) from public, anon, authenticated;
revoke execute on function public._biz_auction_start(uuid, int) from public, anon, authenticated;
revoke execute on function public._biz_auction_end(uuid) from public, anon, authenticated;
