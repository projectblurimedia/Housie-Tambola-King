-- Owner, 2026-12-02: Hide & Hunt rebuilt as a real-time action game (like BGMI, top-down):
-- people walk anywhere with a joystick through an apartment compound (rooms, garden, bushes, trees,
-- a fence nobody can cross). Positions stream phone to phone on the private topic "hunt:<game>"
-- (members only); the server decides the moments that matter:
--   search (60 s): the first to reach the hidden gun (hunt_pickup) is the hunter;
--   hide (15 s): the others, now in grass clothes, hide — the hunter counts with eyes shut;
--   hunt (90 s): the hunter shoots (hunt_fire, 0.45 s apart, hiders × 3 + 4 shots); a hit is out
--   (100 points); everyone left at the end survives (1 point, tie-break only).
-- The spot-based version (hunt_go, _hunt_travel …) is removed.

drop function if exists public.hunt_go(uuid, int);
drop function if exists public._hunt_travel(int, int);
drop function if exists public._hunt_hide_start(uuid, uuid, jsonb);
drop function if exists public._hunt_begin(uuid);

-- The 10 bushes the gun may lie in (tile centres; same list as the app's HUNT_GUN_SPOTS).
create or replace function public._hunt_gun_spots()
returns jsonb
language sql immutable set search_path = ''
as $$ select '[{"x":1.5,"y":1.5},{"x":20.5,"y":1.5},{"x":5.5,"y":5.5},{"x":18.5,"y":5.5},{"x":5.5,"y":11.5},{"x":18.5,"y":11.5},{"x":9.5,"y":16.5},{"x":14.5,"y":16.5},{"x":1.5,"y":20.5},{"x":20.5,"y":20.5}]'::jsonb $$;
revoke execute on function public._hunt_gun_spots() from public, anon, authenticated;

create or replace function public._party_deal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_users uuid[];
  v_n int;
  v_roles text[] := public._seeta_roles();
  v_deck smallint[];
  v_try int := 0;
  v_ok boolean;
  i int;
  v_hand smallint[];
  v_sides int[];
  v_pos jsonb := '{}'::jsonb;
  v_pawns jsonb := '{}'::jsonb;
  v_cut jsonb := '{}'::jsonb;
  v_sidemap jsonb := '{}'::jsonb;
  v_order jsonb := '[]'::jsonb;
  v_start int;
  v_now numeric := extract(epoch from now());
  v_gun int;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_users
    from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_users, 1), 0);
  delete from public.party_secrets where game_id = p_game;

  if g.kind = 'seeta' then
    select array_agg(u order by random()) into v_users from unnest(v_users) u;
    for i in 1..v_n loop
      insert into public.party_secrets (game_id, user_id, role) values (p_game, v_users[i], v_roles[i]);
    end loop;
    update public.party_games
       set status = 'playing', round_no = round_no + 1, phase = 'guess', turn_no = 0,
           state = jsonb_build_object('ramId', v_users[1]),
           deadline = now() + interval '60 seconds', updated_at = now()
     where id = p_game;
  elsif g.kind = 'show' then
    loop
      v_try := v_try + 1;
      select array_agg(c order by random()) into v_deck
        from (select (gs % v_n)::smallint as c from generate_series(0, v_n * 4 - 1) gs) d;
      v_ok := true;
      for i in 0..v_n - 1 loop
        v_hand := v_deck[i * 4 + 1 : i * 4 + 4];
        if v_hand[1] = v_hand[2] and v_hand[2] = v_hand[3] and v_hand[3] = v_hand[4] then
          v_ok := false;
        end if;
      end loop;
      exit when v_ok or v_try > 30;
    end loop;
    for i in 0..v_n - 1 loop
      insert into public.party_secrets (game_id, user_id, hand)
      values (p_game, v_users[i + 1], v_deck[i * 4 + 1 : i * 4 + 4]);
    end loop;
    update public.party_games
       set status = 'playing', round_no = round_no + 1, phase = 'pass', turn_no = 1,
           state = '{}'::jsonb, deadline = now() + interval '20 seconds', updated_at = now()
     where id = p_game;
  elsif g.kind = 'ttt' then
    -- The starter (X) swaps every game.
    v_start := (g.round_no % v_n) + 1;
    v_order := jsonb_build_array(v_users[v_start], v_users[(v_start % v_n) + 1]);
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 1, phase = 'mark',
           state = jsonb_build_object(
             'order', v_order, 'turn', v_order ->> 0,
             'board', '[0,0,0,0,0,0,0,0,0]'::jsonb,
             'marks', jsonb_build_object(v_order ->> 0, 1, v_order ->> 1, 2),
             'misses', '{}'::jsonb, 'line', null, 'result', null, 'winner', null,
             'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners'),
           deadline = now() + interval '15 seconds', updated_at = now()
     where id = p_game;
  elsif g.kind = 'hunt' then
    -- Everyone starts at the gate; the gun lies hidden in one of the bushes (tile centres).
    v_gun := 1 + floor(random() * 10)::int;
    for i in 1..v_n loop
      insert into public.party_secrets (game_id, user_id) values (p_game, v_users[i]);
    end loop;
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 0, phase = 'search',
           state = jsonb_build_object('gun', (public._hunt_gun_spots()) -> (v_gun - 1), 'ends', v_now + 60,
                                      'killed', '[]'::jsonb, 'log', '[]'::jsonb),
           secret = '{}'::jsonb,
           deadline = now() + interval '60 seconds', updated_at = now()
     where id = p_game;
  else
    v_sides := case v_n when 2 then array[0, 2] when 3 then array[0, 1, 2] else array[0, 1, 2, 3, 4, 5] end;
    v_start := case when coalesce(g.options ->> 'start', 'enter') = 'board' then 0 else -1 end;
    for i in 1..v_n loop
      v_order := v_order || to_jsonb(v_users[i]::text);
      v_pos := v_pos || jsonb_build_object(v_users[i]::text, 0);
      v_pawns := v_pawns || jsonb_build_object(v_users[i]::text, jsonb_build_array(v_start, v_start, v_start, v_start));
      v_cut := v_cut || jsonb_build_object(v_users[i]::text, false);
      v_sidemap := v_sidemap || jsonb_build_object(v_users[i]::text, v_sides[i]);
    end loop;
    update public.party_players set score = 0 where game_id = p_game;
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 1,
           phase = case when g.kind = 'snakes' then 'turn' else 'throw' end,
           state = case when g.kind = 'snakes'
                     then jsonb_build_object('order', v_order, 'turn', v_users[1]::text, 'pos', v_pos, 'sixes', 0, 'misses', '{}'::jsonb, 'board', public._snl_boards() -> least(14, greatest(0, coalesce((g.options ->> 'board')::int, 0))),
                                             'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners')
                     else jsonb_build_object('order', v_order, 'turn', v_users[1]::text, 'pawns', v_pawns,
                                             'cut', v_cut, 'sides', v_sidemap, 'throw', null, 'misses', '{}'::jsonb,
                                             'start', coalesce(g.options ->> 'start', 'enter'),
                                             'safe', coalesce(g.options ->> 'safe', 'corners'),
                                             'teams', coalesce((g.options ->> 'teams')::boolean, false) and v_n = 4,
                                             'needCut', coalesce((g.options ->> 'needCut')::boolean, true),
                                             'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners')
                   end,
           deadline = now() + interval '20 seconds', updated_at = now()
     where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'round', jsonb_build_object('roundNo', g.round_no + 1));
