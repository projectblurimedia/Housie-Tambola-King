-- Owner, 2026-12-03: Tic Tac Toe and Hide & Hunt are removed. Two new party games:
--
-- 1. Draw & Guess ('draw', 2–12 players): each turn one player picks a word (from 1–5 choices) and
--    draws it; the drawing streams live to the others on the private topic "draw:<game>". The
--    others type guesses: the first right guess gets the most points, then fewer in order
--    (400, 325, 250, 175, then 100 each); the drawer gets 75 for each right guess. During the turn
--    random letters of the word are shown as hints (0–5). Options: max players, rounds (each player
--    draws once a round), hints, seconds to draw, words to choose from. The word stays on the server
--    (party_games.secret; the drawer and those who guessed it get it in party_secrets.role).
--
-- 2. Business ('biz', 2–6 players): a 32-tile board of countries (2–3 cities each), airports,
--    utilities, surprises, taxes, jail. Roll two dice, buy what you land on, pay rent, own a whole
--    country to build houses (4 houses, then a hotel), mortgage, trade with others. Bankrupt = out;
--    the last one left wins, or the richest after the round limit (0 = no limit).

-- ---------------------------------------------------------------- the old games go
delete from public.party_history where kind in ('ttt', 'hunt');
delete from public.party_games where kind in ('ttt', 'hunt');
drop function if exists public.ttt_mark(uuid, int);
drop function if exists public._ttt_apply(uuid, uuid, int);
drop function if exists public._ttt_after(uuid);
drop function if exists public._ttt_tick(uuid);
drop function if exists public.hunt_pickup(uuid, int, numeric, numeric);
drop function if exists public.hunt_fire(uuid, numeric, numeric, numeric, numeric, uuid);
drop function if exists public._hunt_hide(uuid, uuid);
drop function if exists public._hunt_reveal(uuid);
drop function if exists public._hunt_tick(uuid);
drop function if exists public._hunt_gun_spots();

alter table public.party_games drop constraint party_games_kind_check;
alter table public.party_games add constraint party_games_kind_check
  check (kind in ('seeta', 'show', 'snakes', 'chamma', 'draw', 'biz'));

create extension if not exists fuzzystrmatch with schema extensions;

create or replace function public._party_board(p_kind text)
returns boolean
language sql immutable set search_path = ''
as $$ select p_kind in ('snakes', 'chamma') $$;

create or replace function public._party_min(p_kind text)
returns int
language sql immutable set search_path = ''
as $$ select case when p_kind in ('snakes', 'chamma', 'draw', 'biz') then 2 else 3 end $$;

create or replace function public._party_max(p_kind text)
returns int
language sql immutable set search_path = ''
as $$ select case p_kind when 'seeta' then 15 when 'show' then 10 when 'snakes' then 10 when 'draw' then 12 when 'biz' then 6 else 4 end $$;

