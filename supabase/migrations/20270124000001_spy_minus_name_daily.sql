-- 2026-12-10 (owner):
-- 1) Find the Spy points can go below zero. A wrong vote (an innocent player) or no vote costs 25;
--    a caught spy loses 50 (no points for wrong votes then). Right voters and an escaped / drawn spy
--    score as before: caught → right voters +100; draw → right voters +60, spy +15 per other wrong
--    vote; escaped → right voters +50, spy +150 + 15 per other wrong vote.
-- 2) A player's name can change once every 24 hours (NAME_CHANGE_TOO_SOON); get_me tells the app
--    when the next change is allowed (nameChangeAt).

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
                when p.user_id = v_spy then case v_result when 'caught' then -50
                                                          when 'escaped' then 150 + 15 * (v_wrong - v_spy_in)
                                                          else 15 * (v_wrong - v_spy_in) end
                when s.vote = v_spy then case v_result when 'caught' then 100 when 'draw' then 60 else 50 end
                else -25   -- voted for an innocent player, or did not vote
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

alter table public.profiles add column if not exists name_changed_at timestamptz;

create or replace function public.update_my_profile(
  p_display_name text default null, p_avatar_key text default null, p_language public.app_language default null
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_name text := public._clean_name(p_display_name);
  v_old text;
  v_at timestamptz;
begin
  if p_avatar_key is not null and p_avatar_key !~ '^a([1-9]|[1-4][0-9]|50)$' then
    raise exception 'INVALID_AVATAR' using errcode = 'P0001';
  end if;
  select display_name, name_changed_at into v_old, v_at from public.profiles where id = v_uid for update;
  if v_name is not null and v_name is distinct from v_old then
    if v_at is not null and v_at > now() - interval '24 hours' then
      raise exception 'NAME_CHANGE_TOO_SOON' using errcode = 'P0001';
    end if;
  else
    v_name := null;
  end if;
  update public.profiles
     set display_name = coalesce(v_name, display_name),
         name_changed_at = case when v_name is not null then now() else name_changed_at end,
         avatar_key = coalesce(p_avatar_key, avatar_key),
         language = coalesce(p_language, language),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;

create or replace function public.get_me()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v jsonb;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = 'P0001';
  end if;
  select jsonb_build_object(
    'id', p.id,
    'displayName', p.display_name,
    'avatarKey', p.avatar_key,
    'phone', p.phone,
    'isGuest', p.is_guest,
    'language', p.language,
    'role', p.role,
    'isBanned', p.is_banned,
    'bannedReason', p.banned_reason,
    'gamesPlayed', p.games_played + (select count(*) from public.party_history h where h.user_id = p.id),
    'prizesWon', p.prizes_won + (select count(*) from public.party_history h where h.user_id = p.id and h.winners ? p.id::text),
    'amountWon', p.amount_won,
    'coins', p.coins,
    'createdAt', p.created_at,
    -- When the name may change again (null = now).
    'nameChangeAt', case when p.name_changed_at > now() - interval '24 hours' then p.name_changed_at + interval '24 hours' end
  ) into v
  from public.profiles p
  where p.id = v_uid;
  if v is null then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  return v;
end;
$$;
