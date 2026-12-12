-- Google Play refunds take Aurex back (owner, 2026-12-12).
-- Every 3 hours pg_cron (through pg_net) calls the play-refunds Edge Function, which reads Google's
-- "voided purchases" list (refunds, chargebacks, cancelled orders of the last 30 days) and calls
-- _refund_play_purchase for each one. That is idempotent (a purchase is refunded once) and:
--   1. takes the pack's Aurex back from the balance, as far as it goes;
--   2. if the Aurex was already spent, takes back looks bought with Aurex, newest first, until the
--      refund is covered (a look that cost more than what was still owed gives the difference back).
-- The cron call carries a key kept in Supabase Vault (never in this public repo); the function
-- checks it against its own secret PLAY_REFUND_CRON_KEY.

create extension if not exists pg_net;

drop function if exists public._refund_play_purchase(text);
create function public._refund_play_purchase(p_token text)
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

  -- The Aurex was spent: take back looks bought with Aurex (newest first) until the refund is covered.
  for it in
    select o.code,
           coalesce((select -l.delta from public.aurex_ledger l
                      where l.user_id = o.user_id and l.reason = 'spend' and l.ref = o.code
                      order by l.created_at desc limit 1), 0) as paid
    from public.owned_items o
    where o.user_id = p.user_id and o.source = 'aurex'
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

-- Cron entry point: calls the Edge Function with the Vault key (skips quietly until the key exists).
create or replace function public._run_play_refund_check()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_key text;
begin
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'play_refund_cron_key';
  if v_key is null then
    return;
  end if;
  perform net.http_post(
    url := 'https://lpquvqgguvwfmualfkkl.supabase.co/functions/v1/play-refunds',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', v_key),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;
revoke execute on function public._run_play_refund_check() from public, anon, authenticated;

select cron.unschedule('play-refund-check') where exists (select 1 from cron.job where jobname = 'play-refund-check');
select cron.schedule('play-refund-check', '15 */3 * * *', 'select public._run_play_refund_check()');
