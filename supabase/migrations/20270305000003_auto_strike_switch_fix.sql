-- admin_set_auto_strike_paid called the trigger function _store_changed() directly, which Postgres refuses
-- ("trigger functions can only be called as triggers"); send the same store broadcast itself.
create or replace function public.admin_set_auto_strike_paid(p_on boolean)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform public._require_admin();
  update public.app_settings set auto_strike_paid = coalesce(p_on, false), updated_at = now() where id = 1;
  perform realtime.send(jsonb_build_object('table', 'app_settings'), 'changed', 'store', false);
  return jsonb_build_object('autoStrikePaid', coalesce(p_on, false));
end;
$$;
