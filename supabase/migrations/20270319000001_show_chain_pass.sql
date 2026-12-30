-- Show (owner 2026-12-30): one card at a time round the table. The picker passes one card straight to the
-- next player (who then holds one extra and passes next), the first picker moves one seat every round,
-- 30 seconds a pass (a random card when the time runs out). state.lastPass = {from, to, turn} for the app.

create or replace function public._show_advance(p_game uuid)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  g public.party_games;
  v_shows jsonb;
  v_users uuid[];
  v_n int;
  v_pick uuid;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    return;
  end if;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  select array_agg(p.user_id order by p.seat) into v_users
    from public.party_players p where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
  v_n := coalesce(array_length(v_users, 1), 0);
  if v_n < 2 then
    return;
  end if;
  -- keep the picker while they are still passing
  if g.state ->> 'picker' is not null and (g.state ->> 'picker')::uuid = any(v_users) then
    return;
  end if;
  v_pick := v_users[((greatest(g.round_no, 1) - 1) % v_n) + 1];
  update public.party_games
     set state = state || jsonb_build_object('picker', v_pick::text), deadline = now() + interval '30 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'picker', jsonb_build_object('userId', v_pick));
end;
$function$;

create or replace function public._show_give(p_game uuid, p_uid uuid, p_index int)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  g public.party_games;
  v_shows jsonb;
  v_users uuid[];
  v_n int;
  v_at int;
  v_next uuid;
  v_hand smallint[];
  v_card smallint;
  v_i int;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    return;
  end if;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  select array_agg(p.user_id order by p.seat) into v_users
    from public.party_players p where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
  v_n := coalesce(array_length(v_users, 1), 0);
  v_at := array_position(v_users, p_uid);
  if v_n < 2 or v_at is null then
    return;
  end if;
  v_next := v_users[(v_at % v_n) + 1];
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = p_uid;
  if coalesce(array_length(v_hand, 1), 0) = 0 then
    return;
  end if;
  v_i := coalesce(p_index, floor(random() * array_length(v_hand, 1))::int);
  if v_i < 0 or v_i >= array_length(v_hand, 1) then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  v_card := v_hand[v_i + 1];
  update public.party_secrets set hand = v_hand[1:v_i] || v_hand[v_i + 2:], pick = null
   where game_id = p_game and user_id = p_uid;
  update public.party_secrets set hand = hand || v_card, pick = null
   where game_id = p_game and user_id = v_next;
  update public.party_games
     set turn_no = turn_no + 1,
         state = state || jsonb_build_object('picker', v_next::text,
                   'lastPass', jsonb_build_object('from', p_uid::text, 'to', v_next::text, 'turn', turn_no + 1)),
         deadline = now() + interval '30 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('turn', g.turn_no + 1, 'from', p_uid, 'to', v_next));
end;
$function$;
revoke execute on function public._show_give(uuid, uuid, int) from public, anon, authenticated;

create or replace function public.show_pick(p_game uuid, p_index integer)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if coalesce(g.state -> 'shows', '[]'::jsonb) ? v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  perform public._party_member(p_game, v_uid);
  if g.state ->> 'picker' is null then
    perform public._show_advance(p_game);
    select * into g from public.party_games where id = p_game;
  end if;
  if g.state ->> 'picker' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if p_index is null then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  perform public._show_give(p_game, v_uid, p_index);
end;
$function$;

