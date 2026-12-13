-- Friends (owner, 2026-12-13): from a player's card in a room, send a friend request; once accepted
-- both are friends, can open each other's profile and invite each other straight into a Housie room
-- or a party game. Home lists friends, requests and invites under Public rooms.
--
-- Rules: never with a blocked player (either way); a request to someone who already asked me = accept;
-- an invite from the host of a private room / party game lets the friend straight in (no approval).

create table if not exists public.friend_requests (
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
create index if not exists friend_requests_to_idx on public.friend_requests (to_id, created_at desc);

-- One row per direction, so "my friends" is a plain index lookup.
create table if not exists public.friends (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index if not exists friends_friend_idx on public.friends (friend_id);

create table if not exists public.friend_invites (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('room', 'party')),
  room_id uuid references public.rooms (id) on delete cascade,
  party_id uuid references public.party_games (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'room') = (room_id is not null) and (kind = 'party') = (party_id is not null))
);
create index if not exists friend_invites_to_idx on public.friend_invites (to_id, created_at desc);
create index if not exists friend_invites_from_idx on public.friend_invites (from_id);
create index if not exists friend_invites_room_idx on public.friend_invites (room_id);
create index if not exists friend_invites_party_idx on public.friend_invites (party_id);

-- Push rate limit per pair and kind (requests, accepts, invites).
create table if not exists public.friend_notify_log (
  sent_by uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists friend_notify_log_idx on public.friend_notify_log (sent_by, target_id, kind, created_at desc);

alter table public.friend_requests enable row level security;
alter table public.friends enable row level security;
alter table public.friend_invites enable row level security;
alter table public.friend_notify_log enable row level security;
revoke all on public.friend_requests, public.friends, public.friend_invites, public.friend_notify_log from anon, authenticated;

-- ---------------------------------------------------------------- helpers
create or replace function public._is_blocked_pair(a uuid, b uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.user_blocks
                  where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;
revoke execute on function public._is_blocked_pair(uuid, uuid) from public, anon, authenticated;

create or replace function public._are_friends(a uuid, b uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.friends where user_id = a and friend_id = b);
$$;
revoke execute on function public._are_friends(uuid, uuid) from public, anon, authenticated;

create or replace function public._make_friends(a uuid, b uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.friends (user_id, friend_id) values (a, b), (b, a) on conflict do nothing;
  delete from public.friend_requests where (from_id = a and to_id = b) or (from_id = b and to_id = a);
end;
$$;
revoke execute on function public._make_friends(uuid, uuid) from public, anon, authenticated;

-- 'none' | 'sent' | 'received' | 'friends' | 'blocked' (seen from p_me).
create or replace function public._friend_status(p_me uuid, p_user uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when public._is_blocked_pair(p_me, p_user) then 'blocked'
    when public._are_friends(p_me, p_user) then 'friends'
    when exists (select 1 from public.friend_requests where from_id = p_me and to_id = p_user) then 'sent'
    when exists (select 1 from public.friend_requests where from_id = p_user and to_id = p_me) then 'received'
    else 'none' end;
$$;
revoke execute on function public._friend_status(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- requests
create or replace function public.friend_status(p_user uuid)
returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  if p_user = v_uid then
    return 'self';
  end if;
  return public._friend_status(v_uid, p_user);
end;
$$;
revoke execute on function public.friend_status(uuid) from public, anon;
grant execute on function public.friend_status(uuid) to authenticated;

-- Returns the new status: 'sent' or 'friends' (they had already asked me).
create or replace function public.friend_request(p_user uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  if p_user = v_uid or not exists (select 1 from public.profiles where id = p_user and not is_banned) then
    raise exception 'PLAYER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if public._is_blocked_pair(v_uid, p_user) then
    raise exception 'FRIEND_BLOCKED' using errcode = 'P0001';
  end if;
  if public._are_friends(v_uid, p_user) then
    return 'friends';
  end if;
  if exists (select 1 from public.friend_requests where from_id = p_user and to_id = v_uid) then
    perform public._make_friends(v_uid, p_user);
    return 'friends';
  end if;
  if (select count(*) from public.friends where user_id = v_uid) >= 500 then
    raise exception 'FRIEND_LIMIT' using errcode = 'P0001';
  end if;
  if (select count(*) from public.friend_requests where from_id = v_uid) >= 100 then
    raise exception 'FRIEND_LIMIT' using errcode = 'P0001';
  end if;
  insert into public.friend_requests (from_id, to_id) values (v_uid, p_user)
  on conflict (from_id, to_id) do nothing;
  return 'sent';
end;
$$;
revoke execute on function public.friend_request(uuid) from public, anon;
grant execute on function public.friend_request(uuid) to authenticated;

-- Accept or decline a request someone sent me. Returns the new status.
create or replace function public.friend_respond(p_user uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  if not exists (select 1 from public.friend_requests where from_id = p_user and to_id = v_uid) then
    return public._friend_status(v_uid, p_user);
  end if;
  if p_accept and not public._is_blocked_pair(v_uid, p_user) then
    perform public._make_friends(v_uid, p_user);
    return 'friends';
  end if;
  delete from public.friend_requests where from_id = p_user and to_id = v_uid;
  return 'none';
end;
$$;
revoke execute on function public.friend_respond(uuid, boolean) from public, anon;
grant execute on function public.friend_respond(uuid, boolean) to authenticated;

-- Cancel my request, or stop being friends (also drops invites between us).
create or replace function public.friend_remove(p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  delete from public.friend_requests where (from_id = v_uid and to_id = p_user) or (from_id = p_user and to_id = v_uid);
  delete from public.friends where (user_id = v_uid and friend_id = p_user) or (user_id = p_user and friend_id = v_uid);
  delete from public.friend_invites where (from_id = v_uid and to_id = p_user) or (from_id = p_user and to_id = v_uid);
end;
$$;
revoke execute on function public.friend_remove(uuid) from public, anon;
grant execute on function public.friend_remove(uuid) to authenticated;

-- Blocking someone ends the friendship and every request / invite between us.
create or replace function public._friends_on_block()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.friend_requests where (from_id = new.blocker_id and to_id = new.blocked_id) or (from_id = new.blocked_id and to_id = new.blocker_id);
  delete from public.friends where (user_id = new.blocker_id and friend_id = new.blocked_id) or (user_id = new.blocked_id and friend_id = new.blocker_id);
  delete from public.friend_invites where (from_id = new.blocker_id and to_id = new.blocked_id) or (from_id = new.blocked_id and to_id = new.blocker_id);
  return new;
end;
$$;
revoke execute on function public._friends_on_block() from public, anon, authenticated;
drop trigger if exists user_blocks_end_friends on public.user_blocks;
create trigger user_blocks_end_friends after insert on public.user_blocks
for each row execute function public._friends_on_block();

-- ---------------------------------------------------------------- lists
-- Where a player is right now: an open Housie room or a party game that is not over.
create or replace function public._friend_playing(p_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.room_members m join public.rooms r on r.id = m.room_id
                  where m.user_id = p_user and r.status = 'open')
      or exists (select 1 from public.party_players pp join public.party_games g on g.id = pp.game_id
                  where pp.user_id = p_user and pp.active and g.status in ('lobby', 'playing'));
$$;
revoke execute on function public._friend_playing(uuid) from public, anon, authenticated;

create or replace function public.get_friends()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return jsonb_build_object(
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'avatarKey', p.avatar_key,
               'since', f.created_at, 'playing', public._friend_playing(p.id)) order by lower(p.display_name))
        from public.friends f join public.profiles p on p.id = f.friend_id
       where f.user_id = v_uid), '[]'::jsonb),
    'incoming', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'avatarKey', p.avatar_key,
               'at', q.created_at) order by q.created_at desc)
        from public.friend_requests q join public.profiles p on p.id = q.from_id
       where q.to_id = v_uid and not public._is_blocked_pair(v_uid, q.from_id)), '[]'::jsonb),
    'outgoing', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'avatarKey', p.avatar_key,
               'at', q.created_at) order by q.created_at desc)
        from public.friend_requests q join public.profiles p on p.id = q.to_id
       where q.from_id = v_uid), '[]'::jsonb),
    -- Invites still worth showing: the room is open / the party game still in its lobby, < 3 h old.
    'invites', coalesce((
      select jsonb_agg(x.j order by x.at desc) from (
        select i.created_at as at, jsonb_build_object('id', i.id, 'kind', i.kind, 'at', i.created_at,
                 'fromId', p.id, 'fromName', p.display_name, 'fromAvatar', p.avatar_key,
                 'roomId', i.room_id, 'partyId', i.party_id,
                 'code', coalesce(r.code, g.code), 'title', coalesce(r.title, g.title),
                 'partyKind', g.kind, 'series', r.kind::text = 'series') as j
          from public.friend_invites i
          join public.profiles p on p.id = i.from_id
          left join public.rooms r on r.id = i.room_id
          left join public.party_games g on g.id = i.party_id
         where i.to_id = v_uid and i.created_at > now() - interval '3 hours'
           and ((i.kind = 'room' and r.status = 'open'
                 and not exists (select 1 from public.room_members m where m.room_id = r.id and m.user_id = v_uid))
             or (i.kind = 'party' and g.status = 'lobby'
                 and not exists (select 1 from public.party_players pp where pp.game_id = g.id and pp.user_id = v_uid and pp.active)))
      ) x), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.get_friends() from public, anon;
grant execute on function public.get_friends() to authenticated;

-- A friend's profile (only for friends): name, photo, ring / badge, games, prizes, friends since.
create or replace function public.get_friend_profile(p_user uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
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
    'mutual', (select count(*) from public.friends a join public.friends b on b.friend_id = a.friend_id
                where a.user_id = v_uid and b.user_id = p_user)
  ) into v
  from public.profiles p where p.id = p_user;
  return v;
end;
$$;
revoke execute on function public.get_friend_profile(uuid) from public, anon;
grant execute on function public.get_friend_profile(uuid) to authenticated;

-- ---------------------------------------------------------------- invites
-- Invite a friend into the room / party game I am in. Returns the invite id.
create or replace function public.invite_friend(p_user uuid, p_kind text, p_target uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_id uuid;
begin
  if not public._are_friends(v_uid, p_user) then
    raise exception 'NOT_FRIENDS' using errcode = 'P0001';
  end if;
  if p_kind = 'room' then
    if not exists (select 1 from public.rooms r join public.room_members m on m.room_id = r.id and m.user_id = v_uid
                    where r.id = p_target and r.status = 'open') then
      raise exception 'ROOM_NOT_FOUND' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.room_members where room_id = p_target and user_id = p_user) then
      raise exception 'ALREADY_IN_ROOM' using errcode = 'P0001';
    end if;
  elsif p_kind = 'party' then
    if not exists (select 1 from public.party_games g join public.party_players pp on pp.game_id = g.id and pp.user_id = v_uid and pp.active
                    where g.id = p_target and g.status = 'lobby') then
      raise exception 'PARTY_NOT_FOUND' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.party_players where game_id = p_target and user_id = p_user and active) then
      raise exception 'ALREADY_IN_ROOM' using errcode = 'P0001';
    end if;
  else
    raise exception 'INVALID_REQUEST' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.friend_invites where from_id = v_uid and to_id = p_user
               and coalesce(room_id, party_id) = p_target and created_at > now() - interval '60 seconds') then
    raise exception 'INVITE_TOO_SOON' using errcode = 'P0001';
  end if;
  if (select count(*) from public.friend_invites where from_id = v_uid and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'INVITE_TOO_SOON' using errcode = 'P0001';
  end if;
  -- One live invite per friend and target: an old one is replaced.
  delete from public.friend_invites where from_id = v_uid and to_id = p_user and coalesce(room_id, party_id) = p_target;
  insert into public.friend_invites (from_id, to_id, kind, room_id, party_id)
  values (v_uid, p_user, p_kind, case when p_kind = 'room' then p_target end, case when p_kind = 'party' then p_target end)
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.invite_friend(uuid, text, uuid) from public, anon;
grant execute on function public.invite_friend(uuid, text, uuid) to authenticated;

-- Join from an invite. The host's invite lets me straight into a private room / game; anyone else's
-- invite to a private one becomes a join request, as with the code. Returns
-- {kind, id, partyKind?, code, status: 'member' | 'pending'}.
create or replace function public.accept_friend_invite(p_invite uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  i public.friend_invites;
  r public.rooms;
  g public.party_games;
  v_status text;
  v jsonb;
begin
  select * into i from public.friend_invites where id = p_invite and to_id = v_uid;
  if not found or i.created_at < now() - interval '3 hours' then
    raise exception 'INVITE_EXPIRED' using errcode = 'P0001';
  end if;
  delete from public.friend_invites where id = i.id;
  if i.kind = 'room' then
    select * into r from public.rooms where id = i.room_id;
    if not found or r.status <> 'open' then
      raise exception 'ROOM_ENDED' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.room_members where room_id = r.id and user_id = v_uid) then
      v_status := 'member';
    elsif r.host_id = i.from_id and exists (select 1 from public.room_members where room_id = r.id and user_id = i.from_id) then
      if r.member_count >= r.max_players then
        raise exception 'ROOM_FULL' using errcode = 'P0001';
      end if;
      perform public._join_room(r.id, v_uid);
      update public.room_join_requests set status = 'accepted', decided_at = now()
       where room_id = r.id and user_id = v_uid and status = 'pending';
      v_status := 'member';
    else
      v_status := public._request_join(r.id, v_uid);
    end if;
    return jsonb_build_object('kind', 'room', 'id', r.id, 'code', r.code, 'status', v_status);
  end if;
  select * into g from public.party_games where id = i.party_id;
  if not found or g.status = 'closed' then
    raise exception 'PARTY_NOT_FOUND' using errcode = 'P0001';
  end if;
  if g.host_id = i.from_id and g.status = 'lobby'
     and not exists (select 1 from public.party_players where game_id = g.id and user_id = v_uid and active) then
    -- Same checks as joining by code, then straight in (no host approval: the host invited me).
    if (select count(*) from public.party_players where game_id = g.id and active) >= public._party_cap(g.id) then
      raise exception 'PARTY_FULL' using errcode = 'P0001';
    end if;
    if g.entry_coins > 0 and (select coins from public.profiles where id = v_uid) < g.entry_coins then
      raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
    end if;
    perform public._party_add(g.id, v_uid);
    return jsonb_build_object('kind', 'party', 'id', g.id, 'partyKind', g.kind, 'code', g.code, 'status', 'member');
  end if;
  v := public._party_join(g.code, v_uid);
  return jsonb_build_object('kind', 'party', 'id', g.id, 'partyKind', g.kind, 'code', g.code, 'status', v ->> 'status');
end;
$$;
revoke execute on function public.accept_friend_invite(uuid) from public, anon;
grant execute on function public.accept_friend_invite(uuid) to authenticated;

create or replace function public.dismiss_friend_invite(p_invite uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  delete from public.friend_invites where id = p_invite and to_id = v_uid;
end;
$$;
revoke execute on function public.dismiss_friend_invite(uuid) from public, anon;
grant execute on function public.dismiss_friend_invite(uuid) to authenticated;

-- Which friends were already invited to this room / game in the last 10 minutes (the sheet ticks them).
create or replace function public.my_sent_invites(p_target uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return coalesce((select jsonb_agg(to_id) from public.friend_invites
                    where from_id = v_uid and coalesce(room_id, party_id) = p_target
                      and created_at > now() - interval '10 minutes'), '[]'::jsonb);
end;
$$;
revoke execute on function public.my_sent_invites(uuid) from public, anon;
grant execute on function public.my_sent_invites(uuid) to authenticated;

-- ---------------------------------------------------------------- push text
-- Builds the notification for notify-player (run with the sender's login): 'request' after a
-- friend request, 'accept' after accepting one, 'invite' after an invite. Checks the state is real,
-- rate-limits per pair and kind, and writes the text in the receiver's language.
create or replace function public.prepare_friend_notify(p_user uuid, p_kind text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_lang text;
  v_name text;
  i public.friend_invites;
  v_place text;
  v_title text;
  v_body text;
begin
  if p_kind = 'request' then
    if not exists (select 1 from public.friend_requests where from_id = v_uid and to_id = p_user) then
      raise exception 'NOTHING_TO_NOTIFY' using errcode = 'P0001';
    end if;
  elsif p_kind = 'accept' then
    if not public._are_friends(v_uid, p_user) then
      raise exception 'NOTHING_TO_NOTIFY' using errcode = 'P0001';
    end if;
  elsif p_kind = 'invite' then
    select * into i from public.friend_invites where from_id = v_uid and to_id = p_user
     order by created_at desc limit 1;
    if not found or i.created_at < now() - interval '2 minutes' then
      raise exception 'NOTHING_TO_NOTIFY' using errcode = 'P0001';
    end if;
  else
    raise exception 'INVALID_REQUEST' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.friend_notify_log where sent_by = v_uid and target_id = p_user and kind = p_kind
               and created_at > now() - case when p_kind = 'invite' then interval '30 seconds' else interval '10 minutes' end) then
    raise exception 'NOTIFY_TOO_SOON' using errcode = 'P0001';
  end if;
  insert into public.friend_notify_log (sent_by, target_id, kind) values (v_uid, p_user, p_kind);
  delete from public.friend_notify_log where created_at < now() - interval '1 day';

  select language::text into v_lang from public.profiles where id = p_user;
  select display_name into v_name from public.profiles where id = v_uid;
  if p_kind = 'invite' then
    v_place := coalesce((select title from public.rooms where id = i.room_id),
                        (select title from public.party_games where id = i.party_id), '');
  end if;
  if v_lang = 'te' then
    v_title := case p_kind when 'request' then '👋 స్నేహ అభ్యర్థన' when 'accept' then '🤝 కొత్త స్నేహితుడు' else '🎟️ ఆటకు ఆహ్వానం' end;
    v_body := case p_kind
      when 'request' then format('%s మిమ్మల్ని స్నేహితుడిగా చేర్చుకోవాలనుకుంటున్నారు.', v_name)
      when 'accept' then format('%s మీ స్నేహ అభ్యర్థనను అంగీకరించారు.', v_name)
      else case when v_place <> '' then format('%s మిమ్మల్ని "%s" కి ఆహ్వానించారు. చేరడానికి నొక్కండి.', v_name, v_place)
                else format('%s మిమ్మల్ని ఆటకు ఆహ్వానించారు. చేరడానికి నొక్కండి.', v_name) end end;
  else
    v_title := case p_kind when 'request' then '👋 Friend request' when 'accept' then '🤝 New friend' else '🎟️ Game invite' end;
    v_body := case p_kind
      when 'request' then format('%s wants to be your friend.', v_name)
      when 'accept' then format('%s accepted your friend request.', v_name)
      else case when v_place <> '' then format('%s invited you to "%s". Tap to join.', v_name, v_place)
                else format('%s invited you to play. Tap to join.', v_name) end end;
  end if;
  return jsonb_build_object('targetId', p_user, 'kind', p_kind, 'title', v_title, 'body', v_body,
    'data', jsonb_build_object('type', 'friends', 'kind', p_kind, 'inviteId', coalesce(i.id::text, '')));
end;
$$;
revoke execute on function public.prepare_friend_notify(uuid, text) from public, anon;
grant execute on function public.prepare_friend_notify(uuid, text) to authenticated;

-- Old invites go with the nightly room clean-up anyway; keep the table small every hour.
select cron.schedule('friend-invites-cleanup', '23 * * * *',
  $$delete from public.friend_invites where created_at < now() - interval '1 day'$$);
