-- Owner, 2026-12-02: two new party games.
-- 1. Tic Tac Toe ('ttt'): 1 vs 1, X starts (the starter swaps every game), 15 s a move (a missed
--    move is played for you and costs a heart; 3 = out). One game or a series (wins, like the
--    board games). A finished line / draw stays on screen 2.5 s before the next game.
-- 2. Hide & Hunt ('hunt', దాగుడుమూతలు): a 3-floor apartment covered in grass and bushes,
--    6 spots a floor (0–5 ground, 6–11 first, 12–17 second; the stairs and the door are in the
--    middle). Everyone starts at the ground-floor door. A gun lies in one of the 6 corners (secret).
--    Search: walk spot to spot (it takes time — further and up the stairs = longer); whoever reaches
--    the gun first is the hunter. Hide (20 s): everyone else dresses in grass and picks a hiding
--    spot (secret). Hunt (60 s, hiders + 2 shots): the hunter walks to a spot and shoots — everyone
--    hiding there is out. Points: 100 per hit for the hunter, 1 for each round survived (only a
--    tie-break). Most points after the rounds wins.

alter table public.party_games drop constraint party_games_kind_check;
alter table public.party_games add constraint party_games_kind_check
  check (kind in ('seeta', 'show', 'snakes', 'chamma', 'ttt', 'hunt'));
