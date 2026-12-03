-- Business round (owner, 2026-12-03): Randomize order option (default on), auction 15 s with a bid
-- list, prison / Vacation end the turn by themselves (no second roll after a double, no End turn tap),
-- a trade that is out of date is cancelled with a clear answer instead of being accepted.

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
  -- Randomize order on (default): a random first roller and order; off: the order they joined.
  select jsonb_agg(user_id::text order by case when coalesce((g.options ->> 'shuffle')::boolean, true) then random() else seat::double precision end)
    into v_order from public.party_players where game_id = p_game and active;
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

create or replace function public._biz_auction_start(p_game uuid, p_tile int)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.party_games
     set phase = 'auction',
         state = state || jsonb_build_object('auction', jsonb_build_object('tile', p_tile, 'bid', 0, 'by', null, 'ends', extract(epoch from now()) + 15, 'bids', '[]'::jsonb)),
         deadline = now() + interval '15 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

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
     set state = state || jsonb_build_object('auction', a || jsonb_build_object('bid', p_amount, 'by', v_uid, 'ends', v_ends,
           'bids', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (select x from jsonb_array_elements(jsonb_build_array(jsonb_build_object('by', v_uid, 'n', p_amount)) || coalesce(a -> 'bids', '[]'::jsonb)) with ordinality t(x, o) order by o limit 6) s))),
         deadline = to_timestamp(v_ends), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public._biz_jail(p_game uuid, p_uid text)
returns void
language sql security definer set search_path = ''
as $$
  update public.party_games
     set state = jsonb_set(jsonb_set(state, array['pos', p_uid], '10'::jsonb), array['jail', p_uid], '1'::jsonb) || jsonb_build_object('doubles', 0, 'autoEnd', turn_no),
         phase = 'act', deadline = now() + interval '3 seconds'
   where id = p_game;
  select public._biz_log(p_game, jsonb_build_object('t', 'jail', 'u', p_uid));
$$;

