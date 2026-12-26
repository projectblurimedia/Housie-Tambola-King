-- Ticket taking learns the app's level (owner, 2026-12-26: players on old versions kept free Auto
-- strike). The body moves to _set_my_tickets; set_my_tickets(p_game, p_count, p_app) is what new apps
-- call. The old two-argument set_my_tickets still works for now; a later migration makes it ask for
-- an update once the new version has reached the phones.
create or replace function public._set_my_tickets(p_game uuid, p_count integer)
 RETURNS SETOF public.tickets
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_uid uuid := public._require_player();
  g public.games;
  v_max int;
  v_have int;
  v_max_serial int;
  v_used smallint[] := '{}';
  v_cells smallint[];
  i int;
begin
  select * into g from public.games where id = p_game for update;
  if not found then
    raise exception 'GAME_NOT_FOUND' using errcode = 'P0001';
  end if;
  select max_tickets into v_max from public.rooms where id = g.room_id;
  if p_count is null or p_count < 1 or p_count > coalesce(v_max, 3) then
    raise exception 'INVALID_TICKET_COUNT' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.room_members where room_id = g.room_id and user_id = v_uid) then
    raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
  end if;
  if g.status <> 'lobby' then
    raise exception 'GAME_ALREADY_STARTED' using errcode = 'P0001';
  end if;
  if g.phase <> 'tickets' then
    raise exception 'TICKETS_NOT_OPEN' using errcode = 'P0001';
  end if;
  select count(*) into v_have from public.tickets where game_id = p_game and user_id = v_uid;
  if v_have > 0 then
    raise exception 'TICKETS_ALREADY_CHOSEN' using errcode = 'P0001';
  end if;

  select coalesce(max(serial), 0) into v_max_serial from public.tickets where game_id = p_game;
  for i in 1..p_count loop
    v_cells := public._pick_ticket(v_used);
    v_used := v_used || array(select n from unnest(v_cells) n where n > 0);
    insert into public.tickets (game_id, user_id, serial, cells)
    values (p_game, v_uid, v_max_serial + i, v_cells);
  end loop;
  perform public._recount_game(p_game);
  return query select * from public.tickets where game_id = p_game and user_id = v_uid order by serial;
end;
$$;
revoke execute on function public._set_my_tickets(uuid, integer) from public, anon, authenticated;

create or replace function public.set_my_tickets(p_game uuid, p_count integer)
returns setof public.tickets
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query select * from public._set_my_tickets(p_game, p_count);
end;
$$;

create or replace function public.set_my_tickets(p_game uuid, p_count integer, p_app integer)
returns setof public.tickets
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query select * from public._set_my_tickets(p_game, p_count);
end;
$$;
revoke execute on function public.set_my_tickets(uuid, integer, integer) from public, anon;
grant execute on function public.set_my_tickets(uuid, integer, integer) to authenticated;
