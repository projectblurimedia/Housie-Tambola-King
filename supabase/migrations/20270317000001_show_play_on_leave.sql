-- Show (owner, 2026-12-29): a player leaving no longer ends the game for everyone. Show keeps playing with
-- 2 or more players, and when someone leaves in the middle of a round the cards are dealt again to the players
-- still passing (their cards no longer made full sets), so the round goes on until the last one is left.

-- Show needs 3 players to start, but plays on with 2.
create or replace function public._party_check_players(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_top uuid[];
  v_min int;
begin
  select * into g from public.party_games where id = p_game;
  v_min := case when g.kind = 'show' then 2 else public._party_min(g.kind) end;
  if g.status <> 'playing' then
    return;
  end if;
  if public._party_board(g.kind) then
    perform public._board_check_end(p_game);
  elsif (select count(*) from public.party_players where game_id = p_game and active)
        < v_min then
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
revoke execute on function public._party_check_players(uuid) from public, anon, authenticated;

-- Deal the round again to the players still passing: the card kinds they hold (one kind per player), shuffled,
-- nobody starting with a full set. Places already won (state.shows) stay.
create or replace function public._show_redeal(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_shows jsonb;
  v_users uuid[];
  v_n int;
  v_k int;
  v_kinds smallint[];
  v_deck smallint[];
  v_ok boolean;
  v_try int := 0;
  i int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    return;
  end if;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  select array_agg(p.user_id order by p.seat) into v_users
    from public.party_players p where p.game_id = p_game and p.active and not (v_shows ? p.user_id::text);
  v_n := coalesce(array_length(v_users, 1), 0);
  if v_n < 2 then
    perform public._show_finish(p_game);
    return;
  end if;
  v_k := coalesce((g.state ->> 'cards')::int, 4);
  -- the kinds still in play (most held first), then unused ones if short
  select array_agg(c order by cnt desc, random()) into v_kinds from (
    select c, count(*) cnt from public.party_secrets s, unnest(s.hand) c
     where s.game_id = p_game and s.user_id = any(v_users) group by c) x;
  v_kinds := coalesce(v_kinds[1:v_n], '{}');
  i := 0;
  while coalesce(array_length(v_kinds, 1), 0) < v_n loop
    if not (i::smallint = any(v_kinds)) then
      v_kinds := v_kinds || i::smallint;
    end if;
    i := i + 1;
  end loop;
  loop
    v_try := v_try + 1;
    select array_agg(v_kinds[(gs % v_n) + 1] order by random()) into v_deck from generate_series(0, v_n * v_k - 1) gs;
    v_ok := true;
    for i in 0..v_n - 1 loop
      if public._show_same(v_deck[i * v_k + 1 : i * v_k + v_k]) then
        v_ok := false;
      end if;
    end loop;
    exit when v_ok or v_try > 30;
  end loop;
  for i in 0..v_n - 1 loop
    update public.party_secrets set hand = v_deck[i * v_k + 1 : i * v_k + v_k], pick = null
     where game_id = p_game and user_id = v_users[i + 1];
  end loop;
  update public.party_games
     set turn_no = 1, state = state - 'picker', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'redeal', '{}'::jsonb);
  perform public._show_advance(p_game);
end;
$$;
revoke execute on function public._show_redeal(uuid) from public, anon, authenticated;

-- A player still passing leaves: the round is dealt again to the rest.
create or replace function public._party_drop(p_game uuid, p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    elsif not (v_shows ? p_user::text) then
      -- they were still passing: their cards are gone, so the round is dealt again to the rest
      perform public._show_redeal(p_game);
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
$function$;
revoke execute on function public._party_drop(uuid, uuid) from public, anon, authenticated;