end;
$$;

-- The hunter found: the others get 15 s to hide.
create or replace function public._hunt_hide(p_game uuid, p_hunter uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_hiders int;
begin
  select count(*) into v_hiders from public.party_players where game_id = p_game and active and user_id <> p_hunter;
  update public.party_games
     set phase = 'hide',
         state = state || jsonb_build_object('hunter', p_hunter, 'shots', v_hiders * 3 + 4, 'killed', '[]'::jsonb, 'log', '[]'::jsonb,
                                             'ends', extract(epoch from now()) + 15, 'lastShot', 0),
         deadline = now() + interval '15 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'hunter', jsonb_build_object('userId', p_hunter));
end;
$$;
revoke execute on function public._hunt_hide(uuid, uuid) from public, anon, authenticated;

-- Search: I reached the gun (my position, checked against where the gun lies).
create or replace function public.hunt_pickup(p_game uuid, p_x numeric, p_y numeric)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'hunt' or g.status <> 'playing' or g.phase <> 'search' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid and active) then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  if sqrt(power(p_x - (g.state -> 'gun' ->> 'x')::numeric, 2) + power(p_y - (g.state -> 'gun' ->> 'y')::numeric, 2)) > 1.2 then
    raise exception 'TOO_FAR' using errcode = 'P0001';
  end if;
  perform public._hunt_hide(p_game, v_uid);
end;
$$;
grant execute on function public.hunt_pickup(uuid, numeric, numeric) to authenticated;