-- A game's seat limit: the game's own (host's choice) within the kind's.
create or replace function public._party_cap(p_game uuid)
returns int
language sql stable security definer set search_path = ''
as $$
  select least(public._party_max(g.kind), coalesce((g.options ->> 'maxPlayers')::int, public._party_max(g.kind)))
    from public.party_games g where g.id = p_game
$$;
revoke execute on function public._party_cap(uuid) from public, anon, authenticated;

-- Live drawing on "draw:<game>" (members may listen and send).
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
    return exists (select 1 from public.party_players where game_id = substr(p_topic, 7)::uuid and user_id = (select auth.uid()));
  end if;
  if p_topic ~ '^draw:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return exists (select 1 from public.party_players where game_id = substr(p_topic, 6)::uuid and user_id = (select auth.uid()));
  end if;
  return false;
end;
$$;

create or replace function public.can_send_topic(p_topic text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_topic ~ '^draw:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return exists (select 1 from public.party_players where game_id = substr(p_topic, 6)::uuid and user_id = (select auth.uid()) and active);
  end if;
  return false;
end;
$$;

-- ---------------------------------------------------------------- create / join / public list

create or replace function public.create_party(p_kind text, p_rounds int, p_entry int default 0, p_options jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind = 'draw' then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
begin
  if p_kind not in ('seeta', 'show', 'snakes', 'chamma', 'draw', 'biz') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20
     or (not public._party_board(p_kind) and p_kind not in ('draw', 'biz') and v_rounds < 3) then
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
  elsif p_kind = 'biz' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(6, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'map', case when p_options ->> 'map' = 'india' then 'india' else 'world' end,
      'cash', least(5000, greatest(500, coalesce((p_options ->> 'cash')::int, 1500))),
      'maxRounds', least(60, greatest(0, coalesce((p_options ->> 'maxRounds')::int, 25))));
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
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;

create or replace function public.join_party_by_code(p_code text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  m public.party_players;
begin
  select * into g from public.party_games where code = upper(btrim(p_code)) for update;
  if g.id is null or g.status = 'closed' then
    raise exception 'PARTY_NOT_FOUND' using errcode = 'P0001';
  end if;
  select * into m from public.party_players where game_id = g.id and user_id = v_uid;
  if m.user_id is not null and m.active then
    return g.id;
  end if;
  if g.status <> 'lobby' then
    raise exception 'PARTY_STARTED' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_players where game_id = g.id and active) >= public._party_cap(g.id) then
    raise exception 'PARTY_FULL' using errcode = 'P0001';
  end if;
  if g.entry_coins > 0 and (select coins from public.profiles where id = v_uid) < g.entry_coins then
    raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
  end if;
  insert into public.party_players (game_id, user_id, seat)
  values (g.id, v_uid, coalesce((select max(seat) + 1 from public.party_players where game_id = g.id), 0))
  on conflict (game_id, user_id) do update set active = true, score = 0;
  update public.party_games set updated_at = now() where id = g.id;
  perform public._party_broadcast(g.id, 'players', '{}'::jsonb);
  return g.id;
end;
$$;

create or replace function public.get_public_parties(p_kind text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(row_data), '[]'::jsonb)
    from (
      select jsonb_build_object(
               'id', g.id, 'code', g.code, 'kind', g.kind,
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
  elsif g.kind = 'draw' then
    update public.party_players set score = 0 where game_id = p_game;
    update public.party_games set status = 'playing', round_no = 1, turn_no = 0, state = '{}'::jsonb where id = p_game;
    perform public._draw_turn(p_game, 0);
    return;
  elsif g.kind = 'biz' then
    perform public._biz_start(p_game);
    return;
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

-- ---------------------------------------------------------------- Draw & Guess

create or replace function public._draw_words()
returns text[]
language sql immutable set search_path = ''
as $$ select array['apple','banana','cake','pizza','burger','donut','cookie','carrot','grapes','mango','watermelon','pineapple','corn','egg','cheese','bread','sandwich','coffee','tea','cat','dog','lion','tiger','elephant','monkey','giraffe','zebra','horse','cow','rabbit','snake','fish','shark','whale','dolphin','bird','owl','penguin','duck','chicken','frog','turtle','spider','butterfly','bee','ant','crab','octopus','camel','bear','car','bus','train','plane','ship','bicycle','rocket','helicopter','truck','boat','tractor','scooter','house','flower','sun','moon','star','cloud','rain','rainbow','mountain','river','beach','island','volcano','desert','forest','bridge','castle','tent','chair','table','bed','lamp','clock','phone','laptop','television','camera','guitar','drum','piano','umbrella','glasses','hat','shoe','sock','shirt','dress','crown','ring','key','lock','door','window','ladder','bucket','candle','book','pencil','scissors','ball','kite','balloon','gift','robot','ghost','dragon','unicorn','mermaid','pirate','king','queen','doctor','police','teacher','farmer','chef','astronaut','football','cricket','bat','tennis','bowling','swimming','running','dance','music','song','heart','smile','eye','nose','ear','hand','foot','tooth','brain','skeleton','snowman','fire','battery','magnet','anchor','compass','map','flag','trophy','medal','coin','money','toothbrush','comb','mirror','soap','towel','bathtub','sofa','fridge','oven','fan','spoon','fork','knife','plate','cup','bottle','jar','basket','headphones','microphone','keyboard','mouse','pumpkin','mushroom','cactus','leaf','sunflower','rose','ice cream','light bulb','ice cube','palm tree'] $$;
revoke execute on function public._draw_words() from public, anon, authenticated;

-- Turn n (0, 1, 2 …): the drawer is the next active player in seat order; they get the choices.
create or replace function public._draw_turn(p_game uuid, p_idx int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order uuid[];
  v_n int;
  v_idx int := p_idx;
  v_drawer uuid;
  v_choices text[];
  v_k int;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_order from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_order, 1), 0);
  if v_n < 2 or v_idx >= g.rounds * v_n then
    perform public._draw_finish(p_game);
    return;
  end if;
  v_drawer := v_order[(v_idx % v_n) + 1];
  v_k := least(5, greatest(1, coalesce((g.options ->> 'choices')::int, 3)));
  select array_agg(w) into v_choices from (select w from unnest(public._draw_words()) w order by random() limit v_k) s;
  update public.party_secrets set role = null where game_id = p_game;
  insert into public.party_secrets (game_id, user_id, role)
  select p_game, u, case when u = v_drawer then 'choose:' || array_to_string(v_choices, '|') end from unnest(v_order) u
  on conflict (game_id, user_id) do update set role = excluded.role;
  update public.party_games
     set phase = 'choose', round_no = (v_idx / v_n) + 1, turn_no = v_idx,
         state = jsonb_build_object('drawer', v_drawer, 'turn', v_idx, 'turns', g.rounds * v_n, 'guessed', '[]'::jsonb,
                                    'points', '{}'::jsonb, 'ends', extract(epoch from now()) + 15),
         secret = jsonb_build_object('choices', to_jsonb(v_choices)),
         deadline = now() + interval '15 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('drawer', v_drawer));
end;
$$;

create or replace function public._draw_start(p_game uuid, p_word text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_time int;
  v_hints int;
  v_letters int;
  v_now numeric := extract(epoch from now());
  v_times jsonb := '[]'::jsonb;
  i int;
begin
  select * into g from public.party_games where id = p_game;
  v_time := least(180, greatest(30, coalesce((g.options ->> 'drawTime')::int, 80)));
  v_letters := length(replace(p_word, ' ', ''));
  v_hints := least(coalesce((g.options ->> 'hints')::int, 2), greatest(0, v_letters - 2));
  for i in 1..v_hints loop
    v_times := v_times || to_jsonb(v_now + v_time * i::numeric / (v_hints + 1));
  end loop;
  update public.party_secrets set role = p_word where game_id = p_game and user_id = (g.state ->> 'drawer')::uuid;
  update public.party_games
     set phase = 'draw',
         state = state || jsonb_build_object('mask', regexp_replace(p_word, '[^ ]', '_', 'g'), 'ends', v_now + v_time, 'drawTime', v_time,
                                             'startedAt', v_now),
         secret = jsonb_build_object('word', p_word, 'hints', v_times),
         deadline = to_timestamp(least(v_now + v_time, coalesce((v_times ->> 0)::numeric, v_now + v_time))), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'draw', jsonb_build_object('length', length(p_word)));
end;
$$;

create or replace function public.draw_choose(p_game uuid, p_index int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_word text;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'draw' or g.status <> 'playing' or g.phase <> 'choose' or g.state ->> 'drawer' is distinct from v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  v_word := g.secret -> 'choices' ->> coalesce(p_index, 0);
  if v_word is null then
    raise exception 'INVALID_WORD' using errcode = 'P0001';
  end if;
  perform public._draw_start(p_game, v_word);
end;
$$;
grant execute on function public.draw_choose(uuid, int) to authenticated;

create or replace function public._draw_reveal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.party_games
     set phase = 'reveal', state = state || jsonb_build_object('word', secret ->> 'word', 'mask', secret ->> 'word'),
         deadline = now() + interval '6 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', '{}'::jsonb);
end;
$$;

create or replace function public._draw_finish(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_top uuid[];
begin
  v_top := public._party_top(p_game);
  update public.party_games
     set status = 'finished', phase = 'done', deadline = null,
         state = state || jsonb_build_object('winners', to_jsonb(v_top)), updated_at = now()
   where id = p_game;
  delete from public.party_secrets where game_id = p_game;
  perform public._party_payout(p_game, v_top);
  perform public._party_broadcast(p_game, 'finished', '{}'::jsonb);
end;
$$;

-- Guess the word: 'correct' (points by order), 'close' (one letter off; only you are told), or
-- 'wrong' (everyone sees the guess in the feed).
create or replace function public.draw_guess(p_game uuid, p_text text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_word text;
  v_guess text := lower(regexp_replace(btrim(coalesce(p_text, '')), '\s+', ' ', 'g'));
  v_order int;
  v_pts int;
  v_left int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'draw' or g.status <> 'playing' or g.phase <> 'draw' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'drawer' = v_uid::text or (g.state -> 'guessed') ? v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid and active) then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  if v_guess = '' or length(v_guess) > 40 then
    return jsonb_build_object('result', 'wrong');
  end if;
  v_word := lower(g.secret ->> 'word');
  if v_guess = v_word then
    v_order := jsonb_array_length(g.state -> 'guessed') + 1;
    v_pts := case v_order when 1 then 400 when 2 then 325 when 3 then 250 when 4 then 175 else 100 end;
    update public.party_players set score = score + v_pts where game_id = p_game and user_id = v_uid;
    update public.party_players set score = score + 75 where game_id = p_game and user_id = (g.state ->> 'drawer')::uuid;
    update public.party_secrets set role = g.secret ->> 'word' where game_id = p_game and user_id = v_uid;
    update public.party_games
       set state = state || jsonb_build_object(
             'guessed', (state -> 'guessed') || to_jsonb(v_uid::text),
             'points', coalesce(state -> 'points', '{}'::jsonb) || jsonb_build_object(v_uid::text, v_pts)),
           updated_at = now()
     where id = p_game
    returning * into g;
    perform public._party_broadcast(p_game, 'guessed', jsonb_build_object('userId', v_uid, 'order', v_order, 'points', v_pts));
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and p.user_id::text <> g.state ->> 'drawer'
       and not ((g.state -> 'guessed') ? p.user_id::text);
    if v_left = 0 then
      perform public._draw_reveal(p_game);
    end if;
    return jsonb_build_object('result', 'correct', 'points', v_pts, 'word', g.secret ->> 'word');
  end if;
  if length(v_word) >= 4 and extensions.levenshtein(v_guess, v_word) = 1 then
    return jsonb_build_object('result', 'close');
  end if;
  perform public._party_broadcast(p_game, 'guess', jsonb_build_object('userId', v_uid, 'text', left(btrim(p_text), 40)));
  return jsonb_build_object('result', 'wrong');
end;
$$;
grant execute on function public.draw_guess(uuid, text) to authenticated;

create or replace function public._draw_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_now numeric := extract(epoch from now());
  v_mask text;
  v_word text;
  v_pos int[];
  v_pick int;
  v_next numeric;
  v_left int;
begin
  select * into g from public.party_games where id = p_game;
  if g.phase = 'choose' then
    perform public._draw_start(p_game, g.secret -> 'choices' ->> floor(random() * jsonb_array_length(g.secret -> 'choices'))::int);
  elsif g.phase = 'draw' then
    if v_now >= (g.state ->> 'ends')::numeric - 0.05 then
      perform public._draw_reveal(p_game);
      return;
    end if;
    -- A hint is due: show one more random letter.
    v_word := g.secret ->> 'word';
    v_mask := g.state ->> 'mask';
    select array_agg(i) into v_pos from generate_series(1, length(v_word)) i where substr(v_mask, i, 1) = '_';
    select min(x::numeric) into v_next from jsonb_array_elements_text(g.secret -> 'hints') x where x::numeric > v_now + 0.05;
    if coalesce(array_length(v_pos, 1), 0) > 1
       and exists (select 1 from jsonb_array_elements_text(g.secret -> 'hints') x where x::numeric <= v_now + 0.05)
       and coalesce((g.state ->> 'hintsShown')::int, 0) < (select count(*) from jsonb_array_elements_text(g.secret -> 'hints') x where x::numeric <= v_now + 0.05) then
      v_pick := v_pos[1 + floor(random() * array_length(v_pos, 1))::int];
      v_mask := overlay(v_mask placing substr(v_word, v_pick, 1) from v_pick for 1);
      update public.party_games
         set state = state || jsonb_build_object('mask', v_mask, 'hintsShown', coalesce((state ->> 'hintsShown')::int, 0) + 1),
             deadline = to_timestamp(least((state ->> 'ends')::numeric, coalesce(v_next, (state ->> 'ends')::numeric))), updated_at = now()
       where id = p_game;
      perform public._party_broadcast(p_game, 'hint', '{}'::jsonb);
    else
      update public.party_games
         set deadline = to_timestamp(least((state ->> 'ends')::numeric, coalesce(v_next, (state ->> 'ends')::numeric)))
       where id = p_game;
    end if;
  elsif g.phase = 'reveal' then
    perform public._draw_turn(p_game, g.turn_no + 1);
  end if;
end;
$$;

-- ---------------------------------------------------------------- Business

create or replace function public._biz_board()
returns jsonb
language sql immutable set search_path = ''
as $$ select '[{"k":"start"},{"k":"city","g":0,"price":60,"house":50,"rent":[4,20,60,180,260,320]},{"k":"chance"},{"k":"city","g":0,"price":60,"house":50,"rent":[4,20,60,180,260,320]},{"k":"tax","tax":100},{"k":"air","price":200},{"k":"city","g":1,"price":100,"house":50,"rent":[6,30,90,270,390,480]},{"k":"city","g":1,"price":120,"house":50,"rent":[7,35,105,315,455,560]},{"k":"jail"},{"k":"city","g":2,"price":140,"house":100,"rent":[8,40,120,360,520,640]},{"k":"util","price":150},{"k":"city","g":2,"price":160,"house":100,"rent":[10,50,150,450,650,800]},{"k":"city","g":3,"price":180,"house":100,"rent":[11,55,165,495,715,880]},{"k":"air","price":200},{"k":"city","g":3,"price":200,"house":100,"rent":[12,60,180,540,780,960]},{"k":"chance"},{"k":"rest"},{"k":"city","g":4,"price":220,"house":150,"rent":[13,65,195,585,845,1040]},{"k":"city","g":4,"price":220,"house":150,"rent":[13,65,195,585,845,1040]},{"k":"city","g":4,"price":240,"house":150,"rent":[14,70,210,630,910,1120]},{"k":"air","price":200},{"k":"city","g":5,"price":260,"house":150,"rent":[16,80,240,720,1040,1280]},{"k":"chance"},{"k":"city","g":5,"price":280,"house":150,"rent":[17,85,255,765,1105,1360]},{"k":"gojail"},{"k":"city","g":6,"price":300,"house":200,"rent":[18,90,270,810,1170,1440]},{"k":"city","g":6,"price":320,"house":200,"rent":[19,95,285,855,1235,1520]},{"k":"util","price":150},{"k":"air","price":200},{"k":"city","g":7,"price":350,"house":200,"rent":[21,105,315,945,1365,1680]},{"k":"tax","tax":150},{"k":"city","g":7,"price":400,"house":200,"rent":[24,120,360,1080,1560,1920]}]'::jsonb $$;

create or replace function public._biz_worth(p_state jsonb, p_uid text)
returns int
language sql immutable set search_path = ''
as $$
  select coalesce((p_state -> 'cash' ->> p_uid)::int, 0)
       + coalesce((select sum(case when coalesce((p_state -> 'mort' ->> o.key)::boolean, false) then 0 else (public._biz_board() -> o.key::int ->> 'price')::int end
                          + coalesce((p_state -> 'level' ->> o.key)::int, 0) * coalesce((public._biz_board() -> o.key::int ->> 'house')::int, 0))
                     from jsonb_each_text(coalesce(p_state -> 'owner', '{}'::jsonb)) o where o.value = p_uid), 0)::int
$$;

-- Scores = net worth (cash + what you own), kept up to date for the board and the result.
create or replace function public._biz_scores(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game;
  update public.party_players p
     set score = case when coalesce(g.state -> 'out', '[]'::jsonb) ? p.user_id::text then 0 else greatest(0, public._biz_worth(g.state, p.user_id::text)) end
   where p.game_id = p_game;
end;
$$;

create or replace function public._biz_log(p_game uuid, p_entry jsonb)
returns void
language sql security definer set search_path = ''
as $$
  update public.party_games
     set state = jsonb_set(state, '{log}', (select coalesce(jsonb_agg(e), '[]'::jsonb) from (
                   select e from jsonb_array_elements(coalesce(state -> 'log', '[]'::jsonb) || jsonb_build_array(p_entry)) with ordinality t(e, n)
                    order by n desc limit 12) s))
   where id = p_game
$$;

create or replace function public._biz_start(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order jsonb;
  v_cash int;
begin
  select * into g from public.party_games where id = p_game;
  v_cash := coalesce((g.options ->> 'cash')::int, 1500);
  select jsonb_agg(user_id::text order by seat) into v_order from public.party_players where game_id = p_game and active;
  update public.party_games
     set status = 'playing', round_no = 1, turn_no = 1, phase = 'roll',
         state = jsonb_build_object(
           'order', v_order, 'turn', v_order ->> 0, 'round', 1, 'maxRounds', coalesce((g.options ->> 'maxRounds')::int, 25),
           'pos', (select jsonb_object_agg(u, 0) from jsonb_array_elements_text(v_order) u),
           'cash', (select jsonb_object_agg(u, v_cash) from jsonb_array_elements_text(v_order) u),
           'jail', '{}'::jsonb, 'owner', '{}'::jsonb, 'level', '{}'::jsonb, 'mort', '{}'::jsonb,
           'out', '[]'::jsonb, 'dice', '[0,0]'::jsonb, 'doubles', 0, 'log', '[]'::jsonb, 'trade', null),
         deadline = now() + interval '25 seconds', updated_at = now()
   where id = p_game;
  perform public._biz_scores(p_game);
end;
$$;

create or replace function public._biz_pay(p_game uuid, p_from text, p_to text, p_amount int)
returns void
language sql security definer set search_path = ''
as $$
  update public.party_games
     set state = jsonb_set(
                   case when p_to is null then state
                        else jsonb_set(state, array['cash', p_to], to_jsonb(coalesce((state -> 'cash' ->> p_to)::int, 0) + p_amount)) end,
                   array['cash', p_from], to_jsonb(coalesce((state -> 'cash' ->> p_from)::int, 0) - p_amount))
   where id = p_game
$$;

create or replace function public._biz_rent(p_state jsonb, p_tile int, p_dice int)
returns int
language plpgsql immutable set search_path = ''
as $$
declare
  t jsonb := public._biz_board() -> p_tile;
  v_owner text := p_state -> 'owner' ->> p_tile::text;
  v_lv int := coalesce((p_state -> 'level' ->> p_tile::text)::int, 0);
  v_n int;
  v_all boolean;
begin
  if v_owner is null or coalesce((p_state -> 'mort' ->> p_tile::text)::boolean, false) then
    return 0;
  end if;
  if t ->> 'k' = 'city' then
    if v_lv > 0 then
      return (t -> 'rent' ->> v_lv)::int;
    end if;
    select bool_and(p_state -> 'owner' ->> (b.i - 1)::text = v_owner) into v_all
      from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
     where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
    return (t -> 'rent' ->> 0)::int * case when v_all then 2 else 1 end;
  elsif t ->> 'k' = 'air' then
    select count(*) into v_n from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
     where b.x ->> 'k' = 'air' and p_state -> 'owner' ->> (b.i - 1)::text = v_owner;
    return 25 * power(2, v_n - 1)::int;
  elsif t ->> 'k' = 'util' then
    select count(*) into v_n from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
     where b.x ->> 'k' = 'util' and p_state -> 'owner' ->> (b.i - 1)::text = v_owner;
    return p_dice * case when v_n = 2 then 10 else 4 end;
  end if;
  return 0;
end;
$$;

-- Move a player by n steps (or to a tile) and deal with where they land.
create or replace function public._biz_move(p_game uuid, p_uid text, p_to int, p_dice int, p_pass_start boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  t jsonb;
  v_owner text;
  v_rent int;
  v_card int;
  v_from int;
begin
  select * into g from public.party_games where id = p_game;
  v_from := coalesce((g.state -> 'pos' ->> p_uid)::int, 0);
  if p_pass_start and p_to < v_from then
    perform public._biz_pay(p_game, p_uid, null, -200);
    perform public._biz_log(p_game, jsonb_build_object('t', 'start', 'u', p_uid));
  end if;
  update public.party_games set state = jsonb_set(state, array['pos', p_uid], to_jsonb(p_to)) where id = p_game;
  select * into g from public.party_games where id = p_game;
  t := public._biz_board() -> p_to;
  if t ->> 'k' in ('city', 'air', 'util') then
    v_owner := g.state -> 'owner' ->> p_to::text;
    if v_owner is null then
      update public.party_games set phase = 'buy', deadline = now() + interval '20 seconds' where id = p_game;
      return;
    elsif v_owner <> p_uid and not (coalesce(g.state -> 'out', '[]'::jsonb) ? v_owner) then
      v_rent := public._biz_rent(g.state, p_to, p_dice);
      if v_rent > 0 then
        perform public._biz_pay(p_game, p_uid, v_owner, v_rent);
        perform public._biz_log(p_game, jsonb_build_object('t', 'rent', 'u', p_uid, 'to', v_owner, 'n', v_rent, 'tile', p_to));
      end if;
    end if;
  elsif t ->> 'k' = 'tax' then
    perform public._biz_pay(p_game, p_uid, null, (t ->> 'tax')::int);
    perform public._biz_log(p_game, jsonb_build_object('t', 'tax', 'u', p_uid, 'n', (t ->> 'tax')::int));
  elsif t ->> 'k' = 'gojail' then
    perform public._biz_jail(p_game, p_uid);
    return;
  elsif t ->> 'k' = 'chance' then
    v_card := floor(random() * 8)::int;
    perform public._biz_log(p_game, jsonb_build_object('t', 'card', 'u', p_uid, 'c', v_card));
    update public.party_games set state = state || jsonb_build_object('card', jsonb_build_object('u', p_uid, 'c', v_card, 'at', extract(epoch from now()))) where id = p_game;
    if v_card = 0 then perform public._biz_pay(p_game, p_uid, null, -150);
    elsif v_card = 1 then perform public._biz_pay(p_game, p_uid, null, -50);
    elsif v_card = 2 then perform public._biz_pay(p_game, p_uid, null, 75);
    elsif v_card = 3 then perform public._biz_pay(p_game, p_uid, null, 120);
    elsif v_card = 4 then perform public._biz_move(p_game, p_uid, 0, p_dice, true); return;
    elsif v_card = 5 then perform public._biz_jail(p_game, p_uid); return;
    elsif v_card = 6 then perform public._biz_move(p_game, p_uid, (p_to + 29) % 32, p_dice, false); return;
    else perform public._biz_move(p_game, p_uid, case when p_to < 5 then 5 when p_to < 13 then 13 when p_to < 20 then 20 when p_to < 28 then 28 else 5 end, p_dice, true); return;
    end if;
  end if;
  update public.party_games set phase = 'act', deadline = now() + interval '30 seconds' where id = p_game;
end;
$$;

create or replace function public._biz_jail(p_game uuid, p_uid text)
returns void
language sql security definer set search_path = ''
as $$
  update public.party_games
     set state = jsonb_set(jsonb_set(state, array['pos', p_uid], '8'::jsonb), array['jail', p_uid], '1'::jsonb) || jsonb_build_object('doubles', 0),
         phase = 'act', deadline = now() + interval '30 seconds'
   where id = p_game;
  select public._biz_log(p_game, jsonb_build_object('t', 'jail', 'u', p_uid));
$$;

create or replace function public._biz_finish(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_top uuid[];
begin
  perform public._biz_scores(p_game);
  v_top := public._party_top(p_game);
  update public.party_games
     set status = 'finished', phase = 'done', deadline = null,
         state = state || jsonb_build_object('winners', to_jsonb(v_top)), updated_at = now()
   where id = p_game;
  perform public._party_payout(p_game, v_top);
  perform public._party_broadcast(p_game, 'finished', '{}'::jsonb);
end;
$$;

-- End the turn: bankrupt if in debt; next player still in (a new round after the last).
create or replace function public._biz_next(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_turn text;
  v_order text[];
  v_n int;
  v_i int;
  v_k int;
  v_next text;
  v_round int;
  v_left int;
  v_tile text;
begin
  select * into g from public.party_games where id = p_game;
  v_turn := g.state ->> 'turn';
  -- Bankrupt: out, and everything they own goes back to the bank.
  if coalesce((g.state -> 'cash' ->> v_turn)::int, 0) < 0
     or not exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_turn and active) then
    if not (coalesce(g.state -> 'out', '[]'::jsonb) ? v_turn) then
      for v_tile in select key from jsonb_each_text(g.state -> 'owner') where value = v_turn loop
        g.state := jsonb_set(g.state, '{owner}', (g.state -> 'owner') - v_tile);
        g.state := jsonb_set(g.state, '{level}', coalesce(g.state -> 'level', '{}'::jsonb) - v_tile);
        g.state := jsonb_set(g.state, '{mort}', coalesce(g.state -> 'mort', '{}'::jsonb) - v_tile);
      end loop;
      g.state := jsonb_set(g.state, '{out}', coalesce(g.state -> 'out', '[]'::jsonb) || to_jsonb(v_turn));
      update public.party_games set state = g.state where id = p_game;
      perform public._biz_log(p_game, jsonb_build_object('t', 'broke', 'u', v_turn));
      select * into g from public.party_games where id = p_game;
    end if;
  end if;
  select count(*) into v_left from jsonb_array_elements_text(g.state -> 'order') u
   where not (g.state -> 'out' ? u)
     and exists (select 1 from public.party_players where game_id = p_game and user_id::text = u and active);
  if v_left <= 1 then
    perform public._biz_finish(p_game);
    return;
  end if;
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_i := array_position(v_order, v_turn);
  v_round := (g.state ->> 'round')::int;
  for v_k in 1..v_n loop
    v_next := v_order[((v_i - 1 + v_k) % v_n) + 1];
    exit when not (g.state -> 'out' ? v_next)
          and exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_next and active);
  end loop;
  if array_position(v_order, v_next) <= v_i then
    v_round := v_round + 1;
  end if;
  if coalesce((g.state ->> 'maxRounds')::int, 0) > 0 and v_round > (g.state ->> 'maxRounds')::int then
    perform public._biz_finish(p_game);
    return;
  end if;
  update public.party_games
     set phase = 'roll', turn_no = turn_no + 1, round_no = v_round,
         state = state || jsonb_build_object('turn', v_next, 'doubles', 0, 'round', v_round),
         deadline = now() + interval '25 seconds', updated_at = now()
   where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
end;
$$;

create or replace function public._biz_roll(p_game uuid, p_uid text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  d1 int := 1 + floor(random() * 6)::int;
  d2 int := 1 + floor(random() * 6)::int;
  v_from int;
  v_jail int;
  v_dbl int;
begin
  select * into g from public.party_games where id = p_game;
  v_from := coalesce((g.state -> 'pos' ->> p_uid)::int, 0);
  v_jail := coalesce((g.state -> 'jail' ->> p_uid)::int, 0);
  v_dbl := case when d1 = d2 then coalesce((g.state ->> 'doubles')::int, 0) + 1 else 0 end;
  update public.party_games
     set state = state || jsonb_build_object('dice', jsonb_build_array(d1, d2), 'doubles', v_dbl,
                                             'last', jsonb_build_object('u', p_uid, 'from', v_from, 'd', jsonb_build_array(d1, d2), 'at', extract(epoch from now()))),
         updated_at = now()
   where id = p_game;
  if v_jail > 0 then
    if d1 = d2 or v_jail >= 3 then
      -- Out of jail: on a double, or pay the bail after the third try.
      if d1 <> d2 then
        perform public._biz_pay(p_game, p_uid, null, 50);
      end if;
      update public.party_games set state = jsonb_set(state, '{jail}', (state -> 'jail') - p_uid) || jsonb_build_object('doubles', 0) where id = p_game;
      perform public._biz_move(p_game, p_uid, (v_from + d1 + d2) % 32, d1 + d2, true);
    else
      update public.party_games set state = jsonb_set(state, array['jail', p_uid], to_jsonb(v_jail + 1)),
             phase = 'act', deadline = now() + interval '30 seconds' where id = p_game;
    end if;
  elsif v_dbl >= 3 then
    perform public._biz_jail(p_game, p_uid);
  else
    perform public._biz_move(p_game, p_uid, (v_from + d1 + d2) % 32, d1 + d2, true);
  end if;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', jsonb_build_object('userId', p_uid, 'dice', jsonb_build_array(d1, d2)));
end;
$$;

create or replace function public._biz_mine(p_game uuid, p_lock boolean default true)
returns public.party_games
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'biz' or g.status <> 'playing' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  return g;
end;
$$;

create or replace function public.biz_roll(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
begin
  if g.phase <> 'roll' or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  perform public._biz_roll(p_game, v_uid::text);
end;
$$;

create or replace function public.biz_buy(p_game uuid, p_buy boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  v_tile int;
  v_price int;
begin
  if g.phase <> 'buy' or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  v_tile := (g.state -> 'pos' ->> v_uid::text)::int;
  v_price := (public._biz_board() -> v_tile ->> 'price')::int;
  if p_buy then
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < v_price then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, v_price);
    update public.party_games set state = jsonb_set(state, array['owner', v_tile::text], to_jsonb(v_uid::text)) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'buy', 'u', v_uid, 'tile', v_tile, 'n', v_price));
  end if;
  update public.party_games set phase = 'act', deadline = now() + interval '30 seconds', updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

-- Build (p_up) or sell a house on a city of a country I own whole, on my turn.
create or replace function public.biz_build(p_game uuid, p_tile int, p_up boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board() -> p_tile;
  v_lv int;
  v_all boolean;
  v_mort boolean;
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if t is null or t ->> 'k' <> 'city' or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  select bool_and(g.state -> 'owner' ->> (b.i - 1)::text = v_uid::text), bool_or(coalesce((g.state -> 'mort' ->> (b.i - 1)::text)::boolean, false))
    into v_all, v_mort
    from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
   where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
  v_lv := coalesce((g.state -> 'level' ->> p_tile::text)::int, 0);
  if p_up then
    if not v_all or v_mort then
      raise exception 'NEED_WHOLE_COUNTRY' using errcode = 'P0001';
    end if;
    if v_lv >= 5 then
      raise exception 'MAX_LEVEL' using errcode = 'P0001';
    end if;
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < (t ->> 'house')::int then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, (t ->> 'house')::int);
    update public.party_games set state = jsonb_set(state, array['level', p_tile::text], to_jsonb(v_lv + 1)) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'build', 'u', v_uid, 'tile', p_tile, 'n', v_lv + 1));
  else
    if v_lv <= 0 then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, -((t ->> 'house')::int / 2));
    update public.party_games set state = jsonb_set(state, array['level', p_tile::text], to_jsonb(v_lv - 1)) where id = p_game;
  end if;
  update public.party_games set updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

-- Mortgage (half the price now) or pay it back (55 %); a mortgaged place earns no rent.
create or replace function public.biz_mortgage(p_game uuid, p_tile int, p_on boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board() -> p_tile;
  v_price int;
  v_houses int;
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if t is null or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  v_price := (t ->> 'price')::int;
  if p_on then
    if coalesce((g.state -> 'mort' ->> p_tile::text)::boolean, false) then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    select coalesce(sum(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0)), 0) into v_houses
      from jsonb_array_elements(public._biz_board()) with ordinality b(x, i)
     where t ->> 'k' = 'city' and b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
    if v_houses > 0 then
      raise exception 'SELL_HOUSES_FIRST' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, -(v_price / 2));
    update public.party_games set state = jsonb_set(state, array['mort', p_tile::text], 'true'::jsonb) where id = p_game;
  else
    if not coalesce((g.state -> 'mort' ->> p_tile::text)::boolean, false) then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < ceil(v_price * 0.55) then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, ceil(v_price * 0.55)::int);
    update public.party_games set state = jsonb_set(state, '{mort}', (state -> 'mort') - p_tile::text) where id = p_game;
  end if;
  update public.party_games set updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public.biz_bail(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
begin
  if g.phase <> 'roll' or g.state ->> 'turn' is distinct from v_uid::text or coalesce((g.state -> 'jail' ->> v_uid::text)::int, 0) = 0 then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < 50 then
    raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
  end if;
  perform public._biz_pay(p_game, v_uid::text, null, 50);
  update public.party_games set state = jsonb_set(state, '{jail}', (state -> 'jail') - v_uid::text), updated_at = now() where id = p_game;
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public.biz_end(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
begin
  if g.phase <> 'act' or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  -- A double (and not in jail): roll again.
  if coalesce((g.state ->> 'doubles')::int, 0) > 0 and coalesce((g.state -> 'jail' ->> v_uid::text)::int, 0) = 0
     and coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) >= 0 then
    update public.party_games set phase = 'roll', deadline = now() + interval '25 seconds', updated_at = now() where id = p_game;
    perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_uid));
    return;
  end if;
  perform public._biz_next(p_game);
end;
$$;

-- Trades: offer my places + cash for theirs (no houses in a traded country); they accept or decline.
create or replace function public.biz_trade(p_game uuid, p_to uuid, p_give int[], p_give_cash int, p_get int[], p_get_cash int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  v int;
begin
  if g.state -> 'trade' is not null and jsonb_typeof(g.state -> 'trade') = 'object' then
    raise exception 'TRADE_PENDING' using errcode = 'P0001';
  end if;
  if p_to = v_uid or coalesce(g.state -> 'out', '[]'::jsonb) ? p_to::text or coalesce(g.state -> 'out', '[]'::jsonb) ? v_uid::text
     or not (g.state -> 'cash' ? p_to::text) or not (g.state -> 'cash' ? v_uid::text) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if coalesce(p_give_cash, 0) < 0 or coalesce(p_get_cash, 0) < 0
     or (coalesce(array_length(p_give, 1), 0) = 0 and coalesce(array_length(p_get, 1), 0) = 0 and coalesce(p_give_cash, 0) = 0 and coalesce(p_get_cash, 0) = 0) then
    raise exception 'INVALID_TRADE' using errcode = 'P0001';
  end if;
  foreach v in array coalesce(p_give, '{}') loop
    if g.state -> 'owner' ->> v::text is distinct from v_uid::text or coalesce((g.state -> 'level' ->> v::text)::int, 0) > 0 then
      raise exception 'INVALID_TRADE' using errcode = 'P0001';
    end if;
  end loop;
  foreach v in array coalesce(p_get, '{}') loop
    if g.state -> 'owner' ->> v::text is distinct from p_to::text or coalesce((g.state -> 'level' ->> v::text)::int, 0) > 0 then
      raise exception 'INVALID_TRADE' using errcode = 'P0001';
    end if;
  end loop;
  update public.party_games
     set state = state || jsonb_build_object('trade', jsonb_build_object(
           'from', v_uid, 'to', p_to, 'give', to_jsonb(coalesce(p_give, '{}')), 'giveCash', coalesce(p_give_cash, 0),
           'get', to_jsonb(coalesce(p_get, '{}')), 'getCash', coalesce(p_get_cash, 0), 'at', extract(epoch from now()))),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'trade', jsonb_build_object('from', v_uid, 'to', p_to));
end;
$$;

create or replace function public.biz_trade_reply(p_game uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  tr jsonb := g.state -> 'trade';
  v text;
begin
  if tr is null or jsonb_typeof(tr) <> 'object' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not (tr ->> 'to' = v_uid::text or (tr ->> 'from' = v_uid::text and not p_accept)) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_accept then
    -- Still theirs / mine and no houses?
    for v in select jsonb_array_elements_text(tr -> 'give') loop
      if g.state -> 'owner' ->> v is distinct from tr ->> 'from' or coalesce((g.state -> 'level' ->> v)::int, 0) > 0 then
        raise exception 'INVALID_TRADE' using errcode = 'P0001';
      end if;
      g.state := jsonb_set(g.state, array['owner', v], to_jsonb(tr ->> 'to'));
    end loop;
    for v in select jsonb_array_elements_text(tr -> 'get') loop
      if g.state -> 'owner' ->> v is distinct from tr ->> 'to' or coalesce((g.state -> 'level' ->> v)::int, 0) > 0 then
        raise exception 'INVALID_TRADE' using errcode = 'P0001';
      end if;
      g.state := jsonb_set(g.state, array['owner', v], to_jsonb(tr ->> 'from'));
    end loop;
    update public.party_games set state = g.state where id = p_game;
    perform public._biz_pay(p_game, tr ->> 'from', tr ->> 'to', (tr ->> 'giveCash')::int);
    perform public._biz_pay(p_game, tr ->> 'to', tr ->> 'from', (tr ->> 'getCash')::int);
    perform public._biz_log(p_game, jsonb_build_object('t', 'trade', 'u', tr ->> 'from', 'to', tr ->> 'to'));
  end if;
  update public.party_games set state = state || jsonb_build_object('trade', null), updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'trade', jsonb_build_object('done', true, 'accepted', p_accept));
end;
$$;

create or replace function public._biz_tick(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_turn text;
begin
  select * into g from public.party_games where id = p_game;
  v_turn := g.state ->> 'turn';
  if g.phase = 'roll' then
    perform public._biz_roll(p_game, v_turn);
  elsif g.phase = 'buy' then
    update public.party_games set phase = 'act', deadline = now() + interval '8 seconds' where id = p_game;
    perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
  elsif g.phase = 'act' then
    perform public._biz_next(p_game);
  end if;
end;
$$;

grant execute on function public.biz_roll(uuid) to authenticated;
grant execute on function public.biz_buy(uuid, boolean) to authenticated;
grant execute on function public.biz_build(uuid, int, boolean) to authenticated;
grant execute on function public.biz_mortgage(uuid, int, boolean) to authenticated;
grant execute on function public.biz_bail(uuid) to authenticated;
grant execute on function public.biz_end(uuid) to authenticated;
grant execute on function public.biz_trade(uuid, uuid, int[], int, int[], int) to authenticated;
grant execute on function public.biz_trade_reply(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------- clock + leaving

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
  if g.kind = 'draw' then
    perform public._draw_tick(p_game);
    return;
  end if;
  if g.kind = 'biz' then
    perform public._biz_tick(p_game);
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
    if g.kind <> 'draw' then
      delete from public.party_secrets where game_id = p_game and user_id = p_user;
    end if;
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
  elsif g.kind = 'draw' then
    -- The drawer left: the word is shown and the next turn comes; nobody left to guess: the same.
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and p.user_id::text <> g.state ->> 'drawer'
       and not (coalesce(g.state -> 'guessed', '[]'::jsonb) ? p.user_id::text);
    if g.phase = 'choose' and g.state ->> 'drawer' = p_user::text then
      perform public._draw_turn(p_game, g.turn_no + 1);
    elsif g.phase = 'draw' and (g.state ->> 'drawer' = p_user::text or v_left = 0) then
      perform public._draw_reveal(p_game);
    end if;
  elsif g.kind = 'biz' and g.state ->> 'turn' = p_user::text then
    perform public._biz_next(p_game);
  elsif public._party_board(g.kind) and g.state ->> 'turn' = p_user::text then
    perform public._board_next(p_game);
  end if;
end;
$$;

-- The rounds-based games that are not Draw & Guess / Business keep their end check; these two
-- finish on their own (biz: _biz_next; draw: _draw_turn).
create or replace function public._party_check_players(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_top uuid[];
begin
  select * into g from public.party_games where id = p_game;
  if g.status <> 'playing' then
    return;
  end if;
  if public._party_board(g.kind) then
    perform public._board_check_end(p_game);
  elsif (select count(*) from public.party_players where game_id = p_game and active) < public._party_min(g.kind) then
    if g.kind = 'biz' then
      perform public._biz_finish(p_game);
      return;
    end if;
    v_top := public._party_top(p_game);
    update public.party_games
       set status = 'finished', phase = 'done', deadline = null,
           state = state || jsonb_build_object('winners', to_jsonb(v_top)), updated_at = now()
     where id = p_game;
    delete from public.party_secrets where game_id = p_game;
    perform public._party_payout(p_game, v_top);
    perform public._party_broadcast(p_game, 'finished', '{}'::jsonb);
  end if;
end;
$$;

revoke execute on function public._draw_turn(uuid, int) from public, anon, authenticated;
revoke execute on function public._draw_start(uuid, text) from public, anon, authenticated;
revoke execute on function public._draw_reveal(uuid) from public, anon, authenticated;
revoke execute on function public._draw_finish(uuid) from public, anon, authenticated;
revoke execute on function public._draw_tick(uuid) from public, anon, authenticated;
revoke execute on function public._biz_board() from public, anon, authenticated;
revoke execute on function public._biz_worth(jsonb, text) from public, anon, authenticated;
revoke execute on function public._biz_scores(uuid) from public, anon, authenticated;
revoke execute on function public._biz_log(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public._biz_start(uuid) from public, anon, authenticated;
revoke execute on function public._biz_pay(uuid, text, text, int) from public, anon, authenticated;
revoke execute on function public._biz_rent(jsonb, int, int) from public, anon, authenticated;
revoke execute on function public._biz_move(uuid, text, int, int, boolean) from public, anon, authenticated;
revoke execute on function public._biz_jail(uuid, text) from public, anon, authenticated;
revoke execute on function public._biz_finish(uuid) from public, anon, authenticated;
revoke execute on function public._biz_next(uuid) from public, anon, authenticated;
revoke execute on function public._biz_roll(uuid, text) from public, anon, authenticated;
revoke execute on function public._biz_mine(uuid, boolean) from public, anon, authenticated;
revoke execute on function public._biz_tick(uuid) from public, anon, authenticated;
