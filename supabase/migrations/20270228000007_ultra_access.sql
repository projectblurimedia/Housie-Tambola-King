-- Ultra packs: the admin account plus the owner's own accounts (profiles.ultra_access, set by hand), nobody else.
alter table public.profiles add column if not exists ultra_access boolean not null default false;
update public.profiles set ultra_access = true where role = 'admin';

create or replace function public._ultra_ok(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role = 'admin' or ultra_access from public.profiles where id = p_uid), false);
$$;
revoke execute on function public._ultra_ok(uuid) from public, anon, authenticated;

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
    return p.role = 'admin' or p.ultra_access;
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

create or replace function public.set_my_celebration(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := public._require_player();
  v_code text := nullif(btrim(coalesce(p_code, '')), '');
begin
  if v_code is not null and length(v_code) > 24 then
    v_code := null;
  end if;
  if v_code is not null then
    if v_code like 'PK-u%' then
      if not public._ultra_ok(v_uid) then
        v_code := null;
      end if;
    elsif v_code like 'PK-%' then
      if not (public._premium_ok(v_uid)
              or exists (select 1 from public.owned_items o
                          where o.user_id = v_uid and (o.code like 'PK%' or o.code = 'ALL')
                            and (o.expires_at is null or o.expires_at > now()))) then
        v_code := null;
      end if;
    elsif not exists (select 1 from public.store_items where kind = 'celebration' and item_key = v_code)
          or not public._look_ok(v_uid, v_code) then
      v_code := null;
    end if;
  end if;
  update public.profiles set celebration = v_code where id = v_uid and celebration is distinct from v_code;
end;
$function$;
grant execute on function public.set_my_celebration(text) to authenticated;

create or replace function public.get_me()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := public._require_player();
  p public.profiles;
begin
  select * into p from public.profiles where id = v_uid;
  return public._get_me_base() || jsonb_build_object(
    'isPremium', coalesce(p.premium_until > now(), false),
    'premiumUntil', p.premium_until,
    'premiumPack', p.premium_pack,
    'ultraAccess', p.role = 'admin' or p.ultra_access);
end;
$function$;
grant execute on function public.get_me() to authenticated;