-- Hunt: the hunter fires from (x, y) towards (dx, dy); p_target = whoever the shot hit (or null).
create or replace function public.hunt_fire(p_game uuid, p_x numeric, p_y numeric, p_dx numeric, p_dy numeric, p_target uuid default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_now numeric := extract(epoch from now());
  v_hit uuid;
  v_left int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'hunt' or g.status <> 'playing' or g.phase <> 'hunt' or g.state ->> 'hunter' is distinct from v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if coalesce((g.state ->> 'shots')::int, 0) <= 0 then
    raise exception 'NO_SHOTS' using errcode = 'P0001';
  end if;
  if v_now - coalesce((g.state ->> 'lastShot')::numeric, 0) < 0.4 then
    raise exception 'TOO_FAST' using errcode = 'P0001';
  end if;
  if p_target is not null and p_target <> v_uid
     and exists (select 1 from public.party_players where game_id = p_game and user_id = p_target and active)
     and not (coalesce(g.state -> 'killed', '[]'::jsonb) ? p_target::text) then
    v_hit := p_target;
    update public.party_players set score = score + 100 where game_id = p_game and user_id = v_uid;
  end if;
  update public.party_games
     set state = state || jsonb_build_object(
           'shots', (state ->> 'shots')::int - 1,
           'lastShot', v_now,
           'killed', coalesce(state -> 'killed', '[]'::jsonb) || case when v_hit is null then '[]'::jsonb else jsonb_build_array(v_hit::text) end,
           'log', coalesce(state -> 'log', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('hit', v_hit, 'at', v_now))),
         updated_at = now()
   where id = p_game
  returning * into g;
  perform public._party_broadcast(p_game, 'shot',
    jsonb_build_object('x', p_x, 'y', p_y, 'dx', p_dx, 'dy', p_dy, 'hit', v_hit, 'by', v_uid));
  select count(*) into v_left from public.party_players p
   where p.game_id = p_game and p.active and p.user_id <> v_uid
     and not (coalesce(g.state -> 'killed', '[]'::jsonb) ? p.user_id::text);
  if v_left = 0 or (g.state ->> 'shots')::int <= 0 then
    perform public._hunt_reveal(p_game);
  end if;
  return jsonb_build_object('hit', v_hit);
end;
$$;
grant execute on function public.hunt_fire(uuid, numeric, numeric, numeric, numeric, uuid) to authenticated;

create or replace function public._hunt_reveal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_survivors jsonb;
begin
  select * into g from public.party_games where id = p_game;
  if g.phase = 'reveal' then
    return;
  end if;
  select coalesce(jsonb_agg(p.user_id::text), '[]'::jsonb) into v_survivors
    from public.party_players p
   where p.game_id = p_game and p.active and p.user_id::text is distinct from g.state ->> 'hunter'
     and not (coalesce(g.state -> 'killed', '[]'::jsonb) ? p.user_id::text);
  update public.party_players set score = score + 1 where game_id = p_game and v_survivors ? user_id::text;
  update public.party_games
     set phase = 'reveal', state = state || jsonb_build_object('survivors', v_survivors),
         deadline = now() + interval '8 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', '{}'::jsonb);
end;
$$;

create or replace function public._hunt_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_hunter uuid;
begin
  select * into g from public.party_games where id = p_game;
  if g.phase = 'search' then
    -- Nobody found the gun in time: it picks someone.
    select user_id into v_hunter from public.party_players where game_id = p_game and active order by random() limit 1;
    perform public._hunt_hide(p_game, v_hunter);
  elsif g.phase = 'hide' then
    update public.party_games
       set phase = 'hunt', state = state || jsonb_build_object('ends', extract(epoch from now()) + 90),
           deadline = now() + interval '90 seconds', updated_at = now()
     where id = p_game;
    perform public._party_broadcast(p_game, 'hunt', '{}'::jsonb);
  elsif g.phase = 'hunt' then
    perform public._hunt_reveal(p_game);
  end if;
end;
$$;

-- Positions stream phone to phone on "hunt:<game>": members may listen and send there.
create or replace function public.can_receive_topic(p_topic text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_topic ~ '^room:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return exists (
      select 1 from public.room_members
       where room_id = substr(p_topic, 6)::uuid and user_id = (select auth.uid())
    ) or public.is_admin();
  end if;
  if p_topic ~ '^party:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return exists (
      select 1 from public.party_players
       where game_id = substr(p_topic, 7)::uuid and user_id = (select auth.uid())
    );
  end if;
  if p_topic ~ '^hunt:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return exists (
      select 1 from public.party_players
       where game_id = substr(p_topic, 6)::uuid and user_id = (select auth.uid())
    );
  end if;
  return false;
end;
$$;

create or replace function public.can_send_topic(p_topic text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_topic ~ '^hunt:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return exists (
      select 1 from public.party_players
       where game_id = substr(p_topic, 6)::uuid and user_id = (select auth.uid()) and active
    );
  end if;
  return false;
end;
$$;
revoke execute on function public.can_send_topic(text) from public, anon;
grant execute on function public.can_send_topic(text) to authenticated;

drop policy if exists "hunt players send positions" on realtime.messages;
create policy "hunt players send positions"
  on realtime.messages
  for insert
  to authenticated
  with check (
    realtime.messages.extension = 'broadcast'
    and public.can_send_topic(realtime.topic())
  );
