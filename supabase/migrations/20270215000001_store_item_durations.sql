-- Each look can switch each time on or off by itself (owner, 2026-12-14): store_items.dur_on
-- {"3m": true, "1d": false} overrides the Store-wide switch of that time for this item only.
alter table public.store_items add column if not exists dur_on jsonb;

create or replace function public._item_price(p_code text, p_dur text)
returns int
language plpgsql stable security definer set search_path = ''
as $$
declare
  it public.store_items;
  d public.store_durations;
begin
  select * into it from public.store_items where code = p_code;
  select * into d from public.store_durations where code = p_dur;
  if it.code is null or d.code is null or (it.kind = 'pass' and p_dur = 'perm') then
    return null;
  end if;
  -- on for this item? its own switch first, else the Store-wide one
  if not coalesce((it.dur_on ->> p_dur)::boolean, d.active) then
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

-- The wallet now lists every time with its Store-wide switch (the app applies each item's own switch).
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
    'durations', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'days', days, 'factor', factor, 'active', active) order by sort)
                           from public.store_durations), '[]'::jsonb),
    'packs', coalesce((select jsonb_agg(jsonb_build_object('productId', product_id, 'aurex', aurex, 'bonus', bonus, 'price', price_inr) order by sort)
                       from public.aurex_packs where active), '[]'::jsonb));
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
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'code', item_code, 'duration', duration, 'price', price, 'title', title, 'titleTe', title_te,
                         'startsAt', starts_at, 'endsAt', ends_at, 'popup', popup, 'active', active) order by ends_at desc)
                        from public.store_offers), '[]'::jsonb),
    'ads', (select settings from public.ad_settings where id = 1));
end;
$$;

-- One item's own on / off per time ({} = follow the Store-wide switches).
create or replace function public.admin_set_item_durations(p_code text, p_on jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
  v_clean jsonb := '{}'::jsonb;
  k text;
begin
  if p_on is null or jsonb_typeof(p_on) <> 'object' then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  for k in select jsonb_object_keys(p_on) loop
    if k not in ('1d', '1w', '1m', '3m', '6m', '1y', 'perm') or jsonb_typeof(p_on -> k) <> 'boolean' then
      raise exception 'INVALID_INPUT' using errcode = 'P0001';
    end if;
    v_clean := v_clean || jsonb_build_object(k, (p_on ->> k)::boolean);
  end loop;
  update public.store_items set dur_on = nullif(v_clean, '{}'::jsonb), updated_at = now() where code = p_code;
  if not found then
    raise exception 'ITEM_NOT_FOUND' using errcode = 'P0001';
  end if;
  insert into public.audit_log (actor_id, action, target, details) values (v_admin, 'store.durations.item', p_code, v_clean);
end;
$$;
grant execute on function public.admin_set_item_durations(text, jsonb) to authenticated;