create or replace function public._biz_move(p_game uuid, p_uid text, p_to int, p_dice int, p_pass_start boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  t jsonb;
  v_owner text;
  v_rent int;
  v_card int;
  v_from int;
  v_amount int;
  v_trip int;
  v_cities int[];
  r record;
begin
  select * into g from public.party_games where id = p_game;
  v_from := coalesce((g.state -> 'pos' ->> p_uid)::int, 0);
  if p_pass_start and (p_to < v_from or (p_to = 0 and v_from <> 0)) then
    perform public._biz_pay(p_game, p_uid, null, -200);
    perform public._biz_log(p_game, jsonb_build_object('t', 'start', 'u', p_uid));
  end if;
  update public.party_games set state = jsonb_set(state, array['pos', p_uid], to_jsonb(p_to)) where id = p_game;
  select * into g from public.party_games where id = p_game;
  t := public._biz_board() -> p_to;
  if t ->> 'k' in ('city', 'air', 'util') then
    v_owner := g.state -> 'owner' ->> p_to::text;
    if v_owner is null then
      update public.party_games set phase = 'buy', deadline = now() + interval '20 seconds' where id = p_game;
      return;
    elsif v_owner <> p_uid and not (coalesce(g.state -> 'out', '[]'::jsonb) ? v_owner)
          and not (not coalesce((g.options ->> 'jailRent')::boolean, true) and coalesce((g.state -> 'jail' ->> v_owner)::int, 0) > 0) then
      v_rent := public._biz_rent(g.state, p_to, p_dice);
      if v_rent > 0 then
        perform public._biz_pay(p_game, p_uid, v_owner, v_rent);
        perform public._biz_log(p_game, jsonb_build_object('t', 'rent', 'u', p_uid, 'to', v_owner, 'n', v_rent, 'tile', p_to));
      end if;
    end if;
  elsif t ->> 'k' = 'tax' then
    v_amount := coalesce((t ->> 'tax')::int, greatest(0, floor(coalesce((g.state -> 'cash' ->> p_uid)::int, 0) * coalesce((t ->> 'pct')::int, 10) / 100.0)::int));
    perform public._biz_fee(p_game, p_uid, v_amount);
    perform public._biz_log(p_game, jsonb_build_object('t', 'tax', 'u', p_uid, 'n', v_amount));
  elsif t ->> 'k' = 'vacation' then
    v_amount := coalesce((g.state ->> 'pot')::int, 0);
    if v_amount > 0 then
      perform public._biz_pay(p_game, p_uid, null, -v_amount);
      update public.party_games set state = state || jsonb_build_object('pot', 0) where id = p_game;
      perform public._biz_log(p_game, jsonb_build_object('t', 'vacation', 'u', p_uid, 'n', v_amount));
    end if;
    -- On vacation: the turn ends there (no roll again on a double, no End turn tap).
    update public.party_games set phase = 'act', deadline = now() + interval '3 seconds',
           state = state || jsonb_build_object('doubles', 0, 'autoEnd', turn_no) where id = p_game;
    return;
  elsif t ->> 'k' = 'gojail' then
    perform public._biz_jail(p_game, p_uid);
    return;
  elsif t ->> 'k' = 'treasure' then
    -- Treasure: money.
    v_card := floor(random() * 8)::int;
    update public.party_games set state = state || jsonb_build_object('card', jsonb_build_object('d', 't', 'u', p_uid, 'c', v_card, 'at', extract(epoch from now()))) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'card', 'd', 't', 'u', p_uid, 'c', v_card));
    if v_card = 0 then perform public._biz_pay(p_game, p_uid, null, -200);
    elsif v_card = 1 then perform public._biz_pay(p_game, p_uid, null, -100);
    elsif v_card = 2 then perform public._biz_pay(p_game, p_uid, null, -50);
    elsif v_card = 3 then perform public._biz_fee(p_game, p_uid, 50);
    elsif v_card = 4 then perform public._biz_fee(p_game, p_uid, 100);
    elsif v_card = 5 then
      -- Birthday: 20 from every other player still in.
      for r in select u from jsonb_array_elements_text(g.state -> 'order') u where u <> p_uid and not (coalesce(g.state -> 'out', '[]'::jsonb) ? u) loop
        perform public._biz_pay(p_game, r.u, p_uid, 20);
      end loop;
    elsif v_card = 6 then perform public._biz_fee(p_game, p_uid, 75);
    else perform public._biz_pay(p_game, p_uid, null, -150);
    end if;
  elsif t ->> 'k' = 'surprise' then
    -- Surprise: trips and turns of luck.
    v_card := floor(random() * 8)::int;
    select array_agg(i - 1) into v_cities from jsonb_array_elements(public._biz_board()) with ordinality b(x, i) where b.x ->> 'k' = 'city';
    v_trip := v_cities[1 + floor(random() * array_length(v_cities, 1))::int];
    update public.party_games set state = state || jsonb_build_object('card', jsonb_build_object('d', 's', 'u', p_uid, 'c', v_card, 'to', v_trip, 'at', extract(epoch from now()))) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'card', 'd', 's', 'u', p_uid, 'c', v_card, 'tile', v_trip));
    if v_card = 0 then perform public._biz_move(p_game, p_uid, 0, p_dice, true); return;
    elsif v_card = 1 then perform public._biz_jail(p_game, p_uid); return;
    elsif v_card = 2 then perform public._biz_move(p_game, p_uid, (p_to + 37) % 40, p_dice, false); return;
    elsif v_card = 3 then perform public._biz_move(p_game, p_uid, case when p_to < 5 then 5 when p_to < 15 then 15 when p_to < 25 then 25 when p_to < 35 then 35 else 5 end, p_dice, true); return;
    elsif v_card = 4 then perform public._biz_move(p_game, p_uid, v_trip, p_dice, true); return;
    elsif v_card = 5 then perform public._biz_fee(p_game, p_uid, 15);
    elsif v_card = 6 then perform public._biz_pay(p_game, p_uid, null, -150);
    else perform public._biz_move(p_game, p_uid, case when p_to < 12 or p_to >= 28 then 12 else 28 end, p_dice, true); return;
    end if;
  end if;
  update public.party_games set phase = 'act', deadline = now() + interval '30 seconds' where id = p_game;
end;
$$;