-- Server-only round secrets (the gun's corner). Never returned to any phone.
alter table public.party_games add column if not exists secret jsonb not null default '{}'::jsonb;

create or replace function public._party_board(p_kind text)
returns boolean
language sql immutable set search_path = ''
as $$ select p_kind in ('snakes', 'chamma', 'ttt') $$;

create or replace function public._party_min(p_kind text)
returns int
language sql immutable set search_path = ''
as $$ select case when p_kind in ('snakes', 'chamma', 'ttt', 'hunt') then 2 else 3 end $$;

create or replace function public._party_max(p_kind text)
returns int
language sql immutable set search_path = ''
as $$ select case p_kind when 'seeta' then 15 when 'show' then 10 when 'snakes' then 10 when 'hunt' then 10 when 'ttt' then 2 else 4 end $$;

-- ---------------------------------------------------------------- create

create or replace function public.create_party(p_kind text, p_rounds int, p_entry int default 0, p_options jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind = 'hunt' then least(10, greatest(1, coalesce(p_rounds, 1))) else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
begin
  if p_kind not in ('seeta', 'show', 'snakes', 'chamma', 'ttt', 'hunt') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20
     or (not public._party_board(p_kind) and p_kind <> 'hunt' and v_rounds < 3) then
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

-- ---------------------------------------------------------------- deal

create or replace function public._party_deal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_users uuid[];
  v_n int;
  v_roles text[] := public._seeta_roles();
  v_deck smallint[];
  v_try int := 0;
  v_ok boolean;
  i int;
  v_hand smallint[];
  v_sides int[];
  v_pos jsonb := '{}'::jsonb;
  v_pawns jsonb := '{}'::jsonb;
  v_cut jsonb := '{}'::jsonb;
  v_sidemap jsonb := '{}'::jsonb;
  v_order jsonb := '[]'::jsonb;
  v_start int;
  v_now numeric := extract(epoch from now());
  v_gun int;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_users
    from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_users, 1), 0);
  delete from public.party_secrets where game_id = p_game;

  if g.kind = 'seeta' then
    select array_agg(u order by random()) into v_users from unnest(v_users) u;
    for i in 1..v_n loop
      insert into public.party_secrets (game_id, user_id, role) values (p_game, v_users[i], v_roles[i]);
    end loop;
    update public.party_games
       set status = 'playing', round_no = round_no + 1, phase = 'guess', turn_no = 0,
           state = jsonb_build_object('ramId', v_users[1]),
           deadline = now() + interval '60 seconds', updated_at = now()
     where id = p_game;
  elsif g.kind = 'show' then
    loop
      v_try := v_try + 1;
      select array_agg(c order by random()) into v_deck
        from (select (gs % v_n)::smallint as c from generate_series(0, v_n * 4 - 1) gs) d;
      v_ok := true;
      for i in 0..v_n - 1 loop
        v_hand := v_deck[i * 4 + 1 : i * 4 + 4];
        if v_hand[1] = v_hand[2] and v_hand[2] = v_hand[3] and v_hand[3] = v_hand[4] then
          v_ok := false;
        end if;
      end loop;
      exit when v_ok or v_try > 30;
    end loop;
    for i in 0..v_n - 1 loop
      insert into public.party_secrets (game_id, user_id, hand)
      values (p_game, v_users[i + 1], v_deck[i * 4 + 1 : i * 4 + 4]);
    end loop;
    update public.party_games
       set status = 'playing', round_no = round_no + 1, phase = 'pass', turn_no = 1,
           state = '{}'::jsonb, deadline = now() + interval '20 seconds', updated_at = now()
     where id = p_game;
  elsif g.kind = 'ttt' then
    -- The starter (X) swaps every game.
    v_start := (g.round_no % v_n) + 1;
    v_order := jsonb_build_array(v_users[v_start], v_users[(v_start % v_n) + 1]);
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 1, phase = 'mark',
           state = jsonb_build_object(
             'order', v_order, 'turn', v_order ->> 0,
             'board', '[0,0,0,0,0,0,0,0,0]'::jsonb,
             'marks', jsonb_build_object(v_order ->> 0, 1, v_order ->> 1, 2),
             'misses', '{}'::jsonb, 'line', null, 'result', null, 'winner', null,
             'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners'),
           deadline = now() + interval '15 seconds', updated_at = now()
     where id = p_game;
  elsif g.kind = 'hunt' then
    v_gun := (array[0, 5, 6, 11, 12, 17])[1 + floor(random() * 6)::int];
    for i in 1..v_n loop
      insert into public.party_secrets (game_id, user_id) values (p_game, v_users[i]);
      v_pos := v_pos || jsonb_build_object(v_users[i]::text, jsonb_build_object('from', -1, 'to', -1, 'at', v_now, 'arrive', v_now));
    end loop;
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 0, phase = 'search',
           state = jsonb_build_object('pos', v_pos, 'searched', '[]'::jsonb, 'ends', v_now + 60),
           secret = jsonb_build_object('gun', v_gun),
           deadline = now() + interval '60 seconds', updated_at = now()
     where id = p_game;
  else
    v_sides := case v_n when 2 then array[0, 2] when 3 then array[0, 1, 2] else array[0, 1, 2, 3, 4, 5] end;
    v_start := case when coalesce(g.options ->> 'start', 'enter') = 'board' then 0 else -1 end;
    for i in 1..v_n loop
      v_order := v_order || to_jsonb(v_users[i]::text);
      v_pos := v_pos || jsonb_build_object(v_users[i]::text, 0);
      v_pawns := v_pawns || jsonb_build_object(v_users[i]::text, jsonb_build_array(v_start, v_start, v_start, v_start));
      v_cut := v_cut || jsonb_build_object(v_users[i]::text, false);
      v_sidemap := v_sidemap || jsonb_build_object(v_users[i]::text, v_sides[i]);
    end loop;
    update public.party_players set score = 0 where game_id = p_game;
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 1,
           phase = case when g.kind = 'snakes' then 'turn' else 'throw' end,
           state = case when g.kind = 'snakes'
                     then jsonb_build_object('order', v_order, 'turn', v_users[1]::text, 'pos', v_pos, 'sixes', 0, 'misses', '{}'::jsonb, 'board', public._snl_boards() -> least(14, greatest(0, coalesce((g.options ->> 'board')::int, 0))),
                                             'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners')
                     else jsonb_build_object('order', v_order, 'turn', v_users[1]::text, 'pawns', v_pawns,
                                             'cut', v_cut, 'sides', v_sidemap, 'throw', null, 'misses', '{}'::jsonb,
                                             'start', coalesce(g.options ->> 'start', 'enter'),
                                             'safe', coalesce(g.options ->> 'safe', 'corners'),
                                             'teams', coalesce((g.options ->> 'teams')::boolean, false) and v_n = 4,
                                             'needCut', coalesce((g.options ->> 'needCut')::boolean, true),
                                             'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners')
                   end,
           deadline = now() + interval '20 seconds', updated_at = now()
     where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'round', jsonb_build_object('roundNo', g.round_no + 1));
