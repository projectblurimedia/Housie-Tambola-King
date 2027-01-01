-- Colour Rush plays on (owner, 2027-01-01): a player who empties their hand takes the next place
-- (state.done, in order) and leaves the turn order; the rest play on until one is left. The first out wins the
-- game (series wins as before). Prize coins / ₹ amounts of every party game are split by place when one player
-- wins and 3+ played: 3 players 65 / 35, 4+ players 50 / 30 / 20 (2 players: winner takes all; a shared win
-- still splits equally among the winners). state.payout.split = { user: amount }; history earned uses it.

CREATE OR REPLACE FUNCTION public._rush_play(p_game uuid, p_uid uuid, p_index integer, p_color integer, p_last boolean, p_target uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_hand smallint[];
  v_card int;
  v_color int;
  v_skip int := 0;
  v_dir int;
  v_pending int;
  v_kind text;
  v_disc jsonb;
  v_active int;
  v_penalty boolean := false;
  v_target uuid;
  v_their smallint[];
  v_done jsonb;
  v_left int;
  v_first uuid;
begin
  select * into g from public.party_games where id = p_game;
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = p_uid;
  if p_index is null or p_index < 0 or p_index >= coalesce(array_length(v_hand, 1), 0) then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  if g.phase = 'drawn' and p_index <> (g.state ->> 'drawnIdx')::int then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  v_card := v_hand[p_index + 1];
  if not public._rush_can(g.state, v_card) then
    raise exception 'CANT_PLAY_CARD' using errcode = 'P0001';
  end if;
  if v_card >= 64 then
    if p_color is null or p_color not between 0 and 3 then
      raise exception 'PICK_A_COLOUR' using errcode = 'P0001';
    end if;
    v_color := p_color;
  else
    v_color := v_card / 16;
  end if;
  v_hand := v_hand[:p_index] || v_hand[p_index + 2:];
  update public.party_secrets set hand = v_hand where game_id = p_game and user_id = p_uid;
  v_disc := coalesce(g.secret -> 'discard', '[]'::jsonb) || to_jsonb((g.state ->> 'top')::int);
  update public.party_games set secret = jsonb_set(coalesce(secret, '{}'::jsonb), '{discard}', v_disc) where id = p_game;
  v_dir := coalesce((g.state ->> 'dir')::int, 1);
  v_pending := coalesce((g.state ->> 'pending')::int, 0);
  v_kind := g.state ->> 'pendingKind';
  v_done := coalesce(g.state -> 'done', '[]'::jsonb);
  select count(*) into v_active from public.party_players where game_id = p_game and active and not (v_done ? user_id::text);
  if v_card = 65 then
    v_pending := v_pending + 4; v_kind := '4';
  elsif v_card < 64 and v_card % 16 = 12 then
    v_pending := v_pending + 2; v_kind := '2';
  elsif v_card < 64 and v_card % 16 = 10 then
    v_skip := 1;
  elsif v_card < 64 and v_card % 16 = 11 then
    -- two players: it also skips (so the same player goes again); the direction flips either way, so the
    -- arrows round the table turn round for everyone (with 2 players the order is the same both ways)
    if v_active <= 2 then v_skip := 1; end if;
    v_dir := -v_dir;
  end if;
  -- Swap (66) as my last card wins as usual; otherwise my hand and the chosen player's hand change places
  -- (no chosen player, e.g. the turn timer: the player with the fewest cards).
  if v_card = 66 and coalesce(array_length(v_hand, 1), 0) > 0 then
    select pp.user_id into v_target
      from public.party_players pp
     where pp.game_id = p_game and pp.active and pp.user_id <> p_uid and pp.user_id = p_target and not (v_done ? pp.user_id::text);
    if v_target is null then
      select pp.user_id into v_target
        from public.party_players pp join public.party_secrets ps on ps.game_id = pp.game_id and ps.user_id = pp.user_id
       where pp.game_id = p_game and pp.active and pp.user_id <> p_uid and not (v_done ? pp.user_id::text)
       order by coalesce(array_length(ps.hand, 1), 0), random() limit 1;
    end if;
    if v_target is not null then
      select hand into v_their from public.party_secrets where game_id = p_game and user_id = v_target;
      update public.party_secrets set hand = coalesce(v_their, '{}') where game_id = p_game and user_id = p_uid;
      update public.party_secrets set hand = v_hand where game_id = p_game and user_id = v_target;
      update public.party_games
         set state = jsonb_set(state, '{counts}', coalesce(state -> 'counts', '{}'::jsonb)
                       || jsonb_build_object(v_target::text, coalesce(array_length(v_hand, 1), 0)))
       where id = p_game;
      v_hand := coalesce(v_their, '{}');
    end if;
  end if;
  update public.party_games
     set state = state || jsonb_build_object('top', v_card, 'color', v_color, 'dir', v_dir, 'pending', v_pending, 'pendingKind', v_kind,
                                             'counts', coalesce(state -> 'counts', '{}'::jsonb) || jsonb_build_object(p_uid::text, coalesce(array_length(v_hand, 1), 0)),
                                             'last', jsonb_build_object('userId', p_uid, 'action', 'play', 'card', v_card, 'color', v_color,
                                                                        'target', v_target, 'at', extract(epoch from now()))),
         turn_no = turn_no + 1, updated_at = now()
   where id = p_game;
  -- One card left without calling "Last card!": two cards as a penalty (not after a swap: the hand is someone else's).
  if v_card <> 66 and coalesce(array_length(v_hand, 1), 0) = 1 and not coalesce(p_last, false) then
    perform public._rush_take(p_game, p_uid, 2);
    v_penalty := true;
    update public.party_games set state = jsonb_set(state, '{last,penalty}', 'true'::jsonb) where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'card', jsonb_build_object('userId', p_uid, 'card', v_card, 'color', v_color, 'penalty', v_penalty,
                                                                    'target', v_target,
                                                                    'last', coalesce(array_length(v_hand, 1), 0) = 1 and not v_penalty));
  if coalesce(array_length(v_hand, 1), 0) = 0 then
    -- Play on (owner, 2027-01-01): an empty hand takes the next place; the game goes on until one is left.
    -- Place points: the earlier a player goes out, the more (1st of 4 = 3, 2nd = 2, 3rd = 1, last = 0).
    select count(*) into v_left from public.party_players
     where game_id = p_game and active and user_id <> p_uid and not (v_done ? user_id::text);
    update public.party_players set score = score + v_left where game_id = p_game and user_id = p_uid;
    update public.party_games set state = jsonb_set(state, '{done}', v_done || to_jsonb(p_uid::text)) where id = p_game;
    perform public._party_broadcast(p_game, 'placed', jsonb_build_object('userId', p_uid, 'place', jsonb_array_length(v_done) + 1));
    if v_left >= 2 then
      perform public._rush_next(p_game, v_skip);
      return;
    end if;
    -- one player left: the game is over; the first to go out wins it
    v_first := coalesce((v_done ->> 0)::uuid, p_uid);
    perform public._board_finish(p_game, v_first);
    return;
  end if;
  perform public._rush_next(p_game, v_skip);
end;
$function$;

CREATE OR REPLACE FUNCTION public._rush_next(p_game uuid, p_skip int default 0)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_order text[];
  v_n int;
  v_i int;
  v_dir int;
  v_next text;
  v_left int;
  v_k int := 0;
  v_done jsonb;
begin
  select * into g from public.party_games where id = p_game;
  v_done := coalesce(g.state -> 'done', '[]'::jsonb);
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_dir := coalesce((g.state ->> 'dir')::int, 1);
  v_i := coalesce(array_position(v_order, g.state ->> 'turn'), 1);
  v_left := p_skip + 1;
  while v_left > 0 and v_k < v_n * 3 loop
    v_k := v_k + 1;
    v_i := ((v_i - 1 + v_dir) % v_n + v_n) % v_n + 1;
    if not (v_done ? v_order[v_i])
       and exists (select 1 from public.party_players where game_id = p_game and user_id = v_order[v_i]::uuid and active) then
      v_left := v_left - 1;
    end if;
  end loop;
  v_next := v_order[v_i];
  update public.party_games
     set phase = 'play',
         state = (state - 'drawnIdx') || jsonb_build_object('turn', v_next),
         deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
end;
$$;
revoke execute on function public._rush_next(uuid, int) from public, anon, authenticated;

-- Players still playing = active and not already out with an empty hand (Colour Rush); under 2 = game over.
create or replace function public._board_check_end(p_game uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_active uuid[];
  v_done jsonb;
begin
  select * into g from public.party_games where id = p_game;
  if g.status <> 'playing' then
    return true;
  end if;
  v_done := coalesce(g.state -> 'done', '[]'::jsonb);
  select coalesce(array_agg(user_id order by seat), '{}') into v_active
    from public.party_players where game_id = p_game and active and not (v_done ? user_id::text);
  if coalesce(array_length(v_active, 1), 0) < 2 then
    if jsonb_array_length(v_done) > 0 then
      perform public._board_finish_many(p_game, array[(v_done ->> 0)::uuid]);
    else
      perform public._board_finish_many(p_game, v_active);
    end if;
    return true;
  end if;
  return false;
end;
$$;
revoke execute on function public._board_check_end(uuid) from public, anon, authenticated;

/** The finishing order of a party game (same order as its history standings). */
create or replace function public._party_ranked(p_game uuid)
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.user_id order by p.active desc,
           coalesce((g.state -> 'wins' ->> p.user_id::text)::int, 0) desc, (p.out_at is null) desc, p.score desc,
           p.out_at desc nulls first, p.seat), '{}')
    from public.party_players p join public.party_games g on g.id = p.game_id
   where p.game_id = p_game;
