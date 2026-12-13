-- Owner, 2026-12-13:
--  * Pick your own Housie tickets with Aurex: while tickets are being taken, a player may open 10
--    offered tickets (free to look), refresh them for 1 Aurex, and take the ones they like for
--    1 Aurex each — up to the room's max tickets, once per game (same as the normal picker).
--  * Premium (subscription): no ads, picked tickets free (refresh still 1 Aurex), and one theme
--    pack of their choice (its ring + badge; the app applies the rest). Selling it waits for a
--    Play subscription product; the admin can give Premium for testing (admin_set_premium).

alter table public.profiles
  add column if not exists premium_until timestamptz,
  add column if not exists premium_pack text references public.store_items (code) on delete set null;

create or replace function public._is_premium(p_uid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = p_uid and premium_until > now());
$$;
revoke execute on function public._is_premium(uuid) from public, anon, authenticated;

-- Premium boards on Create: the admin, a premium preview account, or an active Premium member.
create or replace function public._premium_ok(p_uid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = p_uid and (role = 'admin' or premium_preview or premium_until > now()));
$$;
revoke execute on function public._premium_ok(uuid) from public, anon, authenticated;

-- Admin / preview accounts may wear any ring or badge; a Premium member only their pack's own.
create or replace function public._look_ok(p_uid uuid, p_code text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  p public.profiles;
  v_n int;
begin
  select * into p from public.profiles where id = p_uid;
  if not found then
    return false;
  end if;
  if p.role = 'admin' or p.premium_preview then
    return true;
  end if;
  if p.premium_until is null or p.premium_until <= now() or p.premium_pack is null then
    return false;
  end if;
  -- PK01..PK14 own rings F40..F53 and badges G40..G53.
  v_n := nullif(regexp_replace(p.premium_pack, '\D', '', 'g'), '')::int;
  return v_n is not null and p_code in ('F' || (39 + v_n)::text, 'G' || (39 + v_n)::text);
end;
$$;
revoke execute on function public._look_ok(uuid, text) from public, anon, authenticated;

create or replace function public.set_my_frame(p_frame text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_frame text := nullif(btrim(coalesce(p_frame, '')), '');
begin
  if v_frame is not null then
    if not public._look_ok(v_uid, v_frame) then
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
    if not public._look_ok(v_uid, v_badge) then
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

create or replace function public.my_premium()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  p public.profiles;
begin
  select * into p from public.profiles where id = v_uid;
  return jsonb_build_object(
    'active', coalesce(p.premium_until > now(), false),
    'until', p.premium_until,
    'pack', p.premium_pack,
    'plans', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'period', period, 'price', price_inr, 'active', active) order by sort)
                       from public.store_plans where period in ('month', 'year')), '[]'::jsonb));
end;
$$;

-- A Premium member chooses (or changes) their theme pack.
create or replace function public.premium_choose_pack(p_pack text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  if not public._is_premium(v_uid) then
    raise exception 'PREMIUM_REQUIRED' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.store_items where code = p_pack and kind = 'bundle' and built and active) then
    raise exception 'ITEM_NOT_FOUND' using errcode = 'P0001';
  end if;
  update public.profiles set premium_pack = p_pack, updated_at = now() where id = v_uid;
  return public.my_premium();
end;
$$;

-- Admin: give (days > 0, added to what is left) or take away (0) Premium.
create or replace function public.admin_set_premium(p_user uuid, p_days int)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_until timestamptz;
begin
  perform public._require_admin();
  if p_days is null or p_days < 0 or p_days > 3660 then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  update public.profiles
     set premium_until = case when p_days = 0 then null
                              else greatest(coalesce(premium_until, now()), now()) + make_interval(days => p_days) end,
         updated_at = now()
   where id = p_user
  returning premium_until into v_until;
  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  return jsonb_build_object('premiumUntil', v_until);
end;
$$;

