-- Show with 5 cards (owner, 2027-01-02): a SHOW needs the whole set (five of a kind), not four. Between passes a
-- player holds one card less, and four alike were taken as a SHOW (the button lit up, the server accepted it).
create or replace function public._show_same(p_hand smallint[], p_need int)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(array_length(p_hand, 1), 0) >= greatest(4, coalesce(p_need, 4)) and (select count(distinct x) = 1 from unnest(p_hand) x)
$$;
revoke execute on function public._show_same(smallint[], int) from public, anon, authenticated;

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
         and public._show_same(s.hand, (g.state ->> 'cards')::int)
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

CREATE OR REPLACE FUNCTION public.show_call(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_hand smallint[];
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'show' or g.status <> 'playing' or g.phase <> 'pass' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  perform public._party_member(p_game, v_uid);
  if coalesce(g.state -> 'shows', '[]'::jsonb) ? v_uid::text then
    return;
  end if;
  select hand into v_hand from public.party_secrets where game_id = p_game and user_id = v_uid;
  if not public._show_same(v_hand, (g.state ->> 'cards')::int) then
    raise exception 'NOT_A_SHOW' using errcode = 'P0001';
  end if;
  perform public._show_out(p_game, v_uid);
end;
$function$;

