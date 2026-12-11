-- 2026-12-11 (owner): premium preview for a chosen player account. Until the Store sells anything only the
-- admin could use premium looks; the owner plays on his own number, so the admin can now switch on
-- premium_preview for any player (admin site → Players → Premium preview). That player may apply every
-- premium look / theme pack, wear rings and create games with premium boards — no admin site rights.

alter table public.profiles add column if not exists premium_preview boolean not null default false;

create or replace function public._premium_ok(p_uid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = p_uid and (role = 'admin' or premium_preview));
$$;
revoke execute on function public._premium_ok(uuid) from public, anon, authenticated;

create or replace function public.admin_set_premium_preview(p_user uuid, p_on boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  update public.profiles set premium_preview = coalesce(p_on, false), updated_at = now() where id = p_user;
  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  return jsonb_build_object('premiumPreview', coalesce(p_on, false));
end;
$$;
revoke execute on function public.admin_set_premium_preview(uuid, boolean) from public, anon;
grant execute on function public.admin_set_premium_preview(uuid, boolean) to authenticated;

-- get_me tells the app (premiumPreview).
create or replace function public.get_me()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v jsonb;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = 'P0001';
  end if;
  select jsonb_build_object(
    'id', p.id,
    'displayName', p.display_name,
    'avatarKey', p.avatar_key,
    'phone', p.phone,
    'isGuest', p.is_guest,
    'language', p.language,
    'role', p.role,
    'premiumPreview', p.role = 'admin' or p.premium_preview,
    'isBanned', p.is_banned,
    'bannedReason', p.banned_reason,
    'gamesPlayed', p.games_played + (select count(*) from public.party_history h where h.user_id = p.id),
    'prizesWon', p.prizes_won + (select count(*) from public.party_history h where h.user_id = p.id and h.winners ? p.id::text),
    'amountWon', p.amount_won,
    'coins', p.coins,
    'createdAt', p.created_at,
    -- When the name may change again (null = now).
    'nameChangeAt', case when p.name_changed_at > now() - interval '24 hours' then p.name_changed_at + interval '24 hours' end
  ) into v
  from public.profiles p
  where p.id = v_uid;
  if v is null then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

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
     set avatar_key = split_part(avatar_key, '|', 1) || coalesce('|' || v_frame, ''),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;
revoke execute on function public.set_my_frame(text) from public, anon;
grant execute on function public.set_my_frame(text) to authenticated;


-- create_party: premium boards for the admin or a premium-preview player.
create or replace function public.create_party(p_kind text, p_rounds int, p_entry int default 0, p_options jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind in ('draw', 'spy') then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
  v_admin boolean := public._premium_ok(v_uid);
begin
  if p_kind not in ('spy', 'show', 'snakes', 'chamma', 'draw', 'biz') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20
     or (not public._party_board(p_kind) and p_kind not in ('draw', 'biz', 'spy') and v_rounds < 3) then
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
      'theme', least(case when v_admin then 33 else 8 end, greatest(0, coalesce((p_options ->> 'theme')::int, 0))),
      'icons', coalesce((p_options ->> 'icons')::boolean, true));
  elsif p_kind = 'chamma' then
    v_opts := jsonb_build_object(
      'start', case when p_options ->> 'start' = 'board' then 'board' else 'enter' end,
      'safe', case when p_options ->> 'safe' = 'straight' then 'straight' else 'corners' end,
      'teams', coalesce((p_options ->> 'teams')::boolean, false),
      'needCut', coalesce((p_options ->> 'needCut')::boolean, true),
      'look', case when v_admin then least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
  elsif p_kind = 'draw' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))),
      'look', case when v_admin then least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
  elsif p_kind = 'spy' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(3, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'clueTime', least(60, greatest(10, coalesce((p_options ->> 'clueTime')::int, 25))),
      'voteTime', least(60, greatest(20, coalesce((p_options ->> 'voteTime')::int, 30))));
  elsif p_kind = 'biz' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(6, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'map', case when p_options ->> 'map' in ('world', 'pairs', 'quads', 'sides') then p_options ->> 'map' else 'world' end,
      'auction', coalesce((p_options ->> 'auction')::boolean, true),
      'cash', least(5000, greatest(500, coalesce((p_options ->> 'cash')::int, 1500))),
      'maxRounds', least(60, greatest(0, coalesce((p_options ->> 'maxRounds')::int, 0))),
      'evenBuild', coalesce((p_options ->> 'evenBuild')::boolean, true),
      'vacationCash', coalesce((p_options ->> 'vacationCash')::boolean, true),
      'jailRent', coalesce((p_options ->> 'jailRent')::boolean, true),
      'mortgage', coalesce((p_options ->> 'mortgage')::boolean, true),
      'board', case when p_options ->> 'board' = 'gold' then 'gold' else 'grout' end,
      'shuffle', coalesce((p_options ->> 'shuffle')::boolean, true),
      'look', case when v_admin then least(30, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
  end if;
  v_opts := v_opts || jsonb_build_object('public', coalesce((p_options ->> 'public')::boolean, false));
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
  -- The room's name (optional, like Housie's room name).
  update public.party_games set title = nullif(left(btrim(regexp_replace(coalesce(p_options ->> 'title', ''), '[[:space:]]+', ' ', 'g')), 40), '')
   where id = v_id;
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;
