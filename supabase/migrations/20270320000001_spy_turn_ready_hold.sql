-- Find the Spy (owner, 2026-12-30): a speaker's clock starts only once the word box is up. The first turn of a
-- round waits 6 s (Round banner + secret-word pop-up), every next turn 5 s (the last word with its bar, then
-- the box opens). Phones show 'Getting ready' while the deadline is more than the turn time away.
CREATE OR REPLACE FUNCTION public._spy_deal(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_words text[] := public._spy_words();
  v_used jsonb;
  v_word text;
  v_spy uuid;
  v_users uuid[];
  v_n int;
  v_start int;
  v_order jsonb := '[]'::jsonb;
  i int;
begin
  select * into g from public.party_games where id = p_game;
  v_used := coalesce(g.state -> 'used', '[]'::jsonb);
  select w into v_word from unnest(v_words) w where not (v_used ? w) order by random() limit 1;
  if v_word is null then
    v_word := v_words[1 + floor(random() * array_length(v_words, 1))::int];
    v_used := '[]'::jsonb;
  end if;
  select array_agg(user_id order by seat) into v_users from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_users, 1), 0);
  select u into v_spy from unnest(v_users) u
   where v_n < 3 or u::text is distinct from g.state ->> 'spyId'
   order by random() limit 1;
  v_start := case when v_n > 0 then g.round_no % v_n else 0 end;
  for i in 0..v_n - 1 loop
    v_order := v_order || to_jsonb(v_users[((v_start + i) % v_n) + 1]::text);
  end loop;
  delete from public.party_secrets where game_id = p_game;
  insert into public.party_secrets (game_id, user_id, role)
  select p_game, u, case when u = v_spy then 'spy' else 'w:' || v_word end from unnest(v_users) u;
  update public.party_games
     set status = 'playing', round_no = g.round_no + 1, phase = 'clue', turn_no = 0,
         state = jsonb_build_object('used', v_used || to_jsonb(v_word), 'order', v_order,
                                    'turn', v_order ->> 0, 'clues', '[]'::jsonb),
         deadline = now() + make_interval(secs => 6 + least(60, greatest(10, coalesce((g.options ->> 'clueTime')::int, 25)))), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'round', jsonb_build_object('roundNo', g.round_no + 1));
end;
$function$

;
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
         -- +5 s: the last word shows with its bar, then my word box opens (owner, 2026-12-30)
         deadline = now() + make_interval(secs => 5 + least(60, greatest(10, coalesce((g.options ->> 'clueTime')::int, 25)))), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('turn', v_next));
end;
$function$

;
