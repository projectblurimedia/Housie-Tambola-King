-- Rewarded ads in TEST mode (owner, 2026-12-13): the app shows Google's sample test ads then, and
-- AdMob sends its server-side "watched" callback only for our real ad units — so a test ad never
-- reached admob-ssv and no coins came. While the admin Ads page has test mode ON, the phone may
-- claim the reward itself after a watched test ad (same daily limit and amounts, 15 s apart).
-- In live mode this is refused and only AdMob's signed callback gives coins.
create or replace function public.claim_test_ad_reward()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  s jsonb := (select settings from public.ad_settings where id = 1);
  v_last timestamptz;
begin
  if not coalesce((s ->> 'enabled')::boolean, false) or not coalesce((s ->> 'testMode')::boolean, true) then
    raise exception 'TEST_ADS_ONLY';
  end if;
  select max(created_at) into v_last from public.ad_rewards where user_id = v_uid;
  if v_last is not null and v_last > now() - interval '15 seconds' then
    return jsonb_build_object('granted', false, 'reason', 'too_soon');
  end if;
  return public._reward_ad(v_uid, 'test:' || v_uid || ':' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint, 'test');
end;
$$;
revoke execute on function public.claim_test_ad_reward() from public, anon;
grant execute on function public.claim_test_ad_reward() to authenticated;
