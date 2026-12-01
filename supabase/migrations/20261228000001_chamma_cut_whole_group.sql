-- Owner, 2026-12-01: my pair sat on a square with an opponent's single pawn; a third pawn of mine
-- arrived and cut it. Pawns that land where my own pawns already stand join them, so the group on
-- that square is the whole lot (3 here) — and only an equal group cuts (3 cuts 3), so no cut.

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
  v_group int;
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
  -- My whole group on the landing square (the pawns that moved + mine already there).
  select count(*) into v_group from unnest(v_pawns) x where x = v_to;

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
      -- Only an equal group cuts: one cuts one, a pair cuts a pair, three cut three — counting my
      -- pawns already on the square with the ones that arrive.
      if coalesce(array_length(v_hits, 1), 0) > 0 and array_length(v_hits, 1) = v_group then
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
