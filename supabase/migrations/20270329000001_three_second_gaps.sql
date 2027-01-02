-- Every gap between rounds / turns is 3 s (owner, 2027-01-02): Show round result (was 5 s), Find the Spy
-- round result (was 9 s), Draw & Guess word reveal (was 6 s). Bodies copied from their latest definitions.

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
         deadline = now() + interval '3 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', '{}'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public._spy_reveal(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_spy uuid;
  v_word text;
  v_n int;
  v_right int;
  v_wrong int;
  v_spy_in int;
  v_fooled int;
  v_result text;
  v_tally jsonb;
  v_votes jsonb;
  v_points jsonb := '{}'::jsonb;
  v_why jsonb := '{}'::jsonb;
  v_passed jsonb;
  r record;
  v_list jsonb;
  v_sum int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'spy' or g.phase <> 'vote' then
    return;
  end if;
  select user_id into v_spy from public.party_secrets where game_id = p_game and role = 'spy';
  select substr(role, 3) into v_word from public.party_secrets where game_id = p_game and role like 'w:%' limit 1;
  select coalesce(jsonb_object_agg(vote, n), '{}'::jsonb) into v_tally
    from (select vote, count(*) as n from public.party_secrets where game_id = p_game and vote is not null group by vote) t;
  select coalesce(jsonb_object_agg(user_id, vote), '{}'::jsonb) into v_votes
    from public.party_secrets where game_id = p_game and vote is not null;
  -- Players whose turn passed without a word (clues with an empty text).
  select coalesce(jsonb_agg(c->>'userId'), '[]'::jsonb) into v_passed
    from jsonb_array_elements(coalesce(g.state->'clues', '[]'::jsonb)) c
   where coalesce(c->>'text', '') = '';

  select count(*) into v_n from public.party_players p join public.party_secrets s using (game_id, user_id)
   where p.game_id = p_game and p.active and p.user_id is distinct from v_spy;
  select count(*) into v_right from public.party_players p join public.party_secrets s using (game_id, user_id)
   where p.game_id = p_game and p.active and v_spy is not null and p.user_id <> v_spy and s.vote = v_spy;
  v_spy_in := case when exists (select 1 from public.party_players where game_id = p_game and user_id = v_spy and active) then 1 else 0 end;
  v_wrong := v_n - v_right + v_spy_in;
  v_fooled := v_n - v_right;
  v_result := case when v_spy is null then 'draw'
                   when v_right > v_wrong then 'caught'
                   when v_right < v_wrong then 'escaped'
                   else 'draw' end;

  for r in
    select p.user_id, s.vote
      from public.party_players p left join public.party_secrets s on s.game_id = p.game_id and s.user_id = p.user_id
     where p.game_id = p_game and p.active
  loop
    v_list := '[]'::jsonb;
    if v_spy is not null then
      if r.user_id = v_spy then
        v_list := v_list || case v_result
          when 'caught' then jsonb_build_array(jsonb_build_object('k', 'caught', 'p', -50))
          when 'escaped' then jsonb_build_array(jsonb_build_object('k', 'escaped', 'p', 150))
          else jsonb_build_array(jsonb_build_object('k', 'tie', 'p', 50)) end;
        if v_result <> 'caught' and v_fooled > 0 then
          v_list := v_list || jsonb_build_array(jsonb_build_object('k', 'fooled', 'p', 20 * v_fooled, 'n', v_fooled));
        end if;
      elsif r.vote = v_spy then
        v_list := v_list || jsonb_build_array(jsonb_build_object('k', 'found',
                    'p', case v_result when 'caught' then 100 when 'draw' then 60 else 50 end));
      elsif r.vote is null then
        v_list := v_list || jsonb_build_array(jsonb_build_object('k', 'novote', 'p', -25));
      else
        v_list := v_list || jsonb_build_array(jsonb_build_object('k', 'wrong', 'p', -25));
      end if;
      if v_passed ? r.user_id::text then
        v_list := v_list || jsonb_build_array(jsonb_build_object('k', 'passed', 'p', -20));
      end if;
    end if;
    select coalesce(sum((x->>'p')::int), 0) into v_sum from jsonb_array_elements(v_list) x;
    update public.party_players set score = score + v_sum where game_id = p_game and user_id = r.user_id;
    v_points := v_points || jsonb_build_object(r.user_id::text, v_sum);
    v_why := v_why || jsonb_build_object(r.user_id::text, v_list);
  end loop;

  update public.party_games
     set phase = 'reveal',
         state = state || jsonb_build_object('spyId', v_spy, 'word', v_word, 'caught', v_result = 'caught',
                                             'result', v_result, 'right', v_right, 'wrong', v_wrong,
                                             'tally', v_tally, 'votes', v_votes, 'points', v_points, 'why', v_why),
         deadline = now() + interval '3 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', jsonb_build_object('result', v_result));
end;
$function$
;

create or replace function public._draw_reveal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.party_games
     set phase = 'reveal', state = state || jsonb_build_object('word', secret ->> 'word', 'mask', secret ->> 'word'),
         deadline = now() + interval '3 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', '{}'::jsonb);
end;
$$;


revoke execute on function public._show_finish(uuid), public._spy_reveal(uuid), public._draw_reveal(uuid) from public, anon, authenticated;
