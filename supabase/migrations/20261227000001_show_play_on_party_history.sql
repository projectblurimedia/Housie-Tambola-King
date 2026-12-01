-- Owner, 2026-12-01:
-- 1. Show: SHOW only with four of a kind. The player who shows takes the next place and leaves the
--    passing circle; everyone else plays on (the cards left are exactly four of each remaining
--    kind, so they can all still finish). The last player left gets the last place (0 points).
--    A player holding four of a kind when the turn timer runs out is shown for them.
-- 2. Party history: every finished game is saved for each player (standings, winners), listed in
--    "Your games" like Housie's My rooms until the room clean-up days pass, and can be removed.

-- ---------------------------------------------------------------- 1. Show plays on

create or replace function public._show_out(p_game uuid, p_uid uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_shows jsonb;
  v_hand smallint[];
  v_left int;
begin
  select * into g from public.party_games where id = p_game;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  if v_shows ? p_uid::text then
    return;
  end if;
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = p_uid;
  v_shows := v_shows || to_jsonb(p_uid::text);
  update public.party_games
     set state = state || jsonb_build_object(
                   'shows', v_shows,
                   'firstId', coalesce(state -> 'firstId', to_jsonb(p_uid::text)),
                   'color', coalesce(state -> 'color', to_jsonb(v_hand[1])),
                   'showColors', coalesce(state -> 'showColors', '{}'::jsonb) || jsonb_build_object(p_uid::text, v_hand[1])),
         updated_at = now()
   where id = p_game;
  update public.party_secrets set pick = null where game_id = p_game and user_id = p_uid;
  perform public._party_broadcast(p_game, 'show',
    jsonb_build_object('userId', p_uid, 'first', jsonb_array_length(v_shows) = 1, 'place', jsonb_array_length(v_shows)));
  select count(*) into v_left from public.party_players p
   where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
  if v_left <= 1 then
    perform public._show_finish(p_game);
    return;
  end if;
  -- Everyone still passing has already picked: pass now.
  if not exists (select 1 from public.party_players p join public.party_secrets s using (game_id, user_id)
                  where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text) and s.pick is null) then
    perform public._show_rotate(p_game);
  end if;
end;
$$;
revoke execute on function public._show_out(uuid, uuid) from public, anon, authenticated;

