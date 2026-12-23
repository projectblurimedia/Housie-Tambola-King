-- Every player's chosen winner celebration (owner, 2026-12-23): when a player wins, every phone plays
-- that player's own celebration and sound. Kept in profiles.celebration (the celebration key); phones
-- read the room's players' picks with get_celebrations. Cosmetic only — a key the player may not
-- use is stored as none.
alter table public.profiles add column if not exists celebration text;

create or replace function public.set_my_celebration(p_code text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text := nullif(btrim(coalesce(p_code, '')), '');
begin
  if v_code is not null and length(v_code) > 24 then
    v_code := null;
  end if;
  if v_code is not null then
    if v_code like 'PK-%' then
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
$$;

-- The chosen celebration of each of these players ({user id: key}); only players with one are listed.
create or replace function public.get_celebrations(p_ids uuid[])
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.id::text, p.celebration), '{}'::jsonb)
    from public.profiles p
   where p.id = any (p_ids[1:60]) and p.celebration is not null and auth.uid() is not null;
$$;

revoke execute on function public.set_my_celebration(text) from public, anon;
revoke execute on function public.get_celebrations(uuid[]) from public, anon;
grant execute on function public.set_my_celebration(text) to authenticated;
grant execute on function public.get_celebrations(uuid[]) to authenticated;
