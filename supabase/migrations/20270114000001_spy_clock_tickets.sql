-- Owner, 2026-12-07.
-- 1. Housie clock: the cron clock ticks once a second, and a number fell due exactly one interval after
--    the tick that called it, so a tick a few milliseconds early missed it and the number came a whole
--    second late (3 s, 4 s, 3 s … gaps — "numbers jumping"). Now it falls due half a second before its
--    tick, so every number lands on the same tick: even gaps.
-- 2. Check rounds end only by themselves: when everyone has checked, or when the room's check time runs
--    out ("until all ready" = at most 60 s, so one idle player cannot stop the game). The host's
--    "Continue game" (end_check) is gone — a host could skip everyone's check by tapping it at once.
-- 3. Tickets: a player's tickets share as few numbers as possible — none while that is possible
--    (up to 5 tickets; a ticket needs 5 numbers from 1–29, which has only 29). The numbers of each
--    column are picked from those not on the player's other tickets yet.
-- 4. Party games: Find Seeta is removed. New: Find the Spy ('spy', 3–12 players, 1–10 rounds) —
--    every round everyone gets the same secret word except one player (the spy) whose card is blank.
--    Each player writes one word about it (hidden until all have written or the time is up), then
--    everyone votes who the spy is. Most votes on the spy (no tie) = caught: every other player gets
--    100 points and those who voted for the spy 50 more. Otherwise the spy escapes and gets 300.

