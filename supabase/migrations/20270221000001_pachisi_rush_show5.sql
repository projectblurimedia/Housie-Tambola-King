-- Party games, round 2026-12-16 (owner):
--  • Snakes & Ladders and Ashta Chamma are removed (games, history, functions).
--  • Royal Pachisi (kind 'ludo'): the classic race of four tokens round a cross board, 2–4 players.
--  • Colour Rush (kind 'rush'): a shedding card game — match the colour or the number, action cards,
--    wild cards, "Last card!" — 2–8 players. Own name and own card art.
--  • Show: built-in cards are only Colours and Symbols; own cards (custom) need Premium; 4 or 5 cards
--    a hand (five of a kind with 5).
--  • Store: the premium Ashta Chamma boards become Pachisi boards (same numbers 1–10, packs 11–24) and
--    the premium Snakes boards become Colour Rush card designs (same numbers 9–19, packs 20–33).

-- ───────────────────────── Remove the old games ─────────────────────────
delete from public.party_games where kind in ('snakes', 'chamma');
delete from public.party_history where kind in ('snakes', 'chamma');

do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname ~ '^_?(snakes|snl|chamma)_'
  loop
    execute 'drop function ' || r.sig;
  end loop;
end $$;

alter table public.party_games drop constraint party_games_kind_check;
alter table public.party_games add constraint party_games_kind_check
  check (kind = any (array['spy', 'show', 'ludo', 'rush', 'draw', 'biz']));

-- Store: board looks move to the new games (nobody owned one).
alter table public.store_items drop constraint store_items_kind_check;
update public.store_items set kind = 'ludo' where kind = 'chamma';
update public.store_items set kind = 'rush' where kind = 'snakes';
alter table public.store_items add constraint store_items_kind_check
  check (kind = any (array['theme', 'ticket', 'celebration', 'ludo', 'rush', 'showBack', 'spyCard', 'biz', 'draw', 'frame', 'badge', 'bundle', 'pass']));

create or replace function public._party_board(p_kind text)
returns boolean language sql immutable set search_path = '' as $$ select p_kind in ('ludo', 'rush') $$;

create or replace function public._party_max(p_kind text)
returns integer language sql immutable set search_path = '' as $$
  select case p_kind when 'spy' then 12 when 'show' then 10 when 'ludo' then 4 when 'rush' then 8
                     when 'draw' then 12 when 'biz' then 6 else 4 end
$$;

