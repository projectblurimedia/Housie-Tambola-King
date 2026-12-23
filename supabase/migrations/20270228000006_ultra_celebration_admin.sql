-- Ultra pack celebrations (PK-u…) are the admin's only, like the rest of the ultra packs (20270228000005).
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
      if not exists (select 1 from public.profiles where id = v_uid and role = 'admin') then
        v_code := null;
      end if;
    elsif v_code like 'PK-%' then
      -- A theme pack's celebration: premium accounts, or anyone owning a pack / the All-in-one pass.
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

update public.profiles set celebration = null where role is distinct from 'admin' and celebration like 'PK-u%';
