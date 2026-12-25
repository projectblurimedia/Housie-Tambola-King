-- Auto strike for money can be switched off (owner, 2026-12-25): app_settings.auto_strike_paid.
-- Off (the default now) = Auto strike is free for everyone and the AUTO pass is not sold; on = the
-- 2026-12-24 rules (admin, Premium, marked accounts or a bought AUTO pass).

alter table public.app_settings add column if not exists auto_strike_paid boolean not null default false;

create or replace function public._auto_strike(p_uid uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'ok', not s.paid or p.role = 'admin' or p.auto_strike_free or public._is_premium(p.id) or public._owns(p.id, 'AUTO'),
    'paid', s.paid,
    'reason', case
      when not s.paid then 'freeForAll'
      when p.role = 'admin' then 'admin'
      when p.auto_strike_free then 'free'
      when public._is_premium(p.id) then 'premium'
      when public._owns(p.id, 'AUTO') then 'pass'
    end,
    'until', (select max(o.expires_at) from public.owned_items o
               where o.user_id = p.id and o.code = 'AUTO' and o.expires_at > now()),
    'price', public._item_price('AUTO', '1d'))
  from public.profiles p
  cross join (select coalesce((select a.auto_strike_paid from public.app_settings a where a.id = 1), false) as paid) s
  where p.id = p_uid;
$$;
revoke execute on function public._auto_strike(uuid) from public, anon, authenticated;

-- While Auto strike is free the AUTO pass cannot be bought.
create or replace function public._auto_strike_paid()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select a.auto_strike_paid from public.app_settings a where a.id = 1), false) $$;
revoke execute on function public._auto_strike_paid() from public, anon, authenticated;

create or replace function public.admin_set_auto_strike_paid(p_on boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  update public.app_settings set auto_strike_paid = coalesce(p_on, false), updated_at = now() where id = 1;
  perform public._store_changed();
  return jsonb_build_object('autoStrikePaid', coalesce(p_on, false));
end;
$$;
revoke execute on function public.admin_set_auto_strike_paid(boolean) from public, anon;
grant execute on function public.admin_set_auto_strike_paid(boolean) to authenticated;

create or replace function public.admin_get_auto_strike_paid()
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  return public._auto_strike_paid();
end;
$$;
revoke execute on function public.admin_get_auto_strike_paid() from public, anon;
grant execute on function public.admin_get_auto_strike_paid() to authenticated;