-- ── Ticket picks ──
create table if not exists public.ticket_offers (
  game_id uuid not null references public.games (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tickets jsonb not null,
  refreshes int not null default 0,
  created_at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create index if not exists ticket_offers_user_idx on public.ticket_offers (user_id);
alter table public.ticket_offers enable row level security;
revoke all on public.ticket_offers from anon, authenticated;

-- Ten fresh tickets: spread over the numbers like a player's own set (_pick_ticket avoids repeats).
create or replace function public._ticket_offer_set()
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_used smallint[] := '{}';
  v_cells smallint[];
  v_out jsonb := '[]'::jsonb;
  i int;
begin
  for i in 1..10 loop
    if i = 6 then
      v_used := '{}'; -- five tickets use all 90 numbers; start again for the next five
    end if;
    v_cells := public._pick_ticket(v_used);
    v_used := v_used || array(select n from unnest(v_cells) n where n > 0);
    v_out := v_out || jsonb_build_array(to_jsonb(v_cells));
  end loop;
  return v_out;
end;
$$;
revoke execute on function public._ticket_offer_set() from public, anon, authenticated;

-- The game must be taking tickets and I must not have chosen yet. Returns the locked game row.
create or replace function public._ticket_offer_game(p_game uuid, p_uid uuid)
returns public.games
language plpgsql security definer set search_path = ''
as $$
declare
  g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found then
    raise exception 'GAME_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.room_members where room_id = g.room_id and user_id = p_uid) then
    raise exception 'NOT_IN_ROOM' using errcode = 'P0001';
  end if;
  if g.status <> 'lobby' then
    raise exception 'GAME_ALREADY_STARTED' using errcode = 'P0001';
  end if;
  if g.phase <> 'tickets' then
    raise exception 'TICKETS_NOT_OPEN' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.tickets where game_id = p_game and user_id = p_uid) then
    raise exception 'TICKETS_ALREADY_CHOSEN' using errcode = 'P0001';
  end if;
  return g;
end;
$$;
revoke execute on function public._ticket_offer_game(uuid, uuid) from public, anon, authenticated;

create or replace function public._ticket_offer_reply(p_game uuid, p_uid uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'tickets', o.tickets,
    'refreshes', o.refreshes,
    'aurex', (select aurex from public.profiles where id = p_uid),
    'premium', public._is_premium(p_uid),
    'max', (select r.max_tickets from public.games g join public.rooms r on r.id = g.room_id where g.id = p_game))
  from public.ticket_offers o where o.game_id = p_game and o.user_id = p_uid;
$$;
revoke execute on function public._ticket_offer_reply(uuid, uuid) from public, anon, authenticated;

-- Open the picker: my 10 offered tickets (made once per game; looking is free).
create or replace function public.ticket_offer(p_game uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  perform public._ticket_offer_game(p_game, v_uid);
  insert into public.ticket_offers (game_id, user_id, tickets)
  values (p_game, v_uid, public._ticket_offer_set())
  on conflict (game_id, user_id) do nothing;
  return public._ticket_offer_reply(p_game, v_uid);
end;
$$;

-- Ten new tickets for 1 Aurex (Premium too).
create or replace function public.ticket_offer_refresh(p_game uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  perform public._ticket_offer_game(p_game, v_uid);
  update public.profiles set aurex = aurex - 1, updated_at = now() where id = v_uid and aurex >= 1;
  if not found then
    raise exception 'NOT_ENOUGH_AUREX' using errcode = 'P0001';
  end if;
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, -1, 'spend', 'refresh:' || p_game::text);
  insert into public.ticket_offers (game_id, user_id, tickets, refreshes)
  values (p_game, v_uid, public._ticket_offer_set(), 1)
  on conflict (game_id, user_id) do update set tickets = excluded.tickets, refreshes = public.ticket_offers.refreshes + 1;
  return public._ticket_offer_reply(p_game, v_uid);
end;
$$;

-- Take the chosen offered tickets (positions 0–9): 1 Aurex each, free for Premium. Same rules as
-- set_my_tickets (once per game, up to the room's max); coins rooms pay the ticket price as usual.
create or replace function public.take_offered_tickets(p_game uuid, p_picks int[])
returns setof public.tickets
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.games;
  o public.ticket_offers;
  v_max int;
  v_picks int[];
  v_cost int;
  v_serial int;
  v_pick int;
  v_n int := 0;
begin
  g := public._ticket_offer_game(p_game, v_uid);
  select * into o from public.ticket_offers where game_id = p_game and user_id = v_uid for update;
  if not found then
    raise exception 'NO_TICKET_OFFER' using errcode = 'P0001';
  end if;
  v_picks := array(select distinct x from unnest(coalesce(p_picks, '{}')) x order by x);
  select max_tickets into v_max from public.rooms where id = g.room_id;
  if cardinality(v_picks) < 1 or cardinality(v_picks) > coalesce(v_max, 3)
     or exists (select 1 from unnest(v_picks) x where x < 0 or x >= jsonb_array_length(o.tickets)) then
    raise exception 'INVALID_TICKET_COUNT' using errcode = 'P0001';
  end if;
  v_cost := case when public._is_premium(v_uid) then 0 else cardinality(v_picks) end;
  if v_cost > 0 then
    update public.profiles set aurex = aurex - v_cost, updated_at = now() where id = v_uid and aurex >= v_cost;
    if not found then
      raise exception 'NOT_ENOUGH_AUREX' using errcode = 'P0001';
    end if;
    insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, -v_cost, 'spend', 'tickets:' || p_game::text);
  end if;
  select coalesce(max(serial), 0) into v_serial from public.tickets where game_id = p_game;
  foreach v_pick in array v_picks loop
    v_n := v_n + 1;
    insert into public.tickets (game_id, user_id, serial, cells)
    values (p_game, v_uid, v_serial + v_n, array(select (x)::smallint from jsonb_array_elements_text(o.tickets -> v_pick) x));
  end loop;
  delete from public.ticket_offers where game_id = p_game and user_id = v_uid;
  perform public._recount_game(p_game);
  return query select * from public.tickets where game_id = p_game and user_id = v_uid order by serial;
end;
$$;

-- Ads: none for Premium members.
create or replace function public.get_ad_config()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  s jsonb := (select settings from public.ad_settings where id = 1);
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_n int;
  v_list jsonb := coalesce(s #> '{rewarded,coins}', '[50,100,150,200,250]'::jsonb);
begin
  select count(*) into v_n from public.ad_rewards where user_id = v_uid and day = v_day;
  return jsonb_build_object(
    'enabled', coalesce((s ->> 'enabled')::boolean, false) and not public._is_premium(v_uid),
    'premium', public._is_premium(v_uid),
    'testMode', coalesce((s ->> 'testMode')::boolean, true),
    'units', coalesce((select jsonb_object_agg(u ->> 'key', jsonb_build_object('unitId', u ->> 'unitId', 'on', coalesce((u ->> 'on')::boolean, false)))
                       from jsonb_array_elements(coalesce(s -> 'units', '[]'::jsonb)) u), '{}'::jsonb),
    'interstitial', coalesce(s -> 'interstitial', '{}'::jsonb),
    'sponsored', coalesce(s -> 'sponsored', '{"firstAfter": 3, "repeatEvery": 6}'::jsonb),
    'rewarded', jsonb_build_object(
      'perDay', coalesce((s #>> '{rewarded,perDay}')::int, 5),
      'coins', v_list,
      'today', v_n,
      'next', case when v_n < coalesce((s #>> '{rewarded,perDay}')::int, 5)
                   then (v_list ->> least(v_n, jsonb_array_length(v_list) - 1))::int end));
end;
$$;

-- Owner: an ad after every finished game (at least 3 minutes apart); the admin Ads page can change it.
update public.ad_settings
   set settings = jsonb_set(settings, '{interstitial}', '{"everyGames": 1, "minMinutes": 3}'::jsonb)
 where id = 1;

grant execute on function public.my_premium() to authenticated;
grant execute on function public.premium_choose_pack(text) to authenticated;
grant execute on function public.admin_set_premium(uuid, int) to authenticated;
grant execute on function public.ticket_offer(uuid) to authenticated;
grant execute on function public.ticket_offer_refresh(uuid) to authenticated;
grant execute on function public.take_offered_tickets(uuid, int[]) to authenticated;
grant execute on function public.get_ad_config() to authenticated;

-- get_me also tells the app about Premium (the old body stays as _get_me_base).
alter function public.get_me() rename to _get_me_base;
revoke execute on function public._get_me_base() from public, anon, authenticated;
create function public.get_me()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  p public.profiles;
begin
  select * into p from public.profiles where id = v_uid;
  return public._get_me_base() || jsonb_build_object(
    'isPremium', coalesce(p.premium_until > now(), false),
    'premiumUntil', p.premium_until,
    'premiumPack', p.premium_pack);
end;
$$;
grant execute on function public.get_me() to authenticated;
