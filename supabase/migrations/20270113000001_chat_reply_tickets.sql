-- Chat replies + ticket pictures (owner, 2026-12-06).
--  • Swipe a message (left or right) to reply: chat_messages / party_chat get reply_to; every message
--    carries the replied message ("replyTo": id, name, body, kind, deleted) so the bubble shows a quote.
--  • Housie camera: share_tickets sends a picture of my tickets in this game to the room chat (kind
--    'tickets', data = the tickets from the server's own rows + the numbers I have struck). The phones
--    draw them as ticket pictures. They are removed when the room ends (they are only useful while it runs).

alter table public.chat_messages add column if not exists reply_to bigint references public.chat_messages (id) on delete set null;
alter table public.chat_messages add column if not exists data jsonb;
create index if not exists chat_messages_reply_idx on public.chat_messages (reply_to) where reply_to is not null;
alter table public.chat_messages drop constraint if exists chat_messages_kind_check;
alter table public.chat_messages add constraint chat_messages_kind_check check (kind in ('user', 'join', 'leave', 'removed', 'tickets'));

alter table public.party_chat add column if not exists reply_to bigint references public.party_chat (id) on delete set null;
create index if not exists party_chat_reply_idx on public.party_chat (reply_to) where reply_to is not null;

-- The replied message as the bubble shows it (null when there is none / it is gone).
create or replace function public._chat_reply_json(p_id bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', c.id, 'userId', c.user_id, 'name', pr.display_name,
                            'body', case when c.deleted_at is null then left(c.body, 120) end,
                            'kind', c.kind, 'deleted', c.deleted_at is not null)
    from public.chat_messages c join public.profiles pr on pr.id = c.user_id
   where c.id = p_id;
$$;
revoke execute on function public._chat_reply_json(bigint) from public, anon, authenticated;

create or replace function public._party_chat_reply_json(p_id bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', c.id, 'userId', c.user_id, 'name', pr.display_name, 'body', left(c.body, 120), 'kind', 'user', 'deleted', false)
    from public.party_chat c join public.profiles pr on pr.id = c.user_id
   where c.id = p_id;
$$;
revoke execute on function public._party_chat_reply_json(bigint) from public, anon, authenticated;

-- ─── Housie room chat ─────────────────────────────────────────────────────────
create or replace function public.get_chat(p_room uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_since timestamptz;
begin
  select joined_at into v_since from public.room_members where room_id = p_room and user_id = v_uid;
  if v_since is null then
    if not public.is_admin() then
      raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
    end if;
    v_since := '-infinity';
  end if;
  return coalesce((
    select jsonb_agg(x.msg order by x.id)
      from (
        select c.id, jsonb_build_object('id', c.id, 'userId', c.user_id, 'name', pr.display_name,
                                        'avatarKey', pr.avatar_key,
                                        'body', case when c.deleted_at is null then c.body end,
                                        'deleted', c.deleted_at is not null,
                                        'kind', c.kind, 'at', c.created_at,
                                        'data', case when c.deleted_at is null then c.data end,
                                        'replyTo', case when c.reply_to is not null then public._chat_reply_json(c.reply_to) end) as msg
          from public.chat_messages c join public.profiles pr on pr.id = c.user_id
         where c.room_id = p_room and c.created_at >= v_since
         order by c.id desc
         limit 80
      ) x), '[]'::jsonb);
end;
$$;

drop function if exists public.send_chat(uuid, text);
create function public.send_chat(p_room uuid, p_body text, p_reply bigint default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_body text := btrim(coalesce(p_body, ''));
  r public.rooms;
  pr public.profiles;
  m public.chat_messages;
  v_reply bigint;
  v_msg jsonb;
begin
  select * into r from public.rooms where id = p_room;
  if not found then
    raise exception 'ROOM_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.room_members where room_id = p_room and user_id = v_uid) then
    raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
  end if;
  if not r.chat_enabled then
    raise exception 'CHAT_OFF' using errcode = 'P0001';
  end if;
  if char_length(v_body) not between 1 and 200 then
    raise exception 'INVALID_MESSAGE' using errcode = 'P0001';
  end if;
  if (select count(*) from public.chat_messages
       where user_id = v_uid and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'CHAT_TOO_FAST' using errcode = 'P0001';
  end if;
  -- Only a message of this room can be replied to (anything else is ignored).
  select id into v_reply from public.chat_messages where id = p_reply and room_id = p_room;

  insert into public.chat_messages (room_id, user_id, body, reply_to) values (p_room, v_uid, v_body, v_reply) returning * into m;
  select * into pr from public.profiles where id = v_uid;
  v_msg := jsonb_build_object('id', m.id, 'userId', v_uid, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
                              'body', m.body, 'at', m.created_at, 'kind', 'user',
                              'replyTo', case when v_reply is not null then public._chat_reply_json(v_reply) end);
  perform public._broadcast(p_room, 'chat', v_msg);
  return v_msg;
end;
$$;
revoke execute on function public.send_chat(uuid, text, bigint) from public, anon;
grant execute on function public.send_chat(uuid, text, bigint) to authenticated;

-- Camera: a picture of my tickets in this game, sent to the room chat. p_marks = { ticketId: [numbers struck] }
-- (only numbers on that ticket are kept; the numbers themselves come from the server's tickets).
create or replace function public.share_tickets(p_game uuid, p_marks jsonb default '{}'::jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.games;
  r public.rooms;
  pr public.profiles;
  m public.chat_messages;
  v_tickets jsonb;
  v_msg jsonb;
begin
  select * into g from public.games where id = p_game;
  if not found then
    raise exception 'GAME_NOT_FOUND' using errcode = 'P0001';
  end if;
  select * into r from public.rooms where id = g.room_id;
  if not exists (select 1 from public.room_members where room_id = r.id and user_id = v_uid) then
    raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
  end if;
  if not r.chat_enabled then
    raise exception 'CHAT_OFF' using errcode = 'P0001';
  end if;
  if (select count(*) from public.chat_messages
       where user_id = v_uid and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'CHAT_TOO_FAST' using errcode = 'P0001';
  end if;
  select jsonb_agg(jsonb_build_object(
           'serial', t.serial,
           'cells', to_jsonb(t.cells),
           'marks', coalesce((
             select jsonb_agg(distinct (x.v)::int)
               from jsonb_array_elements_text(case when jsonb_typeof(p_marks -> t.id::text) = 'array' then p_marks -> t.id::text else '[]'::jsonb end) x(v)
              where x.v ~ '^[0-9]{1,2}$' and (x.v)::smallint = any (t.cells) and (x.v)::int > 0), '[]'::jsonb))
         order by t.serial)
    into v_tickets
    from public.tickets t
   where t.game_id = p_game and t.user_id = v_uid;
  if v_tickets is null then
    raise exception 'NO_TICKETS' using errcode = 'P0001';
  end if;

  insert into public.chat_messages (room_id, user_id, body, kind, data)
  values (r.id, v_uid, '🎫', 'tickets', jsonb_build_object('gameNo', g.game_no, 'tickets', v_tickets))
  returning * into m;
  select * into pr from public.profiles where id = v_uid;
  v_msg := jsonb_build_object('id', m.id, 'userId', v_uid, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
                              'body', m.body, 'at', m.created_at, 'kind', 'tickets', 'data', m.data);
  perform public._broadcast(r.id, 'chat', v_msg);
  return v_msg;
end;
$$;
revoke execute on function public.share_tickets(uuid, jsonb) from public, anon;
grant execute on function public.share_tickets(uuid, jsonb) to authenticated;

-- My own ticket pictures can be deleted for everyone like a message.
create or replace function public.delete_chat_message(p_id bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  m public.chat_messages;
begin
  select * into m from public.chat_messages where id = p_id;
  if not found or m.user_id <> v_uid or m.kind not in ('user', 'tickets') then
    raise exception 'NOT_YOUR_MESSAGE' using errcode = 'P0001';
  end if;
  update public.chat_messages set deleted_at = now(), data = null where id = p_id and deleted_at is null;
  perform public._broadcast(m.room_id, 'chat_deleted', jsonb_build_object('id', p_id));
end;
$$;

-- The room is over: its ticket pictures go (they take space and are no use any more).
create or replace function public._room_ended_clear_tickets()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'ended' and old.status is distinct from 'ended' then
    delete from public.chat_messages where room_id = new.id and kind = 'tickets';
  end if;
  return new;
end;
$$;
revoke execute on function public._room_ended_clear_tickets() from public, anon, authenticated;
drop trigger if exists rooms_ended_clear_tickets on public.rooms;
create trigger rooms_ended_clear_tickets after update of status on public.rooms
  for each row execute function public._room_ended_clear_tickets();

-- ─── Party game chat ──────────────────────────────────────────────────────────
create or replace function public.get_party_chat(p_game uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  m public.party_players;
begin
  m := public._party_member(p_game, v_uid);
  return coalesce((
    select jsonb_agg(x.msg order by x.id)
      from (
        select c.id, jsonb_build_object('id', c.id, 'userId', c.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
                                        'body', c.body, 'at', c.created_at,
                                        'replyTo', case when c.reply_to is not null then public._party_chat_reply_json(c.reply_to) end) as msg
          from public.party_chat c join public.profiles pr on pr.id = c.user_id
         where c.game_id = p_game and c.created_at >= m.joined_at
         order by c.id desc
         limit 80
      ) x), '[]'::jsonb);
end;
$$;

drop function if exists public.send_party_chat(uuid, text);
create function public.send_party_chat(p_game uuid, p_body text, p_reply bigint default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_body text := btrim(coalesce(p_body, ''));
  m public.party_chat;
  pr public.profiles;
  v_reply bigint;
  v_msg jsonb;
begin
  perform public._party_member(p_game, v_uid);
  if char_length(v_body) not between 1 and 200 then
    raise exception 'INVALID_MESSAGE' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_chat where user_id = v_uid and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'CHAT_TOO_FAST' using errcode = 'P0001';
  end if;
  select id into v_reply from public.party_chat where id = p_reply and game_id = p_game;
  insert into public.party_chat (game_id, user_id, body, reply_to) values (p_game, v_uid, v_body, v_reply) returning * into m;
  select * into pr from public.profiles where id = v_uid;
  v_msg := jsonb_build_object('id', m.id, 'userId', v_uid, 'name', pr.display_name, 'avatarKey', pr.avatar_key, 'body', m.body, 'at', m.created_at,
                              'replyTo', case when v_reply is not null then public._party_chat_reply_json(v_reply) end);
  perform public._party_broadcast(p_game, 'chat', v_msg);
  return v_msg;
end;
$$;
revoke execute on function public.send_party_chat(uuid, text, bigint) from public, anon;
grant execute on function public.send_party_chat(uuid, text, bigint) to authenticated;
