-- Owner, 2026-12-08.
-- 1. Public Housie rooms: joining is instant (no host approval). Private rooms still wait for the host.
-- 2. Private party games now wait for the host too (party_join_requests): join_party returns
--    {id, status: member | pending}; the host accepts / declines in the lobby (respond_party_join);
--    the player's phone waits (party_join_status). join_party_by_code (older apps) refuses a private
--    game it would have to wait for (JOIN_APPROVAL_NEEDED). Public party games stay instant.
-- 3. Party games get a room name like Housie (party_games.title, optional at create; history keeps it
--    and the host's name for "Ravi's game").
-- 4. Player counts on cards = everyone who played (a finished party game counted only those who had
--    not left — "1 player"; an ended Housie room counted only members still in it).

-- ---------------------------------------------------------------- 1. Housie public = instant
create or replace function public._request_join(p_room uuid, p_uid uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  r public.rooms;
begin
  select * into r from public.rooms where id = p_room;
  if not found then
    raise exception 'ROOM_NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.room_members where room_id = p_room and user_id = p_uid) then
    return 'member';
  end if;
  if r.status <> 'open' then
    raise exception 'ROOM_ENDED' using errcode = 'P0001';
  end if;
  if r.member_count >= r.max_players then
    raise exception 'ROOM_FULL' using errcode = 'P0001';
  end if;
  if r.visibility = 'public' then
    -- Public: straight in (a running game is watched until the next one, as before).
    perform public._join_room(p_room, p_uid);
    update public.room_join_requests set status = 'accepted', decided_at = now()
     where room_id = p_room and user_id = p_uid and status = 'pending';
    return 'member';
  end if;
  insert into public.room_join_requests (room_id, user_id) values (p_room, p_uid)
  on conflict (room_id, user_id) do update set status = 'pending', created_at = now(), decided_at = null;
  perform public._broadcast(p_room, 'join_request', jsonb_build_object(
    'userId', p_uid, 'name', (select display_name from public.profiles where id = p_uid)));
  return 'pending';
end;
$$;
revoke execute on function public._request_join(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- 3. names
alter table public.party_games add column if not exists title text;
alter table public.party_history add column if not exists title text;
alter table public.party_history add column if not exists host_name text;

-- ---------------------------------------------------------------- 2. party join requests
create table if not exists public.party_join_requests (
  game_id uuid not null references public.party_games (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  primary key (game_id, user_id)
);
create index if not exists party_join_requests_user_idx on public.party_join_requests (user_id);
alter table public.party_join_requests enable row level security;
revoke all on public.party_join_requests from anon, authenticated;

-- Shared joining: checks, then in (public game / host / already a member) or a request (private).
create or replace function public._party_join(p_code text, p_uid uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  m public.party_players;
begin
  select * into g from public.party_games where code = upper(btrim(p_code)) for update;
  if g.id is null or g.status = 'closed' then
    raise exception 'PARTY_NOT_FOUND' using errcode = 'P0001';
  end if;
  select * into m from public.party_players where game_id = g.id and user_id = p_uid;
  if m.user_id is not null and m.active then
    return jsonb_build_object('id', g.id, 'status', 'member');
  end if;
  if g.status <> 'lobby' then
    raise exception 'PARTY_STARTED' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_players where game_id = g.id and active) >= public._party_cap(g.id) then
    raise exception 'PARTY_FULL' using errcode = 'P0001';
  end if;
  if g.entry_coins > 0 and (select coins from public.profiles where id = p_uid) < g.entry_coins then
    raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
  end if;
  if not coalesce((g.options ->> 'public')::boolean, false) and g.host_id <> p_uid then
    insert into public.party_join_requests (game_id, user_id) values (g.id, p_uid)
    on conflict (game_id, user_id) do update set status = 'pending', created_at = now(), decided_at = null;
    perform public._party_broadcast(g.id, 'join_request', jsonb_build_object(
      'userId', p_uid, 'name', (select display_name from public.profiles where id = p_uid)));
    return jsonb_build_object('id', g.id, 'status', 'pending', 'kind', g.kind);
  end if;
  perform public._party_add(g.id, p_uid);
  return jsonb_build_object('id', g.id, 'status', 'member', 'kind', g.kind);
end;
$$;
revoke execute on function public._party_join(text, uuid) from public, anon, authenticated;

create or replace function public._party_add(p_game uuid, p_uid uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.party_players (game_id, user_id, seat)
  values (p_game, p_uid, coalesce((select max(seat) + 1 from public.party_players where game_id = p_game), 0))
  on conflict (game_id, user_id) do update set active = true, score = 0;
  update public.party_join_requests set status = 'accepted', decided_at = now()
   where game_id = p_game and user_id = p_uid and status = 'pending';
  update public.party_games set updated_at = now() where id = p_game;
  perform public._party_broadcast(p_game, 'players', '{}'::jsonb);
end;
$$;
revoke execute on function public._party_add(uuid, uuid) from public, anon, authenticated;

create or replace function public.join_party(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return public._party_join(p_code, v_uid);
end;
$$;
revoke execute on function public.join_party(text) from public, anon;
grant execute on function public.join_party(text) to authenticated;

-- Older apps: same checks; a private game they would have to wait for is refused.
create or replace function public.join_party_by_code(p_code text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v jsonb;
begin
  v := public._party_join(p_code, v_uid);
  if v ->> 'status' = 'pending' then
    raise exception 'JOIN_APPROVAL_NEEDED' using errcode = 'P0001';
  end if;
  return (v ->> 'id')::uuid;
end;
$$;

-- My request: member / pending / rejected / none (also none when the game is gone or closed).
create or replace function public.party_join_status(p_game uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_status text;
begin
  select * into g from public.party_games where id = p_game;
  if g.id is null or g.status = 'closed' then
    return jsonb_build_object('status', 'none');
  end if;
  if exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid and active) then
    return jsonb_build_object('status', 'member', 'kind', g.kind);
  end if;
  select status into v_status from public.party_join_requests where game_id = p_game and user_id = v_uid;
  return jsonb_build_object('status', coalesce(case when v_status = 'accepted' then 'none' else v_status end, 'none'),
                            'kind', g.kind, 'code', g.code, 'title', g.title,
                            'host', (select display_name from public.profiles where id = g.host_id),
                            'started', g.status <> 'lobby');
end;
$$;
revoke execute on function public.party_join_status(uuid) from public, anon;
grant execute on function public.party_join_status(uuid) to authenticated;

-- The host lets a player in (lobby only) or declines.
create or replace function public.respond_party_join(p_game uuid, p_user uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.id is null or g.host_id <> v_uid then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_join_requests where game_id = p_game and user_id = p_user and status = 'pending') then
    raise exception 'REQUEST_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_accept then
    if g.status <> 'lobby' then
      raise exception 'PARTY_STARTED' using errcode = 'P0001';
    end if;
    if (select count(*) from public.party_players where game_id = g.id and active) >= public._party_cap(g.id) then
      raise exception 'PARTY_FULL' using errcode = 'P0001';
    end if;
    if g.entry_coins > 0 and (select coins from public.profiles where id = p_user) < g.entry_coins then
      raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
    end if;
    perform public._party_add(p_game, p_user);
  else
    update public.party_join_requests set status = 'rejected', decided_at = now()
     where game_id = p_game and user_id = p_user;
  end if;
  perform public._party_broadcast(p_game, 'join_decided', jsonb_build_object('userId', p_user, 'accepted', p_accept));
end;
$$;
revoke execute on function public.respond_party_join(uuid, uuid, boolean) from public, anon;
grant execute on function public.respond_party_join(uuid, uuid, boolean) to authenticated;

create or replace function public.cancel_party_join(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  update public.party_join_requests set status = 'cancelled', decided_at = now()
   where game_id = p_game and user_id = v_uid and status = 'pending';
  perform public._party_broadcast(p_game, 'join_decided', jsonb_build_object('userId', v_uid, 'accepted', false));
end;
$$;
revoke execute on function public.cancel_party_join(uuid) from public, anon;
grant execute on function public.cancel_party_join(uuid) to authenticated;

-- The game's members get join-decided / join-request broadcasts like any other party event; the
-- waiting player is not a member, so their phone polls party_join_status.

-- ---------------------------------------------------------------- 4. lists with names and true counts
create or replace function public.get_my_parties()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(x.j order by x.at desc), '[]'::jsonb)
    from (
      select jsonb_build_object(
               'id', g.id, 'code', g.code, 'kind', g.kind, 'status', g.status, 'title', g.title,
               'host', (select display_name from public.profiles where id = g.host_id),
               'isHost', g.host_id = (select auth.uid()),
               'players', (select count(*) from public.party_players y where y.game_id = g.id and y.active)) as j,
             g.updated_at as at
        from public.party_games g
        join public.party_players p on p.game_id = g.id and p.user_id = (select auth.uid()) and p.active
       where g.status in ('lobby', 'playing')
      union all
      select jsonb_build_object(
               'id', h.game_id, 'historyId', h.id, 'code', h.code, 'kind', h.kind, 'status', 'finished',
               'title', h.title, 'host', h.host_name,
               'isHost', false, 'rounds', h.rounds, 'finishedAt', h.finished_at,
               'players', jsonb_array_length(h.standings),
               'standings', h.standings, 'winners', h.winners),
             h.finished_at
        from public.party_history h
       where h.user_id = (select auth.uid()) and not h.hidden
         and h.finished_at > now() - make_interval(days => public._retention_days())
    ) x
$$;

create or replace function public.get_public_parties(p_kind text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(row_data), '[]'::jsonb)
    from (
      select jsonb_build_object(
               'id', g.id, 'code', g.code, 'kind', g.kind, 'title', g.title,
               'host', pr.display_name, 'hostAvatar', pr.avatar_key,
               'players', (select count(*) from public.party_players x where x.game_id = g.id and x.active),
               'max', public._party_cap(g.id),
               'entry', g.entry_coins, 'rounds', g.rounds,
               'stake', coalesce(g.options ->> 'stake', case when g.entry_coins > 0 then 'coins' else 'free' end),
               'amount', (g.options ->> 'amount')::numeric) as row_data
        from public.party_games g
        join public.profiles pr on pr.id = g.host_id
       where g.kind = p_kind
         and g.status = 'lobby'
         and coalesce((g.options ->> 'public')::boolean, false)
         and g.updated_at > now() - interval '3 hours'
         and not exists (select 1 from public.party_players m where m.game_id = g.id and m.user_id = (select auth.uid()) and m.active)
         and (select count(*) from public.party_players x where x.game_id = g.id and x.active) < public._party_cap(g.id)
       order by g.updated_at desc
       limit 30
    ) s
$$;

create or replace function public.get_my_rooms(p_limit int default 30)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with mine as (
    select m.room_id, m.joined_at as at, true as is_member
      from public.room_members m where m.user_id = auth.uid()
    union all
    select g.room_id, max(t.created_at) as at, false as is_member
      from public.tickets t join public.games g on g.id = t.game_id
     where t.user_id = auth.uid()
       and not exists (select 1 from public.room_members m where m.room_id = g.room_id and m.user_id = auth.uid())
     group by g.room_id
  )
  select coalesce(jsonb_agg(x order by (x ->> 'joinedAt') desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'id', r.id, 'code', r.code, 'title', r.title, 'kind', r.kind, 'status', r.status,
      'isHost', r.host_id = auth.uid(), 'isMember', mi.is_member,
      'gamesPlayed', r.games_played, 'totalGames', r.total_games,
      -- Ended rooms: everyone who played (members who left are counted too).
      'memberCount', case when r.status = 'ended'
                          then greatest(r.member_count, (select count(distinct t.user_id) from public.tickets t
                                                            join public.games g on g.id = t.game_id where g.room_id = r.id))
                          else r.member_count end,
      'joinedAt', mi.at,
      'endedAt', r.ended_at,
      'deleteAt', case when r.status = 'ended'
                       then coalesce(r.ended_at, r.created_at) + make_interval(days => public._retention_days()) end,
      'gameStatus', (select status from public.games where id = r.current_game_id),
      'myWon', coalesce((select sum(amount) from public.prize_winners w
                          where w.room_id = r.id and w.user_id = auth.uid()), 0)
    ) as x
    from mine mi join public.rooms r on r.id = mi.room_id
    where not exists (select 1 from public.hidden_rooms h where h.user_id = auth.uid() and h.room_id = r.id)
    order by mi.at desc
    limit least(greatest(p_limit, 1), 50)
  ) s;
$$;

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
                 'players', (select count(distinct t2.user_id) from public.tickets t2 join public.games g3 on g3.id = t2.game_id where g3.room_id = r.id),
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
               'title', h.title, 'host', h.host_name,
               'won', h.winners ? v_uid::text, 'stake', h.stake, 'entry', h.entry, 'amount', h.amount, 'earned', h.earned,
               'players', jsonb_array_length(h.standings),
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

-- ---------------------------------------------------------------- names in history, create, state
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
  insert into public.party_history (user_id, game_id, kind, code, rounds, standings, winners, stake, entry, amount, earned, title, host_name)
  select p.user_id, new.id, new.kind, new.code, new.rounds, v_st, v_winners, v_stake, new.entry_coins, v_amount,
         case when not (v_winners ? p.user_id::text) then 0
              when v_stake = 'coins' then v_each
              when v_stake = 'amount' then (v_amount * greatest(v_n, 1)) / greatest(jsonb_array_length(v_winners), 1)
              else 0 end,
         new.title, (select display_name from public.profiles where id = new.host_id)
    from public.party_players p where p.game_id = new.id;
  return null;
end;
$$;

create or replace function public.create_party(p_kind text, p_rounds int, p_entry int default 0, p_options jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind in ('draw', 'spy') then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
begin
  if p_kind not in ('spy', 'show', 'snakes', 'chamma', 'draw', 'biz') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20
     or (not public._party_board(p_kind) and p_kind not in ('draw', 'biz', 'spy') and v_rounds < 3) then
    raise exception 'INVALID_ROUNDS' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) not between 0 and 10000 then
    raise exception 'INVALID_ENTRY' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) > 0 and (select coins from public.profiles where id = v_uid) < p_entry then
    raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_games where host_id = v_uid and status in ('lobby', 'playing')) >= 3 then
    raise exception 'TOO_MANY_OPEN_PARTIES' using errcode = 'P0001';
  end if;
  if p_kind = 'show' then
    v_opts := '{"category":"colors"}'::jsonb;
  elsif p_kind = 'snakes' then
    v_opts := jsonb_build_object(
      'board', least(14, greatest(0, coalesce((p_options ->> 'board')::int, 0))),
      'theme', least(8, greatest(0, coalesce((p_options ->> 'theme')::int, 0))),
      'icons', coalesce((p_options ->> 'icons')::boolean, true));
  elsif p_kind = 'chamma' then
    v_opts := jsonb_build_object(
      'start', case when p_options ->> 'start' = 'board' then 'board' else 'enter' end,
      'safe', case when p_options ->> 'safe' = 'straight' then 'straight' else 'corners' end,
      'teams', coalesce((p_options ->> 'teams')::boolean, false),
      'needCut', coalesce((p_options ->> 'needCut')::boolean, true));
  elsif p_kind = 'draw' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))));
  elsif p_kind = 'spy' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(3, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'clueTime', least(60, greatest(10, coalesce((p_options ->> 'clueTime')::int, 25))),
      'voteTime', least(60, greatest(20, coalesce((p_options ->> 'voteTime')::int, 30))));
  elsif p_kind = 'biz' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(6, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'map', case when p_options ->> 'map' in ('world', 'pairs', 'quads', 'sides') then p_options ->> 'map' else 'world' end,
      'auction', coalesce((p_options ->> 'auction')::boolean, true),
      'cash', least(5000, greatest(500, coalesce((p_options ->> 'cash')::int, 1500))),
      'maxRounds', least(60, greatest(0, coalesce((p_options ->> 'maxRounds')::int, 0))),
      'evenBuild', coalesce((p_options ->> 'evenBuild')::boolean, true),
      'vacationCash', coalesce((p_options ->> 'vacationCash')::boolean, true),
      'jailRent', coalesce((p_options ->> 'jailRent')::boolean, true),
      'mortgage', coalesce((p_options ->> 'mortgage')::boolean, true),
      'board', case when p_options ->> 'board' = 'gold' then 'gold' else 'grout' end,
      'shuffle', coalesce((p_options ->> 'shuffle')::boolean, true));
  end if;
  v_opts := v_opts || jsonb_build_object('public', coalesce((p_options ->> 'public')::boolean, false));
  if p_options ->> 'stake' = 'amount' then
    v_opts := v_opts || jsonb_build_object('stake', 'amount', 'amount', least(100000, greatest(0, coalesce((p_options ->> 'amount')::numeric, 0))));
    p_entry := 0;
  end if;
  loop
    v_code := public._random_code();
    exit when not exists (select 1 from public.party_games where code = v_code)
          and not exists (select 1 from public.rooms where code = v_code);
  end loop;
  insert into public.party_games (code, kind, host_id, rounds, options, entry_coins)
  values (v_code, p_kind, v_uid, v_rounds, v_opts, coalesce(p_entry, 0))
  returning id into v_id;
  insert into public.party_players (game_id, user_id, seat) values (v_id, v_uid, 0);
  -- The room's name (optional, like Housie's room name).
  update public.party_games set title = nullif(left(btrim(regexp_replace(coalesce(p_options ->> 'title', ''), 's+', ' ', 'g')), 40), '')
   where id = v_id;
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;

