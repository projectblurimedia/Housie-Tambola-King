-- Who still takes tickets with an old app version (the two-argument set_my_tickets), so the owner can
-- see who has not updated yet before old versions are asked to update. Admin reads it; no client access.
create table if not exists public.old_app_seen (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_seen timestamptz not null default now(),
  times int not null default 1
);
alter table public.old_app_seen enable row level security;
revoke all on public.old_app_seen from anon, authenticated;

create or replace function public.set_my_tickets(p_game uuid, p_count integer)
returns setof public.tickets
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if auth.uid() is not null then
    insert into public.old_app_seen (user_id) values (auth.uid())
    on conflict (user_id) do update set last_seen = now(), times = public.old_app_seen.times + 1;
  end if;
  return query select * from public._set_my_tickets(p_game, p_count);
end;
$$;
