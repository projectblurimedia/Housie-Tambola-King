-- Show: the round result stays 5 s (was 9) before the next round is dealt (owner 2026-12-30).

CREATE OR REPLACE FUNCTION public._show_finish(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_n int;
  v_shows jsonb;
  v_results jsonb := '[]'::jsonb;
  v_uid uuid;
  v_place int;
  v_pts int;
begin
  select * into g from public.party_games where id = p_game;
  if g.phase = 'reveal' then
    return;
  end if;
  select count(*) into v_n from public.party_players where game_id = p_game and active;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  for v_uid in
    select user_id from public.party_players where game_id = p_game and active
  loop
    v_place := null;
    select ord::int into v_place
      from jsonb_array_elements_text(v_shows) with ordinality as x(u, ord)
     where x.u::uuid = v_uid;
    v_place := coalesce(v_place, jsonb_array_length(v_shows) + 1);
    v_pts := greatest(0, (v_n - v_place) * 100);
    update public.party_players set score = score + v_pts where game_id = p_game and user_id = v_uid;
    v_results := v_results || jsonb_build_object('userId', v_uid, 'place', v_place, 'points', v_pts);
  end loop;
  update public.party_games
     set phase = 'reveal', state = g.state || jsonb_build_object('results', v_results),
         deadline = now() + interval '5 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', '{}'::jsonb);
end;
$function$;
