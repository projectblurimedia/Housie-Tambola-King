-- Owner, 2026-12-03: party games count in Profile (games played, prizes won), and tapping Games /
-- Prizes opens the details — every Housie room and party game I played, what I won in each.
-- Party history now keeps what the game was played for and what I won (coins, or a ₹ score).

alter table public.party_history add column if not exists stake text not null default 'free';
alter table public.party_history add column if not exists entry int not null default 0;
alter table public.party_history add column if not exists amount int not null default 0;
alter table public.party_history add column if not exists earned int not null default 0;

create or replace function public._party_save_history()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_st jsonb;
  v_stake text := case when new.entry_coins > 0 then 'coins' when new.options ->> 'stake' = 'amount' then 'amount' else 'free' end;
  v_amount int := coalesce((new.options ->> 'amount')::int, 0);
  v_each int := coalesce((new.state -> 'payout' ->> 'each')::int, (new.state -> 'payout' ->> 'pot')::int, 0);
  v_winners jsonb := coalesce(new.state -> 'winners', case when new.state ->> 'winnerId' is not null then jsonb_build_array(new.state ->> 'winnerId') end, '[]'::jsonb);
  v_n int;
begin
  if new.status <> 'finished' or old.status = 'finished' then
    return null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'userId', p.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key, 'score', p.score,
           'wins', coalesce((new.state -> 'wins' ->> p.user_id::text)::int, 0), 'left', not p.active)
         order by p.active desc, coalesce((new.state -> 'wins' ->> p.user_id::text)::int, 0) desc, p.score desc, p.seat), '[]'::jsonb),
         count(*) filter (where p.active)
    into v_st, v_n
    from public.party_players p join public.profiles pr on pr.id = p.user_id
   where p.game_id = new.id;
  insert into public.party_history (user_id, game_id, kind, code, rounds, standings, winners, stake, entry, amount, earned)
  select p.user_id, new.id, new.kind, new.code, new.rounds, v_st, v_winners, v_stake, new.entry_coins, v_amount,
         case when not (v_winners ? p.user_id::text) then 0
              when v_stake = 'coins' then v_each
              when v_stake = 'amount' then (v_amount * greatest(v_n, 1)) / greatest(jsonb_array_length(v_winners), 1)
              else 0 end
    from public.party_players p where p.game_id = new.id;
  return null;
end;
$$;
revoke execute on function public._party_save_history() from public, anon, authenticated;

-- Fill the new columns for games still on the server.
update public.party_history h
   set stake = case when g.entry_coins > 0 then 'coins' when g.options ->> 'stake' = 'amount' then 'amount' else 'free' end,
       entry = g.entry_coins,
       amount = coalesce((g.options ->> 'amount')::int, 0),
       earned = case when h.winners ? h.user_id::text and g.entry_coins > 0
                     then coalesce((g.state -> 'payout' ->> 'each')::int, (g.state -> 'payout' ->> 'pot')::int, 0) else 0 end
  from public.party_games g
 where g.id = h.game_id;

-- Profile: Housie counts + party games (every saved party game; a win = I'm among its winners).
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
    'createdAt', p.created_at
  ) into v
  from public.profiles p
  where p.id = v_uid;
  if v is null then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Details behind Games / Prizes in Profile. Rooms and party games the server still keeps
-- (old ones are cleaned up after app_settings.room_retention_days).
create or replace function public.get_my_game_history()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return jsonb_build_object(
    'housie', (
      select coalesce(jsonb_agg(x order by (x ->> 'at') desc), '[]'::jsonb) from (
        select jsonb_build_object(
                 'roomId', r.id, 'title', r.title, 'kind', r.kind, 'stake', r.stake_mode,
                 'games', count(distinct g.id), 'tickets', count(t.id),
                 'spent', coalesce(sum(g.ticket_price), 0),
                 'won', coalesce((select sum(w.amount) from public.prize_winners w join public.games g2 on g2.id = w.game_id
                                   where w.room_id = r.id and w.user_id = v_uid and g2.status = 'finished'), 0),
                 'prizes', (select count(*) from public.prize_winners w join public.games g2 on g2.id = w.game_id
                             where w.room_id = r.id and w.user_id = v_uid and g2.status = 'finished'),
                 'at', max(coalesce(g.finished_at, g.created_at))) as x
          from public.tickets t
          join public.games g on g.id = t.game_id and g.status = 'finished'
          join public.rooms r on r.id = g.room_id
         where t.user_id = v_uid
         group by r.id
      ) s
    ),
    'party', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', h.id, 'kind', h.kind, 'code', h.code, 'at', h.finished_at, 'rounds', h.rounds,
               'won', h.winners ? v_uid::text, 'stake', h.stake, 'entry', h.entry, 'amount', h.amount, 'earned', h.earned,
               'players', (select count(*) from jsonb_array_elements(h.standings) e where not coalesce((e ->> 'left')::boolean, false)),
               'place', (select o.n from jsonb_array_elements(h.standings) with ordinality o(e, n) where o.e ->> 'userId' = v_uid::text))
             order by h.finished_at desc), '[]'::jsonb)
        from public.party_history h
       where h.user_id = v_uid
    ),
    'prizes', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'roomId', w.room_id, 'title', r.title, 'stake', r.stake_mode, 'gameNo', g.game_no,
               'prize', w.prize, 'amount', w.amount, 'at', w.created_at) order by w.created_at desc), '[]'::jsonb)
        from public.prize_winners w
        join public.games g on g.id = w.game_id and g.status = 'finished'
        join public.rooms r on r.id = w.room_id
       where w.user_id = v_uid
    )
  );
end;
$$;
grant execute on function public.get_my_game_history() to authenticated;
