-- 2026-12-11: looks travel with the player (owner): a shared ticket picture carries the sender's ticket
-- look, so every phone draws it in the sender's style.
drop function if exists public.share_tickets(uuid, jsonb);

create or replace function public.share_tickets(p_game uuid, p_marks jsonb default '{}'::jsonb, p_look jsonb default null)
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
  v_look jsonb;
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

  -- The sender's ticket look (cosmetic only): short plain keys, so everyone draws the picture in it.
  select jsonb_object_agg(k, p_look ->> k) into v_look
    from unnest(array['set', 'theme', 'strike', 'shape']) k
   where jsonb_typeof(p_look) = 'object' and jsonb_typeof(p_look -> k) = 'string' and (p_look ->> k) ~ '^[A-Za-z0-9_-]{1,24}$';

  insert into public.chat_messages (room_id, user_id, body, kind, data)
  values (r.id, v_uid, '🎫', 'tickets',
          jsonb_build_object('gameNo', g.game_no, 'tickets', v_tickets)
            || case when v_look is null then '{}'::jsonb else jsonb_build_object('look', v_look) end)
  returning * into m;
  select * into pr from public.profiles where id = v_uid;
  v_msg := jsonb_build_object('id', m.id, 'userId', v_uid, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
                              'body', m.body, 'at', m.created_at, 'kind', 'tickets', 'data', m.data);
  perform public._broadcast(r.id, 'chat', v_msg);
  return v_msg;
end;
$$;
revoke execute on function public.share_tickets(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.share_tickets(uuid, jsonb, jsonb) to authenticated;

-- A player's Show card back is everyone's to see (owner, 2026-12-11): stored with the avatar, after the
-- ring and badge ("a5|F01|G03|BK05", pack backs "|BPK03"), so every list that sends avatarKey carries it.
-- Older apps read only the photo, ring (F..) and badge (G..), so the extra part is safe for them.
alter table public.profiles drop constraint profiles_avatar_key_check;
alter table public.profiles add constraint profiles_avatar_key_check
  check (avatar_key ~ '^a[0-9]{1,2}(\|F[0-9]{2})?(\|G[0-9]{2})?(\|B(K[0-9]{2}|PK[0-9]{2}))?$');

create or replace function public._avatar_back(p_key text)
returns text
language sql immutable set search_path = ''
as $$
  select coalesce(substring(p_key from '(\|B(?:K[0-9]{2}|PK[0-9]{2}))$'), '');
$$;
revoke execute on function public._avatar_back(text) from public, anon, authenticated;

-- Ring and badge setters keep the card back.
create or replace function public.set_my_frame(p_frame text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_frame text := nullif(btrim(coalesce(p_frame, '')), '');
begin
  if v_frame is not null then
    if not public._premium_ok(v_uid) then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.store_items where code = v_frame and kind = 'frame' and built) then
      raise exception 'INVALID_FRAME' using errcode = 'P0001';
    end if;
  end if;
  update public.profiles
     set avatar_key = public._avatar_compose(split_part(avatar_key, '|', 1), v_frame, substring(avatar_key from '\|(G[0-9]{2})'))
                      || public._avatar_back(avatar_key),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;

create or replace function public.set_my_badge(p_badge text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_badge text := nullif(btrim(coalesce(p_badge, '')), '');
begin
  if v_badge is not null then
    if not public._premium_ok(v_uid) then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.store_items where code = v_badge and kind = 'badge' and built) then
      raise exception 'INVALID_BADGE' using errcode = 'P0001';
    end if;
  end if;
  update public.profiles
     set avatar_key = public._avatar_compose(split_part(avatar_key, '|', 1), substring(avatar_key from '\|(F[0-9]{2})'), v_badge)
                      || public._avatar_back(avatar_key),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;

-- Choose (or clear, null) my Show card back: a built single back (K..) or a theme pack's back (PK..).
create or replace function public.set_my_card_back(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text := nullif(btrim(coalesce(p_code, '')), '');
begin
  if v_code is not null then
    if not public._premium_ok(v_uid) then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.store_items
                    where code = v_code and ((kind = 'showBack' and built) or kind = 'bundle')) then
      raise exception 'INVALID_CARD_BACK' using errcode = 'P0001';
    end if;
  end if;
  update public.profiles
     set avatar_key = regexp_replace(avatar_key, '\|B(K[0-9]{2}|PK[0-9]{2})$', '') || coalesce('|B' || v_code, ''),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;
revoke execute on function public.set_my_card_back(text) from public, anon;
grant execute on function public.set_my_card_back(text) to authenticated;
