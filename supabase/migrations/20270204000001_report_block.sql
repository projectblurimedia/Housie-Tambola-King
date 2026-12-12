-- Report + block (owner, 2026-12-12; Google Play's user-generated-content rules).
-- Players report a chat message or a player; block hides a player's messages / ticket pictures on
-- their own phone. Admins act on reports from the admin site: dismiss, delete the message, warn,
-- mute chat (24 h / 7 days / for good) or ban. A ban already stops sign-in (pin_login) and every
-- RPC (_require_player); now it also ends the player's live sessions at once.
-- Auto-mute: 3 different players reporting the same player within 24 h mutes their chat for 24 h
-- until an admin looks.

-- ---------------------------------------------------------------- columns + tables
alter table public.profiles add column if not exists chat_muted_until timestamptz;
alter table public.profiles add column if not exists warning text;
alter table public.profiles add column if not exists warned_at timestamptz;

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked_id);
alter table public.user_blocks enable row level security; -- no policies: RPC only

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('room_chat', 'party_chat', 'player')),
  message_id bigint,
  room_id uuid references public.rooms (id) on delete set null,
  game_id uuid references public.party_games (id) on delete set null,
  body text,           -- the message text as it was when reported
  data jsonb,          -- ticket picture data, if it was one
  reason text not null check (reason in ('abuse', 'sexual', 'spam', 'cheating', 'other')),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'open' check (status in ('open', 'dismissed', 'actioned')),
  action text,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check (reporter_id <> target_id)
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
create index if not exists reports_target_idx on public.reports (target_id, created_at desc);
create index if not exists reports_reporter_idx on public.reports (reporter_id, created_at desc);
create unique index if not exists reports_one_per_message on public.reports (reporter_id, kind, message_id) where message_id is not null;
create unique index if not exists reports_one_open_player on public.reports (reporter_id, target_id) where kind = 'player' and status = 'open';
create index if not exists reports_room_idx on public.reports (room_id);
create index if not exists reports_game_idx on public.reports (game_id);
create index if not exists reports_resolver_idx on public.reports (resolved_by);
alter table public.reports enable row level security; -- no policies: RPC only

-- ---------------------------------------------------------------- muted players cannot chat
-- One trigger on both chat tables (cheaper and safer than touching every send function): a player's
-- own message is refused while they are muted. System lines (join / leave / removed / host) pass.
create or replace function public._chat_mute_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- (party_chat has no kind column, so the room-chat check reads it only for chat_messages)
  if tg_table_name = 'chat_messages' then
    if new.kind not in ('user', 'tickets') then
      return new;
    end if;
  end if;
  if exists (select 1 from public.profiles where id = new.user_id and chat_muted_until > now()) then
    raise exception 'CHAT_MUTED' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public._chat_mute_guard() from public, anon, authenticated;
drop trigger if exists chat_mute_guard on public.chat_messages;
create trigger chat_mute_guard before insert on public.chat_messages for each row execute function public._chat_mute_guard();
drop trigger if exists chat_mute_guard on public.party_chat;
create trigger chat_mute_guard before insert on public.party_chat for each row execute function public._chat_mute_guard();

-- ---------------------------------------------------------------- report
create or replace function public.report_content(p_kind text, p_message bigint default null, p_target uuid default null,
                                                 p_reason text default 'other', p_note text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_target uuid;
  v_room uuid;
  v_game uuid;
  v_body text;
  v_data jsonb;
  v_note text := nullif(left(btrim(coalesce(p_note, '')), 300), '');
  v_reporters int;
begin
  if p_kind not in ('room_chat', 'party_chat', 'player') then
    raise exception 'INVALID_REPORT' using errcode = 'P0001';
  end if;
  if p_reason not in ('abuse', 'sexual', 'spam', 'cheating', 'other') then
    raise exception 'INVALID_REPORT' using errcode = 'P0001';
  end if;
  if (select count(*) from public.reports where reporter_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'TOO_MANY_REPORTS' using errcode = 'P0001';
  end if;

  if p_kind = 'room_chat' then
    select m.user_id, m.room_id, m.body, m.data into v_target, v_room, v_body, v_data
      from public.chat_messages m where m.id = p_message and m.kind in ('user', 'tickets');
    if v_target is null then
      raise exception 'MESSAGE_NOT_FOUND' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.room_members where room_id = v_room and user_id = v_uid)
       and not public._can_view_room(v_room, v_uid) then
      raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
    end if;
  elsif p_kind = 'party_chat' then
    select m.user_id, m.game_id, m.body into v_target, v_game, v_body from public.party_chat m where m.id = p_message;
    if v_target is null then
      raise exception 'MESSAGE_NOT_FOUND' using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.party_players where game_id = v_game and user_id = v_uid) then
      raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
    end if;
  else
    v_target := p_target;
    if v_target is null or not exists (select 1 from public.profiles where id = v_target) then
      raise exception 'PLAYER_NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;
  if v_target = v_uid then
    raise exception 'CANNOT_REPORT_SELF' using errcode = 'P0001';
  end if;

  begin
    insert into public.reports (reporter_id, target_id, kind, message_id, room_id, game_id, body, data, reason, note)
    values (v_uid, v_target, p_kind, case when p_kind = 'player' then null else p_message end, v_room, v_game, v_body, v_data, p_reason, v_note);
  exception when unique_violation then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end;

  -- Auto-mute: 3 different reporters within a day mute the player's chat for 24 h (an admin decides after).
  select count(distinct reporter_id) into v_reporters
    from public.reports where target_id = v_target and created_at > now() - interval '1 day';
  if v_reporters >= 3 then
    update public.profiles set chat_muted_until = greatest(coalesce(chat_muted_until, now()), now() + interval '24 hours')
     where id = v_target and (chat_muted_until is null or chat_muted_until < now() + interval '24 hours')
       and not exists (select 1 from public.reports where target_id = v_target and action = 'auto_mute' and created_at > now() - interval '1 day');
    if found then
      insert into public.audit_log (actor_id, action, target, details)
      values (null, 'player.auto_mute', v_target::text, jsonb_build_object('reporters', v_reporters));
      update public.reports set action = 'auto_mute' where id = (select max(id) from public.reports where target_id = v_target);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'duplicate', false);