$$;
revoke execute on function public._party_ranked(uuid) from public, anon, authenticated;

/** Pay the pot: one winner with 3+ players = split by place; a shared win = equal split. ₹ amount games move no coins. */
create or replace function public._party_payout(p_game uuid, p_winners uuid[])
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_pot int;
  v_coins boolean;
  v_n int := coalesce(array_length(p_winners, 1), 0);
  v_players int;
  v_rank uuid[];
  v_pct int[];
  v_split jsonb := '{}'::jsonb;
  v_amt int;
  v_given int := 0;
  v_each int;
  i int;
begin
  select * into g from public.party_games where id = p_game;
  select coalesce(sum(paid), 0), count(*) into v_pot, v_players from public.party_players where game_id = p_game;
  v_coins := v_pot > 0;
  if not v_coins and g.options ->> 'stake' = 'amount' then
    v_pot := coalesce((g.options ->> 'amount')::int, 0) * v_players;
  end if;
  if v_pot > 0 and v_n > 0 then
    if v_n = 1 and v_players >= 3 then
      v_pct := case when v_players = 3 then array[65, 35] else array[50, 30, 20] end;
      v_rank := array[p_winners[1]] || array(select u from unnest(public._party_ranked(p_game)) u where u <> p_winners[1]);
      for i in 1..array_length(v_pct, 1) loop
        exit when i > coalesce(array_length(v_rank, 1), 0);
        v_amt := case when i = array_length(v_pct, 1) or i = coalesce(array_length(v_rank, 1), 0) then v_pot - v_given else (v_pot * v_pct[i]) / 100 end;
        v_given := v_given + v_amt;
        v_split := v_split || jsonb_build_object(v_rank[i]::text, v_amt);
      end loop;
    else
      v_each := v_pot / v_n;
      for i in 1..v_n loop
        v_split := v_split || jsonb_build_object(p_winners[i]::text, v_each + case when i = 1 then v_pot - v_each * v_n else 0 end);
      end loop;
    end if;
    if v_coins then
      for i in 1..coalesce(array_length(v_rank, 1), v_n) loop
        declare
          v_u uuid := coalesce(v_rank[i], p_winners[i]);
          v_a int := coalesce((v_split ->> v_u::text)::int, 0);
        begin
          if v_a > 0 then
            update public.profiles set coins = coins + v_a where id = v_u;
            insert into public.coin_ledger (user_id, delta, reason, note) values (v_u, v_a, 'prize', 'party:' || g.code);
          end if;
        end;
      end loop;
    end if;
    update public.party_games
       set state = state || jsonb_build_object('payout', jsonb_build_object('pot', v_pot, 'each', coalesce((v_split ->> p_winners[1]::text)::int, 0), 'split', v_split, 'coins', v_coins))
     where id = p_game;
  end if;
  update public.party_players set paid = 0 where game_id = p_game;