create or replace function public.get_party_state(p_game uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  s public.party_secrets;
begin
  perform public._party_member(p_game, v_uid);
  select * into g from public.party_games where id = p_game;
  select * into s from public.party_secrets where game_id = p_game and user_id = v_uid;
  return jsonb_build_object(
    'game', jsonb_build_object(
      'id', g.id, 'code', g.code, 'kind', g.kind, 'hostId', g.host_id, 'status', g.status,
      'rounds', g.rounds, 'roundNo', g.round_no, 'title', g.title,
      'hostName', (select display_name from public.profiles where id = g.host_id), 'phase', g.phase, 'turnNo', g.turn_no,
      'state', g.state, 'options', g.options, 'deadline', g.deadline, 'entryCoins', g.entry_coins,
      'pot', (select coalesce(sum(paid), 0) from public.party_players where game_id = g.id)),
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
               'userId', p.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
               'seat', p.seat, 'score', p.score, 'active', p.active, 'paid', p.paid,
               'picked', (select ps.pick is not null from public.party_secrets ps
                           where ps.game_id = p.game_id and ps.user_id = p.user_id))
             order by p.seat)
        from public.party_players p join public.profiles pr on pr.id = p.user_id
       where p.game_id = p_game), '[]'::jsonb),
    'me', jsonb_build_object('userId', v_uid, 'role', s.role, 'hand', to_jsonb(s.hand), 'pick', s.pick, 'clue', s.clue, 'vote', s.vote,
                             'coins', (select coins from public.profiles where id = v_uid)),
    -- Join requests waiting for the host (private games) — only the host gets them.
    'requests', case when g.host_id = v_uid then coalesce((
      select jsonb_agg(jsonb_build_object('userId', r.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key) order by r.created_at)
        from public.party_join_requests r join public.profiles pr on pr.id = r.user_id
       where r.game_id = g.id and r.status = 'pending'), '[]'::jsonb) else '[]'::jsonb end,
    'serverNow', now()
  );
end;
$$;
