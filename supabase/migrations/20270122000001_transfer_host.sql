-- Housie: the host hands the room to another player (owner, 2026-12-09). Mid-series the host
-- could only end the whole room; now they make someone else host from the Players tab and can
-- then leave like any player. A chat line "X is the host now" tells everyone.

do $$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.chat_messages'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%kind%'
  loop
    execute format('alter table public.chat_messages drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.chat_messages add constraint chat_messages_kind_check
  check (kind in ('user', 'join', 'leave', 'removed', 'tickets', 'host'));

create or replace function public.transfer_host(p_room uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  r public.rooms;
  m public.chat_messages;
  pr public.profiles;
begin
  select * into r from public.rooms where id = p_room for update;
  if not found or r.host_id is distinct from v_uid then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  if r.status = 'ended' then
    raise exception 'ROOM_ENDED' using errcode = 'P0001';
  end if;
  if p_user = v_uid then
    return;
  end if;
  if not exists (select 1 from public.room_members where room_id = p_room and user_id = p_user) then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  update public.rooms set host_id = p_user where id = p_room;

  select * into pr from public.profiles where id = p_user;
  insert into public.chat_messages (room_id, user_id, body, kind) values (p_room, p_user, 'host', 'host') returning * into m;
  perform public._broadcast(p_room, 'chat', jsonb_build_object(
    'id', m.id, 'userId', p_user, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
    'body', m.body, 'kind', 'host', 'at', m.created_at));
  perform public._broadcast(p_room, 'host', jsonb_build_object('hostId', p_user, 'name', pr.display_name));
end;
$$;
revoke execute on function public.transfer_host(uuid, uuid) from public, anon;
grant execute on function public.transfer_host(uuid, uuid) to authenticated;
