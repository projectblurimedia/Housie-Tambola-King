-- Message reactions in every chat (Housie room + party games) and free achievement name badges
-- (owner, 2026-12-16).

-- ───────────────────────── Reactions ─────────────────────────
-- One reaction per player per message (picking another replaces it, the same one again takes it off).
create table public.chat_reactions (
  message_id bigint not null references public.chat_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
create index chat_reactions_user_idx on public.chat_reactions(user_id);
alter table public.chat_reactions enable row level security;

create table public.party_chat_reactions (
  message_id bigint not null references public.party_chat(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
create index party_chat_reactions_user_idx on public.party_chat_reactions(user_id);
alter table public.party_chat_reactions enable row level security;

-- [{ "e": "👍", "users": [uuid, …] }, …] — most used first, then the oldest.
create or replace function public._chat_reactions_json(p_id bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('e', x.emoji, 'users', x.users) order by x.n desc, x.first), '[]'::jsonb)
    from (select emoji, count(*) n, min(created_at) first, jsonb_agg(user_id order by created_at) users
            from public.chat_reactions where message_id = p_id group by emoji) x;
$$;

create or replace function public._party_chat_reactions_json(p_id bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('e', x.emoji, 'users', x.users) order by x.n desc, x.first), '[]'::jsonb)
    from (select emoji, count(*) n, min(created_at) first, jsonb_agg(user_id order by created_at) users
            from public.party_chat_reactions where message_id = p_id group by emoji) x;
$$;

revoke execute on function public._chat_reactions_json(bigint) from public, anon, authenticated;
revoke execute on function public._party_chat_reactions_json(bigint) from public, anon, authenticated;

create or replace function public.react_chat(p_id bigint, p_emoji text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  m public.chat_messages;
  v_e text := nullif(btrim(coalesce(p_emoji, '')), '');
  v_old text;
  v jsonb;
begin
  select * into m from public.chat_messages where id = p_id;
  if not found or m.deleted_at is not null or m.kind not in ('user', 'tickets') then
    raise exception 'MESSAGE_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.room_members where room_id = m.room_id and user_id = v_uid) then
    raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
  end if;
  if v_e is not null and char_length(v_e) > 16 then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  select emoji into v_old from public.chat_reactions where message_id = p_id and user_id = v_uid;
  if v_e is null or v_old = v_e then
    delete from public.chat_reactions where message_id = p_id and user_id = v_uid;
  else
    insert into public.chat_reactions(message_id, user_id, emoji) values (p_id, v_uid, v_e)
      on conflict (message_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
  v := public._chat_reactions_json(p_id);
  perform public._broadcast(m.room_id, 'chat_react', jsonb_build_object('id', p_id, 'reactions', v));
  return v;
end;
$$;

create or replace function public.react_party_chat(p_id bigint, p_emoji text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  m public.party_chat;
  mem public.party_players;
  v_e text := nullif(btrim(coalesce(p_emoji, '')), '');
  v_old text;
  v jsonb;
begin
  select * into m from public.party_chat where id = p_id;
  if not found or m.deleted_at is not null then
    raise exception 'MESSAGE_NOT_FOUND' using errcode = 'P0001';
  end if;
  mem := public._party_member(m.game_id, v_uid);
  if v_e is not null and char_length(v_e) > 16 then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  select emoji into v_old from public.party_chat_reactions where message_id = p_id and user_id = v_uid;
  if v_e is null or v_old = v_e then
    delete from public.party_chat_reactions where message_id = p_id and user_id = v_uid;
  else
    insert into public.party_chat_reactions(message_id, user_id, emoji) values (p_id, v_uid, v_e)
      on conflict (message_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
  v := public._party_chat_reactions_json(p_id);
  perform public._party_broadcast(m.game_id, 'chat_react', jsonb_build_object('id', p_id, 'reactions', v));
  return v;
end;
$$;

grant execute on function public.react_chat(bigint, text) to authenticated;
grant execute on function public.react_party_chat(bigint, text) to authenticated;

-- The chat lists now carry each message's reactions.
create or replace function public.get_chat(p_room uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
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
                                        'replyTo', case when c.reply_to is not null then public._chat_reply_json(c.reply_to) end,
                                        'reactions', case when c.deleted_at is null and exists (select 1 from public.chat_reactions r where r.message_id = c.id)
                                                          then public._chat_reactions_json(c.id) end) as msg
          from public.chat_messages c join public.profiles pr on pr.id = c.user_id
         where c.room_id = p_room and c.created_at >= v_since
         order by c.id desc
         limit 80
      ) x), '[]'::jsonb);
end;
$$;

create or replace function public.get_party_chat(p_game uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  m public.party_players;
begin
  m := public._party_member(p_game, v_uid);
  return coalesce((
    select jsonb_agg(x.msg order by x.id)
      from (
        select c.id, jsonb_build_object('id', c.id, 'userId', c.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
                                        'body', case when c.deleted_at is null then c.body else '' end,
                                        'deleted', c.deleted_at is not null, 'at', c.created_at,
                                        'replyTo', case when c.reply_to is not null then public._party_chat_reply_json(c.reply_to) end,
                                        'reactions', case when c.deleted_at is null and exists (select 1 from public.party_chat_reactions r where r.message_id = c.id)
                                                          then public._party_chat_reactions_json(c.id) end) as msg
          from public.party_chat c join public.profiles pr on pr.id = c.user_id
         where c.game_id = p_game and c.created_at >= m.joined_at
         order by c.id desc
         limit 80
      ) x), '[]'::jsonb);
end;
$$;

-- ───────────────────────── Achievement badges ─────────────────────────
-- Free name badges earned by playing (G60–G67). Same pill as the premium badges, never sold.
--   G60 First Prize   — 1 prize won          G61 Prize Hunter — 25 prizes
--   G62 Century       — 100 prizes           G63 Legend        — 500 prizes
--   G64 Full House Hero — 10 Full Housies    G65 Regular       — 50 games played
--   G66 Veteran       — 250 games played     G67 Party Star    — 10 party game wins
create or replace function public._achievements(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles;
  v_prizes int;
  v_games int;
  v_full int;
  v_party int;
begin
  select * into p from public.profiles where id = p_uid;
  if not found then
    return '[]'::jsonb;
  end if;
  select count(*) filter (where h.winners ? p_uid::text), count(*) into v_party, v_games
    from public.party_history h where h.user_id = p_uid;
  v_prizes := p.prizes_won + v_party;
  v_games := p.games_played + v_games;
  select count(*) into v_full from public.prize_winners w where w.user_id = p_uid and w.prize = 'full_house';
  return jsonb_build_array(
    jsonb_build_object('code', 'G60', 'kind', 'prizes', 'goal', 1, 'have', v_prizes),
    jsonb_build_object('code', 'G61', 'kind', 'prizes', 'goal', 25, 'have', v_prizes),
    jsonb_build_object('code', 'G62', 'kind', 'prizes', 'goal', 100, 'have', v_prizes),
    jsonb_build_object('code', 'G63', 'kind', 'prizes', 'goal', 500, 'have', v_prizes),
    jsonb_build_object('code', 'G64', 'kind', 'fullHouse', 'goal', 10, 'have', v_full),
    jsonb_build_object('code', 'G65', 'kind', 'games', 'goal', 50, 'have', v_games),
    jsonb_build_object('code', 'G66', 'kind', 'games', 'goal', 250, 'have', v_games),
    jsonb_build_object('code', 'G67', 'kind', 'partyWins', 'goal', 10, 'have', v_party)
  );
end;
$$;
revoke execute on function public._achievements(uuid) from public, anon, authenticated;

create or replace function public._achievement_earned(p_uid uuid, p_code text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select (a->>'have')::int >= (a->>'goal')::int
                     from jsonb_array_elements(public._achievements(p_uid)) a
                    where a->>'code' = p_code), false);
$$;
revoke execute on function public._achievement_earned(uuid, text) from public, anon, authenticated;

create or replace function public._is_achievement(p_code text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p_code ~ '^G6[0-7]$', false);
$$;

-- Mine with progress, for Profile → Name badge.
create or replace function public.get_my_achievements()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
begin
  return (select jsonb_agg(a || jsonb_build_object('earned', (a->>'have')::int >= (a->>'goal')::int))
            from jsonb_array_elements(public._achievements(v_uid)) a);
end;
$$;
grant execute on function public.get_my_achievements() to authenticated;

-- An earned achievement may be worn by anyone (and never expires); everything else as before.
create or replace function public._look_ok(p_uid uuid, p_code text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles;
  v_n int;
  v_pack text;
begin
  select * into p from public.profiles where id = p_uid;
  if not found or p_code is null then
    return false;
  end if;
  if public._is_achievement(p_code) then
    return public._achievement_earned(p_uid, p_code);
  end if;
  if p.role = 'admin' or p.premium_preview then
    return true;
  end if;
  if public._owns(p_uid, p_code) or public._owns(p_uid, 'ALL') then
    return true;
  end if;
  v_n := public._pack_of_code(p_code);
  if v_n is null then
    return false;
  end if;
  v_pack := 'PK' || lpad(v_n::text, 2, '0');
  return public._owns(p_uid, v_pack) or coalesce(p.premium_until > now() and p.premium_pack = v_pack, false);
end;
$$;

create or replace function public.set_my_badge(p_badge text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  v_badge text := nullif(btrim(coalesce(p_badge, '')), '');
begin
  if v_badge is not null then
    if public._is_achievement(v_badge) then
      if not public._achievement_earned(v_uid, v_badge) then
        raise exception 'BADGE_NOT_EARNED' using errcode = 'P0001';
      end if;
    else
      if not public._look_ok(v_uid, v_badge) then
        raise exception 'FORBIDDEN' using errcode = 'P0001';
      end if;
      if not exists (select 1 from public.store_items where code = v_badge and kind = 'badge' and built) then
        raise exception 'INVALID_BADGE' using errcode = 'P0001';
      end if;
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