end;
$$;
revoke execute on function public.report_content(text, bigint, uuid, text, text) from public, anon;
grant execute on function public.report_content(text, bigint, uuid, text, text) to authenticated;

-- ---------------------------------------------------------------- block
create or replace function public.block_user(p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  if p_user is null or p_user = v_uid then
    raise exception 'CANNOT_BLOCK_SELF' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'PLAYER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if (select count(*) from public.user_blocks where blocker_id = v_uid) >= 500 then
    raise exception 'TOO_MANY_BLOCKS' using errcode = 'P0001';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (v_uid, p_user) on conflict do nothing;
end;
$$;
revoke execute on function public.block_user(uuid) from public, anon;
grant execute on function public.block_user(uuid) to authenticated;

create or replace function public.unblock_user(p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  delete from public.user_blocks where blocker_id = v_uid and blocked_id = p_user;
end;
$$;
revoke execute on function public.unblock_user(uuid) from public, anon;
grant execute on function public.unblock_user(uuid) to authenticated;

-- My blocked players (newest first). The blocked player is never told.
create or replace function public.my_blocks()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('userId', p.id, 'name', p.display_name, 'avatarKey', p.avatar_key, 'at', b.created_at) order by b.created_at desc)
      from public.user_blocks b join public.profiles p on p.id = b.blocked_id
     where b.blocker_id = v_uid), '[]'::jsonb);
end;
$$;
revoke execute on function public.my_blocks() from public, anon;
grant execute on function public.my_blocks() to authenticated;

-- ---------------------------------------------------------------- my moderation state (warning, mute)
create or replace function public.my_moderation()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  p public.profiles;
begin
  select * into p from public.profiles where id = v_uid;
  return jsonb_build_object(
    'warning', p.warning,
    'warnedAt', p.warned_at,
    'chatMutedUntil', case when p.chat_muted_until > now() then p.chat_muted_until end);
end;
$$;
revoke execute on function public.my_moderation() from public, anon;
grant execute on function public.my_moderation() to authenticated;

create or replace function public.ack_warning()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  update public.profiles set warning = null where id = v_uid;
end;
$$;
revoke execute on function public.ack_warning() from public, anon;
grant execute on function public.ack_warning() to authenticated;

