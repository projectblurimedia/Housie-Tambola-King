-- Store changes reach every phone at once (owner, 2026-12-14): any change to looks, times, prices,
-- offers, plans or Aurex packs sends one public "changed" message on the topic "store" (no data in it,
-- the app just reloads). Plus drag-and-drop order from the admin site.

create function public._store_changed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send(jsonb_build_object('table', tg_table_name), 'changed', 'store', false);
  return null;
end;
$$;
revoke execute on function public._store_changed() from public, anon, authenticated;

create trigger store_items_changed after insert or update or delete on public.store_items for each statement execute function public._store_changed();
create trigger store_durations_changed after insert or update or delete on public.store_durations for each statement execute function public._store_changed();
create trigger store_offers_changed after insert or update or delete on public.store_offers for each statement execute function public._store_changed();
create trigger store_plans_changed after insert or update or delete on public.store_plans for each statement execute function public._store_changed();
create trigger aurex_packs_changed after insert or update or delete on public.aurex_packs for each statement execute function public._store_changed();

-- The order of one kind's looks: p_codes in the new order → sort 10, 20, 30 … (one statement, one message).
create function public.admin_set_store_order(p_codes text[])
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin uuid := public._require_admin();
begin
  if p_codes is null or cardinality(p_codes) = 0 or cardinality(p_codes) > 500 then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  update public.store_items s
     set sort = o.n * 10, updated_at = now()
    from unnest(p_codes) with ordinality as o(code, n)
   where s.code = o.code;
  insert into public.audit_log (actor_id, action, target, details)
  values (v_admin, 'store.order', p_codes[1], to_jsonb(p_codes));
end;
$$;
revoke execute on function public.admin_set_store_order(text[]) from public, anon;
grant execute on function public.admin_set_store_order(text[]) to authenticated;
