-- Aurex (bought with Google Play Billing), host "Notify" push, rewarded ads (owner, 2026-12-12).
-- The server is the authority everywhere:
--   * Aurex is credited only by the verify-purchase Edge Function after Google confirms the purchase
--     (service role → _credit_play_purchase, idempotent on the purchase token).
--   * Ad coins are given only by the admob-ssv Edge Function after AdMob's signed callback
--     (service role → _reward_ad, idempotent on AdMob's transaction id, daily limit).
--   * Notify texts are built here for the player's own step and language; the notify-player
--     Edge Function only delivers them (FCM) — tokens never reach a client.

-- ─── Aurex wallet ─────────────────────────────────────────────────────────────
alter table public.profiles add column if not exists aurex int not null default 0 check (aurex >= 0);

create table public.aurex_packs (
  product_id text primary key check (product_id ~ '^[a-z0-9_.]{3,60}$'),
  aurex int not null check (aurex > 0),
  bonus int not null default 0 check (bonus >= 0),
  price_inr int not null check (price_inr > 0),
  active boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.aurex_packs enable row level security;
create policy aurex_packs_read on public.aurex_packs for select to authenticated using (true);
grant select on public.aurex_packs to authenticated;
insert into public.aurex_packs (product_id, aurex, bonus, price_inr, sort) values
  ('aurex_100', 100, 0, 99, 1),
  ('aurex_250', 250, 25, 249, 2),
  ('aurex_550', 550, 75, 499, 3),
  ('aurex_1200', 1200, 200, 999, 4);

create table public.aurex_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null,
  reason text not null check (reason in ('purchase', 'spend', 'refund', 'admin')),
  ref text,
  created_at timestamptz not null default now()
);
create index aurex_ledger_user_idx on public.aurex_ledger (user_id, created_at desc);
alter table public.aurex_ledger enable row level security;
revoke all on public.aurex_ledger from anon, authenticated;

create table public.play_purchases (
  purchase_token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id text not null,
  order_id text,
  aurex int not null,
  state text not null default 'credited' check (state in ('credited', 'refunded')),
  raw jsonb,
  created_at timestamptz not null default now(),
  refunded_at timestamptz
);
create index play_purchases_user_idx on public.play_purchases (user_id, created_at desc);
alter table public.play_purchases enable row level security;
revoke all on public.play_purchases from anon, authenticated;

create table public.owned_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text not null references public.store_items (code) on delete cascade,
  source text not null default 'aurex' check (source in ('aurex', 'admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, code)
);
create index owned_items_code_idx on public.owned_items (code);
alter table public.owned_items enable row level security;
revoke all on public.owned_items from anon, authenticated;

-- Called only by the verify-purchase Edge Function once Google says the purchase is real.
create or replace function public._credit_play_purchase(p_user uuid, p_token text, p_product text, p_order text, p_raw jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_pack public.aurex_packs;
  v_total int;
  v_owner uuid;
  v_bal int;
begin
  select * into v_pack from public.aurex_packs where product_id = p_product;
  if not found then
    raise exception 'UNKNOWN_PRODUCT' using errcode = 'P0001';
  end if;
  v_total := v_pack.aurex + v_pack.bonus;
  insert into public.play_purchases (purchase_token, user_id, product_id, order_id, aurex, raw)
  values (p_token, p_user, p_product, p_order, v_total, p_raw)
  on conflict (purchase_token) do nothing;
  if not found then
    select user_id into v_owner from public.play_purchases where purchase_token = p_token;
    if v_owner <> p_user then
      raise exception 'PURCHASE_OTHER_ACCOUNT' using errcode = 'P0001';
    end if;
    return jsonb_build_object('credited', false, 'already', true, 'aurex', (select aurex from public.profiles where id = p_user));
  end if;
  update public.profiles set aurex = aurex + v_total, updated_at = now() where id = p_user returning aurex into v_bal;
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (p_user, v_total, 'purchase', p_order);
  return jsonb_build_object('credited', true, 'added', v_total, 'aurex', v_bal);
end;
$$;

-- A refunded / voided purchase takes back what is left of it (never below 0).
create or replace function public._refund_play_purchase(p_token text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  p public.play_purchases;
  v_take int;
begin
  select * into p from public.play_purchases where purchase_token = p_token for update;
  if not found or p.state = 'refunded' then
    return;
  end if;
  update public.play_purchases set state = 'refunded', refunded_at = now() where purchase_token = p_token;
  select least(aurex, p.aurex) into v_take from public.profiles where id = p.user_id for update;
  update public.profiles set aurex = aurex - v_take, updated_at = now() where id = p.user_id;
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (p.user_id, -v_take, 'refund', p.order_id);
end;
$$;

revoke execute on function public._credit_play_purchase(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public._refund_play_purchase(text) from public, anon, authenticated;
grant execute on function public._credit_play_purchase(uuid, text, text, text, jsonb) to service_role;
grant execute on function public._refund_play_purchase(text) to service_role;

-- Spend Aurex on a look (only shown items that are built; sale price wins).
create or replace function public.buy_store_item(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  it public.store_items;
  v_price int;
  v_bal int;
begin
  select * into it from public.store_items where code = p_code and active and built;
  if not found then
    raise exception 'ITEM_NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.owned_items where user_id = v_uid and code = p_code) then
    return jsonb_build_object('owned', true, 'already', true, 'aurex', (select aurex from public.profiles where id = v_uid));
  end if;
  v_price := coalesce(it.sale_price_inr, it.price_inr);
  update public.profiles set aurex = aurex - v_price, updated_at = now()
  where id = v_uid and aurex >= v_price
  returning aurex into v_bal;
  if not found then
    raise exception 'NOT_ENOUGH_AUREX' using errcode = 'P0001';
  end if;
  insert into public.owned_items (user_id, code, source) values (v_uid, p_code, 'aurex');
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, -v_price, 'spend', p_code);
  return jsonb_build_object('owned', true, 'aurex', v_bal);
end;
$$;

create or replace function public.my_wallet()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return jsonb_build_object(
    'aurex', (select aurex from public.profiles where id = v_uid),
    'owned', coalesce((select jsonb_agg(jsonb_build_object('code', o.code, 'kind', s.kind, 'key', s.item_key) order by o.created_at)
                       from public.owned_items o join public.store_items s on s.code = o.code where o.user_id = v_uid), '[]'::jsonb),
    'packs', coalesce((select jsonb_agg(jsonb_build_object('productId', product_id, 'aurex', aurex, 'bonus', bonus, 'price', price_inr) order by sort)
                       from public.aurex_packs where active), '[]'::jsonb));
end;
$$;

grant execute on function public.buy_store_item(text) to authenticated;
grant execute on function public.my_wallet() to authenticated;

-- Admin: give / take Aurex by hand (support cases), audit-logged.
create or replace function public.admin_adjust_aurex(p_user uuid, p_delta int, p_note text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_bal int;
begin
  perform public._require_admin();
  if p_delta is null or p_delta = 0 or abs(p_delta) > 100000 then
    raise exception 'INVALID_AMOUNT' using errcode = 'P0001';
  end if;
  update public.profiles set aurex = greatest(0, aurex + p_delta), updated_at = now() where id = p_user returning aurex into v_bal;
  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (p_user, p_delta, 'admin', left(coalesce(p_note, ''), 120));
  insert into public.audit_log (actor_id, action, target, details)
  values (auth.uid(), 'player.aurex', p_user::text, jsonb_build_object('delta', p_delta, 'note', p_note));
  return jsonb_build_object('aurex', v_bal);
end;
$$;
grant execute on function public.admin_adjust_aurex(uuid, int, text) to authenticated;

-- ─── Host "Notify" a player who has not taken tickets / is not ready ──────────
create table public.notify_log (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  sent_by uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('tickets', 'ready')),
  created_at timestamptz not null default now()
);
create index notify_log_target_idx on public.notify_log (target_id, room_id, created_at desc);
create index notify_log_sender_idx on public.notify_log (sent_by, created_at desc);
alter table public.notify_log enable row level security;
revoke all on public.notify_log from anon, authenticated;

-- Builds the reminder for exactly this player's step, in their language. No tokens are returned:
-- the notify-player Edge Function calls this with the host's own login, then delivers it.
create or replace function public.prepare_notify(p_room uuid, p_user uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  r public.rooms;
  g public.games;
  v_kind text;
  v_lang text;
  v_host text;
  v_title text;
  v_body text;
  v_room text;
begin
  select * into r from public.rooms where id = p_room;
  if not found then
    raise exception 'ROOM_NOT_FOUND' using errcode = 'P0001';
  end if;
  if r.host_id <> v_uid then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  if p_user = v_uid or not exists (select 1 from public.room_members where room_id = p_room and user_id = p_user) then
    raise exception 'PLAYER_NOT_FOUND' using errcode = 'P0001';
  end if;
  select * into g from public.games where id = r.current_game_id;
  if not found or g.status <> 'lobby' or g.phase not in ('tickets', 'ready') then
    raise exception 'NOTHING_TO_NOTIFY' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.tickets where game_id = g.id and user_id = p_user) then
    v_kind := 'tickets';
  elsif g.phase = 'ready' and not exists (select 1 from public.game_ready where game_id = g.id and user_id = p_user) then
    v_kind := 'ready';
  else
    raise exception 'NOTHING_TO_NOTIFY' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.notify_log where target_id = p_user and room_id = p_room and created_at > now() - interval '60 seconds') then
    raise exception 'NOTIFY_TOO_SOON' using errcode = 'P0001';
  end if;
  if (select count(*) from public.notify_log where sent_by = v_uid and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'NOTIFY_TOO_SOON' using errcode = 'P0001';
  end if;
  insert into public.notify_log (room_id, target_id, sent_by, kind) values (p_room, p_user, v_uid, v_kind);

  select language::text into v_lang from public.profiles where id = p_user;
  select display_name into v_host from public.profiles where id = v_uid;
  v_room := r.title;
  if v_lang = 'te' then
    v_title := case v_kind when 'tickets' then '🎫 టికెట్లు తీసుకోండి' else '✅ సిద్ధం అని నొక్కండి' end;
    v_body := format('"%s" లో గేమ్ %s కోసం మీరు %s %s ఎదురుచూస్తున్నారు.', v_room, g.game_no,
      case v_kind when 'tickets' then 'టికెట్లు తీసుకోవాలని' else 'సిద్ధం కావాలని' end, v_host);
  else
    v_title := case v_kind when 'tickets' then '🎫 Take your tickets' else '✅ Tap I''m ready' end;
    v_body := format('%s is waiting for you to %s in "%s" — game %s.', v_host,
      case v_kind when 'tickets' then 'take your tickets' else 'get ready' end, v_room, g.game_no);
  end if;
  return jsonb_build_object('targetId', p_user, 'kind', v_kind, 'title', v_title, 'body', v_body,
    'data', jsonb_build_object('type', 'room', 'roomId', p_room, 'code', r.code));
end;
$$;
grant execute on function public.prepare_notify(uuid, uuid) to authenticated;

-- ─── Rewarded ads (coins) ─────────────────────────────────────────────────────
alter table public.coin_ledger drop constraint if exists coin_ledger_reason_check;
alter table public.coin_ledger add constraint coin_ledger_reason_check check (reason in ('welcome', 'ticket', 'refund', 'prize', 'admin', 'ad'));

create table public.ad_rewards (
  transaction_id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  ad_unit text,
  coins int not null,
  day date not null,
  created_at timestamptz not null default now()
);
create index ad_rewards_user_day_idx on public.ad_rewards (user_id, day);
alter table public.ad_rewards enable row level security;
revoke all on public.ad_rewards from anon, authenticated;

-- Called only by the admob-ssv Edge Function after it checked AdMob's signature.
create or replace function public._reward_ad(p_user uuid, p_tx text, p_unit text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s jsonb := (select settings from public.ad_settings where id = 1);
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_per int := coalesce((s #>> '{rewarded,perDay}')::int, 5);
  v_list jsonb := coalesce(s #> '{rewarded,coins}', '[50,100,150,200,250]'::jsonb);
  v_n int;
  v_coins int;
begin
  if not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('granted', false, 'reason', 'no_player');
  end if;
  perform 1 from public.profiles where id = p_user for update;  -- one reward at a time per player
  select count(*) into v_n from public.ad_rewards where user_id = p_user and day = v_day;
  if v_n >= v_per then
    return jsonb_build_object('granted', false, 'reason', 'limit');
  end if;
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

-- What the app needs to show ads (no admin-only fields) + my rewarded progress today.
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
    'enabled', coalesce((s ->> 'enabled')::boolean, false),
    'testMode', coalesce((s ->> 'testMode')::boolean, true),
    'units', coalesce((select jsonb_object_agg(u ->> 'key', jsonb_build_object('unitId', u ->> 'unitId', 'on', coalesce((u ->> 'on')::boolean, false)))
                       from jsonb_array_elements(coalesce(s -> 'units', '[]'::jsonb)) u), '{}'::jsonb),
    'interstitial', coalesce(s -> 'interstitial', '{}'::jsonb),
    'rewarded', jsonb_build_object(
      'perDay', coalesce((s #>> '{rewarded,perDay}')::int, 5),
      'coins', v_list,
      'today', v_n,
      'next', case when v_n < coalesce((s #>> '{rewarded,perDay}')::int, 5)
                   then (v_list ->> least(v_n, jsonb_array_length(v_list) - 1))::int end));
end;
$$;
grant execute on function public.get_ad_config() to authenticated;

-- Push tokens are FCM device tokens from build 1.2.0 on (old Expo tokens never delivered).
delete from public.push_tokens where token like 'ExponentPushToken%';

-- Service role (Edge Functions) reads tokens and removes dead ones.
grant select, delete on public.push_tokens to service_role;