end;
$$;

-- ---------------------------------------------------------------- Tic Tac Toe

create or replace function public._ttt_apply(p_game uuid, p_uid uuid, p_cell int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_board int[];
  v_mark int;
  v_lines int[][] := array[[1,2,3],[4,5,6],[7,8,9],[1,4,7],[2,5,8],[3,6,9],[1,5,9],[3,5,7]];
  v_line int[];
  i int;
  v_last jsonb;
  v_other text;
begin
  select * into g from public.party_games where id = p_game;
  v_board := public._jints(g.state -> 'board');
  v_mark := (g.state -> 'marks' ->> p_uid::text)::int;
  v_board[p_cell + 1] := v_mark;
  for i in 1..8 loop
    if v_board[v_lines[i][1]] = v_mark and v_board[v_lines[i][2]] = v_mark and v_board[v_lines[i][3]] = v_mark then
      v_line := array[v_lines[i][1] - 1, v_lines[i][2] - 1, v_lines[i][3] - 1];
      exit;
    end if;
  end loop;
  v_last := jsonb_build_object('userId', p_uid, 'cell', p_cell, 'mark', v_mark, 'at', extract(epoch from now()));
  if v_line is not null then
    update public.party_games
       set phase = 'over', turn_no = turn_no + 1,
           state = state || jsonb_build_object('board', to_jsonb(v_board), 'last', v_last, 'line', to_jsonb(v_line), 'result', 'win', 'winner', p_uid),
           deadline = now() + interval '2500 milliseconds', updated_at = now()
     where id = p_game;
  elsif not (0 = any (v_board)) then
    update public.party_games
       set phase = 'over', turn_no = turn_no + 1,
           state = state || jsonb_build_object('board', to_jsonb(v_board), 'last', v_last, 'result', 'draw'),
           deadline = now() + interval '2500 milliseconds', updated_at = now()
     where id = p_game;
  else
    select x into v_other from jsonb_array_elements_text(g.state -> 'order') x where x <> p_uid::text limit 1;
    update public.party_games
       set phase = 'mark', turn_no = turn_no + 1,
           state = state || jsonb_build_object('board', to_jsonb(v_board), 'last', v_last, 'turn', v_other),
           deadline = now() + interval '15 seconds', updated_at = now()
     where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'move', jsonb_build_object('userId', p_uid, 'cell', p_cell));
end;
$$;

