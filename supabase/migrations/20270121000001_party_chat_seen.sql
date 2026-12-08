-- Party game chat = the Housie room chat (owner, 2026-12-08): seen ticks (✓ sent, ✓✓ seen, blue
-- when everyone has seen), long-press info with who has seen it, and delete for everyone.

alter table public.party_chat add column if not exists deleted_at timestamptz;

create table if not exists public.party_chat_reads (
  game_id uuid not null references public.party_games (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_id bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create index if not exists party_chat_reads_user_idx on public.party_chat_reads (user_id);
alter table public.party_chat_reads enable row level security;

-- A deleted message shows as "This message was deleted" (no body) everywhere, quotes too.
create or replace function public._party_chat_reply_json(p_id bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', c.id, 'userId', c.user_id, 'name', pr.display_name,
                            'body', case when c.deleted_at is null then left(c.body, 120) else '' end,
                            'kind', 'user', 'deleted', c.deleted_at is not null)
    from public.party_chat c join public.profiles pr on pr.id = c.user_id
   where c.id = p_id;
$$;
revoke execute on function public._party_chat_reply_json(bigint) from public, anon, authenticated;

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
                                        'body', case when c.deleted_at is null then c.body else '' end,
                                        'deleted', c.deleted_at is not null, 'at', c.created_at,
                                        'replyTo', case when c.reply_to is not null then public._party_chat_reply_json(c.reply_to) end) as msg
          from public.party_chat c join public.profiles pr on pr.id = c.user_id
         where c.game_id = p_game and c.created_at >= m.joined_at
         order by c.id desc
         limit 80
      ) x), '[]'::jsonb);
end;
$$;

create or replace function public.mark_party_chat_read(p_game uuid, p_last_id bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_now bigint;
begin
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid) then
    return;
  end if;
  insert into public.party_chat_reads (game_id, user_id, last_read_id) values (p_game, v_uid, coalesce(p_last_id, 0))
  on conflict (game_id, user_id) do update
    set last_read_id = greatest(public.party_chat_reads.last_read_id, excluded.last_read_id), updated_at = now()
  returning last_read_id into v_now;
  perform public._party_broadcast(p_game, 'chat_read', jsonb_build_object('userId', v_uid, 'lastReadId', v_now));
end;
$$;
revoke execute on function public.mark_party_chat_read(uuid, bigint) from public, anon;
grant execute on function public.mark_party_chat_read(uuid, bigint) to authenticated;

create or replace function public.get_party_chat_reads(p_game uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  perform public._party_member(p_game, v_uid);
  return coalesce((select jsonb_agg(jsonb_build_object('userId', user_id, 'lastReadId', last_read_id))
                     from public.party_chat_reads where game_id = p_game), '[]'::jsonb);
end;
$$;
revoke execute on function public.get_party_chat_reads(uuid) from public, anon;
grant execute on function public.get_party_chat_reads(uuid) to authenticated;

create or replace function public.delete_party_chat_message(p_id bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  m public.party_chat;
begin
  select * into m from public.party_chat where id = p_id;
  if not found or m.user_id <> v_uid then
    raise exception 'NOT_YOUR_MESSAGE' using errcode = 'P0001';
  end if;
  update public.party_chat set deleted_at = now() where id = p_id and deleted_at is null;
  perform public._party_broadcast(m.game_id, 'chat_deleted', jsonb_build_object('id', p_id));
end;
$$;
revoke execute on function public.delete_party_chat_message(bigint) from public, anon;
grant execute on function public.delete_party_chat_message(bigint) to authenticated;
