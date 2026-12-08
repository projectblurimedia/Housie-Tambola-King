-- Housie "Time to check" (owner, 2026-12-08): only 5 / 10 / 15 / 30 seconds, default 5; "until
-- everyone is ready" (0) is gone. Older apps sending 0 or other values are snapped to the nearest choice.
create or replace function public._clamp_check(p_seconds int)
returns int
language sql immutable set search_path = ''
as $$
  select case when p_seconds is null or p_seconds <= 7 then 5
              when p_seconds <= 12 then 10
              when p_seconds <= 22 then 15
              else 30 end
$$;
revoke execute on function public._clamp_check(int) from public, anon, authenticated;

alter table public.rooms alter column check_seconds set default 5;
update public.rooms set check_seconds = public._clamp_check(check_seconds)
 where status <> 'ended' and check_seconds not in (5, 10, 15, 30);
