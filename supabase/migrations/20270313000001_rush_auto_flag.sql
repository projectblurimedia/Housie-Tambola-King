-- Colour Rush: a move the server makes when the turn timer runs out is marked last.auto, so every phone can say so.
CREATE OR REPLACE FUNCTION public._rush_tick(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  else
    select c / 16 into v_color from unnest(v_hand) c where c < 64 group by c / 16 order by count(*) desc limit 1;
    perform public._rush_play(p_game, v_turn, v_idx, coalesce(v_color, 0), true);
  end if;
  -- the app says "time up, a card was played / drawn for you" (same transaction as the move's broadcast)
  update public.party_games set state = jsonb_set(state, '{last,auto}', 'true'::jsonb)
   where id = p_game and state -> 'last' ->> 'userId' = v_turn::text;
end;
$function$;
