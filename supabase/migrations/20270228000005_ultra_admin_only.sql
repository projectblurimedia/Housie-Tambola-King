-- Ultra packs are for the admin only (owner, 2026-12-23): not for premium preview accounts, not for sale.
-- Ultra looks: rings F54–F61, name badges G81–G88, the packs PK15–PK22 (their boards go through _board_ok → PK15–PK22).
create or replace function public._is_ultra_code(p_code text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    (p_code ~ '^F[0-9]{2}$' and substring(p_code from 2)::int between 54 and 61)
    or (p_code ~ '^G[0-9]{2}$' and substring(p_code from 2)::int between 81 and 88)
    or (p_code ~ '^PK[0-9]{2}$' and substring(p_code from 3)::int between 15 and 22),
    false);
$$;
revoke execute on function public._is_ultra_code(text) from public, anon, authenticated;

create or replace function public._look_ok(p_uid uuid, p_code text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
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
    return p.role = 'admin';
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
revoke execute on function public._look_ok(uuid, text) from public, anon, authenticated;

-- Take ultra rings / badges / card backs / celebrations off everyone who is not the admin.
update public.profiles
set avatar_key = regexp_replace(regexp_replace(regexp_replace(avatar_key,
      '\|F(5[4-9]|6[01])(?=\||$)', '', 'g'),
      '\|G8[1-8](?=\||$)', '', 'g'),
      '\|BPK(1[5-9]|2[0-2])(?=\||$)', '', 'g')
where role is distinct from 'admin'
  and avatar_key ~ '\|(F(5[4-9]|6[01])|G8[1-8]|BPK(1[5-9]|2[0-2]))(\||$)';

update public.profiles
set celebration = null
where role is distinct from 'admin'
  and celebration like 'PK-u%';