end;
$$;
revoke execute on function public._party_payout(uuid, uuid[]) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._party_save_history()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
         order by p.active desc, coalesce((new.state -> 'wins' ->> p.user_id::text)::int, 0) desc, (p.out_at is null) desc, p.score desc, p.out_at desc nulls first, p.seat), '[]'::jsonb),
         count(*) filter (where p.active)
    into v_st, v_n
    from public.party_players p join public.profiles pr on pr.id = p.user_id
   where p.game_id = new.id;
  insert into public.party_history (user_id, game_id, kind, code, rounds, standings, winners, stake, entry, amount, earned, title, host_name)
  select p.user_id, new.id, new.kind, new.code, new.rounds, v_st, v_winners, v_stake, new.entry_coins, v_amount,
         case when new.state -> 'payout' -> 'split' is not null and v_stake in ('coins', 'amount')
                then coalesce((new.state -> 'payout' -> 'split' ->> p.user_id::text)::int, 0)
              when not (v_winners ? p.user_id::text) then 0
              when v_stake = 'coins' then v_each
              when v_stake = 'amount' then (v_amount * greatest(v_n, 1)) / greatest(jsonb_array_length(v_winners), 1)
              else 0 end,
         new.title, (select display_name from public.profiles where id = new.host_id)
    from public.party_players p where p.game_id = new.id;
  return null;