create or replace function public.show_call(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_hand smallint[];
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  perform public._party_member(p_game, v_uid);
  if coalesce(g.state -> 'shows', '[]'::jsonb) ? v_uid::text then
    return;
  end if;
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = v_uid;
  if v_hand is null or not (v_hand[1] = v_hand[2] and v_hand[2] = v_hand[3] and v_hand[3] = v_hand[4]) then
    raise exception 'NOT_A_SHOW' using errcode = 'P0001';
  end if;
  perform public._show_out(p_game, v_uid);
end;
$$;

create or replace function public.show_pick(p_game uuid, p_index int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_shows jsonb;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  if v_shows ? v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_index is null or p_index not between 0 and 3 then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  update public.party_secrets set pick = p_index where game_id = p_game and user_id = v_uid;
  if not found then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  perform public._party_broadcast(p_game, 'picked', jsonb_build_object('userId', v_uid));
  if not exists (
    select 1 from public.party_players p join public.party_secrets s using (game_id, user_id)
     where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text) and s.pick is null
  ) then
    perform public._show_rotate(p_game);
  end if;
end;
$$;

-- Pass among the players still in (not shown yet).
create or replace function public._show_rotate(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_shows jsonb;
  v_users uuid[];
  v_picks int[];
  v_give smallint[];
  v_n int;
  i int;
  v_prev int;
  v_hand smallint[];
begin
  select coalesce(state -> 'shows', '[]'::jsonb) into v_shows from public.party_games where id = p_game;
  select array_agg(p.user_id order by p.seat) into v_users
    from public.party_players p where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
  v_n := coalesce(array_length(v_users, 1), 0);
  if v_n < 2 then
    perform public._show_finish(p_game);
    return;
  end if;
  v_give := '{}';
  v_picks := '{}';
  for i in 1..v_n loop
    select s.hand, coalesce(s.pick, floor(random() * 4)::int) into v_hand, v_prev
      from public.party_secrets s where s.game_id = p_game and s.user_id = v_users[i];
    v_picks := v_picks || v_prev;
    v_give := v_give || v_hand[v_prev + 1];
  end loop;
  -- Player i receives the card from player i−1 into the slot they gave away.
  for i in 1..v_n loop
    v_prev := case when i = 1 then v_n else i - 1 end;
    update public.party_secrets s
       set hand[v_picks[i] + 1] = v_give[v_prev], pick = null
     where s.game_id = p_game and s.user_id = v_users[i];
  end loop;
  update public.party_games
     set turn_no = turn_no + 1, deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('turn', (select turn_no from public.party_games where id = p_game)));
end;
$$;

-- Places: the SHOW order, then everyone left shares the next place (the last one: 0 points).
create or replace function public._show_finish(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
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
         deadline = now() + interval '9 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', '{}'::jsonb);
end;
$$;

-- Turn timer: anyone sitting on four of a kind is shown for them, then the rest pass.
create or replace function public._party_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_target uuid;
  v_turn uuid;
  v_best int := -1;
  v_best_idx int := -2;
  v_turn_no int;
  r record;
begin
  select * into g from public.party_games where id = p_game for update skip locked;
  if g.id is null or g.status <> 'playing' or g.deadline is null or g.deadline > now() then
    return;
  end if;
  if g.phase = 'guess' then
    select user_id into v_target from public.party_players
     where game_id = p_game and active and user_id <> (g.state ->> 'ramId')::uuid
     order by random() limit 1;
    perform public._seeta_reveal(p_game, v_target);
  elsif g.phase = 'pass' then
    v_turn_no := g.turn_no;
    for r in
      select p.user_id from public.party_players p join public.party_secrets s using (game_id, user_id)
       where p.game_id = p_game and p.active
         and not (coalesce(g.state -> 'shows', '[]'::jsonb) ? p.user_id::text)
         and s.hand[1] = s.hand[2] and s.hand[2] = s.hand[3] and s.hand[3] = s.hand[4]
       order by random()
    loop
      select * into g from public.party_games where id = p_game;
      exit when g.phase <> 'pass';
      perform public._show_out(p_game, r.user_id);
    end loop;
    select * into g from public.party_games where id = p_game;
    if g.status = 'playing' and g.phase = 'pass' and g.turn_no = v_turn_no then
      perform public._show_rotate(p_game);
    end if;
  elsif g.phase = 'show' then
    perform public._show_finish(p_game);
  elsif g.phase = 'reveal' then
    perform public._party_after_reveal(p_game);
  elsif g.phase in ('turn', 'throw', 'move') then
    v_turn := (g.state ->> 'turn')::uuid;
    if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_turn and active) then
      if not public._board_check_end(p_game) then perform public._board_next(p_game); end if;
      return;
    end if;
    -- One of their 3 chances; the 3rd puts them out.
    if public._board_miss(p_game, v_turn) then
      if not public._board_check_end(p_game) then perform public._board_next(p_game); end if;
      return;
    end if;
    select * into g from public.party_games where id = p_game;
    if g.phase = 'turn' then
      perform public._snakes_roll(p_game, v_turn);
    elsif g.phase = 'throw' then
      perform public._chamma_throw(p_game, v_turn);
    else
      select (o ->> 'pawn')::int, (o ->> 'count')::int into v_best, v_best_idx
        from jsonb_array_elements(public._chamma_options(g.state, v_turn)) o
       order by (o ->> 'to')::int desc, (o ->> 'count')::int asc
       limit 1;
      if v_best is not null and v_best >= 0 then
        perform public._chamma_move_group(p_game, v_turn, v_best, v_best_idx);
      else
        perform public._board_next(p_game);
      end if;
    end if;
  end if;
end;
$$;

