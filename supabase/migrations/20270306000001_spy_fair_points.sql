-- 2026-12-26 (owner): Find the Spy points made fair and easy to follow, and every player's points are
-- explained (state.why = { userId: [ {k, p}, … ] }), so the reveal and the Scores tab show the reasons.
--   Voted for the spy ............ +100 when caught · +60 on a tie · +50 when he escaped   (k found)
--   Voted for an innocent player .. −25                                                   (k wrong)
--   Did not vote .................. −25                                                   (k novote)
--   Passed / said no word ......... −20  (anyone, the spy too)                            (k passed)
--   The spy: caught −50 (k caught) · tie +50 (k tie) · escaped +150 (k escaped)
--            and +20 for every other player who voted wrong, unless he was caught         (k fooled)
-- Caught / escaped / tie: the majority of everyone at the table decides, as before (2026-12-08).

create or replace function public._spy_reveal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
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
         deadline = now() + interval '14 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', jsonb_build_object('result', v_result));
end;
$$;

revoke execute on function public._spy_reveal(uuid) from public, anon, authenticated;
