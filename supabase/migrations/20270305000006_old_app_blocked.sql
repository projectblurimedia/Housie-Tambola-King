-- Old app versions can no longer take Housie tickets (owner, 2026-12-26): the two-argument
-- set_my_tickets (apps before APP_LEVEL 2, which still gave Auto strike for free) asks for an update.
-- (old_app_seen keeps who used an old version until now; a raised error rolls back any new row.)
create or replace function public.set_my_tickets(p_game uuid, p_count integer)
returns setof public.tickets
language plpgsql volatile security definer set search_path = ''
as $$
begin
  raise exception 'UPDATE_REQUIRED' using errcode = 'P0001';
end;
$$;
