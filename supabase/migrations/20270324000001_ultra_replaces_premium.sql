-- Ultra packs replace the Premium tier (owner, 2026-12-30): the Store sells only the 13 Ultra
-- packs (White Diamond PK20 and Copper Steel PK21 removed), every older premium look / pack is
-- taken off sale. Ultra looks may now be used by: the admin / ultra-access accounts, whoever owns
-- that Ultra pack (or the All-in-one pass), and a Premium member whose chosen pack it is.

-- the Ultra pack (PK15…PK29) a code belongs to
create or replace function public._ultra_pack_of(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_code ~ '^F[0-9]{2}$' and substring(p_code from 2)::int between 54 and 68 then 'PK' || (substring(p_code from 2)::int - 39)::text
    when p_code ~ '^G[0-9]{2}$' and substring(p_code from 2)::int between 81 and 95 then 'PK' || (substring(p_code from 2)::int - 66)::text
    when p_code ~ '^PK[0-9]{2}$' and substring(p_code from 3)::int between 15 and 29 then p_code
  end;
$$;
revoke execute on function public._ultra_pack_of(text) from public, anon, authenticated;

create or replace function public._look_ok(p_uid uuid, p_code text)
 returns boolean
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  p public.profiles;
  v_n int;
  v_pack text;
begin
  select * into p from public.profiles where id = p_uid;
  if not found or p_code is null then
    return false;
  end if;
  if public._is_achievement(p_code) then
    return public._achievement_earned(p_uid, p_code);
  end if;
  if public._is_ultra_code(p_code) then
    if p.role = 'admin' or p.ultra_access then
      return true;
    end if;
    v_pack := public._ultra_pack_of(p_code);
    if v_pack is null or v_pack in ('PK20', 'PK21') then
      return false; -- White Diamond / Copper Steel: no longer offered
    end if;
    return public._owns(p_uid, v_pack) or public._owns(p_uid, 'ALL')
      or coalesce(p.premium_until > now() and p.premium_pack = v_pack, false);
  end if;
  if p.role = 'admin' or p.premium_preview then
    return true;
  end if;
  if public._owns(p_uid, p_code) or public._owns(p_uid, 'ALL') then
    return true;
  end if;
  v_n := public._pack_of_code(p_code);
  if v_n is null then
    return false;
  end if;
  v_pack := 'PK' || lpad(v_n::text, 2, '0');
  return public._owns(p_uid, v_pack) or coalesce(p.premium_until > now() and p.premium_pack = v_pack, false);
end;
$function$;

-- older premium looks and packs off sale; the 13 Ultra packs on sale (kept in their order)
update public.store_items set active = false, updated_at = now()
 where kind not in ('pass', 'bundle');
update public.store_items set active = false, updated_at = now()
 where kind = 'bundle' and (substring(code from 3)::int < 15 or code in ('PK20', 'PK21'));
update public.store_items set active = true, updated_at = now()
 where kind = 'bundle' and substring(code from 3)::int between 15 and 29 and code not in ('PK20', 'PK21');

select realtime.send(jsonb_build_object('table', 'store_items'), 'changed', 'store', false);
