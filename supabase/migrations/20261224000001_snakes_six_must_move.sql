-- Snakes & Ladders (owner, 2026-11-29): a 6 gives another roll only when the pawn actually moved.
-- Near the end (e.g. 4 needed to reach 100) a 6 that goes past 100 leaves the pawn where it is
-- and the turn passes — no extra roll. Same as 20261222000001 otherwise.
create or replace function public._snakes_roll(p_game uuid, p_uid uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_roll int := 1 + floor(random() * 6)::int;
  v_from int;
  v_mid int;
  v_to int;
  v_sixes int;
begin
  select * into g from public.party_games where id = p_game;
  v_from := coalesce((g.state -> 'pos' ->> p_uid::text)::int, 0);
  if v_from = 0 then
    -- Off the board: only a 1 brings the token onto square 1.
    v_mid := case when v_roll = 1 then 1 else 0 end;
  else
    v_mid := case when v_from + v_roll > 100 then v_from else v_from + v_roll end;
  end if;
  if g.state ? 'board' then
    v_to := coalesce((g.state -> 'board' -> 'ladders' ->> v_mid::text)::int, (g.state -> 'board' -> 'snakes' ->> v_mid::text)::int, v_mid);
  else
    v_to := public._snl_jump(v_mid);
  end if;
  v_sixes := case when v_roll = 6 then coalesce((g.state ->> 'sixes')::int, 0) + 1 else 0 end;
  update public.party_games
     set state = jsonb_set(state, array['pos', p_uid::text], to_jsonb(v_to))
                 || jsonb_build_object('roll', v_roll, 'sixes', v_sixes,
                                       'last', jsonb_build_object('userId', p_uid, 'roll', v_roll, 'from', v_from,
                                                                  'mid', v_mid, 'to', v_to, 'at', extract(epoch from now()))),
         updated_at = now()
   where id = p_game;
  update public.party_players set score = v_to where game_id = p_game and user_id = p_uid;
  perform public._party_broadcast(p_game, 'move', jsonb_build_object('userId', p_uid, 'roll', v_roll, 'from', v_from, 'mid', v_mid, 'to', v_to));
  if v_to = 100 then
    perform public._board_finish(p_game, p_uid);
  else
    perform public._board_next(p_game, v_roll = 6 and v_sixes < 3 and v_from > 0 and v_mid <> v_from);
  end if;
end;
$$;

revoke execute on function public._snakes_roll(uuid, uuid) from public, anon, authenticated;