-- ---------------------------------------------------------------- ban ends live sessions too
create or replace function public._end_sessions(p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  begin
    delete from auth.sessions where user_id = p_user; -- refresh tokens go with their sessions
  exception when others then
    null; -- never block the ban itself; every RPC refuses a banned player anyway
  end;
end;
$$;
revoke execute on function public._end_sessions(uuid) from public, anon, authenticated;

create or replace function public.admin_set_ban(p_user uuid, p_banned boolean, p_reason text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  if p_user = v_admin then
    raise exception 'CANNOT_BAN_SELF' using errcode = 'P0001';
  end if;
  update public.profiles
     set is_banned = p_banned, banned_reason = case when p_banned then p_reason end, updated_at = now()
   where id = p_user;
  if p_banned then
    perform public._end_sessions(p_user);
  end if;
  insert into public.audit_log (actor_id, action, target, details)
  values (v_admin, case when p_banned then 'player.ban' else 'player.unban' end, p_user::text,
          jsonb_build_object('reason', p_reason));
end;
$$;

-- ---------------------------------------------------------------- admin: reports
create or replace function public.admin_list_reports(p_status text default 'open', p_limit int default 200)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  return jsonb_build_object(
    'openCount', (select count(*) from public.reports where status = 'open'),
    'reports', coalesce((
      select jsonb_agg(x order by (x ->> 'id')::bigint desc) from (
        select jsonb_build_object(
          'id', r.id, 'kind', r.kind, 'reason', r.reason, 'note', r.note, 'status', r.status, 'action', r.action,
          'body', r.body, 'hasTickets', r.data is not null, 'messageId', r.message_id,
          'roomId', r.room_id, 'roomName', rm.title, 'roomCode', rm.code,
          'gameId', r.game_id, 'gameCode', pg.code,
          'createdAt', r.created_at, 'resolvedAt', r.resolved_at,
          'reporter', jsonb_build_object('id', rp.id, 'name', rp.display_name, 'phone', rp.phone),
          'target', jsonb_build_object('id', tp.id, 'name', tp.display_name, 'phone', tp.phone, 'isBanned', tp.is_banned,
                                       'chatMutedUntil', case when tp.chat_muted_until > now() then tp.chat_muted_until end,
                                       'reportsTotal', (select count(*) from public.reports r2 where r2.target_id = tp.id),
                                       'reporters24h', (select count(distinct r3.reporter_id) from public.reports r3
                                                         where r3.target_id = tp.id and r3.created_at > now() - interval '1 day'))) as x
          from public.reports r
          join public.profiles rp on rp.id = r.reporter_id
          join public.profiles tp on tp.id = r.target_id
          left join public.rooms rm on rm.id = r.room_id
          left join public.party_games pg on pg.id = r.game_id
         where p_status = 'all' or r.status = p_status
         order by r.id desc
         limit greatest(1, least(coalesce(p_limit, 200), 500))
      ) s), '[]'::jsonb));
end;
$$;
revoke execute on function public.admin_list_reports(text, int) from public, anon;
grant execute on function public.admin_list_reports(text, int) to authenticated;

-- One decision closes every open report about the same message (or, for a player report, every open
-- player report on that player). p_action: dismiss | delete | warn | mute24 | mute7 | mute_forever | unmute | ban
create or replace function public.admin_resolve_report(p_id bigint, p_action text, p_message text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  r public.reports;
  v_status text := case when p_action = 'dismiss' then 'dismissed' else 'actioned' end;
begin
  if p_action not in ('dismiss', 'delete', 'warn', 'mute24', 'mute7', 'mute_forever', 'unmute', 'ban') then
    raise exception 'INVALID_ACTION' using errcode = 'P0001';
  end if;
  select * into r from public.reports where id = p_id for update;
  if not found then
    raise exception 'REPORT_NOT_FOUND' using errcode = 'P0001';
  end if;

  if p_action = 'delete' then
    if r.kind = 'room_chat' then
      update public.chat_messages set deleted_at = now(), data = null where id = r.message_id and deleted_at is null;
      if found then
        perform public._broadcast(r.room_id, 'chat_deleted', jsonb_build_object('id', r.message_id));
      end if;
    elsif r.kind = 'party_chat' then
      update public.party_chat set deleted_at = now() where id = r.message_id and deleted_at is null;
      if found then
        perform public._party_broadcast(r.game_id, 'chat_deleted', jsonb_build_object('id', r.message_id));
      end if;
    end if;
  elsif p_action = 'warn' then
    update public.profiles set warning = coalesce(nullif(left(btrim(coalesce(p_message, '')), 300), ''), 'community'), warned_at = now()
     where id = r.target_id;
  elsif p_action in ('mute24', 'mute7', 'mute_forever') then
    update public.profiles
       set chat_muted_until = case p_action when 'mute24' then now() + interval '24 hours'
                                            when 'mute7' then now() + interval '7 days'
                                            else now() + interval '100 years' end
     where id = r.target_id;
  elsif p_action = 'unmute' then
    update public.profiles set chat_muted_until = null where id = r.target_id;
  elsif p_action = 'ban' then
    if r.target_id = v_admin then
      raise exception 'CANNOT_BAN_SELF' using errcode = 'P0001';
    end if;
    update public.profiles set is_banned = true, banned_reason = coalesce(nullif(btrim(coalesce(p_message, '')), ''), 'report:' || r.reason), updated_at = now()
     where id = r.target_id;
    perform public._end_sessions(r.target_id);
  end if;

  update public.reports
     set status = v_status, action = p_action, resolved_by = v_admin, resolved_at = now()
   where status = 'open'
     and (id = r.id
          or (r.message_id is not null and kind = r.kind and message_id = r.message_id)
          or (r.kind = 'player' and kind = 'player' and target_id = r.target_id)
          or (p_action = 'ban' and target_id = r.target_id));

  insert into public.audit_log (actor_id, action, target, details)
  values (v_admin, 'report.' || p_action, r.target_id::text, jsonb_build_object('report', r.id, 'kind', r.kind, 'reason', r.reason));
end;
$$;
revoke execute on function public.admin_resolve_report(bigint, text, text) from public, anon;
grant execute on function public.admin_resolve_report(bigint, text, text) to authenticated;

-- Reports are kept a year after they are closed (open ones stay).
create or replace function public._purge_old_reports()
returns void
language sql security definer set search_path = ''
as $$
  delete from public.reports where status <> 'open' and resolved_at < now() - interval '365 days';
$$;
revoke execute on function public._purge_old_reports() from public, anon, authenticated;
do $$
begin
  perform cron.unschedule('purge-old-reports');
exception when others then null;
end $$;
select cron.schedule('purge-old-reports', '30 3 * * *', 'select public._purge_old_reports()');
