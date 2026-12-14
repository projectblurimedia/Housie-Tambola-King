-- Premium bought with Aurex (owner, 2026-12-14: no more "Coming soon").
-- store_plans.price_inr is the plan's price in Aurex (1 AX = ₹1). Buying again adds the time to what is left.
update public.store_plans set active = true where code in ('X05', 'X06');

alter table public.aurex_ledger drop constraint if exists aurex_ledger_reason_check;
alter table public.aurex_ledger add constraint aurex_ledger_reason_check check (reason in ('purchase', 'spend', 'refund', 'admin', 'premium'));

create function public.buy_premium(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  pl public.store_plans;
  v_bal int;
  v_until timestamptz;
begin
  select * into pl from public.store_plans where code = p_code and active and period in ('month', 'year');
  if not found then
    raise exception 'ITEM_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform 1 from public.profiles where id = v_uid for update;
  update public.profiles set aurex = aurex - pl.price_inr, updated_at = now()
   where id = v_uid and aurex >= pl.price_inr
  returning aurex into v_bal;
  if not found then
    raise exception 'NOT_ENOUGH_AUREX' using errcode = 'P0001';
  end if;
  update public.profiles
     set premium_until = greatest(now(), coalesce(premium_until, now()))
                         + case when pl.period = 'year' then interval '365 days' else interval '30 days' end
   where id = v_uid
  returning premium_until into v_until;
  insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, -pl.price_inr, 'premium', p_code);
  return public.my_premium() || jsonb_build_object('aurex', v_bal);
end;
$$;
revoke execute on function public.buy_premium(text) from public, anon;
grant execute on function public.buy_premium(text) to authenticated;
