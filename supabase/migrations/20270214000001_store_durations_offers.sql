-- Store round (owner, 2026-12-14):
--  * Every look in the Store (theme packs, themes, rings, badges, tickets, boards, cards …) is sold
--    for a time: 1 day, 1 week, 1 month or for good. The admin can also switch on 3 months, 6 months
--    and 1 year, and set the Aurex price of every item for every duration (store_items.prices; a
--    missing price = the permanent price × the duration's factor).
--  * Passes (kind 'pass'): ALL = every look unlocked while it lasts (not Premium perks: no-ads,
--    picked tickets); NOADS = no ads while it lasts. Passes are never permanent. "Remove ads forever"
--    (plan X01) is gone.
--  * Offers: the admin puts an item on offer (a duration at a lower Aurex price, from / until); the
--    app shows it in a pop-up when it opens and in Profile → Offers.
--  * Daily bonus: the admin sets the coins of each ad (default 5 × 50 = 250 a day). When all are
--    watched the player may start them again for Aurex (default 10, at most 3 times a day).
--  * Aurex packs of 10 and 50.
--  * Ownership is now checked everywhere on the server: rings, badges, Show card backs and premium
--    boards on Create need the look (or its theme pack, the All-in-one pass, Premium's pack, admin).
--    Looks that ran out come off the profile within the hour (looks-expire cron).

-- ─── Durations ────────────────────────────────────────────────────────────────
create table public.store_durations (
  code text primary key check (code in ('1d', '1w', '1m', '3m', '6m', '1y', 'perm')),
  days int check (days is null or days between 1 and 3660),
  factor numeric not null check (factor > 0 and factor <= 10),
  active boolean not null default true,
  sort int not null,
  updated_at timestamptz not null default now(),
  check ((code = 'perm') = (days is null))
);
alter table public.store_durations enable row level security;
create policy store_durations_read on public.store_durations for select to authenticated using (true);
grant select on public.store_durations to authenticated;
insert into public.store_durations (code, days, factor, active, sort) values
  ('1d', 1, 0.10, true, 1),
  ('1w', 7, 0.30, true, 2),
  ('1m', 30, 0.60, true, 3),
  ('3m', 90, 0.75, false, 4),
  ('6m', 180, 0.85, false, 5),
  ('1y', 365, 0.92, false, 6),
  ('perm', null, 1.00, true, 7);

-- ─── Items: prices per duration + passes ─────────────────────────────────────
alter table public.store_items add column if not exists prices jsonb not null default '{}'::jsonb;
alter table public.store_items drop constraint if exists store_items_kind_check;
alter table public.store_items add constraint store_items_kind_check
  check (kind in ('theme', 'ticket', 'celebration', 'snakes', 'chamma', 'showBack', 'spyCard', 'biz', 'draw', 'frame', 'badge', 'bundle', 'pass'));

insert into public.store_items (code, kind, item_key, name, name_te, price_inr, prices, active, built, sort) values
  ('ALL', 'pass', 'all', 'All-in-one pass', 'ఆల్-ఇన్-వన్ పాస్', 249,
   '{"1d": 29, "1w": 99, "1m": 249, "3m": 599, "6m": 999, "1y": 1599}'::jsonb, true, true, -20),
  ('NOADS', 'pass', 'noads', 'No ads', 'యాడ్స్ లేవు', 79,
   '{"1d": 9, "1w": 29, "1m": 79, "3m": 199, "6m": 349, "1y": 599}'::jsonb, true, true, -19)
on conflict (code) do nothing;

delete from public.store_plans where code = 'X01';

-- The Aurex price of an item for a duration (null = not sold for that duration).
create or replace function public._item_price(p_code text, p_dur text)
returns int
language plpgsql stable security definer set search_path = ''
as $$
declare
  it public.store_items;
  d public.store_durations;
begin
  select * into it from public.store_items where code = p_code;
  select * into d from public.store_durations where code = p_dur and active;
  if it.code is null or d.code is null or (it.kind = 'pass' and p_dur = 'perm') then
    return null;
  end if;
  if it.prices ? p_dur then
    return greatest(0, (it.prices ->> p_dur)::int);
  end if;
  if p_dur = 'perm' then
    return coalesce(it.sale_price_inr, it.price_inr);
  end if;
  return greatest(1, round(it.price_inr * d.factor))::int;
end;
$$;
revoke execute on function public._item_price(text, text) from public, anon, authenticated;

-- ─── Owned looks with an end date ────────────────────────────────────────────
alter table public.owned_items add column if not exists expires_at timestamptz;
alter table public.owned_items drop constraint if exists owned_items_source_check;
alter table public.owned_items add constraint owned_items_source_check check (source in ('aurex', 'admin', 'offer'));
create index if not exists owned_items_expiry_idx on public.owned_items (expires_at) where expires_at is not null;

create or replace function public._owns(p_uid uuid, p_code text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.owned_items
                  where user_id = p_uid and code = p_code and (expires_at is null or expires_at > now()));
$$;
revoke execute on function public._owns(uuid, text) from public, anon, authenticated;

-- Theme pack n (PK01 = 1) of a pack-only look code: rings F40–F53, badges G40–G53, card backs PK01–PK14.
create or replace function public._pack_of_code(p_code text)
returns int
language sql immutable set search_path = ''
as $$
  select case
    when p_code ~ '^[FG][0-9]{2}$' and substring(p_code from 2)::int between 40 and 53 then substring(p_code from 2)::int - 39
    when p_code ~ '^PK[0-9]{2}$' then substring(p_code from 3)::int
  end;
$$;
revoke execute on function public._pack_of_code(text) from public, anon, authenticated;

-- May this player use the look with this store code? Admin / preview, the look itself, its theme
-- pack, the All-in-one pass, or Premium's chosen pack (while Premium lasts).
create or replace function public._look_ok(p_uid uuid, p_code text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  p public.profiles;
  v_n int;
  v_pack text;
begin
  select * into p from public.profiles where id = p_uid;
  if not found or p_code is null then
    return false;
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
revoke execute on function public._look_ok(uuid, text) from public, anon, authenticated;

-- A board look on Create: free ones (Snakes 0–8, the rest 0), a bought one, or its theme pack's.
create or replace function public._board_ok(p_uid uuid, p_kind text, p_n int)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_code text;
  v_from int := case p_kind when 'snakes' then 20 when 'chamma' then 11 when 'biz' then 17 when 'draw' then 11 end;
begin
  if p_n is null or p_n <= 0 or (p_kind = 'snakes' and p_n <= 8) then
    return true;
  end if;
  if v_from is not null and p_n between v_from and v_from + 13 then
    return public._look_ok(p_uid, 'PK' || lpad((p_n - v_from + 1)::text, 2, '0'));
  end if;
  select code into v_code from public.store_items where kind = p_kind and item_key = p_n::text;
  return v_code is not null and public._look_ok(p_uid, v_code);
end;
$$;
revoke execute on function public._board_ok(uuid, text, int) from public, anon, authenticated;

-- ─── Buying ──────────────────────────────────────────────────────────────────
create table public.store_offers (
  id uuid primary key default gen_random_uuid(),
  item_code text not null references public.store_items (code) on delete cascade,
  duration text not null references public.store_durations (code),
  price int not null check (price between 0 and 100000),
  title text check (length(title) <= 60),
  title_te text check (length(title_te) <= 80),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  popup boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index store_offers_live_idx on public.store_offers (ends_at) where active;
alter table public.store_offers enable row level security;
revoke all on public.store_offers from anon, authenticated;

drop function if exists public.buy_store_item(text);
create function public.buy_store_item(p_code text, p_duration text default 'perm', p_offer uuid default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  it public.store_items;
  d public.store_durations;
  o public.store_offers;
  v_dur text := coalesce(nullif(p_duration, ''), 'perm');
  v_price int;
  v_bal int;
  v_until timestamptz;
  v_have public.owned_items;
begin
  select * into it from public.store_items where code = p_code and active and built;
  if not found then
    raise exception 'ITEM_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_offer is not null then
    select * into o from public.store_offers
     where id = p_offer and item_code = p_code and active and now() between starts_at and ends_at;
    if not found then
      raise exception 'OFFER_ENDED' using errcode = 'P0001';
    end if;
    v_dur := o.duration;
    v_price := o.price;
  else
    v_price := public._item_price(p_code, v_dur);
  end if;
  select * into d from public.store_durations where code = v_dur;
  if v_price is null or d.code is null or (it.kind = 'pass' and v_dur = 'perm') then
    raise exception 'INVALID_DURATION' using errcode = 'P0001';
  end if;
  perform 1 from public.profiles where id = v_uid for update;
  select * into v_have from public.owned_items where user_id = v_uid and code = p_code;
  if v_have.code is not null and v_have.expires_at is null then
    return jsonb_build_object('owned', true, 'already', true, 'expiresAt', null, 'aurex', (select aurex from public.profiles where id = v_uid));
  end if;
  update public.profiles set aurex = aurex - v_price, updated_at = now()
   where id = v_uid and aurex >= v_price
  returning aurex into v_bal;
  if not found then
    raise exception 'NOT_ENOUGH_AUREX' using errcode = 'P0001';
  end if;
  -- A time adds to what is left; permanent = for good.
  v_until := case when d.days is null then null
                  else greatest(now(), coalesce(v_have.expires_at, now())) + make_interval(days => d.days) end;
  insert into public.owned_items (user_id, code, source, expires_at, created_at)
  values (v_uid, p_code, case when p_offer is null then 'aurex' else 'offer' end, v_until, now())
  on conflict (user_id, code) do update set expires_at = excluded.expires_at, source = excluded.source, created_at = now();
  -- ref = the code itself (the Play refund check finds what a look cost by it).
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, -v_price, 'spend', p_code);
  return jsonb_build_object('owned', true, 'expiresAt', v_until, 'duration', v_dur, 'aurex', v_bal);
end;
$$;

-- Refunds count offer buys as Aurex buys too.
create or replace function public._refund_play_purchase(p_token text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  p public.play_purchases;
  v_bal int;
  v_take int;
  v_short int;
  it record;
  v_removed text[] := '{}';
begin
  select * into p from public.play_purchases where purchase_token = p_token for update;
  if not found or p.state = 'refunded' then
    return jsonb_build_object('done', false);
  end if;
  update public.play_purchases set state = 'refunded', refunded_at = now() where purchase_token = p_token;

  select aurex into v_bal from public.profiles where id = p.user_id for update;
  v_take := least(coalesce(v_bal, 0), p.aurex);
  v_short := p.aurex - v_take;
  if v_take > 0 then
    update public.profiles set aurex = aurex - v_take, updated_at = now() where id = p.user_id;
    insert into public.aurex_ledger (user_id, delta, reason, ref) values (p.user_id, -v_take, 'refund', p.order_id);
  end if;

  for it in
    select o.code,
           coalesce((select -l.delta from public.aurex_ledger l
                      where l.user_id = o.user_id and l.reason = 'spend' and l.ref = o.code
                      order by l.created_at desc limit 1), 0) as paid
    from public.owned_items o
    where o.user_id = p.user_id and o.source in ('aurex', 'offer')
    order by o.created_at desc
  loop
    exit when v_short <= 0;
    delete from public.owned_items where user_id = p.user_id and code = it.code;
    v_removed := v_removed || it.code;
    v_short := v_short - it.paid;
  end loop;
  if v_short < 0 then
    update public.profiles set aurex = aurex + (-v_short), updated_at = now() where id = p.user_id;
    insert into public.aurex_ledger (user_id, delta, reason, ref) values (p.user_id, -v_short, 'refund', 'change:' || coalesce(p.order_id, ''));
  end if;

  return jsonb_build_object('done', true, 'taken', v_take, 'looks', to_jsonb(v_removed), 'unpaid', greatest(v_short, 0));
end;
$$;
revoke execute on function public._refund_play_purchase(text) from public, anon, authenticated;
grant execute on function public._refund_play_purchase(text) to service_role;

-- Wallet: balance, what I own (with end dates), passes, the durations on sale and the Aurex packs.
create or replace function public.my_wallet()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return jsonb_build_object(
    'aurex', (select aurex from public.profiles where id = v_uid),
    'owned', coalesce((select jsonb_agg(jsonb_build_object('code', o.code, 'kind', s.kind, 'key', s.item_key, 'expiresAt', o.expires_at) order by o.created_at)
                       from public.owned_items o join public.store_items s on s.code = o.code
                       where o.user_id = v_uid and (o.expires_at is null or o.expires_at > now())), '[]'::jsonb),
    'durations', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'days', days, 'factor', factor) order by sort)
                           from public.store_durations where active), '[]'::jsonb),
    'packs', coalesce((select jsonb_agg(jsonb_build_object('productId', product_id, 'aurex', aurex, 'bonus', bonus, 'price', price_inr) order by sort)
                       from public.aurex_packs where active), '[]'::jsonb));
end;
$$;

-- Offers on now (the app's pop-up and Profile → Offers).
create or replace function public.get_offers()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public._require_player();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', o.id, 'code', o.item_code, 'kind', s.kind, 'key', s.item_key, 'duration', o.duration,
             'price', o.price, 'was', public._item_price(o.item_code, o.duration),
             'title', o.title, 'titleTe', o.title_te, 'name', s.name, 'nameTe', s.name_te,
             'endsAt', o.ends_at, 'popup', o.popup) order by o.ends_at)
      from public.store_offers o join public.store_items s on s.code = o.item_code
     where o.active and s.active and s.built and now() between o.starts_at and o.ends_at), '[]'::jsonb);
