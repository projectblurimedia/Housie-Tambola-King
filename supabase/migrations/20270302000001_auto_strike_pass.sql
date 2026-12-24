-- Auto strike becomes premium (owner, 2026-12-24).
-- Free for admins, Premium members and accounts the admin marks (profiles.auto_strike_free, admin site →
-- Players → "Free Auto strike"); everyone else buys the AUTO pass: 24 hours for 25 Aurex. The price is the
-- store row's 1-day price, so the admin changes it on the Store page like any other pass.

alter table public.profiles add column if not exists auto_strike_free boolean not null default false;

insert into public.store_items (code, kind, item_key, name, name_te, price_inr, prices, dur_on, active, built, sort)
values ('AUTO', 'pass', 'auto', 'Auto strike', 'ఆటో స్ట్రైక్', 25, '{"1d": 25}'::jsonb,
        '{"1d": true, "1w": false, "1m": false, "3m": false, "6m": false, "1y": false}'::jsonb, true, true, -18)
on conflict (code) do nothing;

-- May this player use Auto strike now, and why.
create or replace function public._auto_strike(p_uid uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'ok', p.role = 'admin' or p.auto_strike_free or public._is_premium(p.id) or public._owns(p.id, 'AUTO'),
    'reason', case
      when p.role = 'admin' then 'admin'
      when p.auto_strike_free then 'free'
      when public._is_premium(p.id) then 'premium'
      when public._owns(p.id, 'AUTO') then 'pass'
    end,
    'until', (select max(o.expires_at) from public.owned_items o
               where o.user_id = p.id and o.code = 'AUTO' and o.expires_at > now()),
    'price', public._item_price('AUTO', '1d'))
  from public.profiles p where p.id = p_uid;
$$;
revoke execute on function public._auto_strike(uuid) from public, anon, authenticated;

create or replace function public.my_auto_strike()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
begin
  return public._auto_strike(v_uid);
end;
$$;
revoke execute on function public.my_auto_strike() from public, anon;
grant execute on function public.my_auto_strike() to authenticated;

create or replace function public.admin_set_auto_strike_free(p_user uuid, p_on boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  update public.profiles set auto_strike_free = coalesce(p_on, false), updated_at = now() where id = p_user;
  if not found then
    raise exception 'PROFILE_NOT_FOUND' using errcode = 'P0001';
  end if;
  return jsonb_build_object('autoStrikeFree', coalesce(p_on, false));
end;
$$;
revoke execute on function public.admin_set_auto_strike_free(uuid, boolean) from public, anon;
grant execute on function public.admin_set_auto_strike_free(uuid, boolean) to authenticated;
