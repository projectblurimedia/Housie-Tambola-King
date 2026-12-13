-- Premium's theme pack lasts only while Premium does (owner, 2026-12-13): a month plan = that month,
-- a year plan = that year. When Premium runs out, the pack's ring / badge come off the profile —
-- unless the player bought that look with Aurex (owned_items: bought looks are theirs for good).
create or replace function public._premium_expire()
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  p record;
  v_frame text;
  v_badge text;
  v_n int := 0;
begin
  for p in
    select id, avatar_key from public.profiles
     where premium_until is not null and premium_until <= now()
       and role <> 'admin' and not premium_preview
       and avatar_key ~ '\|[FG][0-9]{2}'
  loop
    v_frame := substring(p.avatar_key from '\|(F[0-9]{2})');
    v_badge := substring(p.avatar_key from '\|(G[0-9]{2})');
    if v_frame is not null and exists (select 1 from public.owned_items where user_id = p.id and code = v_frame) then
      null;
    elsif v_frame is not null then
      v_frame := null;
    end if;
    if v_badge is not null and not exists (select 1 from public.owned_items where user_id = p.id and code = v_badge) then
      v_badge := null;
    end if;
    update public.profiles
       set avatar_key = public._avatar_compose(split_part(avatar_key, '|', 1), v_frame, v_badge) || public._avatar_back(avatar_key),
           premium_until = null,
           updated_at = now()
     where id = p.id;
    v_n := v_n + 1;
  end loop;
  -- Ran out without a ring / badge on: just clear the date.
  update public.profiles set premium_until = null
   where premium_until is not null and premium_until <= now() and avatar_key !~ '\|[FG][0-9]{2}';
  return v_n;
end;
$$;
revoke execute on function public._premium_expire() from public, anon, authenticated;

-- A bought ring / badge may always be worn (Aurex = for good); the rest as before.
create or replace function public._look_ok(p_uid uuid, p_code text)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  p public.profiles;
  v_n int;
begin
  select * into p from public.profiles where id = p_uid;
  if not found then
    return false;
  end if;
  if p.role = 'admin' or p.premium_preview then
    return true;
  end if;
  if exists (select 1 from public.owned_items where user_id = p_uid and code = p_code) then
    return true;
  end if;
  if p.premium_until is null or p.premium_until <= now() or p.premium_pack is null then
    return false;
  end if;
  v_n := nullif(regexp_replace(p.premium_pack, '\D', '', 'g'), '')::int;
  return v_n is not null and p_code in ('F' || (39 + v_n)::text, 'G' || (39 + v_n)::text);
end;
$$;
revoke execute on function public._look_ok(uuid, text) from public, anon, authenticated;

select cron.schedule('premium-expire', '7 * * * *', $c$select public._premium_expire()$c$);