end;
$$;

-- ─── Show card backs: the back itself (or its pack / pass) ──────────────────
create or replace function public.set_my_card_back(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text := nullif(btrim(coalesce(p_code, '')), '');
begin
  if v_code is not null then
    if not exists (select 1 from public.store_items
                    where code = v_code and ((kind = 'showBack' and built) or kind = 'bundle')) then
      raise exception 'INVALID_CARD_BACK' using errcode = 'P0001';
    end if;
    if not public._look_ok(v_uid, v_code) then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
  end if;
  update public.profiles
     set avatar_key = regexp_replace(avatar_key, '\|B(K[0-9]{2}|PK[0-9]{2})$', '') || coalesce('|B' || v_code, ''),
         updated_at = now()
   where id = v_uid;
  return public.get_me();
end;
$$;

-- Looks that ran out come off the profile (ring, badge, card back) — hourly.
create or replace function public._looks_expire()
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  p record;
  v_frame text;
  v_badge text;
  v_back text;
  v_new text;
  v_n int := 0;
begin
  for p in
    select id, avatar_key from public.profiles
     where role <> 'admin' and not premium_preview and avatar_key ~ '\|([FG][0-9]{2}|B)'
  loop
    v_frame := substring(p.avatar_key from '\|(F[0-9]{2})');
    v_badge := substring(p.avatar_key from '\|(G[0-9]{2})');
    v_back := substring(p.avatar_key from '\|B(K[0-9]{2}|PK[0-9]{2})$');
    if v_frame is not null and not public._look_ok(p.id, v_frame) then v_frame := null; end if;
    if v_badge is not null and not public._look_ok(p.id, v_badge) then v_badge := null; end if;
    if v_back is not null and not public._look_ok(p.id, v_back) then v_back := null; end if;
    v_new := public._avatar_compose(split_part(p.avatar_key, '|', 1), v_frame, v_badge) || coalesce('|B' || v_back, '');
    if v_new is distinct from p.avatar_key then
      update public.profiles set avatar_key = v_new, updated_at = now() where id = p.id;
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end;
$$;
revoke execute on function public._looks_expire() from public, anon, authenticated;
select cron.schedule('looks-expire', '17 * * * *', $c$select public._looks_expire()$c$);

-- ─── Create: premium boards need the board (or its pack / the pass) ─────────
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
  v_look int;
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
    v_look := least(33, greatest(0, coalesce((p_options ->> 'theme')::int, 0)));
    if not public._board_ok(v_uid, 'snakes', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'board', least(14, greatest(0, coalesce((p_options ->> 'board')::int, 0))),
      'theme', v_look,
      'icons', coalesce((p_options ->> 'icons')::boolean, true));
  elsif p_kind = 'chamma' then
    v_look := least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'chamma', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'start', case when p_options ->> 'start' = 'board' then 'board' else 'enter' end,
      'safe', case when p_options ->> 'safe' = 'straight' then 'straight' else 'corners' end,
      'teams', coalesce((p_options ->> 'teams')::boolean, false),
      'needCut', coalesce((p_options ->> 'needCut')::boolean, true),
      'look', v_look);
  elsif p_kind = 'draw' then
    v_look := least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'draw', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))),
      'look', v_look);
  elsif p_kind = 'spy' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(3, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'clueTime', least(60, greatest(10, coalesce((p_options ->> 'clueTime')::int, 25))),
      'voteTime', least(60, greatest(20, coalesce((p_options ->> 'voteTime')::int, 30))));
  elsif p_kind = 'biz' then
    v_look := least(30, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'biz', v_look) then v_look := 0; end if;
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
      'look', v_look);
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
  update public.party_games set title = nullif(left(btrim(regexp_replace(coalesce(p_options ->> 'title', ''), '[[:space:]]+', ' ', 'g')), 40), '')
   where id = v_id;
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;

