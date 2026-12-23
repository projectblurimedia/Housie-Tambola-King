-- Friend profile shows how many play coins the friend has won (owner, 2026-12-23):
-- Housie coin prizes (coin_ledger 'prize') + coin winnings in party games (party_history.earned, coins stake).
create or replace function public.get_friend_profile(p_user uuid)
returns jsonb
language plpgsql
stable security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v jsonb;
begin
  if not public._are_friends(v_uid, p_user) then
    raise exception 'NOT_FRIENDS' using errcode = 'P0001';
  end if;
  select jsonb_build_object(
    'id', p.id,
    'name', p.display_name,
    'avatarKey', p.avatar_key,
    'joinedAt', p.created_at,
    'since', (select created_at from public.friends where user_id = v_uid and friend_id = p_user),
    'playing', public._friend_playing(p.id),
    'gamesPlayed', p.games_played + (select count(*) from public.party_history h where h.user_id = p.id),
    'prizesWon', p.prizes_won + (select count(*) from public.party_history h where h.user_id = p.id and h.winners ? p.id::text),
    'housieGames', p.games_played,
    'partyGames', (select count(*) from public.party_history h where h.user_id = p.id),
    'partyWins', (select count(*) from public.party_history h where h.user_id = p.id and h.winners ? p.id::text),
    'coinsWon',
      coalesce((select sum(l.delta) from public.coin_ledger l where l.user_id = p.id and l.reason = 'prize' and l.delta > 0), 0)::bigint
      + coalesce((select sum(h.earned) from public.party_history h where h.user_id = p.id and h.stake = 'coins' and h.earned > 0), 0)::bigint,
    'mutual', (select count(*) from public.friends a join public.friends b on b.friend_id = a.friend_id
                where a.user_id = v_uid and b.user_id = p_user)
  ) into v
  from public.profiles p where p.id = p_user;
  return v;
end;
$$;
grant execute on function public.get_friend_profile(uuid) to authenticated;
