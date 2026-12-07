-- Owner, 2026-12-07 — Find the Spy round table + results that keep everyone.
-- 1. Clues go round the table one by one (like a round-table meeting): the player whose turn it is
--    writes one word, everyone sees it at once, the next player goes. A word already said this round
--    is refused (CLUE_TAKEN) — think of a better one. Time up = that player passes. Every round the
--    first player moves one seat on, so each player gets to go first. The blank card is dealt at random
--    (never the same spy two rounds in a row when there are 3+ players).
-- 2. Points: votes for the spy = right, every other player (the spy, wrong votes, no vote) = wrong.
--    More right than wrong = caught: right voters 100, the spy 15 per wrong vote.
--    More wrong than right = escaped: the spy 150 + 15 per wrong vote, right voters 50.
--    Equal = draw: right voters 60, the spy 15 per wrong vote. Wrong voters 0.
-- 3. The finished screen lost players who left after the end (their row is deleted): the standings
--    are now saved on the game when it finishes (state.final), so everyone still sees all players.

-- ---------------------------------------------------------------- 3. final standings snapshot
create or replace function public._party_final_snapshot()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'finished' and old.status is distinct from 'finished' then
    new.state := coalesce(new.state, '{}'::jsonb) || jsonb_build_object('final', coalesce((
      select jsonb_agg(jsonb_build_object('userId', p.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
                                          'seat', p.seat, 'score', p.score, 'active', p.active) order by p.seat)
        from public.party_players p join public.profiles pr on pr.id = p.user_id
       where p.game_id = new.id), '[]'::jsonb));
  end if;
  return new;
end;
$$;
revoke execute on function public._party_final_snapshot() from public, anon, authenticated;
drop trigger if exists party_games_final_snapshot on public.party_games;
create trigger party_games_final_snapshot before update of status on public.party_games
  for each row execute function public._party_final_snapshot();

-- ---------------------------------------------------------------- 1. round table
-- A new round: a word not used yet, a random spy (not last round's), the order starting one seat on.
create or replace function public._spy_deal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_words text[] := public._spy_words();
  v_used jsonb;
  v_word text;
  v_spy uuid;
  v_users uuid[];
  v_n int;
  v_start int;
  v_order jsonb := '[]'::jsonb;
  i int;
begin
  select * into g from public.party_games where id = p_game;
  v_used := coalesce(g.state -> 'used', '[]'::jsonb);
  select w into v_word from unnest(v_words) w where not (v_used ? w) order by random() limit 1;
  if v_word is null then
    v_word := v_words[1 + floor(random() * array_length(v_words, 1))::int];
    v_used := '[]'::jsonb;
  end if;
  select array_agg(user_id order by seat) into v_users from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_users, 1), 0);
  select u into v_spy from unnest(v_users) u
   where v_n < 3 or u::text is distinct from g.state ->> 'spyId'
   order by random() limit 1;
  v_start := case when v_n > 0 then g.round_no % v_n else 0 end;
  for i in 0..v_n - 1 loop
    v_order := v_order || to_jsonb(v_users[((v_start + i) % v_n) + 1]::text);
  end loop;
  delete from public.party_secrets where game_id = p_game;
  insert into public.party_secrets (game_id, user_id, role)
  select p_game, u, case when u = v_spy then 'spy' else 'w:' || v_word end from unnest(v_users) u;
  update public.party_games
     set status = 'playing', round_no = g.round_no + 1, phase = 'clue', turn_no = 0,
         state = jsonb_build_object('used', v_used || to_jsonb(v_word), 'order', v_order,
                                    'turn', v_order ->> 0, 'clues', '[]'::jsonb),
         deadline = now() + make_interval(secs => least(60, greatest(10, coalesce((g.options ->> 'clueTime')::int, 25)))), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'round', jsonb_build_object('roundNo', g.round_no + 1));
end;
$$;
revoke execute on function public._spy_deal(uuid) from public, anon, authenticated;

-- The next player round the table (players who left are skipped); after the last one, the vote.
create or replace function public._spy_next_turn(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_next text;
  v_i int;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind <> 'spy' or g.phase <> 'clue' then
    return;
  end if;
  v_i := g.turn_no + 1;
  loop
    v_next := g.state -> 'order' ->> v_i;
    exit when v_next is null
      or exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_next and active);
    v_i := v_i + 1;
  end loop;
  if v_next is null then
    perform public._spy_vote_start(p_game);
    return;
  end if;
  update public.party_games
     set turn_no = v_i, state = state || jsonb_build_object('turn', v_next),
         deadline = now() + make_interval(secs => least(60, greatest(10, coalesce((g.options ->> 'clueTime')::int, 25)))), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('turn', v_next));
end;
$$;
revoke execute on function public._spy_next_turn(uuid) from public, anon, authenticated;

