-- Offers with several times (owner, 2026-12-14): one offer = one look, with its own offer price for each
-- time the admin picks (e.g. 1 month 59, 3 months 149). Only one running / coming offer per look.
-- duration / price stay as the first (shortest) time for older apps.

alter table public.store_offers add column prices jsonb;
update public.store_offers set prices = jsonb_build_object(duration, price) where prices is null;

create or replace function public._offer_prices(p_prices jsonb, p_code text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('duration', d.code, 'price', (p_prices ->> d.code)::int,
                                               'was', public._item_price(p_code, d.code)) order by d.sort), '[]'::jsonb)
    from public.store_durations d
   where p_prices ? d.code;
$$;
revoke execute on function public._offer_prices(jsonb, text) from public, anon, authenticated;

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
             'prices', public._offer_prices(coalesce(o.prices, jsonb_build_object(o.duration, o.price)), o.item_code),
             'title', o.title, 'titleTe', o.title_te, 'name', s.name, 'nameTe', s.name_te,
             'endsAt', o.ends_at, 'popup', o.popup) order by o.ends_at)
      from public.store_offers o join public.store_items s on s.code = o.item_code
     where o.active and s.active and s.built and now() between o.starts_at and o.ends_at), '[]'::jsonb);
end;
$$;

create or replace function public.admin_save_offer(p jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_code text := p ->> 'code';
  v_kind text := (select kind from public.store_items where code = p ->> 'code');
  v_prices jsonb := coalesce(p -> 'prices', case when p ? 'duration' then jsonb_build_object(p ->> 'duration', (p ->> 'price')::int) end);
  v_clean jsonb := '{}'::jsonb;
  v_dur text;
  v_price int;
  v_start timestamptz := coalesce((p ->> 'startsAt')::timestamptz, now());
  v_end timestamptz := (p ->> 'endsAt')::timestamptz;
  k text;
begin
  if v_kind is null or v_prices is null or jsonb_typeof(v_prices) <> 'object'
     or v_end is null or v_end <= v_start
     or length(coalesce(p ->> 'title', '')) > 60 then
    raise exception 'INVALID_OFFER' using errcode = 'P0001';
  end if;
  for k in select jsonb_object_keys(v_prices) loop
    if not exists (select 1 from public.store_durations where code = k) or (v_kind = 'pass' and k = 'perm')
       or jsonb_typeof(v_prices -> k) <> 'number' or (v_prices ->> k)::numeric not between 0 and 100000 then
      raise exception 'INVALID_OFFER' using errcode = 'P0001';
    end if;
    v_clean := v_clean || jsonb_build_object(k, round((v_prices ->> k)::numeric)::int);
  end loop;
  if v_clean = '{}'::jsonb then
    raise exception 'INVALID_OFFER' using errcode = 'P0001';
  end if;
  -- One running or coming offer per look.
  if exists (select 1 from public.store_offers where item_code = v_code and ends_at > now() and id is distinct from v_id) then
    raise exception 'OFFER_EXISTS' using errcode = 'P0001';
  end if;
  select d.code, (v_clean ->> d.code)::int into v_dur, v_price
    from public.store_durations d where v_clean ? d.code order by d.sort limit 1;
  if v_id is null then
    insert into public.store_offers (item_code, duration, price, prices, title, starts_at, ends_at, popup, active)
    values (v_code, v_dur, v_price, v_clean, nullif(btrim(p ->> 'title'), ''), v_start, v_end, coalesce((p ->> 'popup')::boolean, true), true)
    returning id into v_id;
  else
    update public.store_offers
       set item_code = v_code, duration = v_dur, price = v_price, prices = v_clean, title = nullif(btrim(p ->> 'title'), ''),
           starts_at = v_start, ends_at = v_end, popup = coalesce((p ->> 'popup')::boolean, popup), active = true
     where id = v_id;
    if not found then
      raise exception 'NOT_FOUND' using errcode = 'P0001';
    end if;
  end if;
  insert into public.audit_log (actor_id, action, target, details) values (v_admin, 'store.offer', v_id::text, p);
  return v_id;
end;
$$;

create or replace function public.admin_get_store()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  return jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'kind', kind, 'key', item_key, 'name', name, 'nameTe', name_te, 'price', price_inr,
                         'salePrice', sale_price_inr, 'prices', prices, 'durOn', dur_on, 'badge', badge, 'active', active, 'built', built, 'sort', sort, 'updatedAt', updated_at) order by sort)
                       from public.store_items), '[]'::jsonb),
    'durations', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'days', days, 'factor', factor, 'active', active) order by sort)
                           from public.store_durations), '[]'::jsonb),
    'plans', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'period', period, 'price', price_inr, 'perks', perks,
                         'active', active, 'sort', sort) order by sort) from public.store_plans), '[]'::jsonb),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', item_code, 'duration', duration, 'price', price,
                         'prices', coalesce(prices, jsonb_build_object(duration, price)), 'title', title, 'titleTe', title_te,
                         'startsAt', starts_at, 'endsAt', ends_at, 'popup', popup, 'active', active) order by ends_at desc)
                        from public.store_offers), '[]'::jsonb),
    'ads', (select settings from public.ad_settings where id = 1));
end;
$$;

-- Buying an offer: the time the player picked, at that time's offer price (older apps send the first time).
create or replace function public.buy_store_item(p_code text, p_duration text default 'perm', p_offer uuid default null)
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
    if o.prices ? v_dur then
      v_price := (o.prices ->> v_dur)::int;
    else
      v_dur := o.duration;
      v_price := o.price;
    end if;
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
  v_until := case when d.days is null then null
                  else greatest(now(), coalesce(v_have.expires_at, now())) + make_interval(days => d.days) end;
  insert into public.owned_items (user_id, code, source, expires_at, created_at)
  values (v_uid, p_code, case when p_offer is null then 'aurex' else 'offer' end, v_until, now())
  on conflict (user_id, code) do update set expires_at = excluded.expires_at, source = excluded.source, created_at = now();
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, -v_price, 'spend', p_code);
  return jsonb_build_object('owned', true, 'expiresAt', v_until, 'duration', v_dur, 'aurex', v_bal);
end;
$$;
