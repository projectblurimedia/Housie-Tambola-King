-- Draw & Guess: every player draws on their own board (owner, 2026-12-23). Each phone sends the
-- player's chosen Draw & Guess paper when the game opens; it is kept in options.looks (user id ->
-- look number) and everyone sees the drawer's paper. Players who never send one draw on the plain paper.
create or replace function public.draw_set_look(p_game uuid, p_look integer)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_look int := greatest(0, coalesce(p_look, 0));
begin
  select * into g from public.party_games where id = p_game for update;
  if g.id is null or g.kind <> 'draw' or g.status not in ('lobby', 'playing') then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  perform public._party_member(p_game, v_uid);
  if v_look > 32 or not public._board_ok(v_uid, 'draw', v_look) then
    v_look := 0;
  end if;
  if (g.options -> 'looks' ->> v_uid::text) = v_look::text then
    return;
  end if;
  update public.party_games
     set options = options || jsonb_build_object('looks', coalesce(options -> 'looks', '{}'::jsonb) || jsonb_build_object(v_uid::text, v_look)),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'players', '{}'::jsonb);
end;
$$;

revoke execute on function public.draw_set_look(uuid, integer) from public, anon;
grant execute on function public.draw_set_look(uuid, integer) to authenticated;
