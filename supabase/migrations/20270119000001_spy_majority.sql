-- Find the Spy: the majority of all players (the spy counts as a vote against) decides caught / escaped.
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
  v_result text;
  v_tally jsonb;
  v_votes jsonb;
  v_points jsonb;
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
  -- Majority of everyone at the table decides (owner, 2026-12-08): right = the others who voted
  -- for the spy; wrong = everyone else, the spy included (he never votes himself out), so with 3
  -- players it is always 2–1 — a draw needs a real tie. The spy's points use only the others' wrong votes.
  select count(*) into v_n from public.party_players p join public.party_secrets s using (game_id, user_id)
   where p.game_id = p_game and p.active and p.user_id is distinct from v_spy;
  select count(*) into v_right from public.party_players p join public.party_secrets s using (game_id, user_id)
   where p.game_id = p_game and p.active and v_spy is not null and p.user_id <> v_spy and s.vote = v_spy;
  v_spy_in := case when exists (select 1 from public.party_players where game_id = p_game and user_id = v_spy and active) then 1 else 0 end;
  v_wrong := v_n - v_right + v_spy_in;
  v_result := case when v_spy is null then 'draw'
                   when v_right > v_wrong then 'caught'
                   when v_right < v_wrong then 'escaped'
                   else 'draw' end;

  with pts as (
    select p.user_id,
           case when v_spy is null then 0
                when p.user_id = v_spy then 15 * (v_wrong - v_spy_in) + case when v_result = 'escaped' then 150 else 0 end
                when s.vote = v_spy then case v_result when 'caught' then 100 when 'draw' then 60 else 50 end
                else 0
           end as points
      from public.party_players p left join public.party_secrets s on s.game_id = p.game_id and s.user_id = p.user_id
     where p.game_id = p_game and p.active
  ), upd as (
    update public.party_players p set score = p.score + pts.points
      from pts where p.game_id = p_game and p.user_id = pts.user_id
    returning p.user_id
  )
  select coalesce(jsonb_object_agg(user_id, points), '{}'::jsonb) into v_points from pts;

  update public.party_games
     set phase = 'reveal',
         state = state || jsonb_build_object('spyId', v_spy, 'word', v_word, 'caught', v_result = 'caught',
                                             'result', v_result, 'right', v_right, 'wrong', v_wrong,
                                             'tally', v_tally, 'votes', v_votes, 'points', v_points),
         deadline = now() + interval '12 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', jsonb_build_object('result', v_result));
end;
$$;
