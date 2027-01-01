-- Rooms nobody plays close by themselves (owner, 2027-01-01): a lobby where no game has started and
-- nothing happened (no one joined, no tickets taken) for 1 hour is ended, and every player except the
-- host leaves it. If the host opens it later and starts again, the players have to join again
-- (they would not know the room had come back). Checked every 5 minutes (was: 3 hours, hourly).

-- The member lines in room chat are not written for this clean-up (it is not "removed by the host").
create or replace function public._chat_member_line()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_room uuid := coalesce(new.room_id, old.room_id);
  v_user uuid := coalesce(new.user_id, old.user_id);
  v_actor uuid := auth.uid();
  v_kind text := case
    when tg_op = 'INSERT' then 'join'
    when v_actor is not null and v_actor <> coalesce(new.user_id, old.user_id) then 'removed'
    else 'leave' end;
  m public.chat_messages;
  pr public.profiles;
begin
  if coalesce(current_setting('app.idle_close', true), '') = 'on' then
    return null;
  end if;
  -- Skip when the room or the player is being deleted (cascades), and the host creating the room.
  if not exists (select 1 from public.rooms where id = v_room) then
    return null;
  end if;
  select * into pr from public.profiles where id = v_user;
  if not found then
    return null;
  end if;
  if tg_op = 'INSERT' and exists (select 1 from public.rooms where id = v_room and host_id = v_user and member_count <= 1) then
    return null;
  end if;
  insert into public.chat_messages (room_id, user_id, body, kind) values (v_room, v_user, v_kind, v_kind) returning * into m;
  perform public._broadcast(v_room, 'chat', jsonb_build_object(
    'id', m.id, 'userId', v_user, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
    'body', m.body, 'kind', v_kind, 'at', m.created_at));
  return null;
end;
$$;

create or replace function public.cleanup_stale_rooms()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_host uuid;
begin
  -- A lobby with no game started and no activity (a join, a ticket taken) for 1 hour.
  for v_id, v_host in
    select r.id, r.host_id
      from public.rooms r
      join public.games g on g.id = r.current_game_id
     where r.status = 'open' and g.status = 'lobby'
       and greatest(
             g.created_at,
             coalesce((select max(m.joined_at) from public.room_members m where m.room_id = r.id), g.created_at),
             coalesce((select max(t.created_at) from public.tickets t where t.game_id = g.id), g.created_at)
           ) < now() - interval '1 hour'
  loop
    perform public._end_room(v_id, 'idle');
    perform set_config('app.idle_close', 'on', true);
    delete from public.room_members where room_id = v_id and user_id is distinct from v_host;
    perform set_config('app.idle_close', 'off', true);
    update public.rooms
       set member_count = (select count(*) from public.room_members where room_id = v_id)
     where id = v_id;
  end loop;
  -- A running game whose clock stopped for 10 minutes (should never happen).
  for v_id in
    select room_id from public.games where status = 'running' and next_call_at < now() - interval '10 minutes'
  loop
    perform public._end_room(v_id, 'stalled');
  end loop;
end;
$$;

do $$
begin
  perform cron.unschedule('housie-cleanup-stale');
exception when others then null;
end $$;
select cron.schedule('housie-cleanup-stale', '*/5 * * * *', $$select public.cleanup_stale_rooms()$$);
