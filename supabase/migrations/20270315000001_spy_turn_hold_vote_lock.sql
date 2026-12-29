-- Find the Spy (owner, 2026-12-29): the next speaker's time starts after the 3 s the last word is shown,
-- and a vote cannot be changed once sent.
CREATE OR REPLACE FUNCTION public._spy_next_turn(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_next text;
  v_i int;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind <> 'spy' or g.phase <> 'clue' then
    return;
  end if;
  v_i := g.turn_no + 1;
  loop
    v_next := g.state -> 'order' ->> v_i;
    exit when v_next is null
      or exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_next and active);
    v_i := v_i + 1;
  end loop;
  if v_next is null then
    perform public._spy_vote_start(p_game);
    return;
  end if;
  update public.party_games
     set turn_no = v_i, state = state || jsonb_build_object('turn', v_next),
         -- +3 s: the last word stays on every phone for 3 s before my word box opens (owner, 2026-12-29)
         deadline = now() + make_interval(secs => 3 + least(60, greatest(10, coalesce((g.options ->> 'clueTime')::int, 25)))), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('turn', v_next));
end;
$function$;

CREATE OR REPLACE FUNCTION public.spy_vote(p_game uuid, p_target uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'spy' or g.status <> 'playing' or g.phase <> 'vote' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_secrets where game_id = p_game and user_id = v_uid) then
    raise exception 'NOT_IN_ROUND' using errcode = 'P0001';
  end if;
  if p_target = v_uid or not exists (
    select 1 from public.party_players where game_id = p_game and user_id = p_target and active
  ) then
    raise exception 'INVALID_TARGET' using errcode = 'P0001';
  end if;
  -- one vote, no changes (owner, 2026-12-29)
  if exists (select 1 from public.party_secrets where game_id = p_game and user_id = v_uid and vote is not null) then
    raise exception 'ALREADY_VOTED' using errcode = 'P0001';
  end if;
  update public.party_secrets set vote = p_target, pick = 1 where game_id = p_game and user_id = v_uid;
  perform public._party_broadcast(p_game, 'picked', '{}'::jsonb);
  if not exists (
    select 1 from public.party_players p left join public.party_secrets x on x.game_id = p.game_id and x.user_id = p.user_id
     where p.game_id = p_game and p.active and x.vote is null
  ) then
    perform public._spy_reveal(p_game);
  end if;
end;
$function$;
