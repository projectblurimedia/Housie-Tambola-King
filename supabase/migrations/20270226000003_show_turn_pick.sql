-- Owner, 2026-12-23: Show — cards are picked one player at a time in turn order (not all at once).
-- state.picker = whose turn it is to pick (12 s each; time up = a random card for them). When everyone
-- still passing has picked, the cards pass as before and the next pass starts one seat further.

-- Whose turn it is to pick: the first player still passing (seat order, starting one seat further
-- each pass) who has not picked yet. Nobody left = everyone picked → pass the cards.
create or replace function public._show_advance(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.party_games;
  v_shows jsonb;
  v_users uuid[];
  v_n int;
  v_off int;
  v_pick uuid;
  i int;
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
  v_off := (greatest(g.turn_no, 1) - 1) % v_n;
  for i in 0 .. v_n - 1 loop
    select s.user_id into v_pick from public.party_secrets s
     where s.game_id = p_game and s.user_id = v_users[((v_off + i) % v_n) + 1] and s.pick is null;
    exit when v_pick is not null;
  end loop;
  if v_pick is null then
    perform public._show_rotate(p_game);
    return;
  end if;
  update public.party_games
     set state = state || jsonb_build_object('picker', v_pick::text), deadline = now() + interval '12 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'picker', jsonb_build_object('userId', v_pick));
end;
$$;
revoke execute on function public._show_advance(uuid) from public, anon, authenticated;

create or replace function public._show_rotate(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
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
    select s.hand, coalesce(s.pick, floor(random() * array_length(s.hand, 1))::int) into v_hand, v_prev
      from public.party_secrets s where s.game_id = p_game and s.user_id = v_users[i];
    v_picks := v_picks || v_prev;
    v_give := v_give || v_hand[v_prev + 1];
  end loop;
  for i in 1..v_n loop
    v_prev := case when i = 1 then v_n else i - 1 end;
    update public.party_secrets s
       set hand[v_picks[i] + 1] = v_give[v_prev], pick = null
     where s.game_id = p_game and s.user_id = v_users[i];
  end loop;
  update public.party_games
     set turn_no = turn_no + 1, state = state - 'picker', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('turn', (select turn_no from public.party_games where id = p_game)));
  perform public._show_advance(p_game);
end;
$$;
revoke execute on function public._show_rotate(uuid) from public, anon, authenticated;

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
  -- Next picker in turn (or pass the cards when everyone still passing has picked).
  perform public._show_advance(p_game);
end;
$$;
revoke execute on function public._show_out(uuid, uuid) from public, anon, authenticated;

create or replace function public.show_pick(p_game uuid, p_index integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_shows jsonb;
  v_size int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  v_shows := coalesce(g.state -> 'shows', '[]'::jsonb);
  if v_shows ? v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'picker' is null then
    perform public._show_advance(p_game);
    select * into g from public.party_games where id = p_game;
  end if;
  if g.state ->> 'picker' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  select coalesce(array_length(hand, 1), 4) into v_size from public.party_secrets where game_id = p_game and user_id = v_uid;
  if p_index is null or p_index not between 0 and v_size - 1 then
    raise exception 'INVALID_CARD' using errcode = 'P0001';
  end if;
  update public.party_secrets set pick = p_index where game_id = p_game and user_id = v_uid;
  if not found then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  perform public._party_broadcast(p_game, 'picked', jsonb_build_object('userId', v_uid));
  perform public._show_advance(p_game);
end;
$$;
grant execute on function public.show_pick(uuid, integer) to authenticated;

create or replace function public._party_tick(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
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
      -- The picker's time ran out: a random card is passed for them, then the next one picks.
      if g.state ->> 'picker' is null then
        perform public._show_advance(p_game);
        select * into g from public.party_games where id = p_game;
      end if;
      if g.status = 'playing' and g.phase = 'pass' and g.state ->> 'picker' is not null then
        update public.party_secrets s
           set pick = floor(random() * coalesce(array_length(s.hand, 1), 4))::int
         where s.game_id = p_game and s.user_id = (g.state ->> 'picker')::uuid and s.pick is null;
        perform public._party_broadcast(p_game, 'picked', jsonb_build_object('userId', g.state ->> 'picker'));
        perform public._show_advance(p_game);
      end if;
    end if;
  elsif g.phase = 'show' then
    perform public._show_finish(p_game);
  elsif g.phase = 'reveal' then
    perform public._party_after_reveal(p_game);
  end if;
end;
$$;
revoke execute on function public._party_tick(uuid) from public, anon, authenticated;
