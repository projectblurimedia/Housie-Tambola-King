-- Owner, 2026-12-03: Business v2 — a 40-tile board (10 a side, START top-left, clockwise), airports
-- in the middle of each side (rent 50 × how many the owner has), Power / Water Company (dice × 5,
-- × 10 with both), treasures (money) and surprises (trips), Earnings tax 10 % and Premium tax 75,
-- Vacation: taxes and fees can collect there (option) and whoever lands on it takes the pot,
-- prison: pay 50 or roll a double (3 tries; after the third pay and go), option: no rent while the
-- owner is in prison. 3 missed rolls = out of the game (can still watch and chat). With 3+ players
-- the others can vote a player out (all of them must vote).
-- Draw & Guess: points by order + time left (faster = more, for the drawer too); a guess one letter
-- off tells everyone "X is very close".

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
      'map', case when p_options ->> 'map' = 'india' then 'india' else 'world' end,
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

create or replace function public.draw_guess(p_game uuid, p_text text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_word text;
  v_guess text := lower(regexp_replace(btrim(coalesce(p_text, '')), '\s+', ' ', 'g'));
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
  v_word := lower(g.secret ->> 'word');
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

create or replace function public._biz_board()
returns jsonb
language sql immutable set search_path = ''
as $$ select '[{"k":"start"},{"k":"city","g":0,"price":60,"house":50,"rent":[4,20,60,180,260,320]},{"k":"treasure"},{"k":"city","g":0,"price":60,"house":50,"rent":[4,20,60,180,260,320]},{"k":"tax","pct":10},{"k":"air","price":200},{"k":"city","g":1,"price":100,"house":50,"rent":[6,30,90,270,390,480]},{"k":"surprise"},{"k":"city","g":1,"price":100,"house":50,"rent":[6,30,90,270,390,480]},{"k":"city","g":1,"price":120,"house":50,"rent":[7,35,105,315,455,560]},{"k":"jail"},{"k":"city","g":2,"price":140,"house":100,"rent":[8,40,120,360,520,640]},{"k":"util","price":150},{"k":"city","g":2,"price":140,"house":100,"rent":[8,40,120,360,520,640]},{"k":"city","g":2,"price":160,"house":100,"rent":[10,50,150,450,650,800]},{"k":"air","price":200},{"k":"city","g":3,"price":180,"house":100,"rent":[11,55,165,495,715,880]},{"k":"treasure"},{"k":"city","g":3,"price":180,"house":100,"rent":[11,55,165,495,715,880]},{"k":"city","g":3,"price":200,"house":100,"rent":[12,60,180,540,780,960]},{"k":"vacation"},{"k":"city","g":4,"price":220,"house":150,"rent":[13,65,195,585,845,1040]},{"k":"surprise"},{"k":"city","g":4,"price":220,"house":150,"rent":[13,65,195,585,845,1040]},{"k":"city","g":4,"price":240,"house":150,"rent":[14,70,210,630,910,1120]},{"k":"air","price":200},{"k":"city","g":5,"price":260,"house":150,"rent":[16,80,240,720,1040,1280]},{"k":"city","g":5,"price":260,"house":150,"rent":[16,80,240,720,1040,1280]},{"k":"util","price":150},{"k":"city","g":5,"price":280,"house":150,"rent":[17,85,255,765,1105,1360]},{"k":"gojail"},{"k":"city","g":6,"price":300,"house":200,"rent":[18,90,270,810,1170,1440]},{"k":"city","g":6,"price":300,"house":200,"rent":[18,90,270,810,1170,1440]},{"k":"treasure"},{"k":"city","g":6,"price":320,"house":200,"rent":[19,95,285,855,1235,1520]},{"k":"air","price":200},{"k":"surprise"},{"k":"city","g":7,"price":350,"house":200,"rent":[21,105,315,945,1365,1680]},{"k":"tax","tax":75},{"k":"city","g":7,"price":400,"house":200,"rent":[24,120,360,1080,1560,1920]}]'::jsonb $$;

create or replace function public._biz_start(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order jsonb;
  v_cash int;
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
           'dice', '[0,0]'::jsonb, 'doubles', 0, 'log', '[]'::jsonb, 'trade', null),
         deadline = now() + interval '25 seconds', updated_at = now()
   where id = p_game;
  perform public._biz_scores(p_game);
end;
$$;

-- A fee to the bank: with "Vacation cash" on, it waits on the Vacation corner for whoever lands there.
create or replace function public._biz_fee(p_game uuid, p_uid text, p_amount int)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public._biz_pay(p_game, p_uid, null, p_amount);
  update public.party_games
     set state = state || jsonb_build_object('pot', coalesce((state ->> 'pot')::int, 0) + p_amount)
   where id = p_game and coalesce((options ->> 'vacationCash')::boolean, true) and p_amount > 0;
end;
$$;

create or replace function public._biz_rent(p_state jsonb, p_tile int, p_dice int)
returns int
language plpgsql immutable set search_path = ''
as $$
declare
  t jsonb := public._biz_board() -> p_tile;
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
      from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
     where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
    return (t -> 'rent' ->> 0)::int * case when v_all then 2 else 1 end;
  elsif t ->> 'k' = 'air' then
    select count(*) into v_n from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
     where b.x ->> 'k' = 'air' and p_state -> 'owner' ->> (b.i - 1)::text = v_owner;
    return 50 * v_n;
  elsif t ->> 'k' = 'util' then
    select count(*) into v_n from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
     where b.x ->> 'k' = 'util' and p_state -> 'owner' ->> (b.i - 1)::text = v_owner;
    return p_dice * case when v_n = 2 then 10 else 5 end;
  end if;
  return 0;
end;
$$;

create or replace function public._biz_jail(p_game uuid, p_uid text)
returns void
language sql security definer set search_path = ''
as $$
  update public.party_games
     set state = jsonb_set(jsonb_set(state, array['pos', p_uid], '10'::jsonb), array['jail', p_uid], '1'::jsonb) || jsonb_build_object('doubles', 0),
         phase = 'act', deadline = now() + interval '30 seconds'
   where id = p_game;
  select public._biz_log(p_game, jsonb_build_object('t', 'jail', 'u', p_uid));
$$;

-- Move a player to a tile (passing START pays 200) and deal with where they land.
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

-- Out of the game (bankrupt, missed 3 rolls, or voted out): their places go back to the bank. They
-- stay in the room to watch and chat.
create or replace function public._biz_out(p_game uuid, p_uid text, p_why text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_tile text;
begin
  select * into g from public.party_games where id = p_game;
  if coalesce(g.state -> 'out', '[]'::jsonb) ? p_uid then
    return;
  end if;
  for v_tile in select key from jsonb_each_text(g.state -> 'owner') where value = p_uid loop
    g.state := jsonb_set(g.state, '{owner}', (g.state -> 'owner') - v_tile);
    g.state := jsonb_set(g.state, '{level}', coalesce(g.state -> 'level', '{}'::jsonb) - v_tile);
    g.state := jsonb_set(g.state, '{mort}', coalesce(g.state -> 'mort', '{}'::jsonb) - v_tile);
  end loop;
  g.state := jsonb_set(g.state, '{out}', coalesce(g.state -> 'out', '[]'::jsonb) || to_jsonb(p_uid));
  g.state := jsonb_set(g.state, '{outWhy}', coalesce(g.state -> 'outWhy', '{}'::jsonb) || jsonb_build_object(p_uid, p_why));
  if g.state -> 'trade' is not null and jsonb_typeof(g.state -> 'trade') = 'object'
     and (g.state -> 'trade' ->> 'from' = p_uid or g.state -> 'trade' ->> 'to' = p_uid) then
    g.state := g.state || jsonb_build_object('trade', null);
  end if;
  update public.party_games set state = g.state where id = p_game;
  perform public._biz_log(p_game, jsonb_build_object('t', 'out', 'u', p_uid, 'why', p_why));
end;
$$;

create or replace function public._biz_next(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_turn text;
  v_order text[];
  v_n int;
  v_i int;
  v_k int;
  v_next text;
  v_round int;
  v_left int;
begin
  select * into g from public.party_games where id = p_game;
  v_turn := g.state ->> 'turn';
  if coalesce((g.state -> 'cash' ->> v_turn)::int, 0) < 0 then
    perform public._biz_out(p_game, v_turn, 'broke');
  elsif not exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_turn and active) then
    perform public._biz_out(p_game, v_turn, 'left');
  end if;
  select * into g from public.party_games where id = p_game;
  select count(*) into v_left from jsonb_array_elements_text(g.state -> 'order') u
   where not (g.state -> 'out' ? u)
     and exists (select 1 from public.party_players where game_id = p_game and user_id::text = u and active);
  if v_left <= 1 then
    perform public._biz_finish(p_game);
    return;
  end if;
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_i := array_position(v_order, v_turn);
  v_round := (g.state ->> 'round')::int;
  for v_k in 1..v_n loop
    v_next := v_order[((v_i - 1 + v_k) % v_n) + 1];
    exit when not (g.state -> 'out' ? v_next)
          and exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_next and active);
  end loop;
  if array_position(v_order, v_next) <= v_i then
    v_round := v_round + 1;
  end if;
  if coalesce((g.state ->> 'maxRounds')::int, 0) > 0 and v_round > (g.state ->> 'maxRounds')::int then
    perform public._biz_finish(p_game);
    return;
  end if;
  update public.party_games
     set phase = 'roll', turn_no = turn_no + 1, round_no = v_round,
         state = state || jsonb_build_object('turn', v_next, 'doubles', 0, 'round', v_round),
         deadline = now() + interval '25 seconds', updated_at = now()
   where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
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
      update public.party_games set state = jsonb_set(state, array['jail', p_uid], to_jsonb(v_jail + 1)),
             phase = 'act', deadline = now() + interval '30 seconds' where id = p_game;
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

create or replace function public.biz_roll(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
begin
  if g.phase <> 'roll' or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  update public.party_games set state = jsonb_set(state, '{misses}', coalesce(state -> 'misses', '{}'::jsonb) - v_uid::text) where id = p_game;
  perform public._biz_roll(p_game, v_uid::text);
end;
$$;

create or replace function public.biz_bail(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
begin
  if g.phase <> 'roll' or g.state ->> 'turn' is distinct from v_uid::text or coalesce((g.state -> 'jail' ->> v_uid::text)::int, 0) = 0 then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < 50 then
    raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
  end if;
  perform public._biz_fee(p_game, v_uid::text, 50);
  update public.party_games set state = jsonb_set(state, '{jail}', (state -> 'jail') - v_uid::text), updated_at = now() where id = p_game;
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

-- Vote a player out (3+ players still in): when every other player still in has voted, they are out.
create or replace function public.biz_vote_kick(p_game uuid, p_target uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  v_in text[];
  v_votes jsonb;
begin
  select array_agg(u) into v_in from jsonb_array_elements_text(g.state -> 'order') u
   where not (coalesce(g.state -> 'out', '[]'::jsonb) ? u)
     and exists (select 1 from public.party_players where game_id = p_game and user_id::text = u and active);
  if coalesce(array_length(v_in, 1), 0) < 3 or not (v_uid::text = any (v_in)) or not (p_target::text = any (v_in)) or p_target = v_uid then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  v_votes := coalesce(g.state -> 'kick' -> p_target::text, '[]'::jsonb);
  if not (v_votes ? v_uid::text) then
    v_votes := v_votes || to_jsonb(v_uid::text);
  end if;
  update public.party_games set state = jsonb_set(state, array['kick', p_target::text], v_votes), updated_at = now() where id = p_game;
  if (select bool_and(v_votes ? u) from unnest(v_in) u where u <> p_target::text) then
    perform public._biz_out(p_game, p_target::text, 'kicked');
    if g.state ->> 'turn' = p_target::text then
      perform public._biz_next(p_game);
    else
      select * into g from public.party_games where id = p_game;
      if (select count(*) from jsonb_array_elements_text(g.state -> 'order') u where not (g.state -> 'out' ? u)) <= 1 then
        perform public._biz_finish(p_game);
      end if;
    end if;
  end if;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;
grant execute on function public.biz_vote_kick(uuid, uuid) to authenticated;

-- The clock: a missed roll is rolled for you but counts — 3 missed rolls and you are out.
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
    update public.party_games set phase = 'act', deadline = now() + interval '8 seconds' where id = p_game;
    perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
  elsif g.phase = 'act' then
    perform public._biz_next(p_game);
  end if;
end;
$$;

revoke execute on function public._biz_fee(uuid, text, int) from public, anon, authenticated;
revoke execute on function public._biz_out(uuid, text, text) from public, anon, authenticated;
