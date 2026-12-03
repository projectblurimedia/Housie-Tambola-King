-- Business: a player who leaves when it is not their turn is out at once, and when only one player
-- is left the game ends there and then (it used to wait for the next turn).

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
