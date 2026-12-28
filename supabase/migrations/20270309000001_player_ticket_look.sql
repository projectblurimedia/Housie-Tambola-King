-- Watching a player in Housie shows THEIR tickets in their own look (owner, 2026-12-28): each phone saves
-- its player's ticket look (set / colour / strike / shape, the same object share_tickets sends), and
-- get_player_looks returns it with the celebration and app theme. Cosmetic only: unknown keys are
-- dropped, each value is a short key, an ultra ticket set is kept only for accounts with ultra access.
alter table public.profiles add column if not exists ticket_look jsonb;

create or replace function public.set_my_ticket_look(p_look jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_out jsonb := '{}'::jsonb;
  v_k text;
  v_v text;
begin
  if p_look is not null and jsonb_typeof(p_look) = 'object' then
    foreach v_k in array array['set', 'theme', 'strike', 'shape'] loop
      v_v := nullif(btrim(coalesce(p_look ->> v_k, '')), '');
      if v_v is not null and length(v_v) <= 40 and v_v ~ '^[A-Za-z0-9_#\-]+$' then
        v_out := v_out || jsonb_build_object(v_k, v_v);
      end if;
    end loop;
  end if;
  if (v_out ->> 'set') like 'pk\_u%' and not public._ultra_ok(v_uid) then
    v_out := v_out - 'set';
  end if;
  if v_out = '{}'::jsonb then
    v_out := null;
  end if;
  update public.profiles set ticket_look = v_out where id = v_uid and ticket_look is distinct from v_out;
end;
$$;

create or replace function public.get_player_looks(p_ids uuid[])
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.id::text, jsonb_build_object('c', p.celebration, 't', p.app_theme, 'k', p.ticket_look)), '{}'::jsonb)
    from public.profiles p
   where p.id = any (p_ids[1:60])
     and (p.celebration is not null or p.app_theme is not null or p.ticket_look is not null)
     and auth.uid() is not null;
$$;

revoke execute on function public.set_my_ticket_look(jsonb) from public, anon;
grant execute on function public.set_my_ticket_look(jsonb) to authenticated;
revoke execute on function public.get_player_looks(uuid[]) from public, anon;
grant execute on function public.get_player_looks(uuid[]) to authenticated;
