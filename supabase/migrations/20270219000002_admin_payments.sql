-- Admin site → Payments (owner, 2026-12-16): every Google Play Aurex purchase (₹) and every Aurex
-- spend (looks, Premium, ticket picks, daily-bonus restarts), newest first, with totals.

create or replace function public.admin_list_payments(p_kind text default 'all', p_search text default null, p_limit integer default 100, p_offset integer default 0)
returns jsonb
language plpgsql
stable security definer
set search_path = ''
as $$
declare
  v_q text := nullif(trim(coalesce(p_search, '')), '');
  v_rows jsonb;
  v_totals jsonb;
begin
  perform public._require_admin();
  with money as (
    select 'money'::text as kind, pp.created_at as at, pp.user_id, pp.product_id as item, pp.order_id as ref,
           coalesce(ap.price_inr, 0) as inr, pp.aurex as aurex,
           case when pp.refunded_at is not null then 'refunded' else pp.state end as status
      from public.play_purchases pp left join public.aurex_packs ap on ap.product_id = pp.product_id
  ), spends as (
    select 'aurex'::text, l.created_at, l.user_id,
           case when l.reason = 'premium' then 'premium:' || coalesce(l.ref, '')
                when l.ref like 'tickets:%' then 'tickets'
                when l.ref like 'offer%' or l.ref like 'refresh%' then l.ref
                else coalesce(l.ref, l.reason) end,
           l.ref, 0, -l.delta, l.reason
      from public.aurex_ledger l where l.reason in ('spend', 'premium')
  ), allrows as (
    select * from money union all select * from spends
  ), filtered as (
    select a.*, p.display_name as name, p.phone, p.avatar_key
      from allrows a left join public.profiles p on p.id = a.user_id
     where (p_kind = 'all' or a.kind = p_kind)
       and (v_q is null or p.display_name ilike '%' || v_q || '%' or p.phone like '%' || v_q || '%' or a.item ilike '%' || v_q || '%' or coalesce(a.ref, '') ilike '%' || v_q || '%')
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'at', at, 'userId', user_id, 'name', name, 'phone', phone, 'avatarKey', avatar_key,
                                               'item', item, 'ref', ref, 'inr', inr, 'aurex', aurex, 'status', status) order by at desc), '[]'::jsonb)
    into v_rows
    from (select * from filtered order by at desc limit least(greatest(coalesce(p_limit, 100), 1), 500) offset greatest(coalesce(p_offset, 0), 0)) x;

  select jsonb_build_object(
    'revenueInr', coalesce(sum(case when pp.refunded_at is null then ap.price_inr end), 0),
    'refundedInr', coalesce(sum(case when pp.refunded_at is not null then ap.price_inr end), 0),
    'purchases', count(*),
    'buyers', count(distinct pp.user_id),
    'last30Inr', coalesce(sum(case when pp.refunded_at is null and pp.created_at > now() - interval '30 days' then ap.price_inr end), 0),
    'aurexSold', coalesce(sum(case when pp.refunded_at is null then pp.aurex end), 0),
    'aurexSpent', (select coalesce(-sum(delta), 0) from public.aurex_ledger where reason in ('spend', 'premium')),
    'premiumMembers', (select count(*) from public.profiles where premium_until > now()))
    into v_totals
    from public.play_purchases pp left join public.aurex_packs ap on ap.product_id = pp.product_id;

  return jsonb_build_object('rows', v_rows, 'totals', v_totals);
end;
$$;
grant execute on function public.admin_list_payments(text, text, integer, integer) to authenticated;
