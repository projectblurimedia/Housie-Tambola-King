-- Ashta Chamma rules (owner, 2026-11-29):
--  * An 8 lets the player bring one OR two pawns in (their choice) — no longer two automatically.
--  * Two or three of my pawns on one square are a pair / triple: on a plain square they move
--    together and need a throw their number divides (a pair moves with 2, 4 or 8 → 1, 2, 4 squares;
--    a triple with 3 → 1 square). On a safe square the player chooses one pawn or the group.
--  * A group can be cut only by an equal group of the opponent's (a pair by a pair, three by three).
--  * The throw, the move check and the timer's auto-play all use one list of legal moves.

-- Every legal move for a player with the current throw: [{pawn, count, to}].
--  * Coming in: a 4 brings one pawn in; an 8 brings one or two (the player chooses).
--  * Pawns of mine on the same square form a group. On a plain square they move together; on a
--    safe square I may move one or several of them. A group of n moves only on a throw that n
--    divides, and goes throw / n squares.
create or replace function public._chamma_options(p_state jsonb, p_uid uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_throw int := (p_state ->> 'throw')::int;
  v_pawns int[] := public._jints(p_state -> 'pawns' -> p_uid::text);
  v_cut boolean := coalesce((p_state -> 'cut' ->> p_uid::text)::boolean, false) or not coalesce((p_state ->> 'needCut')::boolean, true);
  v_side int := (p_state -> 'sides' ->> p_uid::text)::int;
  v_mode text := coalesce(p_state ->> 'safe', 'corners');
  v_opts jsonb := '[]'::jsonb;
  v_waiting int := 0;
  v_first int := -1;
  d int;
  k int;
  p int;
  c int;
  t int;
  i int;
  v_safe boolean;
begin
  if v_throw is null or v_pawns is null then
    return v_opts;
  end if;
  for i in 1..4 loop
    if v_pawns[i] = -1 then
      v_waiting := v_waiting + 1;
      if v_first < 0 then v_first := i - 1; end if;
    end if;
  end loop;
  if v_waiting > 0 and v_throw in (4, 8) then
    v_opts := v_opts || jsonb_build_array(jsonb_build_object('pawn', v_first, 'count', 1, 'to', 0));
    if v_throw = 8 and v_waiting >= 2 then
      v_opts := v_opts || jsonb_build_array(jsonb_build_object('pawn', v_first, 'count', 2, 'to', 0));
    end if;
  end if;
  for d in select distinct x from unnest(v_pawns) x where x between 0 and 23 loop
    k := 0;
    p := -1;
    for i in 1..4 loop
      if v_pawns[i] = d then
        k := k + 1;
        if p < 0 then p := i - 1; end if;
      end if;
    end loop;
    v_safe := public._chamma_is_safe(public._chamma_cell(v_side, d), v_mode);
    for c in 1..k loop
      continue when not v_safe and c <> k;
      continue when v_throw % c <> 0;
      t := public._chamma_target(d, v_throw / c, v_cut);
      if t is not null then
        v_opts := v_opts || jsonb_build_array(jsonb_build_object('pawn', p, 'count', c, 'to', t));
      end if;
    end loop;
  end loop;
  return v_opts;
end;
$$;

-- Move one pawn or a group (count) from the square of p_pawn. A group can only be cut by an
-- equal group: landing with n pawns on an opponent's n pawns (not on a safe square) sends them home.
create or replace function public._chamma_move_group(p_game uuid, p_uid uuid, p_pawn int, p_count int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_throw int;
  v_pawns int[];
  v_side int;
  v_teams boolean;
  v_from int;
  v_to int;
  v_cell int;
  v_moved int[] := '{}';
  v_captured jsonb := '[]'::jsonb;
  v_other text;
  v_op int[];
  v_oside int;
  v_hits int[];
  j int;
  v_ok boolean;
  v_mate text;
  v_mate_done boolean;
begin
  select * into g from public.party_games where id = p_game;
  v_throw := (g.state ->> 'throw')::int;
  v_pawns := public._jints(g.state -> 'pawns' -> p_uid::text);
  v_side := (g.state -> 'sides' ->> p_uid::text)::int;
  v_teams := coalesce((g.state ->> 'teams')::boolean, false);
  if p_pawn is null or p_pawn not between 0 and 3 or p_count is null or p_count not between 1 and 4 then
    raise exception 'INVALID_PAWN' using errcode = 'P0001';
  end if;
  v_from := v_pawns[p_pawn + 1];
  select bool_or(v_pawns[(o ->> 'pawn')::int + 1] = v_from and (o ->> 'count')::int = p_count)
    into v_ok from jsonb_array_elements(public._chamma_options(g.state, p_uid)) o;
  if not coalesce(v_ok, false) then
    raise exception 'INVALID_MOVE' using errcode = 'P0001';
  end if;
  v_to := case when v_from = -1 then 0
               else public._chamma_target(v_from, v_throw / p_count,
                      coalesce((g.state -> 'cut' ->> p_uid::text)::boolean, false) or not coalesce((g.state ->> 'needCut')::boolean, true)) end;
  -- The tapped pawn first, then others on the same square, until count pawns move.
  v_pawns[p_pawn + 1] := v_to;
  v_moved := array[p_pawn];
  for j in 1..4 loop
    exit when array_length(v_moved, 1) >= p_count;
    if j <> p_pawn + 1 and v_pawns[j] = v_from then
      v_pawns[j] := v_to;
      v_moved := v_moved || (j - 1);
    end if;
  end loop;
  v_cell := public._chamma_cell(v_side, v_to);

  if v_from >= 0 and not public._chamma_is_safe(v_cell, coalesce(g.state ->> 'safe', 'corners')) then
    for v_other in select jsonb_object_keys(g.state -> 'pawns') loop
      continue when v_other = p_uid::text;
      v_oside := (g.state -> 'sides' ->> v_other)::int;
      continue when v_teams and v_oside % 2 = v_side % 2;
      v_op := public._jints(g.state -> 'pawns' -> v_other);
      v_hits := '{}';
      for j in 1..4 loop
        if v_op[j] between 0 and 23 and public._chamma_cell(v_oside, v_op[j]) = v_cell then
          v_hits := v_hits || j;
        end if;
      end loop;
      -- Only an equal group cuts: one cuts one, a pair cuts a pair, three cut three.
      if coalesce(array_length(v_hits, 1), 0) > 0 and array_length(v_hits, 1) = p_count then
        foreach j in array v_hits loop
          v_op[j] := case when coalesce(g.state ->> 'start', 'enter') = 'board' then 0 else -1 end;
          v_captured := v_captured || jsonb_build_object('userId', v_other, 'pawn', j - 1);
        end loop;
        g.state := jsonb_set(g.state, array['pawns', v_other], to_jsonb(v_op));
        update public.party_players set score = public._chamma_score(v_op) where game_id = p_game and user_id = v_other::uuid;
      end if;
    end loop;
  end if;
  if jsonb_array_length(v_captured) > 0 then
    g.state := jsonb_set(g.state, array['cut', p_uid::text], 'true'::jsonb);
  end if;
  g.state := jsonb_set(g.state, array['pawns', p_uid::text], to_jsonb(v_pawns))
             || jsonb_build_object('last', jsonb_build_object('userId', p_uid, 'pawn', p_pawn, 'pawns', to_jsonb(v_moved), 'count', p_count,
                                                              'pawn2', case when p_count >= 2 then v_moved[2] end,
                                                              'from', v_from, 'to', v_to, 'throw', v_throw, 'captured', v_captured,
                                                              'at', extract(epoch from now())));
  update public.party_games set state = g.state, updated_at = now() where id = p_game;
  update public.party_players set score = public._chamma_score(v_pawns) where game_id = p_game and user_id = p_uid;
  perform public._party_broadcast(p_game, 'move', jsonb_build_object('userId', p_uid, 'pawn', p_pawn, 'count', p_count, 'from', v_from, 'to', v_to, 'captured', v_captured));

  if (select bool_and(x = 24) from unnest(v_pawns) x) then
    if v_teams then
      select k into v_mate from jsonb_object_keys(g.state -> 'sides') k
       where k <> p_uid::text and (g.state -> 'sides' ->> k)::int % 2 = v_side % 2 limit 1;
      v_mate_done := v_mate is null
        or (select bool_and(x = 24) from unnest(public._jints(g.state -> 'pawns' -> v_mate)) x)
        or not exists (select 1 from public.party_players where game_id = p_game and user_id = v_mate::uuid and active);
      if v_mate_done then
        perform public._board_finish_many(p_game, array_remove(array[p_uid, v_mate::uuid], null));
        return;
      end if;
    else
      perform public._board_finish(p_game, p_uid);
      return;
    end if;
  end if;
  perform public._board_next(p_game, v_throw in (4, 8) or jsonb_array_length(v_captured) > 0);
end;
$$;

-- The old one-pawn move: a pawn on its own (or the whole group when it must move together).
create or replace function public._chamma_move(p_game uuid, p_uid uuid, p_pawn int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_pawns int[];
  v_from int;
  v_count int;
begin
  select * into g from public.party_games where id = p_game;
  v_pawns := public._jints(g.state -> 'pawns' -> p_uid::text);
  v_from := v_pawns[p_pawn + 1];
  select min((o ->> 'count')::int) into v_count
    from jsonb_array_elements(public._chamma_options(g.state, p_uid)) o
   where v_pawns[(o ->> 'pawn')::int + 1] = v_from;
  if v_count is null then
    raise exception 'INVALID_MOVE' using errcode = 'P0001';
  end if;
  perform public._chamma_move_group(p_game, p_uid, p_pawn, v_count);
end;
$$;

create or replace function public.chamma_move_group(p_game uuid, p_pawn int, p_count int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'chamma' or g.status <> 'playing' or g.phase <> 'move' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  perform public._chamma_move_group(p_game, v_uid, p_pawn, p_count);
end;
$$;

create or replace function public._chamma_throw(p_game uuid, p_uid uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_seeds jsonb := '[]'::jsonb;
  v_up int := 0;
  v_throw int;
  v_pawns int[];
  v_cut boolean;
  v_any boolean := false;
  i int;
  b boolean;
begin
  select * into g from public.party_games where id = p_game;
  for i in 1..4 loop
    b := random() < 0.5;
    v_seeds := v_seeds || to_jsonb(b);
    if b then v_up := v_up + 1; end if;
  end loop;
  v_throw := case when v_up = 0 then 8 else v_up end;
  v_pawns := public._jints(g.state -> 'pawns' -> p_uid::text);
  v_cut := coalesce((g.state -> 'cut' ->> p_uid::text)::boolean, false) or not coalesce((g.state ->> 'needCut')::boolean, true);
  v_any := jsonb_array_length(public._chamma_options(g.state || jsonb_build_object('throw', v_throw), p_uid)) > 0;
  update public.party_games
     set state = state || jsonb_build_object('throw', v_throw, 'seeds', v_seeds, 'thrownAt', extract(epoch from now()), 'thrownBy', p_uid),
         phase = case when v_any then 'move' else phase end,
         deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'throw', jsonb_build_object('userId', p_uid, 'throw', v_throw, 'seeds', v_seeds));
  if not v_any then
    perform public._board_next(p_game, v_throw in (4, 8));
  end if;
end;
$$;

create or replace function public._party_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_target uuid;
  v_turn uuid;
  v_pawns int[];
  v_cut boolean;
  v_best int := -1;
  v_best_idx int := -2;
  i int;
  v_t int;
begin
  select * into g from public.party_games where id = p_game for update skip locked;
  if g.id is null or g.status <> 'playing' or g.deadline is null or g.deadline > now() then
    return;
  end if;
  if g.phase = 'guess' then
    select user_id into v_target from public.party_players
     where game_id = p_game and active and user_id <> (g.state ->> 'ramId')::uuid
     order by random() limit 1;
    perform public._seeta_reveal(p_game, v_target);
  elsif g.phase = 'pass' then
    perform public._show_rotate(p_game);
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
    -- One of their 3 chances; the 3rd puts them out.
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

revoke execute on function public._chamma_options(jsonb, uuid), public._chamma_move_group(uuid, uuid, int, int) from public, anon, authenticated;
revoke execute on function public.chamma_move_group(uuid, int, int) from public, anon;
grant execute on function public.chamma_move_group(uuid, int, int) to authenticated;