-- Leaving mid-round: the rest pass without them (or the round ends when one is left).
create or replace function public._party_drop(p_game uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_next uuid;
  v_shows jsonb;
  v_left int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.status in ('lobby', 'finished') then
    delete from public.party_players where game_id = p_game and user_id = p_user;
  else
    update public.party_players set active = false where game_id = p_game and user_id = p_user;
    delete from public.party_secrets where game_id = p_game and user_id = p_user;
  end if;
  if g.host_id = p_user then
    select user_id into v_next from public.party_players
     where game_id = p_game and active order by seat limit 1;
    if v_next is null then
      update public.party_games set status = 'closed', deadline = null, updated_at = now() where id = p_game;
    else
      update public.party_games set host_id = v_next, updated_at = now() where id = p_game;
    end if;
  end if;
  perform public._party_broadcast(p_game, 'players', jsonb_build_object('left', p_user));
  perform public._party_check_players(p_game);
  if (select status from public.party_games where id = p_game) <> 'playing' then
    return;
  end if;
  if g.kind = 'show' and g.phase = 'pass' then
    v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
    if v_left <= 1 then
      perform public._show_finish(p_game);
    elsif not exists (select 1 from public.party_players p join public.party_secrets s using (game_id, user_id)
                       where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text) and s.pick is null) then
      perform public._show_rotate(p_game);
    end if;
  elsif public._party_board(g.kind) and g.state ->> 'turn' = p_user::text then
    perform public._board_next(p_game);
  end if;
end;
$$;

-- ---------------------------------------------------------------- 2. Party history

create table if not exists public.party_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  game_id uuid references public.party_games (id) on delete set null,
  kind text not null,
  code text not null,
  rounds int not null,
  finished_at timestamptz not null default now(),
  -- [{userId, name, avatarKey, score, wins, left}] best first
  standings jsonb not null default '[]'::jsonb,
  winners jsonb not null default '[]'::jsonb,
  hidden boolean not null default false
);
create index if not exists party_history_user_idx on public.party_history (user_id, finished_at desc);
create index if not exists party_history_game_idx on public.party_history (game_id);
alter table public.party_history enable row level security;
-- No policies: read through get_my_parties only.

create or replace function public._party_save_history()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_st jsonb;
begin
  if new.status <> 'finished' or old.status = 'finished' then
    return null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'userId', p.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key, 'score', p.score,
           'wins', coalesce((new.state -> 'wins' ->> p.user_id::text)::int, 0), 'left', not p.active)
         order by p.active desc, coalesce((new.state -> 'wins' ->> p.user_id::text)::int, 0) desc, p.score desc, p.seat), '[]'::jsonb)
    into v_st
    from public.party_players p join public.profiles pr on pr.id = p.user_id
   where p.game_id = new.id;
  insert into public.party_history (user_id, game_id, kind, code, rounds, standings, winners)
  select p.user_id, new.id, new.kind, new.code, new.rounds, v_st, coalesce(new.state -> 'winners', '[]'::jsonb)
    from public.party_players p where p.game_id = new.id;
  return null;
end;
$$;
revoke execute on function public._party_save_history() from public, anon, authenticated;

drop trigger if exists party_save_history on public.party_games;
create trigger party_save_history after update of status on public.party_games
  for each row execute function public._party_save_history();

-- Your games: games I'm in now (lobby / playing) + my finished games (newest first).
create or replace function public.get_my_parties()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(x.j order by x.at desc), '[]'::jsonb)
    from (
      select jsonb_build_object(
               'id', g.id, 'code', g.code, 'kind', g.kind, 'status', g.status,
               'isHost', g.host_id = (select auth.uid()),
               'players', (select count(*) from public.party_players y where y.game_id = g.id and y.active)) as j,
             g.updated_at as at
        from public.party_games g
        join public.party_players p on p.game_id = g.id and p.user_id = (select auth.uid()) and p.active
       where g.status in ('lobby', 'playing')
      union all
      select jsonb_build_object(
               'id', h.game_id, 'historyId', h.id, 'code', h.code, 'kind', h.kind, 'status', 'finished',
               'isHost', false, 'rounds', h.rounds, 'finishedAt', h.finished_at,
               'players', (select count(*) from jsonb_array_elements(h.standings) e where not coalesce((e ->> 'left')::boolean, false)),
               'standings', h.standings, 'winners', h.winners),
             h.finished_at
        from public.party_history h
       where h.user_id = (select auth.uid()) and not h.hidden
         and h.finished_at > now() - make_interval(days => public._retention_days())
    ) x
$$;

create or replace function public.hide_party_history(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  update public.party_history set hidden = true where id = p_id and user_id = v_uid;
end;
$$;
grant execute on function public.hide_party_history(uuid) to authenticated;

-- Nightly: history older than the room clean-up days goes.
select cron.schedule('party-history-cleanup', '41 3 * * *',
  $$delete from public.party_history where finished_at < now() - make_interval(days => public._retention_days())$$);