-- ---------------------------------------------------------------- 1. clock
create or replace function public._advance_game(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.games;
  r public.rooms;
  v_next smallint;
  v_called smallint[];
  v_settled int;
begin
  select * into g from public.games
   where id = p_game and status = 'running' and not paused and next_call_at <= now()
   for update skip locked;
  if not found then
    return;
  end if;
  select * into r from public.rooms where id = g.room_id;

  v_settled := public._settle_prizes(p_game);
  if g.check_open then
    update public.games set check_open = false where id = p_game;
  end if;

  if not exists (select 1 from public.game_prizes where game_id = p_game and prize = 'full_house' and status = 'open') then
    perform public._finish_game(p_game);
    return;
  end if;
  if coalesce(array_length(g.called_numbers, 1), 0) >= 90 then
    if g.final_check then
      perform public._finish_game(p_game);
      return;
    end if;
    -- Every number is out: one last chance for everyone to check and claim before the end.
    update public.games
       set final_check = true, check_open = true, check_round = check_round + 1,
           next_call_at = now() + case when r.check_claims and r.check_seconds = 0 then public._check_forever()
                                       else make_interval(secs => greatest(r.check_seconds, 15)) end
     where id = p_game
    returning * into g;
    perform public._broadcast(g.room_id, 'final_check', jsonb_build_object(
      'gameId', p_game, 'deadline', g.next_call_at, 'round', g.check_round));
    return;
  end if;

  -- Checked claims are announced only now (on settle): give the announcement its moment.
  if v_settled > 0 and r.claim_mode = 'fastest' and r.check_claims then
    update public.games set next_call_at = now() + public._announce_pause() where id = p_game;
    return;
  end if;

  select draw_order[coalesce(array_length(g.called_numbers, 1), 0) + 1] into v_next
    from public.game_secrets where game_id = p_game;
  v_called := g.called_numbers || v_next;

  update public.games
     set called_numbers = v_called,
         last_called_at = now(),
         next_call_at = now() + make_interval(secs => r.call_interval_seconds) - interval '500 milliseconds'
   where id = p_game;

  perform public._broadcast(g.room_id, 'call', jsonb_build_object(
    'gameId', p_game, 'n', v_next, 'index', array_length(v_called, 1),
    'nextCallAt', now() + make_interval(secs => r.call_interval_seconds) - interval '500 milliseconds'));

  if r.claim_mode = 'fair' and public._auto_award(p_game, v_called) then
    update public.games set next_call_at = now() + public._winner_pause() where id = p_game;
  end if;
end;
$$;

-- ---------------------------------------------------------------- 2. check rounds
create or replace function public._check_forever()
returns interval
language sql immutable set search_path = ''
as $$ select interval '60 seconds' $$;

drop function if exists public.end_check(uuid);

-- ---------------------------------------------------------------- 3. tickets
-- Where a ticket's 15 numbers go (-1 = a number): 5 a row, every column used, 5 per column group.
create or replace function public._ticket_layout()
returns smallint[]
language plpgsql volatile set search_path = ''
as $$
declare
  v_grid smallint[];
  v_col_count int[];
  v_cols smallint[];
  v_col smallint;
  v_r int;
begin
  loop
    v_grid := array_fill(0::smallint, array[27]);
    v_col_count := array_fill(0, array[9]);
    for v_r in 0..2 loop
      v_cols := public._shuffled_range(0, 8, 5);
      foreach v_col in array v_cols loop
        v_grid[v_r * 9 + v_col + 1] := -1;
        v_col_count[v_col + 1] := v_col_count[v_col + 1] + 1;
      end loop;
    end loop;
    exit when not (0 = any (v_col_count))
      and v_col_count[1] + v_col_count[2] + v_col_count[3] = 5
      and v_col_count[4] + v_col_count[5] + v_col_count[6] = 5
      and v_col_count[7] + v_col_count[8] + v_col_count[9] = 5;
  end loop;
  return v_grid;
end;
$$;
revoke execute on function public._ticket_layout() from public, anon, authenticated;

-- A new ticket for a player who already holds p_used: a layout whose columns fit in the numbers not
-- used yet (tried up to 30 layouts), then in each column the least-used numbers, chosen at random.
create or replace function public._pick_ticket(p_used smallint[])
returns smallint[]
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_used smallint[] := coalesce(p_used, '{}');
  v_free int[] := array_fill(0, array[9]);
  v_best smallint[];
  v_best_cost int := 2147483647;
  v_grid smallint[];
  v_cost int;
  v_nums smallint[];
  c int; r int; k int; lo int; hi int; i int;
begin
  for c in 0..8 loop
    lo := case when c = 0 then 1 else c * 10 end;
    hi := case when c = 8 then 90 else c * 10 + 9 end;
    v_free[c + 1] := (hi - lo + 1) - (select count(distinct u) from unnest(v_used) u where u between lo and hi);
  end loop;
  for i in 1..30 loop
    v_grid := public._ticket_layout();
    v_cost := 0;
    for c in 0..8 loop
      k := (v_grid[c + 1] = -1)::int + (v_grid[9 + c + 1] = -1)::int + (v_grid[18 + c + 1] = -1)::int;
      v_cost := v_cost + greatest(0, k - v_free[c + 1]);
    end loop;
    if v_cost < v_best_cost then
      v_best := v_grid;
      v_best_cost := v_cost;
      exit when v_cost = 0;
    end if;
  end loop;
  for c in 0..8 loop
    lo := case when c = 0 then 1 else c * 10 end;
    hi := case when c = 8 then 90 else c * 10 + 9 end;
    k := (v_best[c + 1] = -1)::int + (v_best[9 + c + 1] = -1)::int + (v_best[18 + c + 1] = -1)::int;
    select array_agg(n order by n) into v_nums
      from (select n::smallint as n from generate_series(lo, hi) n
             order by (select count(*) from unnest(v_used) u where u = n), random()
             limit k) s;
    i := 1;
    for r in 0..2 loop
      if v_best[r * 9 + c + 1] = -1 then
        v_best[r * 9 + c + 1] := v_nums[i];
        i := i + 1;
      end if;
    end loop;
  end loop;
  return v_best;
end;
$$;
revoke execute on function public._pick_ticket(smallint[]) from public, anon, authenticated;

-- ---------------------------------------------------------------- 4. Find the Spy (Find Seeta goes)
delete from public.party_history where kind = 'seeta';
delete from public.party_games where kind = 'seeta';
drop function if exists public.seeta_guess(uuid, uuid);
drop function if exists public._seeta_reveal(uuid, uuid);
drop function if exists public._seeta_points(text);
drop function if exists public._seeta_roles();

alter table public.party_games drop constraint party_games_kind_check;
alter table public.party_games add constraint party_games_kind_check
  check (kind in ('spy', 'show', 'snakes', 'chamma', 'draw', 'biz'));

-- The spy's round secrets: my written word and my vote (only I see mine; all are shown when due).
alter table public.party_secrets add column if not exists clue text;
alter table public.party_secrets add column if not exists vote uuid;

create or replace function public._party_max(p_kind text)
returns int
language sql immutable set search_path = ''
as $$ select case p_kind when 'spy' then 12 when 'show' then 10 when 'snakes' then 10 when 'draw' then 12 when 'biz' then 6 else 4 end $$;

-- The words: "English|Telugu".
create or replace function public._spy_words()
returns text[]
language sql immutable set search_path = ''
as $$
  select array[
    'Mango|మామిడి పండు', 'Banana|అరటి పండు', 'Apple|ఆపిల్', 'Coconut|కొబ్బరి కాయ', 'Tea|టీ', 'Coffee|కాఫీ',
    'Biryani|బిర్యానీ', 'Dosa|దోశ', 'Idli|ఇడ్లీ', 'Samosa|సమోసా', 'Ice cream|ఐస్ క్రీమ్', 'Chocolate|చాక్లెట్',
    'Pizza|పిజ్జా', 'Rice|అన్నం', 'Pickle|పచ్చడి', 'Laddu|లడ్డు', 'Jalebi|జిలేబీ', 'Popcorn|పాప్‌కార్న్',
    'Milk|పాలు', 'Curd|పెరుగు', 'Egg|గుడ్డు', 'Honey|తేనె', 'Watermelon|పుచ్చకాయ', 'Onion|ఉల్లిపాయ',
    'Elephant|ఏనుగు', 'Tiger|పులి', 'Lion|సింహం', 'Monkey|కోతి', 'Dog|కుక్క', 'Cat|పిల్లి', 'Cow|ఆవు',
    'Snake|పాము', 'Parrot|చిలుక', 'Peacock|నెమలి', 'Horse|గుర్రం', 'Fish|చేప', 'Crocodile|మొసలి',
    'Rabbit|కుందేలు', 'Butterfly|సీతాకోకచిలుక', 'Mosquito|దోమ', 'Camel|ఒంటె', 'Owl|గుడ్లగూబ',
    'School|బడి', 'Hospital|ఆసుపత్రి', 'Temple|గుడి', 'Beach|సముద్ర తీరం', 'Cinema hall|సినిమా హాలు',
    'Railway station|రైల్వే స్టేషన్', 'Airport|విమానాశ్రయం', 'Market|మార్కెట్', 'Bank|బ్యాంకు', 'Park|పార్కు',
    'Library|గ్రంథాలయం', 'Zoo|జూ', 'Kitchen|వంటగది', 'Hotel|హోటల్', 'Village|పల్లెటూరు', 'Forest|అడవి',
    'Wedding|పెళ్ళి', 'Police station|పోలీస్ స్టేషన్', 'Mobile phone|సెల్ ఫోన్', 'Umbrella|గొడుగు',
    'Television|టీవీ', 'Bicycle|సైకిల్', 'Train|రైలు', 'Aeroplane|విమానం', 'Bus|బస్సు', 'Auto rickshaw|ఆటో',
    'Watch|వాచీ', 'Spectacles|కళ్ళజోడు', 'Pen|పెన్ను', 'Book|పుస్తకం', 'Mirror|అద్దం', 'Fan|ఫ్యాను',
    'Fridge|ఫ్రిజ్', 'Pillow|దిండు', 'Key|తాళం చెవి', 'Candle|కొవ్వొత్తి', 'Kite|గాలిపటం', 'Balloon|బెలూన్',
    'Saree|చీర', 'Shoes|బూట్లు', 'Cricket bat|క్రికెట్ బ్యాట్', 'Football|ఫుట్‌బాల్', 'Guitar|గిటార్',
    'Camera|కెమెరా', 'Toothbrush|టూత్ బ్రష్', 'Lock|తాళం', 'Bangles|గాజులు', 'Rangoli|ముగ్గు',
    'Crackers|టపాసులు', 'Diwali|దీపావళి', 'Sankranti|సంక్రాంతి', 'Holi|హోలీ', 'Birthday|పుట్టినరోజు',
    'Rain|వర్షం', 'Sun|సూర్యుడు', 'Moon|చంద్రుడు', 'Rainbow|ఇంద్రధనుస్సు', 'River|నది', 'Mountain|కొండ',
    'Doctor|డాక్టర్', 'Teacher|టీచర్', 'Farmer|రైతు', 'Police|పోలీసు', 'Cook|వంటవాడు', 'Pilot|పైలట్',
    'Barber|మంగలి', 'Tailor|దర్జీ', 'Magician|మెజీషియన్', 'Cricket|క్రికెట్', 'Chess|చదరంగం', 'Swimming|ఈత'
  ]
$$;
revoke execute on function public._spy_words() from public, anon, authenticated;

-- A new round: a word not used yet in this game, a random spy, the cards dealt, then everyone writes.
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
begin
  select * into g from public.party_games where id = p_game;
  v_used := coalesce(g.state -> 'used', '[]'::jsonb);
  select w into v_word from unnest(v_words) w where not (v_used ? w) order by random() limit 1;
  if v_word is null then
    v_word := v_words[1 + floor(random() * array_length(v_words, 1))::int];
    v_used := '[]'::jsonb;
  end if;
  select user_id into v_spy from public.party_players where game_id = p_game and active order by random() limit 1;
  delete from public.party_secrets where game_id = p_game;
  insert into public.party_secrets (game_id, user_id, role)
  select p_game, p.user_id, case when p.user_id = v_spy then 'spy' else 'w:' || v_word end
    from public.party_players p where p.game_id = p_game and p.active;
  update public.party_games
     set status = 'playing', round_no = g.round_no + 1, phase = 'clue', turn_no = 0,
         state = jsonb_build_object('used', v_used || to_jsonb(v_word)),
         deadline = now() + make_interval(secs => coalesce((g.options ->> 'clueTime')::int, 40)), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'round', jsonb_build_object('roundNo', g.round_no + 1));