create or replace function public._party_min(p_kind text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_kind in ('ludo', 'rush', 'draw', 'biz') then 2 else 3 end
$$;

-- Board looks: 0 = free; Pachisi 1–10 premium, 11–24 theme packs; Colour Rush 9–19 premium, 20–33 packs.
create or replace function public._board_ok(p_uid uuid, p_kind text, p_n integer)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_code text;
  v_from int := case p_kind when 'rush' then 20 when 'ludo' then 11 when 'biz' then 17 when 'draw' then 11 end;
begin
  if p_n is null or p_n <= 0 then
    return true;
  end if;
  if v_from is not null and p_n between v_from and v_from + 13 then
    return public._look_ok(p_uid, 'PK' || lpad((p_n - v_from + 1)::text, 2, '0'));
  end if;
  select code into v_code from public.store_items where kind = p_kind and item_key = p_n::text;
  return v_code is not null and public._look_ok(p_uid, v_code);
end;
$$;

-- ───────────────────────── Shared turn helpers ─────────────────────────
create or replace function public._board_check_end(p_game uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_active uuid[];
begin
  select * into g from public.party_games where id = p_game;
  if g.status <> 'playing' then
    return true;
  end if;
  select coalesce(array_agg(user_id order by seat), '{}') into v_active from public.party_players where game_id = p_game and active;
  if coalesce(array_length(v_active, 1), 0) < 2 then
    perform public._board_finish_many(p_game, v_active);
    return true;
  end if;
  return false;
end;
$$;

-- Pachisi: the next player (or the same one again after a six / capture / token home).
create or replace function public._board_next(p_game uuid, p_same boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_order text[];
  v_n int;
  v_i int;
  v_k int;
  v_next text;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind = 'rush' then
    perform public._rush_next(p_game, 0);
    return;
  end if;
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_next := g.state ->> 'turn';
  if not p_same or not exists (select 1 from public.party_players where game_id = p_game and user_id = v_next::uuid and active) then
    v_i := array_position(v_order, g.state ->> 'turn');
    for v_k in 1..v_n loop
      v_next := v_order[((coalesce(v_i, 0) - 1 + v_k) % v_n) + 1];
      exit when exists (select 1 from public.party_players where game_id = p_game and user_id = v_next::uuid and active);
    end loop;
  end if;
  update public.party_games
     set phase = 'roll',
         state = state || jsonb_build_object('turn', v_next, 'roll', null,
                                             'sixes', case when p_same and v_next = g.state ->> 'turn' then coalesce((state ->> 'sixes')::int, 0) else 0 end),
         deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
end;
$$;

-- ───────────────────────── Royal Pachisi ─────────────────────────
-- Token progress: -1 = in the yard, 0–50 = round the track (0 = own start square), 51–55 = own home
-- column, 56 = home. Track square = (side × 13 + progress) mod 52. Safe squares: the four starts and
-- the four stars (8, 21, 34, 47) — unless the host turned safe stars off.
create or replace function public._ludo_square(p_side int, p_prog int)
returns int language sql immutable set search_path = '' as $$
  select case when p_prog between 0 and 50 then (p_side * 13 + p_prog) % 52 end
$$;

create or replace function public._ludo_safe(p_square int, p_stars boolean)
returns boolean language sql immutable set search_path = '' as $$
  select p_square in (0, 13, 26, 39) or (p_stars and p_square in (8, 21, 34, 47))
$$;

-- Legal moves for a roll: [{token, from, to}]
create or replace function public._ludo_options(p_state jsonb, p_uid uuid, p_roll int)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  v_tok int[] := public._jints(p_state -> 'tokens' -> p_uid::text);
  v jsonb := '[]'::jsonb;
  i int;
begin
  for i in 1..4 loop
    if v_tok[i] = -1 then
      if p_roll = 6 then
        v := v || jsonb_build_object('token', i - 1, 'from', -1, 'to', 0);
      end if;
    elsif v_tok[i] < 56 and v_tok[i] + p_roll <= 56 then
      v := v || jsonb_build_object('token', i - 1, 'from', v_tok[i], 'to', v_tok[i] + p_roll);
    end if;
  end loop;
  return v;
end;
$$;

create or replace function public._ludo_move(p_game uuid, p_uid uuid, p_token int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_roll int;
  v_tok int[];
  v_side int;
  v_from int;
  v_to int;
  v_sq int;
  v_stars boolean;
  v_other text;
  v_op int[];
  v_oside int;
  v_captured jsonb := '[]'::jsonb;
  j int;
  v_sixes int;
begin
  select * into g from public.party_games where id = p_game;
  v_roll := (g.state ->> 'roll')::int;
  if p_token is null or p_token not between 0 and 3 or v_roll is null then
    raise exception 'INVALID_MOVE' using errcode = 'P0001';
  end if;
  if not exists (select 1 from jsonb_array_elements(public._ludo_options(g.state, p_uid, v_roll)) o where (o ->> 'token')::int = p_token) then
    raise exception 'INVALID_MOVE' using errcode = 'P0001';
  end if;
  v_tok := public._jints(g.state -> 'tokens' -> p_uid::text);
  v_side := (g.state -> 'sides' ->> p_uid::text)::int;
  v_stars := coalesce((g.state ->> 'stars')::boolean, true);
  v_from := v_tok[p_token + 1];
  v_to := case when v_from = -1 then 0 else v_from + v_roll end;
  v_tok[p_token + 1] := v_to;
  v_sq := public._ludo_square(v_side, v_to);
  -- Landing on another player's token (not on a safe square) sends it back to its yard.
  if v_sq is not null and not public._ludo_safe(v_sq, v_stars) then
    for v_other in select jsonb_object_keys(g.state -> 'tokens') loop
      continue when v_other = p_uid::text;
      v_oside := (g.state -> 'sides' ->> v_other)::int;
      v_op := public._jints(g.state -> 'tokens' -> v_other);
      for j in 1..4 loop
        if public._ludo_square(v_oside, v_op[j]) = v_sq then
          v_captured := v_captured || jsonb_build_object('userId', v_other, 'token', j - 1, 'from', v_op[j]);
          v_op[j] := -1;
        end if;
      end loop;
      g.state := jsonb_set(g.state, array['tokens', v_other], to_jsonb(v_op));
      update public.party_players set score = (select coalesce(sum(greatest(x, 0)), 0) from unnest(v_op) x)
       where game_id = p_game and user_id = v_other::uuid;
    end loop;
  end if;
  v_sixes := coalesce((g.state ->> 'sixes')::int, 0);
  g.state := jsonb_set(g.state, array['tokens', p_uid::text], to_jsonb(v_tok))
             || jsonb_build_object('last', jsonb_build_object('userId', p_uid, 'token', p_token, 'from', v_from, 'to', v_to,
                                                              'roll', v_roll, 'captured', v_captured, 'at', extract(epoch from now())));
  update public.party_games set state = g.state, updated_at = now() where id = p_game;
  update public.party_players set score = (select coalesce(sum(greatest(x, 0)), 0) from unnest(v_tok) x)
   where game_id = p_game and user_id = p_uid;
  perform public._party_broadcast(p_game, 'move', jsonb_build_object('userId', p_uid, 'token', p_token, 'from', v_from, 'to', v_to, 'captured', v_captured));
  if (select bool_and(x = 56) from unnest(v_tok) x) then
    perform public._board_finish(p_game, p_uid);
    return;
  end if;
  -- Another roll after a six, a capture or a token reaching home.
  perform public._board_next(p_game, (v_roll = 6 and v_sixes < 3) or jsonb_array_length(v_captured) > 0 or v_to = 56);
end;
$$;

create or replace function public._ludo_roll(p_game uuid, p_uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_roll int := 1 + floor(random() * 6)::int;
  v_sixes int;
  v_opts jsonb;
begin
  select * into g from public.party_games where id = p_game;
  v_sixes := case when v_roll = 6 then coalesce((g.state ->> 'sixes')::int, 0) + 1 else 0 end;
  v_opts := public._ludo_options(g.state, p_uid, v_roll);
  update public.party_games
     set state = state || jsonb_build_object('roll', v_roll, 'sixes', v_sixes,
                   'rolled', jsonb_build_object('userId', p_uid, 'roll', v_roll, 'lost', v_sixes >= 3,
                                                'none', jsonb_array_length(v_opts) = 0, 'at', extract(epoch from now()))),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'roll', jsonb_build_object('userId', p_uid, 'roll', v_roll));
  if v_sixes >= 3 then
    -- Three sixes in a row: the turn is lost.
    perform public._board_next(p_game, false);
  elsif jsonb_array_length(v_opts) = 0 then
    perform public._board_next(p_game, false);
  elsif jsonb_array_length(v_opts) = 1 then
    perform public._ludo_move(p_game, p_uid, (v_opts -> 0 ->> 'token')::int);
  else
    update public.party_games set phase = 'move', deadline = now() + interval '20 seconds' where id = p_game;
  end if;
end;
$$;

create or replace function public.ludo_roll(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'ludo' or g.status <> 'playing' or g.phase <> 'roll' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  perform public._ludo_roll(p_game, v_uid);
end;
$$;

create or replace function public.ludo_move(p_game uuid, p_token int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'ludo' or g.status <> 'playing' or g.phase <> 'move' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  perform public._ludo_move(p_game, v_uid, p_token);
end;
$$;

-- Time ran out: roll for them / make the best move (capture first, then the furthest).
create or replace function public._ludo_tick(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_turn uuid;
  v_best int;
begin
  select * into g from public.party_games where id = p_game;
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
  if g.phase = 'roll' then
    perform public._ludo_roll(p_game, v_turn);
  else
    select (o ->> 'token')::int into v_best
      from jsonb_array_elements(public._ludo_options(g.state, v_turn, (g.state ->> 'roll')::int)) o
     order by (o ->> 'to')::int desc
     limit 1;
    if v_best is null then
      perform public._board_next(p_game);
    else
      perform public._ludo_move(p_game, v_turn, v_best);
    end if;
  end if;
end;
$$;

-- ───────────────────────── Colour Rush ─────────────────────────
-- Card = colour × 16 + value: colours 0–3; values 0–9, 10 skip, 11 reverse, 12 draw two.
-- 64 = wild, 65 = wild draw four. 108 cards: per colour one 0, two of 1–9 and of each action.
create or replace function public._rush_deck()
returns smallint[] language sql volatile set search_path = '' as $$
  select array_agg(c order by random())
    from (
      select (col * 16)::smallint as c from generate_series(0, 3) col
      union all
      select (col * 16 + v)::smallint from generate_series(0, 3) col, generate_series(1, 12) v, generate_series(1, 2)
      union all
      select 64::smallint from generate_series(1, 4)
      union all
      select 65::smallint from generate_series(1, 4)
    ) d
$$;

create or replace function public._rush_can(p_state jsonb, p_card int)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  v_top int := (p_state ->> 'top')::int;
  v_pending int := coalesce((p_state ->> 'pending')::int, 0);
  v_stack boolean := coalesce((p_state ->> 'stack')::boolean, true);
begin
  if v_pending > 0 then
    -- A +2 / +4 waiting: only stack another one on it (when stacking is on).
    return v_stack and (p_card = 65 or (p_card < 64 and p_card % 16 = 12 and p_state ->> 'pendingKind' = '2'));
  end if;
  if p_card >= 64 then
    return true;
  end if;
  return p_card / 16 = (p_state ->> 'color')::int or (v_top < 64 and p_card % 16 = v_top % 16);
end;
$$;

-- Draws n cards for a player (shuffling the played pile back in when the deck runs out).
create or replace function public._rush_take(p_game uuid, p_uid uuid, p_n int)
returns smallint[] language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_deck smallint[];
  v_disc smallint[];
  v_got smallint[] := '{}';
  i int;
begin
  select * into g from public.party_games where id = p_game;
  v_deck := coalesce((select array_agg(x::smallint order by o) from jsonb_array_elements_text(g.secret -> 'deck') with ordinality t(x, o)), '{}');
  v_disc := coalesce((select array_agg(x::smallint order by o) from jsonb_array_elements_text(g.secret -> 'discard') with ordinality t(x, o)), '{}');
  for i in 1..p_n loop
    if coalesce(array_length(v_deck, 1), 0) = 0 then
      exit when coalesce(array_length(v_disc, 1), 0) = 0;
      select array_agg(x order by random()) into v_deck from unnest(v_disc) x;
      v_disc := '{}';
    end if;
    v_got := v_got || v_deck[1];
    v_deck := v_deck[2:];
  end loop;
  update public.party_games set secret = jsonb_build_object('deck', to_jsonb(v_deck), 'discard', to_jsonb(v_disc)) where id = p_game;
  update public.party_secrets set hand = coalesce(hand, '{}') || v_got where game_id = p_game and user_id = p_uid;
  update public.party_games
     set state = jsonb_set(state, array['counts', p_uid::text],
                           to_jsonb((select coalesce(array_length(hand, 1), 0) from public.party_secrets where game_id = p_game and user_id = p_uid)))
   where id = p_game;
  return v_got;
end;
$$;

-- Next player in the current direction, skipping p_skip players (Skip / Reverse with two).
create or replace function public._rush_next(p_game uuid, p_skip int default 0)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_order text[];
  v_n int;
  v_i int;
  v_dir int;
  v_next text;
  v_left int;
  v_k int := 0;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_dir := coalesce((g.state ->> 'dir')::int, 1);
  v_i := coalesce(array_position(v_order, g.state ->> 'turn'), 1);
  v_left := p_skip + 1;
  while v_left > 0 and v_k < v_n * 3 loop
    v_k := v_k + 1;
    v_i := ((v_i - 1 + v_dir) % v_n + v_n) % v_n + 1;
    if exists (select 1 from public.party_players where game_id = p_game and user_id = v_order[v_i]::uuid and active) then
      v_left := v_left - 1;
    end if;
  end loop;
  v_next := v_order[v_i];
  update public.party_games
     set phase = 'play',
         state = (state - 'drawnIdx') || jsonb_build_object('turn', v_next),
         deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
end;
$$;

create or replace function public._rush_deal(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_users uuid[];
  v_n int;
  v_deck smallint[] := public._rush_deck();
  v_size int;
  v_counts jsonb := '{}'::jsonb;
  v_order jsonb := '[]'::jsonb;
  v_top smallint;
  v_pos int;
  i int;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_users from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_users, 1), 0);
  v_size := case when (g.options ->> 'hand')::int = 5 then 5 else 7 end;
  for i in 1..v_n loop
    insert into public.party_secrets (game_id, user_id, hand) values (p_game, v_users[i], v_deck[(i - 1) * v_size + 1 : i * v_size]);
    v_counts := v_counts || jsonb_build_object(v_users[i]::text, v_size);
    v_order := v_order || to_jsonb(v_users[i]::text);
  end loop;
  v_deck := v_deck[v_n * v_size + 1:];
  -- The first face-up card is a plain number card.
  select min(o) into v_pos from unnest(v_deck) with ordinality t(c, o) where c < 64 and c % 16 <= 9;
  v_top := v_deck[v_pos];
  v_deck := v_deck[:v_pos - 1] || v_deck[v_pos + 1:];
  update public.party_players set score = 0 where game_id = p_game;
  update public.party_games
     set status = 'playing', round_no = g.round_no + 1, turn_no = 1, phase = 'play',
         secret = jsonb_build_object('deck', to_jsonb(v_deck), 'discard', '[]'::jsonb),
         state = jsonb_build_object('order', v_order, 'turn', v_users[1 + (g.round_no % v_n)]::text, 'dir', 1,
                                    'top', v_top, 'color', v_top / 16, 'pending', 0, 'pendingKind', null,
                                    'stack', coalesce((g.options ->> 'stack')::boolean, true),
                                    'counts', v_counts, 'misses', '{}'::jsonb, 'last', null,
                                    'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners'),
         deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
end;
$$;

-- Plays a card (index in my hand). Wilds take the chosen colour; p_last = I called "Last card!".
create or replace function public._rush_play(p_game uuid, p_uid uuid, p_index int, p_color int, p_last boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_hand smallint[];
  v_card int;
  v_color int;
  v_skip int := 0;
  v_dir int;
  v_pending int;
  v_kind text;
  v_disc jsonb;
  v_active int;
  v_penalty boolean := false;
begin
  select * into g from public.party_games where id = p_game;
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = p_uid;
  if p_index is null or p_index < 0 or p_index >= coalesce(array_length(v_hand, 1), 0) then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  if g.phase = 'drawn' and p_index <> (g.state ->> 'drawnIdx')::int then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  v_card := v_hand[p_index + 1];
  if not public._rush_can(g.state, v_card) then
    raise exception 'CANT_PLAY_CARD' using errcode = 'P0001';
  end if;
  if v_card >= 64 then
    if p_color is null or p_color not between 0 and 3 then
      raise exception 'PICK_A_COLOUR' using errcode = 'P0001';
    end if;
    v_color := p_color;
  else
    v_color := v_card / 16;
  end if;
  v_hand := v_hand[:p_index] || v_hand[p_index + 2:];
  update public.party_secrets set hand = v_hand where game_id = p_game and user_id = p_uid;
  v_disc := coalesce(g.secret -> 'discard', '[]'::jsonb) || to_jsonb((g.state ->> 'top')::int);
  update public.party_games set secret = jsonb_set(coalesce(secret, '{}'::jsonb), '{discard}', v_disc) where id = p_game;
  v_dir := coalesce((g.state ->> 'dir')::int, 1);
  v_pending := coalesce((g.state ->> 'pending')::int, 0);
  v_kind := g.state ->> 'pendingKind';
  select count(*) into v_active from public.party_players where game_id = p_game and active;
  if v_card = 65 then
    v_pending := v_pending + 4; v_kind := '4';
  elsif v_card < 64 and v_card % 16 = 12 then
    v_pending := v_pending + 2; v_kind := '2';
  elsif v_card < 64 and v_card % 16 = 10 then
    v_skip := 1;
  elsif v_card < 64 and v_card % 16 = 11 then
    if v_active <= 2 then v_skip := 1; else v_dir := -v_dir; end if;
  end if;
  update public.party_games
     set state = state || jsonb_build_object('top', v_card, 'color', v_color, 'dir', v_dir, 'pending', v_pending, 'pendingKind', v_kind,
                                             'counts', coalesce(state -> 'counts', '{}'::jsonb) || jsonb_build_object(p_uid::text, coalesce(array_length(v_hand, 1), 0)),
                                             'last', jsonb_build_object('userId', p_uid, 'action', 'play', 'card', v_card, 'color', v_color,
                                                                        'at', extract(epoch from now()))),
         turn_no = turn_no + 1, updated_at = now()
   where id = p_game;
  -- One card left without calling "Last card!": two cards as a penalty.
  if coalesce(array_length(v_hand, 1), 0) = 1 and not coalesce(p_last, false) then
    perform public._rush_take(p_game, p_uid, 2);
    v_penalty := true;
    update public.party_games set state = jsonb_set(state, '{last,penalty}', 'true'::jsonb) where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'card', jsonb_build_object('userId', p_uid, 'card', v_card, 'color', v_color, 'penalty', v_penalty,
                                                                    'last', coalesce(array_length(v_hand, 1), 0) = 1 and not v_penalty));
  if coalesce(array_length(v_hand, 1), 0) = 0 then
    update public.party_players set score = score + 1 where game_id = p_game and user_id = p_uid;
    perform public._board_finish(p_game, p_uid);
    return;
  end if;
  perform public._rush_next(p_game, v_skip);
end;
$$;

-- Draw: takes every waiting +2 / +4 (and the turn passes), or one card — playable at once or pass.
create or replace function public._rush_draw(p_game uuid, p_uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_pending int;
  v_got smallint[];
  v_n int;
begin
  select * into g from public.party_games where id = p_game;
  v_pending := coalesce((g.state ->> 'pending')::int, 0);
  if v_pending > 0 then
    v_got := public._rush_take(p_game, p_uid, v_pending);
    update public.party_games
       set state = state || jsonb_build_object('pending', 0, 'pendingKind', null,
                     'last', jsonb_build_object('userId', p_uid, 'action', 'draw', 'n', coalesce(array_length(v_got, 1), 0), 'at', extract(epoch from now()))),
           updated_at = now()
     where id = p_game;
    perform public._party_broadcast(p_game, 'draw', jsonb_build_object('userId', p_uid, 'n', coalesce(array_length(v_got, 1), 0)));
    perform public._rush_next(p_game, 0);
    return;
  end if;
  v_got := public._rush_take(p_game, p_uid, 1);
  select * into g from public.party_games where id = p_game;
  update public.party_games
     set state = state || jsonb_build_object('last', jsonb_build_object('userId', p_uid, 'action', 'draw', 'n', 1, 'at', extract(epoch from now()))),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'draw', jsonb_build_object('userId', p_uid, 'n', 1));
  if coalesce(array_length(v_got, 1), 0) = 1 and public._rush_can(g.state, v_got[1]) then
    select array_length(hand, 1) into v_n from public.party_secrets where game_id = p_game and user_id = p_uid;
    update public.party_games
       set phase = 'drawn', state = state || jsonb_build_object('drawnIdx', v_n - 1), deadline = now() + interval '12 seconds'
     where id = p_game;
  else
    perform public._rush_next(p_game, 0);
  end if;
end;
$$;

create or replace function public.rush_play(p_game uuid, p_index int, p_color int default null, p_last boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'rush' or g.status <> 'playing' or g.phase not in ('play', 'drawn') then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  perform public._rush_play(p_game, v_uid, p_index, p_color, p_last);
end;
$$;

create or replace function public.rush_draw(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'rush' or g.status <> 'playing' or g.phase <> 'play' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  perform public._rush_draw(p_game, v_uid);
end;
$$;

create or replace function public.rush_pass(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'rush' or g.status <> 'playing' or g.phase <> 'drawn' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  perform public._rush_next(p_game, 0);
end;
$$;

-- Time ran out: play the first card that fits (a wild takes the colour I hold most), else draw.
create or replace function public._rush_tick(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_turn uuid;
  v_hand smallint[];
  v_idx int;
  v_color int;
begin
  select * into g from public.party_games where id = p_game;
  v_turn := (g.state ->> 'turn')::uuid;
  if g.phase = 'drawn' then
    perform public._rush_next(p_game, 0);
    return;
  end if;
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_turn and active) then
    if not public._board_check_end(p_game) then perform public._rush_next(p_game, 0); end if;
    return;
  end if;
  if public._board_miss(p_game, v_turn) then
    if not public._board_check_end(p_game) then perform public._rush_next(p_game, 0); end if;
    return;
  end if;
  select * into g from public.party_games where id = p_game;
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = v_turn;
  select o - 1 into v_idx from unnest(v_hand) with ordinality t(c, o) where public._rush_can(g.state, c) order by (c >= 64), o limit 1;
  if v_idx is null then
    perform public._rush_draw(p_game, v_turn);
    return;
  end if;
  select c / 16 into v_color from unnest(v_hand) c where c < 64 group by c / 16 order by count(*) desc limit 1;
  perform public._rush_play(p_game, v_turn, v_idx, coalesce(v_color, 0), true);
end;
$$;

-- ───────────────────────── Show: colours / symbols, 4 or 5 cards ─────────────────────────
create or replace function public._show_same(p_hand smallint[])
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(array_length(p_hand, 1), 0) >= 4 and (select count(distinct x) = 1 from unnest(p_hand) x)
$$;

create or replace function public._show_rotate(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_shows jsonb;
  v_users uuid[];
  v_picks int[];
  v_give smallint[];
  v_n int;
  i int;
  v_prev int;
  v_hand smallint[];
begin
  select coalesce(state -> 'shows', '[]'::jsonb) into v_shows from public.party_games where id = p_game;
  select array_agg(p.user_id order by p.seat) into v_users
    from public.party_players p where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
  v_n := coalesce(array_length(v_users, 1), 0);
  if v_n < 2 then
    perform public._show_finish(p_game);
    return;
  end if;
  v_give := '{}';
  v_picks := '{}';
  for i in 1..v_n loop
    select s.hand, coalesce(s.pick, floor(random() * array_length(s.hand, 1))::int) into v_hand, v_prev
      from public.party_secrets s where s.game_id = p_game and s.user_id = v_users[i];
    v_picks := v_picks || v_prev;
    v_give := v_give || v_hand[v_prev + 1];
  end loop;
  for i in 1..v_n loop
    v_prev := case when i = 1 then v_n else i - 1 end;
    update public.party_secrets s
       set hand[v_picks[i] + 1] = v_give[v_prev], pick = null
     where s.game_id = p_game and s.user_id = v_users[i];
  end loop;
  update public.party_games
     set turn_no = turn_no + 1, deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('turn', (select turn_no from public.party_games where id = p_game)));
end;
$$;

create or replace function public.show_call(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_hand smallint[];
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  perform public._party_member(p_game, v_uid);
  if coalesce(g.state -> 'shows', '[]'::jsonb) ? v_uid::text then
    return;
  end if;
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = v_uid;
  if not public._show_same(v_hand) then
    raise exception 'NOT_A_SHOW' using errcode = 'P0001';
  end if;
  perform public._show_out(p_game, v_uid);
end;
$$;

create or replace function public.show_pick(p_game uuid, p_index integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_shows jsonb;
  v_size int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  if v_shows ? v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  select coalesce(array_length(hand, 1), 4) into v_size from public.party_secrets where game_id = p_game and user_id = v_uid;
  if p_index is null or p_index not between 0 and v_size - 1 then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  update public.party_secrets set pick = p_index where game_id = p_game and user_id = v_uid;
  if not found then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  perform public._party_broadcast(p_game, 'picked', jsonb_build_object('userId', v_uid));
  if not exists (
    select 1 from public.party_players p join public.party_secrets s using (game_id, user_id)
     where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text) and s.pick is null
  ) then
    perform public._show_rotate(p_game);
  end if;
end;
$$;

-- Lobby: the card set — Colours / Symbols for everyone, own cards for Premium hosts. Keeps the other options.
create or replace function public.set_party_options(p_game uuid, p_category text, p_items jsonb, p_title text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_items jsonb := '[]'::jsonb;
  it jsonb;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.host_id is distinct from v_uid then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  if g.kind <> 'show' or g.status <> 'lobby' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_category not in ('colors', 'symbols', 'custom') then
    raise exception 'INVALID_CATEGORY' using errcode = 'P0001';
  end if;
  if p_category = 'custom' then
    if not public._premium_ok(v_uid) then
      raise exception 'PREMIUM_ONLY' using errcode = 'P0001';
    end if;
    if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 3 and 10 then
      raise exception 'INVALID_ITEMS' using errcode = 'P0001';
    end if;
    for it in select * from jsonb_array_elements(p_items) loop
      if coalesce(char_length(btrim(it ->> 'n')), 0) not between 1 and 16 then
        raise exception 'INVALID_ITEMS' using errcode = 'P0001';
      end if;
      v_items := v_items || jsonb_build_object('n', btrim(it ->> 'n'), 'e', coalesce(it ->> 'e', ''));
    end loop;
  end if;
  update public.party_games
     set options = (options - 'category' - 'items' - 'title')
                   || case when p_category = 'custom'
                        then jsonb_build_object('category', 'custom', 'title', left(btrim(coalesce(p_title, '')), 20), 'items', v_items)
                        else jsonb_build_object('category', p_category) end,
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'players', '{}'::jsonb);
end;
$$;

-- Open Show lobbies with a set that no longer exists go back to Colours.
update public.party_games
   set options = options || '{"category":"colors"}'::jsonb
 where kind = 'show' and coalesce(options ->> 'category', 'colors') not in ('colors', 'symbols', 'custom');

-- ───────────────────────── Deal / tick / create ─────────────────────────
create or replace function public._party_deal(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_users uuid[];
  v_n int;
  v_k int;
  v_deck smallint[];
  v_try int := 0;
  v_ok boolean;
  i int;
  v_sides int[];
  v_tokens jsonb := '{}'::jsonb;
  v_sidemap jsonb := '{}'::jsonb;
  v_order jsonb := '[]'::jsonb;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_users
    from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_users, 1), 0);
  delete from public.party_secrets where game_id = p_game;

  if g.kind = 'spy' then
    perform public._spy_deal(p_game);
    return;
  end if;
  if g.kind = 'show' then
    v_k := case when (g.options ->> 'cards')::int = 5 then 5 else 4 end;
    loop
      v_try := v_try + 1;
      select array_agg(c order by random()) into v_deck
        from (select (gs % v_n)::smallint as c from generate_series(0, v_n * v_k - 1) gs) d;
      v_ok := true;
      for i in 0..v_n - 1 loop
        if public._show_same(v_deck[i * v_k + 1 : i * v_k + v_k]) then
          v_ok := false;
        end if;
      end loop;
      exit when v_ok or v_try > 30;
    end loop;
    for i in 0..v_n - 1 loop
      insert into public.party_secrets (game_id, user_id, hand)
      values (p_game, v_users[i + 1], v_deck[i * v_k + 1 : i * v_k + v_k]);
    end loop;
    update public.party_games
       set status = 'playing', round_no = round_no + 1, phase = 'pass', turn_no = 1,
           state = jsonb_build_object('cards', v_k), deadline = now() + interval '20 seconds', updated_at = now()
     where id = p_game;
  elsif g.kind = 'draw' then
    update public.party_players set score = 0 where game_id = p_game;
    update public.party_games set status = 'playing', round_no = 1, turn_no = 0, state = '{}'::jsonb where id = p_game;
    perform public._draw_turn(p_game, 0);
    return;
  elsif g.kind = 'biz' then
    perform public._biz_start(p_game);
    return;
  elsif g.kind = 'rush' then
    perform public._rush_deal(p_game);
  else
    -- Royal Pachisi: two players sit opposite each other.
    v_sides := case v_n when 2 then array[0, 2] when 3 then array[0, 1, 2] else array[0, 1, 2, 3] end;
    for i in 1..v_n loop
      v_order := v_order || to_jsonb(v_users[i]::text);
      v_tokens := v_tokens || jsonb_build_object(v_users[i]::text, jsonb_build_array(-1, -1, -1, -1));
      v_sidemap := v_sidemap || jsonb_build_object(v_users[i]::text, v_sides[i]);
    end loop;
    update public.party_players set score = 0 where game_id = p_game;
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 1, phase = 'roll',
           state = jsonb_build_object('order', v_order, 'turn', v_users[1 + (g.round_no % v_n)]::text, 'tokens', v_tokens,
                                      'sides', v_sidemap, 'roll', null, 'sixes', 0, 'misses', '{}'::jsonb,
                                      'stars', coalesce((g.options ->> 'stars')::boolean, true),
                                      'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners'),
           deadline = now() + interval '20 seconds', updated_at = now()
     where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'round', jsonb_build_object('roundNo', g.round_no + 1));
end;
$$;

create or replace function public._party_tick(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_turn_no int;
  r record;
begin
  select * into g from public.party_games where id = p_game for update skip locked;
  if g.id is null or g.status <> 'playing' or g.deadline is null or g.deadline > now() then
    return;
  end if;
  if g.kind = 'draw' then
    perform public._draw_tick(p_game);
    return;
  end if;
  if g.kind = 'biz' then
    perform public._biz_tick(p_game);
    return;
  end if;
  if g.kind = 'ludo' then
    perform public._ludo_tick(p_game);
    return;
  end if;
  if g.kind = 'rush' then
    perform public._rush_tick(p_game);
    return;
  end if;
  if g.kind = 'spy' then
    if g.phase = 'clue' then
      perform public._spy_pass(p_game);
    elsif g.phase = 'vote' then
      perform public._spy_reveal(p_game);
    elsif g.phase = 'reveal' then
      perform public._party_after_reveal(p_game);
    end if;
    return;
  end if;
  if g.phase = 'pass' then
    v_turn_no := g.turn_no;
    for r in
      select p.user_id from public.party_players p join public.party_secrets s using (game_id, user_id)
       where p.game_id = p_game and p.active
         and not (coalesce(g.state -> 'shows', '[]'::jsonb) ? p.user_id::text)
         and public._show_same(s.hand)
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
  end if;
end;
$$;

create or replace function public.create_party(p_kind text, p_rounds integer, p_entry integer default 0, p_options jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind in ('draw', 'spy') then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
  v_look int;
begin
  if p_kind not in ('spy', 'show', 'ludo', 'rush', 'draw', 'biz') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20
     or (not public._party_board(p_kind) and p_kind not in ('draw', 'biz', 'spy') and v_rounds < 3) then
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
    v_opts := jsonb_build_object(
      'category', case when p_options ->> 'category' = 'symbols' then 'symbols' else 'colors' end,
      'cards', case when (p_options ->> 'cards')::int = 5 then 5 else 4 end);
  elsif p_kind = 'ludo' then
    v_look := least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'ludo', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(4, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'stars', coalesce((p_options ->> 'stars')::boolean, true),
      'look', v_look);
  elsif p_kind = 'rush' then
    v_look := least(33, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'rush', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(8, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 6))),
      'hand', case when (p_options ->> 'hand')::int = 5 then 5 else 7 end,
      'stack', coalesce((p_options ->> 'stack')::boolean, true),
      'look', v_look);
  elsif p_kind = 'draw' then
    v_look := least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'draw', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))),
      'look', v_look);
  elsif p_kind = 'spy' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(3, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'clueTime', least(60, greatest(10, coalesce((p_options ->> 'clueTime')::int, 25))),
      'voteTime', least(60, greatest(20, coalesce((p_options ->> 'voteTime')::int, 30))));
  elsif p_kind = 'biz' then
    v_look := least(30, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'biz', v_look) then v_look := 0; end if;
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
      'shuffle', coalesce((p_options ->> 'shuffle')::boolean, true),
      'look', v_look);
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
  update public.party_games set title = nullif(left(btrim(regexp_replace(coalesce(p_options ->> 'title', ''), '[[:space:]]+', ' ', 'g')), 40), '')
   where id = v_id;
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;

create or replace function public.start_party(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_n int;
  r record;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.host_id is distinct from v_uid then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  if g.status <> 'lobby' then
    raise exception 'PARTY_STARTED' using errcode = 'P0001';
  end if;
  select count(*) into v_n from public.party_players where game_id = p_game and active;
  if v_n < public._party_min(g.kind) then
    raise exception 'NEED_MORE_PLAYERS' using errcode = 'P0001';
  end if;
  if g.kind = 'show' and g.options ->> 'category' = 'custom'
     and jsonb_array_length(coalesce(g.options -> 'items', '[]'::jsonb)) < v_n then
    raise exception 'NOT_ENOUGH_ITEMS' using errcode = 'P0001';
  end if;
  if g.entry_coins > 0 then
    if exists (
      select 1 from public.party_players p join public.profiles pr on pr.id = p.user_id
       where p.game_id = p_game and p.active and pr.coins < g.entry_coins
    ) then
      raise exception 'PLAYER_LOW_COINS' using errcode = 'P0001';
    end if;
    for r in select user_id from public.party_players where game_id = p_game and active loop
      update public.profiles set coins = coins - g.entry_coins where id = r.user_id;
      insert into public.coin_ledger (user_id, delta, reason, note) values (r.user_id, -g.entry_coins, 'ticket', 'party:' || g.code);
    end loop;
    update public.party_players set paid = g.entry_coins where game_id = p_game and active;
  end if;
  update public.party_players p set seat = r2.rn - 1, score = 0
    from (select user_id, row_number() over (order by seat, joined_at) as rn
            from public.party_players where game_id = p_game and active) r2
   where p.game_id = p_game and p.user_id = r2.user_id;
  update public.party_games set round_no = 0 where id = p_game;
  perform public._party_deal(p_game);
end;
$$;

-- get_party_state hides the Colour Rush deck (party_games.secret is never sent).
-- (It already builds its own object without g.secret — nothing to change.)

revoke execute on function public._ludo_square(int, int) from public, anon, authenticated;
revoke execute on function public._ludo_safe(int, boolean) from public, anon, authenticated;
revoke execute on function public._ludo_options(jsonb, uuid, int) from public, anon, authenticated;
revoke execute on function public._ludo_move(uuid, uuid, int) from public, anon, authenticated;
revoke execute on function public._ludo_roll(uuid, uuid) from public, anon, authenticated;
revoke execute on function public._ludo_tick(uuid) from public, anon, authenticated;
revoke execute on function public._rush_deck() from public, anon, authenticated;
revoke execute on function public._rush_can(jsonb, int) from public, anon, authenticated;
revoke execute on function public._rush_take(uuid, uuid, int) from public, anon, authenticated;
revoke execute on function public._rush_next(uuid, int) from public, anon, authenticated;
revoke execute on function public._rush_deal(uuid) from public, anon, authenticated;
revoke execute on function public._rush_play(uuid, uuid, int, int, boolean) from public, anon, authenticated;
revoke execute on function public._rush_draw(uuid, uuid) from public, anon, authenticated;
revoke execute on function public._rush_tick(uuid) from public, anon, authenticated;
revoke execute on function public._show_same(smallint[]) from public, anon, authenticated;
grant execute on function public.ludo_roll(uuid) to authenticated;
grant execute on function public.ludo_move(uuid, int) to authenticated;
grant execute on function public.rush_play(uuid, int, int, boolean) to authenticated;
grant execute on function public.rush_draw(uuid) to authenticated;
grant execute on function public.rush_pass(uuid) to authenticated;
