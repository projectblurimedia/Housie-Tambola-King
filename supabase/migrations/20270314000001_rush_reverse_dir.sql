-- Colour Rush: a Reverse always flips the direction (also with 2 players, where it still acts as a skip).
CREATE OR REPLACE FUNCTION public._rush_play(p_game uuid, p_uid uuid, p_index integer, p_color integer, p_last boolean, p_target uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_target uuid;
  v_their smallint[];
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
    -- two players: it also skips (so the same player goes again); the direction flips either way, so the
    -- arrows round the table turn round for everyone (with 2 players the order is the same both ways)
    if v_active <= 2 then v_skip := 1; end if;
    v_dir := -v_dir;
  end if;
  -- Swap (66) as my last card wins as usual; otherwise my hand and the chosen player's hand change places
  -- (no chosen player, e.g. the turn timer: the player with the fewest cards).
  if v_card = 66 and coalesce(array_length(v_hand, 1), 0) > 0 then
    select pp.user_id into v_target
      from public.party_players pp
     where pp.game_id = p_game and pp.active and pp.user_id <> p_uid and pp.user_id = p_target;
    if v_target is null then
      select pp.user_id into v_target
        from public.party_players pp join public.party_secrets ps on ps.game_id = pp.game_id and ps.user_id = pp.user_id
       where pp.game_id = p_game and pp.active and pp.user_id <> p_uid
       order by coalesce(array_length(ps.hand, 1), 0), random() limit 1;
    end if;
    if v_target is not null then
      select hand into v_their from public.party_secrets where game_id = p_game and user_id = v_target;
      update public.party_secrets set hand = coalesce(v_their, '{}') where game_id = p_game and user_id = p_uid;
      update public.party_secrets set hand = v_hand where game_id = p_game and user_id = v_target;
      update public.party_games
         set state = jsonb_set(state, '{counts}', coalesce(state -> 'counts', '{}'::jsonb)
                       || jsonb_build_object(v_target::text, coalesce(array_length(v_hand, 1), 0)))
       where id = p_game;
      v_hand := coalesce(v_their, '{}');
    end if;
  end if;
  update public.party_games
     set state = state || jsonb_build_object('top', v_card, 'color', v_color, 'dir', v_dir, 'pending', v_pending, 'pendingKind', v_kind,
                                             'counts', coalesce(state -> 'counts', '{}'::jsonb) || jsonb_build_object(p_uid::text, coalesce(array_length(v_hand, 1), 0)),
                                             'last', jsonb_build_object('userId', p_uid, 'action', 'play', 'card', v_card, 'color', v_color,
                                                                        'target', v_target, 'at', extract(epoch from now()))),
         turn_no = turn_no + 1, updated_at = now()
   where id = p_game;
  -- One card left without calling "Last card!": two cards as a penalty (not after a swap: the hand is someone else's).
  if v_card <> 66 and coalesce(array_length(v_hand, 1), 0) = 1 and not coalesce(p_last, false) then
    perform public._rush_take(p_game, p_uid, 2);
    v_penalty := true;
    update public.party_games set state = jsonb_set(state, '{last,penalty}', 'true'::jsonb) where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'card', jsonb_build_object('userId', p_uid, 'card', v_card, 'color', v_color, 'penalty', v_penalty,
                                                                    'target', v_target,
                                                                    'last', coalesce(array_length(v_hand, 1), 0) = 1 and not v_penalty));
  if coalesce(array_length(v_hand, 1), 0) = 0 then
    update public.party_players set score = score + 1 where game_id = p_game and user_id = p_uid;
    perform public._board_finish(p_game, p_uid);
    return;
  end if;
  perform public._rush_next(p_game, v_skip);
end;
$function$;