create or replace function public._biz_roll(p_game uuid, p_uid text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  d1 int := 1 + floor(random() * 6)::int;
  d2 int := 1 + floor(random() * 6)::int;
  v_from int;
  v_jail int;
  v_dbl int;
begin
  select * into g from public.party_games where id = p_game;
  v_from := coalesce((g.state -> 'pos' ->> p_uid)::int, 0);
  v_jail := coalesce((g.state -> 'jail' ->> p_uid)::int, 0);
  v_dbl := case when d1 = d2 then coalesce((g.state ->> 'doubles')::int, 0) + 1 else 0 end;
  update public.party_games
     set state = state || jsonb_build_object('dice', jsonb_build_array(d1, d2), 'doubles', v_dbl,
                                             'last', jsonb_build_object('u', p_uid, 'from', v_from, 'd', jsonb_build_array(d1, d2), 'at', extract(epoch from now()))),
         updated_at = now()
   where id = p_game;
  if v_jail > 0 then
    if d1 = d2 or v_jail >= 3 then
      -- Out of prison: a double, or the third try (then pay the 50 and go).
      if d1 <> d2 then
        perform public._biz_fee(p_game, p_uid, 50);
      end if;
      update public.party_games set state = jsonb_set(state, '{jail}', (state -> 'jail') - p_uid) || jsonb_build_object('doubles', 0) where id = p_game;
      perform public._biz_move(p_game, p_uid, (v_from + d1 + d2) % 40, d1 + d2, true);
    else
      update public.party_games set state = jsonb_set(state, array['jail', p_uid], to_jsonb(v_jail + 1)) || jsonb_build_object('autoEnd', turn_no),
             phase = 'act', deadline = now() + interval '3 seconds' where id = p_game;
    end if;
  elsif v_dbl >= 3 then
    perform public._biz_jail(p_game, p_uid);
  else
    perform public._biz_move(p_game, p_uid, (v_from + d1 + d2) % 40, d1 + d2, true);
  end if;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', jsonb_build_object('userId', p_uid, 'dice', jsonb_build_array(d1, d2)));
end;
$$;

drop function if exists public.biz_trade_reply(uuid, boolean);
create or replace function public.biz_trade_reply(p_game uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  tr jsonb := g.state -> 'trade';
  v text;
  v_stale boolean := false;
begin
  if tr is null or jsonb_typeof(tr) <> 'object' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not (tr ->> 'to' = v_uid::text or (tr ->> 'from' = v_uid::text and not p_accept)) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_accept then
    -- Places changed hands, got houses / a mortgage, or the money is not there any more since the
    -- offer was made: the offer is out of date — cancelled, nothing moves.
    select exists (select 1 from jsonb_array_elements_text(tr -> 'give') v
                    where g.state -> 'owner' ->> v is distinct from tr ->> 'from' or coalesce((g.state -> 'level' ->> v)::int, 0) > 0
                       or coalesce((g.state -> 'mort' ->> v)::boolean, false))
        or exists (select 1 from jsonb_array_elements_text(tr -> 'get') v
                    where g.state -> 'owner' ->> v is distinct from tr ->> 'to' or coalesce((g.state -> 'level' ->> v)::int, 0) > 0
                       or coalesce((g.state -> 'mort' ->> v)::boolean, false))
        or coalesce((g.state -> 'cash' ->> (tr ->> 'from'))::int, 0) < coalesce((tr ->> 'giveCash')::int, 0)
        or coalesce((g.state -> 'cash' ->> (tr ->> 'to'))::int, 0) < coalesce((tr ->> 'getCash')::int, 0)
        or coalesce(g.state -> 'out', '[]'::jsonb) ? (tr ->> 'from')
      into v_stale;
    if v_stale then
      update public.party_games set state = state || jsonb_build_object('trade', null), updated_at = now() where id = p_game;
      perform public._party_broadcast(p_game, 'trade', jsonb_build_object('done', true, 'accepted', false, 'stale', true));
      return 'stale';
    end if;
    for v in select jsonb_array_elements_text(tr -> 'give') loop
      g.state := jsonb_set(g.state, array['owner', v], to_jsonb(tr ->> 'to'));
    end loop;
    for v in select jsonb_array_elements_text(tr -> 'get') loop
      g.state := jsonb_set(g.state, array['owner', v], to_jsonb(tr ->> 'from'));
    end loop;
    update public.party_games set state = g.state where id = p_game;
    perform public._biz_pay(p_game, tr ->> 'from', tr ->> 'to', (tr ->> 'giveCash')::int);
    perform public._biz_pay(p_game, tr ->> 'to', tr ->> 'from', (tr ->> 'getCash')::int);
    perform public._biz_log(p_game, jsonb_build_object('t', 'trade', 'u', tr ->> 'from', 'to', tr ->> 'to'));
  end if;
  update public.party_games set state = state || jsonb_build_object('trade', null), updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'trade', jsonb_build_object('done', true, 'accepted', p_accept));
  return case when p_accept then 'accepted' else 'declined' end;
end;
$$;
grant execute on function public.biz_trade_reply(uuid, boolean) to authenticated;