-- ─── Ads: No-ads pass, daily bonus restart ───────────────────────────────────
create table public.ad_bonus_resets (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.ad_bonus_resets enable row level security;
revoke all on public.ad_bonus_resets from anon, authenticated;

create or replace function public._no_ads(p_uid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public._is_premium(p_uid) or public._owns(p_uid, 'NOADS');
$$;
revoke execute on function public._no_ads(uuid) from public, anon, authenticated;

create or replace function public._reward_ad(p_user uuid, p_tx text, p_unit text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s jsonb := (select settings from public.ad_settings where id = 1);
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_per int := coalesce((s #>> '{rewarded,perDay}')::int, 5);
  v_list jsonb := coalesce(s #> '{rewarded,coins}', '[50,50,50,50,50]'::jsonb);
  v_resets int;
  v_n int;
  v_coins int;
begin
  if not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('granted', false, 'reason', 'no_player');
  end if;
  perform 1 from public.profiles where id = p_user for update;  -- one reward at a time per player
  select coalesce(max(n), 0) into v_resets from public.ad_bonus_resets where user_id = p_user and day = v_day;
  select count(*) into v_n from public.ad_rewards where user_id = p_user and day = v_day;
  if v_n >= v_per * (1 + v_resets) then
    return jsonb_build_object('granted', false, 'reason', 'limit');
  end if;
  v_n := v_n - v_per * v_resets;  -- the step within this round
  v_coins := coalesce((v_list ->> least(v_n, jsonb_array_length(v_list) - 1))::int, 50);
  insert into public.ad_rewards (transaction_id, user_id, ad_unit, coins, day) values (p_tx, p_user, p_unit, v_coins, v_day)
  on conflict (transaction_id) do nothing;
  if not found then
    return jsonb_build_object('granted', false, 'reason', 'duplicate');
  end if;
  update public.profiles set coins = coins + v_coins, updated_at = now() where id = p_user;
  insert into public.coin_ledger (user_id, delta, reason, note) values (p_user, v_coins, 'ad', 'ad:' || left(p_tx, 60));
  return jsonb_build_object('granted', true, 'coins', v_coins);
end;
$$;
revoke execute on function public._reward_ad(uuid, text, text) from public, anon, authenticated;
grant execute on function public._reward_ad(uuid, text, text) to service_role;

create or replace function public.get_ad_config()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  s jsonb := (select settings from public.ad_settings where id = 1);
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_per int := coalesce((s #>> '{rewarded,perDay}')::int, 5);
  v_list jsonb := coalesce(s #> '{rewarded,coins}', '[50,50,50,50,50]'::jsonb);
  v_resets int;
  v_n int;
begin
  select coalesce(max(n), 0) into v_resets from public.ad_bonus_resets where user_id = v_uid and day = v_day;
  select count(*) - v_per * v_resets into v_n from public.ad_rewards where user_id = v_uid and day = v_day;
  return jsonb_build_object(
    'enabled', coalesce((s ->> 'enabled')::boolean, false), -- noAds hides banners / sponsored / full-screen in the app; the daily bonus stays
    'premium', public._is_premium(v_uid),
    'noAds', public._no_ads(v_uid),
    'testMode', coalesce((s ->> 'testMode')::boolean, true),
    'units', coalesce((select jsonb_object_agg(u ->> 'key', jsonb_build_object('unitId', u ->> 'unitId', 'on', coalesce((u ->> 'on')::boolean, false)))
                       from jsonb_array_elements(coalesce(s -> 'units', '[]'::jsonb)) u), '{}'::jsonb),
    'interstitial', coalesce(s -> 'interstitial', '{}'::jsonb),
    'sponsored', coalesce(s -> 'sponsored', '{"firstAfter": 3, "repeatEvery": 6}'::jsonb),
    'rewarded', jsonb_build_object(
      'perDay', v_per,
      'coins', v_list,
      'today', v_n,
      'resets', v_resets,
      'resetAurex', coalesce((s #>> '{rewarded,resetAurex}')::int, 10),
      'maxResets', coalesce((s #>> '{rewarded,maxResets}')::int, 3),
      'next', case when v_n < v_per then (v_list ->> least(v_n, jsonb_array_length(v_list) - 1))::int end));
end;
$$;

-- All of today's bonus ads watched: start them again for Aurex.
create or replace function public.reset_daily_bonus()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  s jsonb := (select settings from public.ad_settings where id = 1);
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_per int := coalesce((s #>> '{rewarded,perDay}')::int, 5);
  v_cost int := greatest(0, coalesce((s #>> '{rewarded,resetAurex}')::int, 10));
  v_max int := greatest(0, coalesce((s #>> '{rewarded,maxResets}')::int, 3));
  v_resets int;
  v_n int;
  v_bal int;
begin
  perform 1 from public.profiles where id = v_uid for update;
  select coalesce(max(n), 0) into v_resets from public.ad_bonus_resets where user_id = v_uid and day = v_day;
  select count(*) into v_n from public.ad_rewards where user_id = v_uid and day = v_day;
  if v_n < v_per * (1 + v_resets) then
    raise exception 'BONUS_NOT_DONE' using errcode = 'P0001';
  end if;
  if v_resets >= v_max then
    raise exception 'BONUS_RESET_LIMIT' using errcode = 'P0001';
  end if;
  update public.profiles set aurex = aurex - v_cost, updated_at = now() where id = v_uid and aurex >= v_cost
  returning aurex into v_bal;
  if not found then
    raise exception 'NOT_ENOUGH_AUREX' using errcode = 'P0001';
  end if;
  if v_cost > 0 then
    insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, -v_cost, 'spend', 'bonus-reset');
  end if;
  insert into public.ad_bonus_resets (user_id, day, n) values (v_uid, v_day, 1)
  on conflict (user_id, day) do update set n = public.ad_bonus_resets.n + 1;
  return jsonb_build_object('aurex', v_bal, 'resets', v_resets + 1);
end;
$$;

-- Owner's defaults: 5 × 50 coins, restart for 10 Aurex (3 a day), an ad after create / join.
update public.ad_settings
   set settings = jsonb_set(jsonb_set(jsonb_set(jsonb_set(settings,
         '{rewarded,coins}', '[50,50,50,50,50]'::jsonb),
         '{rewarded,resetAurex}', '10'::jsonb),
         '{rewarded,maxResets}', '3'::jsonb),
         '{interstitial,onCreateJoin}', 'true'::jsonb)
 where id = 1;

-- ─── Aurex packs 10 / 50 (Play products aurex_10, aurex_50) ─────────────────
insert into public.aurex_packs (product_id, aurex, bonus, price_inr, sort) values
  ('aurex_10', 10, 0, 10, -2),
  ('aurex_50', 50, 0, 49, -1)
on conflict (product_id) do nothing;

-- ─── Admin ───────────────────────────────────────────────────────────────────
create or replace function public.admin_get_store()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  return jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'kind', kind, 'key', item_key, 'name', name, 'nameTe', name_te, 'price', price_inr,
                         'salePrice', sale_price_inr, 'prices', prices, 'badge', badge, 'active', active, 'built', built, 'sort', sort, 'updatedAt', updated_at) order by sort)
                       from public.store_items), '[]'::jsonb),
    'durations', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'days', days, 'factor', factor, 'active', active) order by sort)
                           from public.store_durations), '[]'::jsonb),
    'plans', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'period', period, 'price', price_inr, 'perks', perks,
                         'active', active, 'sort', sort) order by sort) from public.store_plans), '[]'::jsonb),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', item_code, 'duration', duration, 'price', price, 'title', title, 'titleTe', title_te,
                         'startsAt', starts_at, 'endsAt', ends_at, 'popup', popup, 'active', active) order by ends_at desc)
                        from public.store_offers), '[]'::jsonb),
    'ads', (select settings from public.ad_settings where id = 1));
end;
$$;

-- Prices per duration for one item (null / missing = the default from the factor).
create or replace function public.admin_set_item_prices(p_code text, p_prices jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_clean jsonb := '{}'::jsonb;
  k text;
  v int;
begin
  if p_prices is null or jsonb_typeof(p_prices) <> 'object' then
    raise exception 'INVALID_STORE_ITEM' using errcode = 'P0001';
  end if;
  for k in select jsonb_object_keys(p_prices) loop
    if k not in ('1d', '1w', '1m', '3m', '6m', '1y', 'perm') then
      raise exception 'INVALID_STORE_ITEM' using errcode = 'P0001';
    end if;
    if jsonb_typeof(p_prices -> k) = 'number' then
      v := (p_prices ->> k)::int;
      if v not between 0 and 100000 then
        raise exception 'INVALID_STORE_ITEM' using errcode = 'P0001';
      end if;
      v_clean := v_clean || jsonb_build_object(k, v);
    end if;
  end loop;
  update public.store_items set prices = v_clean, updated_at = now() where code = p_code;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_id, action, target, details) values (v_admin, 'store.prices', p_code, v_clean);
end;
$$;

-- Which durations are on sale, and their default price factors.
create or replace function public.admin_set_durations(p_list jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  d jsonb;
begin
  if p_list is null or jsonb_typeof(p_list) <> 'array' then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  for d in select * from jsonb_array_elements(p_list) loop
    update public.store_durations
       set active = coalesce((d ->> 'active')::boolean, active),
           factor = coalesce(least(10, greatest(0.01, (d ->> 'factor')::numeric)), factor),
           updated_at = now()
     where code = d ->> 'code';
  end loop;
  if not exists (select 1 from public.store_durations where active) then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_id, action, target, details) values (v_admin, 'store.durations', 'store_durations', p_list);
end;
$$;

-- Create / change an offer (p.id missing = new).
create or replace function public.admin_save_offer(p jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_code text := p ->> 'code';
  v_dur text := coalesce(p ->> 'duration', 'perm');
  v_price int := (p ->> 'price')::int;
  v_start timestamptz := coalesce((p ->> 'startsAt')::timestamptz, now());
  v_end timestamptz := (p ->> 'endsAt')::timestamptz;
begin
  if not exists (select 1 from public.store_items where code = v_code)
     or not exists (select 1 from public.store_durations where code = v_dur)
     or ((select kind from public.store_items where code = v_code) = 'pass' and v_dur = 'perm')
     or v_price is null or v_price not between 0 and 100000
     or v_end is null or v_end <= v_start
     or length(coalesce(p ->> 'title', '')) > 60 or length(coalesce(p ->> 'titleTe', '')) > 80 then
    raise exception 'INVALID_OFFER' using errcode = 'P0001';
  end if;
  if v_id is null then
    insert into public.store_offers (item_code, duration, price, title, title_te, starts_at, ends_at, popup, active)
    values (v_code, v_dur, v_price, nullif(btrim(p ->> 'title'), ''), nullif(btrim(p ->> 'titleTe'), ''), v_start, v_end,
            coalesce((p ->> 'popup')::boolean, true), coalesce((p ->> 'active')::boolean, true))
    returning id into v_id;
  else
    update public.store_offers
       set item_code = v_code, duration = v_dur, price = v_price, title = nullif(btrim(p ->> 'title'), ''), title_te = nullif(btrim(p ->> 'titleTe'), ''),
           starts_at = v_start, ends_at = v_end, popup = coalesce((p ->> 'popup')::boolean, popup), active = coalesce((p ->> 'active')::boolean, active)
     where id = v_id;
    if not found then
      raise exception 'NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;
  insert into public.audit_log (actor_id, action, target, details) values (v_admin, 'store.offer', v_id::text, p);
  return v_id;
end;
$$;

create or replace function public.admin_delete_offer(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  delete from public.store_offers where id = p_id;
  insert into public.audit_log (actor_id, action, target, details) values (v_admin, 'store.offer.delete', p_id::text, '{}'::jsonb);
end;
$$;

revoke execute on function public.buy_store_item(text, text, uuid), public.my_wallet(), public.get_offers(), public.reset_daily_bonus(),
  public.get_ad_config(), public.set_my_card_back(text), public.create_party(text, int, int, jsonb),
  public.admin_get_store(), public.admin_set_item_prices(text, jsonb), public.admin_set_durations(jsonb),
  public.admin_save_offer(jsonb), public.admin_delete_offer(uuid) from public, anon;
grant execute on function public.buy_store_item(text, text, uuid), public.my_wallet(), public.get_offers(), public.reset_daily_bonus(),
  public.get_ad_config(), public.set_my_card_back(text), public.create_party(text, int, int, jsonb),
  public.admin_get_store(), public.admin_set_item_prices(text, jsonb), public.admin_set_durations(jsonb),
  public.admin_save_offer(jsonb), public.admin_delete_offer(uuid) to authenticated;
