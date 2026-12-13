-- Sponsored cards in lists (owner, 2026-12-13): the app gets ad_settings.sponsored, and the native list unit is on.
update public.ad_settings set settings = jsonb_set(settings, '{units}', (select jsonb_agg(case when u ->> 'key' = 'list_native' then u || '{"on": true}'::jsonb else u end) from jsonb_array_elements(settings -> 'units') u)) where id = 1;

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
    'sponsored', coalesce(s -> 'sponsored', '{"firstAfter": 3, "repeatEvery": 6}'::jsonb),
    'rewarded', jsonb_build_object(
      'perDay', coalesce((s #>> '{rewarded,perDay}')::int, 5),
      'coins', v_list,
      'today', v_n,
      'next', case when v_n < coalesce((s #>> '{rewarded,perDay}')::int, 5)
                   then (v_list ->> least(v_n, jsonb_array_length(v_list) - 1))::int end));
end;
$$;
grant execute on function public.get_ad_config() to authenticated;