-- Everyone has had a turn: vote (the words are already on the table).
create or replace function public._spy_vote_start(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind <> 'spy' or g.phase <> 'clue' then
    return;
  end if;
  update public.party_secrets set pick = null where game_id = p_game;
  update public.party_games
     set phase = 'vote', state = state - 'turn',
         deadline = now() + make_interval(secs => coalesce((g.options ->> 'voteTime')::int, 30)), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', '{}'::jsonb);
end;
$$;
revoke execute on function public._spy_vote_start(uuid) from public, anon, authenticated;

-- My word, on my turn: not the secret word, not a word someone already said this round.
create or replace function public.spy_clue(p_game uuid, p_text text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  s public.party_secrets;
  v_text text := left(btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g')), 30);
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'spy' or g.status <> 'playing' or g.phase <> 'clue' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  select * into s from public.party_secrets where game_id = p_game and user_id = v_uid;
  if not found then
    raise exception 'NOT_IN_ROUND' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if v_text = '' then
    raise exception 'EMPTY_CLUE' using errcode = 'P0001';
  end if;
  if s.role like 'w:%' and (
       strpos(lower(v_text), lower(split_part(substr(s.role, 3), '|', 1))) > 0
    or strpos(v_text, split_part(substr(s.role, 3), '|', 2)) > 0) then
    raise exception 'CLUE_HAS_WORD' using errcode = 'P0001';
  end if;
  if exists (select 1 from jsonb_array_elements(coalesce(g.state -> 'clues', '[]'::jsonb)) c
              where lower(c ->> 'text') = lower(v_text)) then
    raise exception 'CLUE_TAKEN' using errcode = 'P0001';
  end if;
  update public.party_secrets set clue = v_text, pick = 1 where game_id = p_game and user_id = v_uid;
  update public.party_games
     set state = jsonb_set(state, '{clues}', coalesce(state -> 'clues', '[]'::jsonb)
                                            || jsonb_build_array(jsonb_build_object('userId', v_uid, 'text', v_text))),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'picked', jsonb_build_object('userId', v_uid));
  perform public._spy_next_turn(p_game);
end;
$$;
revoke execute on function public.spy_clue(uuid, text) from public, anon;
grant execute on function public.spy_clue(uuid, text) to authenticated;

-- Time up on a turn: that player passes.
create or replace function public._spy_pass(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind <> 'spy' or g.phase <> 'clue' or g.state ->> 'turn' is null then
    perform public._spy_next_turn(p_game);
    return;
  end if;
  update public.party_games
     set state = jsonb_set(state, '{clues}', coalesce(state -> 'clues', '[]'::jsonb)
                                            || jsonb_build_array(jsonb_build_object('userId', g.state ->> 'turn', 'text', '')))
   where id = p_game;
  perform public._spy_next_turn(p_game);
end;
$$;
revoke execute on function public._spy_pass(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- 2. the reveal and points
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
  select count(*) into v_n from public.party_players p join public.party_secrets s using (game_id, user_id)
   where p.game_id = p_game and p.active;
  select count(*) into v_right from public.party_players p join public.party_secrets s using (game_id, user_id)
   where p.game_id = p_game and p.active and v_spy is not null and s.vote = v_spy;
  v_wrong := v_n - v_right;
  v_result := case when v_spy is null then 'draw'
                   when v_right > v_wrong then 'caught'
                   when v_right < v_wrong then 'escaped'
                   else 'draw' end;

  with pts as (
    select p.user_id,
           case when v_spy is null then 0
                when p.user_id = v_spy then 15 * v_wrong + case when v_result = 'escaped' then 150 else 0 end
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
revoke execute on function public._spy_reveal(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- clock, create, leave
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
  if g.kind = 'spy' then
    if g.phase = 'clue' then
      perform public._spy_pass(p_game);
    elsif g.phase = 'vote' then
      perform public._spy_reveal(p_game);
    elsif g.phase = 'reveal' then
      perform public._party_after_reveal(p_game);
    end if;
    return;
  end if;
  if false then
    null;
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
  return jsonb_build_object('id', v_id, 'code', v_code);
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
  elsif g.kind = 'spy' then
    -- Their turn at the table: the next player goes; all who are left have voted: the reveal.
    if g.phase = 'clue' and g.state ->> 'turn' = p_user::text then
      perform public._spy_next_turn(p_game);
    elsif g.phase = 'vote' and not exists (
      select 1 from public.party_players p join public.party_secrets x using (game_id, user_id)
       where p.game_id = p_game and p.active and x.vote is null) then
      perform public._spy_reveal(p_game);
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
  elsif g.kind = 'biz' then
    -- Not their turn: out at once (places back to the bank); one player left = the game is over.
    perform public._biz_out(p_game, p_user::text, 'left');
    select * into g from public.party_games where id = p_game;
    select count(*) into v_left from jsonb_array_elements_text(g.state -> 'order') u
     where not (g.state -> 'out' ? u)
       and exists (select 1 from public.party_players where game_id = p_game and user_id::text = u and active);
    if v_left <= 1 then
      perform public._biz_finish(p_game);
    else
      perform public._biz_scores(p_game);
      perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
    end if;
  elsif public._party_board(g.kind) and g.state ->> 'turn' = p_user::text then
    perform public._board_next(p_game);
  end if;
end;
$$;