create or replace function public.ttt_mark(p_game uuid, p_cell int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'ttt' or g.status <> 'playing' or g.phase <> 'mark' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if p_cell is null or p_cell not between 0 and 8 or (g.state -> 'board' ->> p_cell)::int <> 0 then
    raise exception 'INVALID_CELL' using errcode = 'P0001';
  end if;
  perform public._ttt_apply(p_game, v_uid, p_cell);
end;
$$;
grant execute on function public.ttt_mark(uuid, int) to authenticated;

-- A game's end: a win counts (series → next game at once, last game → result); a draw just deals
-- the next game, or on the last game the most wins take it (all level = shared).
create or replace function public._ttt_after(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_active uuid[];
  v_top int;
  v_low int;
begin
  select * into g from public.party_games where id = p_game;
  if g.state ->> 'result' = 'win' then
    perform public._board_finish_many(p_game, array[(g.state ->> 'winner')::uuid]);
    return;
  end if;
  select coalesce(array_agg(user_id), '{}') into v_active from public.party_players where game_id = p_game and active;
  if g.round_no < g.rounds and coalesce(array_length(v_active, 1), 0) >= 2 then
    perform public._party_deal(p_game);
    return;
  end if;
  select max(coalesce((g.state -> 'wins' ->> u::text)::int, 0)), min(coalesce((g.state -> 'wins' ->> u::text)::int, 0))
    into v_top, v_low from unnest(v_active) u;
  if v_top = v_low then
    perform public._board_finish_many(p_game, v_active);
  else
    perform public._board_finish_many(p_game, '{}'::uuid[]);
  end if;
end;
$$;

create or replace function public._ttt_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_turn uuid;
  v_cell int;
begin
  select * into g from public.party_games where id = p_game;
  if g.phase = 'over' then
    perform public._ttt_after(p_game);
    return;
  end if;
  if g.phase <> 'mark' then
    return;
  end if;
  v_turn := (g.state ->> 'turn')::uuid;
  -- A missed move costs a heart (3 = out → the other player wins); otherwise it is played for them.
  if public._board_miss(p_game, v_turn) then
    perform public._board_check_end(p_game);
    return;
  end if;
  select (o - 1) into v_cell
    from jsonb_array_elements_text(g.state -> 'board') with ordinality t(x, o)
   where x::int = 0 order by random() limit 1;
  perform public._ttt_apply(p_game, v_turn, v_cell);
end;
$$;

-- ---------------------------------------------------------------- Hide & Hunt

-- Seconds to walk from one spot to another (−1 = the ground-floor door). The door and the stairs
-- are in the middle of each floor (x = 2.5); 0.45 s a spot along a floor, 1.1 s a floor of stairs.
create or replace function public._hunt_travel(p_from int, p_to int)
returns numeric
language sql immutable set search_path = ''
as $$
  select (case
    when (case when p_from < 0 then 0 else p_from / 6 end) = p_to / 6
      then abs((case when p_from < 0 then 2.5 else p_from % 6 end) - (p_to % 6)) * 0.45
    else (abs((case when p_from < 0 then 2.5 else p_from % 6 end) - 2.5) + abs((p_to % 6) - 2.5)) * 0.45
         + abs((case when p_from < 0 then 0 else p_from / 6 end) - p_to / 6) * 1.1
  end + 0.3)::numeric
$$;

create or replace function public._hunt_hide_start(p_game uuid, p_hunter uuid, p_searched jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_now numeric := extract(epoch from now());
  v_gun int;
  r record;
begin
  select * into g from public.party_games where id = p_game;
  v_gun := (g.secret ->> 'gun')::int;
  -- Everyone else starts hiding where they stand (they had better move: the hunter saw them).
  for r in select key, value from jsonb_each(coalesce(g.state -> 'pos', '{}'::jsonb)) loop
    update public.party_secrets
       set pick = case when r.key::uuid = p_hunter then null
                       when (r.value ->> 'to')::int < 0 or (r.value ->> 'to')::int = v_gun then 2
                       else (r.value ->> 'to')::int end
     where game_id = p_game and user_id = r.key::uuid;
  end loop;
  update public.party_games
     set phase = 'hide',
         state = jsonb_build_object(
           'hunter', p_hunter, 'gunAt', v_gun, 'searched', p_searched,
           'pos', jsonb_build_object(p_hunter::text, jsonb_build_object('from', v_gun, 'to', v_gun, 'at', v_now, 'arrive', v_now)),
           'killed', '[]'::jsonb, 'log', '[]'::jsonb, 'aim', null, 'shots', 0, 'ends', v_now + 20),
         deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'hunter', jsonb_build_object('userId', p_hunter));
end;
$$;

create or replace function public._hunt_begin(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_hiders int;
begin
  select * into g from public.party_games where id = p_game;
  select count(*) into v_hiders from public.party_players
   where game_id = p_game and active and user_id::text <> g.state ->> 'hunter';
  update public.party_games
     set phase = 'hunt',
         state = state || jsonb_build_object('shots', v_hiders + 2, 'ends', extract(epoch from now()) + 60),
         deadline = now() + interval '60 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'hunt', '{}'::jsonb);
end;
$$;

create or replace function public._hunt_reveal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_hides jsonb;
  v_survivors jsonb;
begin
  select * into g from public.party_games where id = p_game;
  if g.phase = 'reveal' then
    return;
  end if;
  select coalesce(jsonb_object_agg(s.user_id::text, s.pick), '{}'::jsonb) into v_hides
    from public.party_secrets s join public.party_players p using (game_id, user_id)
   where s.game_id = p_game and p.active and s.user_id::text is distinct from g.state ->> 'hunter';
  select coalesce(jsonb_agg(p.user_id::text), '[]'::jsonb) into v_survivors
    from public.party_players p
   where p.game_id = p_game and p.active and p.user_id::text is distinct from g.state ->> 'hunter'
     and not (coalesce(g.state -> 'killed', '[]'::jsonb) ? p.user_id::text);
  -- Surviving a round = 1 point (only breaks ties; a hit is 100).
  update public.party_players set score = score + 1
   where game_id = p_game and v_survivors ? user_id::text;
  update public.party_games
     set phase = 'reveal', state = state || jsonb_build_object('hides', v_hides, 'survivors', v_survivors, 'aim', null),
         deadline = now() + interval '8 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', '{}'::jsonb);
end;
$$;

create or replace function public._hunt_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_now numeric := extract(epoch from now());
  v_gun int;
  v_hunter uuid;
  v_next numeric;
  v_searched jsonb;
  v_to int;
  v_aim int;
  v_hits uuid[];
  v_left int;
  r record;
begin
  select * into g from public.party_games where id = p_game;
  if g.phase = 'search' then
    v_gun := (g.secret ->> 'gun')::int;
    v_searched := coalesce(g.state -> 'searched', '[]'::jsonb);
    for r in
      select key, value from jsonb_each(coalesce(g.state -> 'pos', '{}'::jsonb))
       where (value ->> 'arrive')::numeric <= v_now + 0.05
         and exists (select 1 from public.party_players p where p.game_id = p_game and p.user_id = key::uuid and p.active)
       order by (value ->> 'arrive')::numeric
    loop
      v_to := (r.value ->> 'to')::int;
      if v_to = v_gun then
        v_hunter := r.key::uuid;
        exit;
      elsif v_to = any (array[0, 5, 6, 11, 12, 17]) and not (v_searched @> jsonb_build_array(v_to)) then
        v_searched := v_searched || jsonb_build_array(v_to);
      end if;
    end loop;
    if v_hunter is null and v_now >= (g.state ->> 'ends')::numeric - 0.05 then
      -- Nobody found it in time: the gun picks someone.
      select user_id into v_hunter from public.party_players where game_id = p_game and active order by random() limit 1;
    end if;
    if v_hunter is not null then
      perform public._hunt_hide_start(p_game, v_hunter, v_searched);
      return;
    end if;
    select min((value ->> 'arrive')::numeric) into v_next
      from jsonb_each(g.state -> 'pos') where (value ->> 'arrive')::numeric > v_now + 0.05;
    update public.party_games
       set state = state || jsonb_build_object('searched', v_searched),
           deadline = to_timestamp(least(coalesce(v_next, (g.state ->> 'ends')::numeric), (g.state ->> 'ends')::numeric)),
           updated_at = now()
     where id = p_game;
    if v_searched <> coalesce(g.state -> 'searched', '[]'::jsonb) then
      perform public._party_broadcast(p_game, 'searched', jsonb_build_object('spots', v_searched));
    end if;
  elsif g.phase = 'hide' then
    if v_now >= (g.state ->> 'ends')::numeric - 0.05 then
      perform public._hunt_begin(p_game);
    else
      update public.party_games set deadline = to_timestamp((g.state ->> 'ends')::numeric) where id = p_game;
    end if;
  elsif g.phase = 'hunt' then
    v_aim := (g.state ->> 'aim')::int;
    if v_aim is not null and (g.state -> 'pos' -> (g.state ->> 'hunter') ->> 'arrive')::numeric <= v_now + 0.05 then
      select coalesce(array_agg(s.user_id), '{}') into v_hits
        from public.party_secrets s join public.party_players p using (game_id, user_id)
       where s.game_id = p_game and p.active and s.pick = v_aim
         and s.user_id::text <> g.state ->> 'hunter'
         and not (coalesce(g.state -> 'killed', '[]'::jsonb) ? s.user_id::text);
      update public.party_players set score = score + 100 * coalesce(array_length(v_hits, 1), 0)
       where game_id = p_game and user_id = (g.state ->> 'hunter')::uuid;
      update public.party_games
         set state = state || jsonb_build_object(
               'aim', null,
               'killed', coalesce(state -> 'killed', '[]'::jsonb) || coalesce((select jsonb_agg(h::text) from unnest(v_hits) h), '[]'::jsonb),
               'log', coalesce(state -> 'log', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('spot', v_aim, 'hits', to_jsonb(v_hits::text[]), 'at', v_now))),
             updated_at = now()
       where id = p_game;
      perform public._party_broadcast(p_game, 'shot', jsonb_build_object('spot', v_aim, 'hits', to_jsonb(v_hits::text[])));
      select * into g from public.party_games where id = p_game;
    end if;
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and p.user_id::text <> g.state ->> 'hunter'
       and not (coalesce(g.state -> 'killed', '[]'::jsonb) ? p.user_id::text);
    if v_left = 0 or (coalesce((g.state ->> 'shots')::int, 0) <= 0 and g.state ->> 'aim' is null)
       or v_now >= (g.state ->> 'ends')::numeric - 0.05 then
      perform public._hunt_reveal(p_game);
      return;
    end if;
    update public.party_games
       set deadline = to_timestamp(case when g.state ->> 'aim' is not null
                                        then least((g.state ->> 'ends')::numeric, (g.state -> 'pos' -> (g.state ->> 'hunter') ->> 'arrive')::numeric)
                                        else (g.state ->> 'ends')::numeric end)
     where id = p_game;
  end if;
end;
$$;

-- Walk (search), pick a hiding spot (hide), or walk + shoot (hunter, hunt).
create or replace function public.hunt_go(p_game uuid, p_spot int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_now numeric := extract(epoch from now());
  v_p jsonb;
  v_from int;
  v_arrive numeric;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'hunt' or g.status <> 'playing' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_spot is null or p_spot not between 0 and 17 then
    raise exception 'INVALID_SPOT' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid and active) then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  if g.phase = 'search' then
    v_p := g.state -> 'pos' -> v_uid::text;
    if v_p is not null and (v_p ->> 'arrive')::numeric > v_now + 0.25 then
      raise exception 'STILL_MOVING' using errcode = 'P0001';
    end if;
    v_from := coalesce((v_p ->> 'to')::int, -1);
    if v_from = p_spot then
      return;
    end if;
    v_arrive := v_now + public._hunt_travel(v_from, p_spot);
    update public.party_games
       set state = jsonb_set(state, array['pos', v_uid::text], jsonb_build_object('from', v_from, 'to', p_spot, 'at', v_now, 'arrive', v_arrive)),
           deadline = least(deadline, to_timestamp(v_arrive)), updated_at = now()
     where id = p_game;
    perform public._party_broadcast(p_game, 'walk', jsonb_build_object('userId', v_uid, 'to', p_spot));
  elsif g.phase = 'hide' then
    if g.state ->> 'hunter' = v_uid::text then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    if p_spot = (g.state ->> 'gunAt')::int then
      raise exception 'SPOT_TAKEN' using errcode = 'P0001';
    end if;
    update public.party_secrets set pick = p_spot where game_id = p_game and user_id = v_uid;
  elsif g.phase = 'hunt' then
    if g.state ->> 'hunter' is distinct from v_uid::text then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    if g.state ->> 'aim' is not null then
      raise exception 'STILL_MOVING' using errcode = 'P0001';
    end if;
    if coalesce((g.state ->> 'shots')::int, 0) <= 0 then
      raise exception 'NO_SHOTS' using errcode = 'P0001';
    end if;
    v_from := (g.state -> 'pos' -> v_uid::text ->> 'to')::int;
    v_arrive := v_now + public._hunt_travel(v_from, p_spot);
    update public.party_games
       set state = jsonb_set(state, array['pos', v_uid::text], jsonb_build_object('from', v_from, 'to', p_spot, 'at', v_now, 'arrive', v_arrive))
                   || jsonb_build_object('aim', p_spot, 'shots', (state ->> 'shots')::int - 1),
           deadline = least(deadline, to_timestamp(v_arrive)), updated_at = now()
     where id = p_game;
    perform public._party_broadcast(p_game, 'walk', jsonb_build_object('userId', v_uid, 'to', p_spot));
  else
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
end;
$$;
grant execute on function public.hunt_go(uuid, int) to authenticated;

-- ---------------------------------------------------------------- clock + leaving

create or replace function public._party_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_target uuid;
  v_turn uuid;
  v_best int := -1;
  v_best_idx int := -2;
  v_turn_no int;
  r record;
begin
  select * into g from public.party_games where id = p_game for update skip locked;
  if g.id is null or g.status <> 'playing' or g.deadline is null or g.deadline > now() then
    return;
  end if;
  if g.kind = 'hunt' and g.phase <> 'reveal' then
    perform public._hunt_tick(p_game);
    return;
  end if;
  if g.kind = 'ttt' then
    perform public._ttt_tick(p_game);
    return;
  end if;
  if g.phase = 'guess' then
    select user_id into v_target from public.party_players
     where game_id = p_game and active and user_id <> (g.state ->> 'ramId')::uuid
     order by random() limit 1;
    perform public._seeta_reveal(p_game, v_target);
  elsif g.phase = 'pass' then
    v_turn_no := g.turn_no;
    for r in
      select p.user_id from public.party_players p join public.party_secrets s using (game_id, user_id)
       where p.game_id = p_game and p.active
         and not (coalesce(g.state -> 'shows', '[]'::jsonb) ? p.user_id::text)
         and s.hand[1] = s.hand[2] and s.hand[2] = s.hand[3] and s.hand[3] = s.hand[4]
       order by random()
    loop
      select * into g from public.party_games where id = p_game;
      exit when g.phase <> 'pass';
      perform public._show_out(p_game, r.user_id);
    end loop;
    select * into g from public.party_games where id = p_game;
    if g.status = 'playing' and g.phase = 'pass' and g.turn_no = v_turn_no then
      perform public._show_rotate(p_game);
    end if;
  elsif g.phase = 'show' then
    perform public._show_finish(p_game);
  elsif g.phase = 'reveal' then
    perform public._party_after_reveal(p_game);
  elsif g.phase in ('turn', 'throw', 'move') then
    v_turn := (g.state ->> 'turn')::uuid;
    if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_turn and active) then
      if not public._board_check_end(p_game) then perform public._board_next(p_game); end if;
      return;
    end if;
    if public._board_miss(p_game, v_turn) then
      if not public._board_check_end(p_game) then perform public._board_next(p_game); end if;
      return;
    end if;
    select * into g from public.party_games where id = p_game;
    if g.phase = 'turn' then
      perform public._snakes_roll(p_game, v_turn);
    elsif g.phase = 'throw' then
      perform public._chamma_throw(p_game, v_turn);
    else
      select (o ->> 'pawn')::int, (o ->> 'count')::int into v_best, v_best_idx
        from jsonb_array_elements(public._chamma_options(g.state, v_turn)) o
       order by (o ->> 'to')::int desc, (o ->> 'count')::int asc
       limit 1;
      if v_best is not null and v_best >= 0 then
        perform public._chamma_move_group(p_game, v_turn, v_best, v_best_idx);
      else
        perform public._board_next(p_game);
      end if;
    end if;
  end if;
end;
$$;

create or replace function public._party_drop(p_game uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_next uuid;
  v_shows jsonb;
  v_left int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.status in ('lobby', 'finished') then
    delete from public.party_players where game_id = p_game and user_id = p_user;
  else
    update public.party_players set active = false where game_id = p_game and user_id = p_user;
    delete from public.party_secrets where game_id = p_game and user_id = p_user;
  end if;
  if g.host_id = p_user then
    select user_id into v_next from public.party_players
     where game_id = p_game and active order by seat limit 1;
    if v_next is null then
      update public.party_games set status = 'closed', deadline = null, updated_at = now() where id = p_game;
    else
      update public.party_games set host_id = v_next, updated_at = now() where id = p_game;
    end if;
  end if;
  perform public._party_broadcast(p_game, 'players', jsonb_build_object('left', p_user));
  perform public._party_check_players(p_game);
  if (select status from public.party_games where id = p_game) <> 'playing' then
    return;
  end if;
  if g.kind = 'show' and g.phase = 'pass' then
    v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
    if v_left <= 1 then
      perform public._show_finish(p_game);
    elsif not exists (select 1 from public.party_players p join public.party_secrets s using (game_id, user_id)
                       where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text) and s.pick is null) then
      perform public._show_rotate(p_game);
    end if;
  elsif g.kind = 'hunt' and g.phase in ('hide', 'hunt') then
    -- The hunter left, or nobody is left to find: the round ends.
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and p.user_id::text <> g.state ->> 'hunter'
       and not (coalesce(g.state -> 'killed', '[]'::jsonb) ? p.user_id::text);
    if g.state ->> 'hunter' = p_user::text or v_left = 0 then
      perform public._hunt_reveal(p_game);
    end if;
  elsif public._party_board(g.kind) and g.state ->> 'turn' = p_user::text then
    perform public._board_next(p_game);
  end if;
end;
$$;

-- The board games' "next turn" knows Tic Tac Toe's phase and timer too.
create or replace function public._board_next(p_game uuid, p_same boolean default false)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order text[];
  v_n int;
  v_i int;
  v_k int;
  v_next text;
  v_ok boolean;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_next := g.state ->> 'turn';
  v_ok := exists (select 1 from public.party_players where game_id = p_game and user_id = v_next::uuid and active)
          and not (g.kind = 'chamma' and (select bool_and(x = 24) from unnest(public._jints(g.state -> 'pawns' -> v_next)) x));
  if not p_same or not v_ok then
    v_i := array_position(v_order, g.state ->> 'turn');
    for v_k in 1..v_n loop
      v_next := v_order[((coalesce(v_i, 0) - 1 + v_k) % v_n) + 1];
      exit when exists (select 1 from public.party_players where game_id = p_game and user_id = v_next::uuid and active)
            and not (g.kind = 'chamma' and (select bool_and(x = 24) from unnest(public._jints(g.state -> 'pawns' -> v_next)) x));
    end loop;
  end if;
  update public.party_games
     set phase = case g.kind when 'snakes' then 'turn' when 'ttt' then 'mark' else 'throw' end,
         state = state || jsonb_build_object('turn', v_next, 'throw', null,
                                             'sixes', case when p_same then coalesce((state ->> 'sixes')::int, 0) else 0 end),
         deadline = now() + case when g.kind = 'ttt' then interval '15 seconds' else interval '20 seconds' end, updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
end;
$$;

revoke execute on function public._ttt_apply(uuid, uuid, int) from public, anon, authenticated;
revoke execute on function public._ttt_after(uuid) from public, anon, authenticated;
revoke execute on function public._ttt_tick(uuid) from public, anon, authenticated;
revoke execute on function public._hunt_travel(int, int) from public, anon, authenticated;
revoke execute on function public._hunt_hide_start(uuid, uuid, jsonb) from public, anon, authenticated;
revoke execute on function public._hunt_begin(uuid) from public, anon, authenticated;
revoke execute on function public._hunt_reveal(uuid) from public, anon, authenticated;
revoke execute on function public._hunt_tick(uuid) from public, anon, authenticated;
