-- "Your games" showed 1 player on a finished 2-player game (owner, 2026-11-30): players who leave a
-- finished game are removed, so the count fell. Keep how many played when the game finished.
alter table public.party_games add column if not exists final_players int;

create or replace function public._party_final_players()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'finished' and old.status is distinct from 'finished' then
    new.final_players := (select count(*) from public.party_players p where p.game_id = new.id and p.active);
  elsif new.status <> 'finished' then
    new.final_players := null;
  end if;
  return new;
end;
$$;
revoke execute on function public._party_final_players() from public, anon, authenticated;

drop trigger if exists party_final_players on public.party_games;
create trigger party_final_players before update of status on public.party_games
  for each row execute function public._party_final_players();

-- Players on a finished game = how many played; otherwise everyone still in it.
create or replace function public.get_my_parties()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', g.id, 'code', g.code, 'kind', g.kind, 'status', g.status,
           'isHost', g.host_id = (select auth.uid()),
           'players', case when g.status = 'finished' and g.final_players is not null then g.final_players
                           else (select count(*) from public.party_players x where x.game_id = g.id and x.active) end)
         order by g.updated_at desc), '[]'::jsonb)
    from public.party_games g
    join public.party_players p on p.game_id = g.id and p.user_id = (select auth.uid()) and p.active
   where g.status in ('lobby', 'playing', 'finished')
$$;