end;
$$;
revoke execute on function public._spy_deal(uuid) from public, anon, authenticated;

-- Everyone has written (or the time is up): show every word, then vote.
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
     set phase = 'vote',
         state = state || jsonb_build_object('clues', coalesce((
           select jsonb_agg(jsonb_build_object('userId', p.user_id, 'text', coalesce(s.clue, '')) order by p.seat)
             from public.party_players p left join public.party_secrets s on s.game_id = p.game_id and s.user_id = p.user_id
            where p.game_id = p_game and p.active), '[]'::jsonb)),
         deadline = now() + make_interval(secs => coalesce((g.options ->> 'voteTime')::int, 30)), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', '{}'::jsonb);
end;
$$;
revoke execute on function public._spy_vote_start(uuid) from public, anon, authenticated;

-- The votes are counted: the spy is caught only with the most votes alone.
create or replace function public._spy_reveal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_spy uuid;
  v_word text;
  v_top int;
  v_caught boolean;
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
  select coalesce(jsonb_object_agg(vote, n), '{}'::jsonb), coalesce(max(n), 0) into v_tally, v_top
    from (select vote, count(*) as n from public.party_secrets where game_id = p_game and vote is not null group by vote) t;
  select coalesce(jsonb_object_agg(user_id, vote), '{}'::jsonb) into v_votes
    from public.party_secrets where game_id = p_game and vote is not null;
  v_caught := v_spy is not null and v_top > 0
    and coalesce((v_tally ->> v_spy::text)::int, 0) = v_top
    and (select count(*) from jsonb_each(v_tally) e where e.value::int = v_top) = 1;

  with pts as (
    select p.user_id,
           case when v_spy is null then 0
                when p.user_id = v_spy then case when v_caught then 0 else 300 end
                when v_caught then 100 + case when s.vote = v_spy then 50 else 0 end
                else case when s.vote = v_spy then 50 else 0 end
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
         state = state || jsonb_build_object('spyId', v_spy, 'word', v_word, 'caught', v_caught,
                                             'tally', v_tally, 'votes', v_votes, 'points', v_points),
         deadline = now() + interval '10 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'reveal', jsonb_build_object('caught', v_caught));
end;
$$;
revoke execute on function public._spy_reveal(uuid) from public, anon, authenticated;

-- Write my word about the secret word (once a round; the word itself is not allowed).
create or replace function public.spy_clue(p_game uuid, p_text text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  s public.party_secrets;
  v_text text := left(btrim(coalesce(p_text, '')), 30);
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'spy' or g.status <> 'playing' or g.phase <> 'clue' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  select * into s from public.party_secrets where game_id = p_game and user_id = v_uid;
  if not found then
    raise exception 'NOT_IN_ROUND' using errcode = 'P0001';
  end if;
  if v_text = '' then
    raise exception 'EMPTY_CLUE' using errcode = 'P0001';
  end if;
  if s.clue is not null then
    raise exception 'ALREADY_SENT' using errcode = 'P0001';
  end if;
  if s.role like 'w:%' and (
       strpos(lower(v_text), lower(split_part(substr(s.role, 3), '|', 1))) > 0
    or strpos(v_text, split_part(substr(s.role, 3), '|', 2)) > 0) then
    raise exception 'CLUE_HAS_WORD' using errcode = 'P0001';
  end if;
  update public.party_secrets set clue = v_text, pick = 1 where game_id = p_game and user_id = v_uid;
  perform public._party_broadcast(p_game, 'picked', '{}'::jsonb);
  if not exists (
    select 1 from public.party_players p left join public.party_secrets x on x.game_id = p.game_id and x.user_id = p.user_id
     where p.game_id = p_game and p.active and x.clue is null
  ) then
    perform public._spy_vote_start(p_game);
  end if;
end;
$$;
revoke execute on function public.spy_clue(uuid, text) from public, anon;
grant execute on function public.spy_clue(uuid, text) to authenticated;

-- Vote who the spy is (not myself; can change my vote until everyone has voted).
create or replace function public.spy_vote(p_game uuid, p_target uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'spy' or g.status <> 'playing' or g.phase <> 'vote' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_secrets where game_id = p_game and user_id = v_uid) then
    raise exception 'NOT_IN_ROUND' using errcode = 'P0001';
  end if;
  if p_target = v_uid or not exists (
    select 1 from public.party_players where game_id = p_game and user_id = p_target and active
  ) then
    raise exception 'INVALID_TARGET' using errcode = 'P0001';
  end if;
  update public.party_secrets set vote = p_target, pick = 1 where game_id = p_game and user_id = v_uid;
  perform public._party_broadcast(p_game, 'picked', '{}'::jsonb);
  if not exists (
    select 1 from public.party_players p left join public.party_secrets x on x.game_id = p.game_id and x.user_id = p.user_id
     where p.game_id = p_game and p.active and x.vote is null
  ) then
    perform public._spy_reveal(p_game);
  end if;
end;
$$;
revoke execute on function public.spy_vote(uuid, uuid) from public, anon;
grant execute on function public.spy_vote(uuid, uuid) to authenticated;

create or replace function public._party_deal(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_users uuid[];
  v_n int;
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

  if g.kind = 'spy' then
    perform public._spy_deal(p_game);
    return;
  end if;
  if g.kind = 'show' then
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
      perform public._spy_vote_start(p_game);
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
      'clueTime', least(90, greatest(20, coalesce((p_options ->> 'clueTime')::int, 40))),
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
      'rounds', g.rounds, 'roundNo', g.round_no, 'phase', g.phase, 'turnNo', g.turn_no,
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
    'serverNow', now()
  );
end;
$$;
