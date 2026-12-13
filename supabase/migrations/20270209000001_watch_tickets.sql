-- Watching a Housie game (owner, 2026-12-13): a member who has no tickets in the running game (let in
-- mid-game, or sitting this one out) can tap a player and follow that player's tickets live.
-- Only watchers: players never see each other's tickets during a game.

create or replace function public.get_player_tickets(p_room uuid, p_user uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  r public.rooms;
begin
  select * into r from public.rooms where id = p_room;
  if not found or not exists (select 1 from public.room_members where room_id = p_room and user_id = v_uid) then
    raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
  end if;
  if r.current_game_id is null then
    return '[]'::jsonb;
  end if;
  if exists (select 1 from public.tickets where game_id = r.current_game_id and user_id = v_uid) then
    raise exception 'ONLY_WATCHERS' using errcode = 'P0001';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', t.id, 'serial', t.serial, 'cells', to_jsonb(t.cells)) order by t.serial)
      from public.tickets t
     where t.game_id = r.current_game_id and t.user_id = p_user), '[]'::jsonb);
end;
$$;
revoke execute on function public.get_player_tickets(uuid, uuid) from public, anon;
grant execute on function public.get_player_tickets(uuid, uuid) to authenticated;
