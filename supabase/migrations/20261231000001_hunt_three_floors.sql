-- Owner, 2026-12-02: Hide & Hunt on a bigger map — a 30 × 30 compound with a three-floor
-- apartment (stairs between floors). The gun may lie on any floor; picking it up checks the floor too.

create or replace function public._hunt_gun_spots()
returns jsonb
language sql immutable set search_path = ''
as $$ select '[{"f":0,"x":1.5,"y":1.5},{"f":0,"x":28.5,"y":28.5},{"f":0,"x":27.5,"y":1.5},{"f":0,"x":1.5,"y":28.5},{"f":0,"x":24.5,"y":25.5},{"f":0,"x":9.5,"y":9.5},{"f":1,"x":20.5,"y":14.5},{"f":1,"x":9.5,"y":14.5},{"f":1,"x":5.5,"y":11.5},{"f":2,"x":20.5,"y":9.5},{"f":2,"x":11.5,"y":16.5},{"f":2,"x":24.5,"y":12.5}]'::jsonb $$;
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
    v_gun := 1 + floor(random() * jsonb_array_length(public._hunt_gun_spots()))::int;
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

drop function if exists public.hunt_pickup(uuid, numeric, numeric);
create or replace function public.hunt_pickup(p_game uuid, p_f int, p_x numeric, p_y numeric)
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
  if p_f is distinct from coalesce((g.state -> 'gun' ->> 'f')::int, 0)
     or sqrt(power(p_x - (g.state -> 'gun' ->> 'x')::numeric, 2) + power(p_y - (g.state -> 'gun' ->> 'y')::numeric, 2)) > 1.2 then
    raise exception 'TOO_FAR' using errcode = 'P0001';
  end if;
  perform public._hunt_hide(p_game, v_uid);
end;
$$;
grant execute on function public.hunt_pickup(uuid, int, numeric, numeric) to authenticated;
