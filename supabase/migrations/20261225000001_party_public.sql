-- Party games public / private (owner, 2026-11-30), like Housie rooms.
-- create_party keeps options.public (default private = code only, as before);
-- get_public_parties(kind) lists public games still waiting in the lobby that have room.

create or replace function public.create_party(p_kind text, p_rounds int, p_entry int default 0, p_options jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) then least(10, greatest(1, coalesce(p_rounds, 1))) else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
begin
  if p_kind not in ('seeta', 'show', 'snakes', 'chamma') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20 or (not public._party_board(p_kind) and v_rounds < 3) then
    raise exception 'INVALID_ROUNDS' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) not between 0 and 10000 then
    raise exception 'INVALID_ENTRY' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) > 0 and (select coins from public.profiles where id = v_uid) < p_entry then
    raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_games where host_id = v_uid and status in ('lobby', 'playing')) >= 3 then
    raise exception 'TOO_MANY_OPEN_PARTIES' using errcode = 'P0001';
  end if;
  if p_kind = 'show' then
    v_opts := '{"category":"colors"}'::jsonb;
  elsif p_kind = 'snakes' then
    v_opts := jsonb_build_object(
      'board', least(14, greatest(0, coalesce((p_options ->> 'board')::int, 0))),
      'theme', least(8, greatest(0, coalesce((p_options ->> 'theme')::int, 0))),
      'icons', coalesce((p_options ->> 'icons')::boolean, true));
  elsif p_kind = 'chamma' then
    v_opts := jsonb_build_object(
      'start', case when p_options ->> 'start' = 'board' then 'board' else 'enter' end,
      'safe', case when p_options ->> 'safe' = 'straight' then 'straight' else 'corners' end,
      'teams', coalesce((p_options ->> 'teams')::boolean, false),
      'needCut', coalesce((p_options ->> 'needCut')::boolean, true));
  end if;
  -- Public = listed for anyone to join; private = only with the code.
  v_opts := v_opts || jsonb_build_object('public', coalesce((p_options ->> 'public')::boolean, false));
  -- ₹ Amount (scores only): no coins at all.
  if p_options ->> 'stake' = 'amount' then
    v_opts := v_opts || jsonb_build_object('stake', 'amount', 'amount', least(100000, greatest(0, coalesce((p_options ->> 'amount')::numeric, 0))));
    p_entry := 0;
  end if;
  loop
    v_code := public._random_code();
    exit when not exists (select 1 from public.party_games where code = v_code)
          and not exists (select 1 from public.rooms where code = v_code);
  end loop;
  insert into public.party_games (code, kind, host_id, rounds, options, entry_coins)
  values (v_code, p_kind, v_uid, v_rounds, v_opts, coalesce(p_entry, 0))
  returning id into v_id;
  insert into public.party_players (game_id, user_id, seat) values (v_id, v_uid, 0);
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;

create or replace function public.get_public_parties(p_kind text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(row_data), '[]'::jsonb)
    from (
      select jsonb_build_object(
               'id', g.id, 'code', g.code, 'kind', g.kind,
               'host', pr.display_name, 'hostAvatar', pr.avatar_key,
               'players', (select count(*) from public.party_players x where x.game_id = g.id and x.active),
               'max', public._party_max(g.kind),
               'entry', g.entry_coins, 'rounds', g.rounds,
               'stake', coalesce(g.options ->> 'stake', case when g.entry_coins > 0 then 'coins' else 'free' end),
               'amount', (g.options ->> 'amount')::numeric) as row_data
        from public.party_games g
        join public.profiles pr on pr.id = g.host_id
       where g.kind = p_kind
         and g.status = 'lobby'
         and coalesce((g.options ->> 'public')::boolean, false)
         and g.updated_at > now() - interval '3 hours'
         and not exists (select 1 from public.party_players m where m.game_id = g.id and m.user_id = (select auth.uid()) and m.active)
         and (select count(*) from public.party_players x where x.game_id = g.id and x.active) < public._party_max(g.kind)
       order by g.updated_at desc
       limit 30
    ) s
$$;
revoke execute on function public.get_public_parties(text) from public, anon;
grant execute on function public.get_public_parties(text) to authenticated;