end;
$function$
;

-- Home Run plays on too (same rules as Colour Rush): finishers take places in state.done, turns skip them.
create or replace function public._ludo_move(p_game uuid, p_uid uuid, p_token int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_roll int;
  v_tok int[];
  v_side int;
  v_from int;
  v_to int;
  v_sq int;
  v_stars boolean;
  v_other text;
  v_op int[];
  v_oside int;
  v_captured jsonb := '[]'::jsonb;
  j int;
  v_sixes int;
  v_done jsonb;
  v_left int;
begin
  select * into g from public.party_games where id = p_game;
  v_roll := (g.state ->> 'roll')::int;
  if p_token is null or p_token not between 0 and 3 or v_roll is null then
    raise exception 'INVALID_MOVE' using errcode = 'P0001';
  end if;
  if not exists (select 1 from jsonb_array_elements(public._ludo_options(g.state, p_uid, v_roll)) o where (o ->> 'token')::int = p_token) then
    raise exception 'INVALID_MOVE' using errcode = 'P0001';
  end if;
  v_tok := public._jints(g.state -> 'tokens' -> p_uid::text);
  v_side := (g.state -> 'sides' ->> p_uid::text)::int;
  v_stars := coalesce((g.state ->> 'stars')::boolean, true);
  v_from := v_tok[p_token + 1];
  v_to := case when v_from = -1 then 0 else v_from + v_roll end;
  v_tok[p_token + 1] := v_to;
  v_sq := public._ludo_square(v_side, v_to);
  -- Landing on another player's token (not on a safe square) sends it back to its yard.
  if v_sq is not null and not public._ludo_safe(v_sq, v_stars) then
    for v_other in select jsonb_object_keys(g.state -> 'tokens') loop
      continue when v_other = p_uid::text;
      v_oside := (g.state -> 'sides' ->> v_other)::int;
      v_op := public._jints(g.state -> 'tokens' -> v_other);
      for j in 1..4 loop
        if public._ludo_square(v_oside, v_op[j]) = v_sq then
          v_captured := v_captured || jsonb_build_object('userId', v_other, 'token', j - 1, 'from', v_op[j]);
          v_op[j] := -1;
        end if;
      end loop;
      g.state := jsonb_set(g.state, array['tokens', v_other], to_jsonb(v_op));
      update public.party_players set score = (select coalesce(sum(greatest(x, 0)), 0) from unnest(v_op) x)
       where game_id = p_game and user_id = v_other::uuid;
    end loop;
  end if;
  v_sixes := coalesce((g.state ->> 'sixes')::int, 0);
  g.state := jsonb_set(g.state, array['tokens', p_uid::text], to_jsonb(v_tok))
             || jsonb_build_object('last', jsonb_build_object('userId', p_uid, 'token', p_token, 'from', v_from, 'to', v_to,
                                                              'roll', v_roll, 'captured', v_captured, 'at', extract(epoch from now())));
  update public.party_games set state = g.state, updated_at = now() where id = p_game;
  update public.party_players set score = (select coalesce(sum(greatest(x, 0)), 0) from unnest(v_tok) x)
   where game_id = p_game and user_id = p_uid;
  perform public._party_broadcast(p_game, 'move', jsonb_build_object('userId', p_uid, 'token', p_token, 'from', v_from, 'to', v_to, 'captured', v_captured));
  if (select bool_and(x = 56) from unnest(v_tok) x) then
    -- Play on (owner, 2027-01-01): all four home = the next place; the rest play on until one is left.
    v_done := coalesce(g.state -> 'done', '[]'::jsonb);
    select count(*) into v_left from public.party_players
     where game_id = p_game and active and user_id <> p_uid and not (v_done ? user_id::text);
    update public.party_players set score = 1000 + 100 * v_left where game_id = p_game and user_id = p_uid;
    update public.party_games set state = jsonb_set(state, '{done}', v_done || to_jsonb(p_uid::text)) where id = p_game;
    perform public._party_broadcast(p_game, 'placed', jsonb_build_object('userId', p_uid, 'place', jsonb_array_length(v_done) + 1));
    if v_left >= 2 then
      perform public._board_next(p_game, false);
    else
      perform public._board_finish(p_game, coalesce((v_done ->> 0)::uuid, p_uid));
    end if;
    return;
  end if;
  -- Another roll after a six, a capture or a token reaching home.
  perform public._board_next(p_game, (v_roll = 6 and v_sixes < 3) or jsonb_array_length(v_captured) > 0 or v_to = 56);
end;
$$;
revoke execute on function public._ludo_move(uuid, uuid, int) from public, anon, authenticated;

create or replace function public._board_next(p_game uuid, p_same boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_order text[];
  v_n int;
  v_i int;
  v_k int;
  v_next text;
  v_done jsonb;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind = 'rush' then
    perform public._rush_next(p_game, 0);
    return;
  end if;
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_done := coalesce(g.state -> 'done', '[]'::jsonb);
  v_next := g.state ->> 'turn';
  if not p_same or not (not (v_done ? v_next) and exists (select 1 from public.party_players where game_id = p_game and user_id = v_next::uuid and active)) then
    v_i := array_position(v_order, g.state ->> 'turn');
    for v_k in 1..v_n loop
      v_next := v_order[((coalesce(v_i, 0) - 1 + v_k) % v_n) + 1];
      exit when (not (v_done ? v_next) and exists (select 1 from public.party_players where game_id = p_game and user_id = v_next::uuid and active));
    end loop;
  end if;
  update public.party_games
     set phase = 'roll',
         state = state || jsonb_build_object('turn', v_next, 'roll', null,
                                             'sixes', case when p_same and v_next = g.state ->> 'turn' then coalesce((state ->> 'sixes')::int, 0) else 0 end),
         deadline = now() + interval '20 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
end;
$$;
revoke execute on function public._board_next(uuid, boolean) from public, anon, authenticated;