CREATE OR REPLACE FUNCTION public._party_deal(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_users uuid[];
  v_n int;
  v_k int;
  v_deck smallint[];
  v_try int := 0;
  v_ok boolean;
  i int;
  v_sides int[];
  v_tokens jsonb := '{}'::jsonb;
  v_sidemap jsonb := '{}'::jsonb;
  v_order jsonb := '[]'::jsonb;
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
    v_k := case when (g.options ->> 'cards')::int = 5 then 5 else 4 end;
    loop
      v_try := v_try + 1;
      select array_agg(c order by random()) into v_deck
        from (select (gs % v_n)::smallint as c from generate_series(0, v_n * v_k - 1) gs) d;
      v_ok := true;
      for i in 0..v_n - 1 loop
        if public._show_same(v_deck[i * v_k + 1 : i * v_k + v_k]) then
          v_ok := false;
        end if;
      end loop;
      exit when v_ok or v_try > 30;
    end loop;
    for i in 0..v_n - 1 loop
      insert into public.party_secrets (game_id, user_id, hand)
      values (p_game, v_users[i + 1], v_deck[i * v_k + 1 : i * v_k + v_k]);
    end loop;
    update public.party_games
       set status = 'playing', round_no = round_no + 1, phase = 'pass', turn_no = 1,
           state = jsonb_build_object('cards', v_k), deadline = now() + interval '30 seconds', updated_at = now()
     where id = p_game;
    perform public._show_advance(p_game);
  elsif g.kind = 'draw' then
    update public.party_players set score = 0 where game_id = p_game;
    update public.party_games set status = 'playing', round_no = 1, turn_no = 0, state = '{}'::jsonb where id = p_game;
    perform public._draw_turn(p_game, 0);
    return;
  elsif g.kind = 'biz' then
    perform public._biz_start(p_game);
    return;
  elsif g.kind = 'rush' then
    perform public._rush_deal(p_game);
  else
    -- Royal Pachisi: two players sit opposite each other.
    v_sides := case v_n when 2 then array[0, 2] when 3 then array[0, 1, 2] else array[0, 1, 2, 3] end;
    for i in 1..v_n loop
      v_order := v_order || to_jsonb(v_users[i]::text);
      v_tokens := v_tokens || jsonb_build_object(v_users[i]::text, jsonb_build_array(-1, -1, -1, -1));
      v_sidemap := v_sidemap || jsonb_build_object(v_users[i]::text, v_sides[i]);
    end loop;
    update public.party_players set score = 0 where game_id = p_game;
    update public.party_games
       set status = 'playing', round_no = g.round_no + 1, turn_no = 1, phase = 'roll',
           state = jsonb_build_object('order', v_order, 'turn', v_users[1 + (g.round_no % v_n)]::text, 'tokens', v_tokens,
                                      'sides', v_sidemap, 'roll', null, 'sixes', 0, 'misses', '{}'::jsonb,
                                      'stars', coalesce((g.options ->> 'stars')::boolean, true),
                                      'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners'),
           deadline = now() + interval '20 seconds', updated_at = now()
     where id = p_game;
  end if;
  perform public._party_broadcast(p_game, 'round', jsonb_build_object('roundNo', g.round_no + 1));
end;
$function$;

CREATE OR REPLACE FUNCTION public._party_tick(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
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
  if g.kind = 'ludo' then
    perform public._ludo_tick(p_game);
    return;
  end if;
  if g.kind = 'rush' then
    perform public._rush_tick(p_game);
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
  if g.phase = 'pass' then
    v_turn_no := g.turn_no;
    for r in
      select p.user_id from public.party_players p join public.party_secrets s using (game_id, user_id)
       where p.game_id = p_game and p.active
         and not (coalesce(g.state -> 'shows', '[]'::jsonb) ? p.user_id::text)
         and public._show_same(s.hand)
       order by random()
    loop
      select * into g from public.party_games where id = p_game;
      exit when g.phase <> 'pass';
      perform public._show_out(p_game, r.user_id);
    end loop;
    select * into g from public.party_games where id = p_game;
    if g.status = 'playing' and g.phase = 'pass' and g.turn_no = v_turn_no then
      -- The picker's time ran out (owner 2026-12-30): a random card goes on to the next player for them.
      if g.state ->> 'picker' is null then
        perform public._show_advance(p_game);
      else
        perform public._show_give(p_game, (g.state ->> 'picker')::uuid, null);
      end if;
    end if;
  elsif g.phase = 'show' then
    perform public._show_finish(p_game);
  elsif g.phase = 'reveal' then
    perform public._party_after_reveal(p_game);
  end if;
end;
$function$;
