-- (owner, 2027-01-02)
-- 1. The pause for a winner's celebration also lengthens a turn that was already running (Show: a player who says SHOW
--    while somebody else is choosing a card — that turn's time was not extended).
-- 2. Business: votes to remove a player are cleared once that player takes their turn again.
create or replace function public._party_win_pause()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_key text := case when new.kind = 'show' then 'shows' else 'done' end;
  v_now numeric := extract(epoch from now());
  v_until numeric;
  v_was text;
begin
  if new.status <> 'playing' or old.status <> 'playing' then
    return new;
  end if;
  if new.kind = 'biz' then
    v_was := old.state ->> 'turn';
    if v_was is distinct from new.state ->> 'turn' and coalesce(new.state -> 'kick', '{}'::jsonb) ? v_was
       and coalesce((new.state -> 'misses' ->> v_was)::int, 0) <= coalesce((old.state -> 'misses' ->> v_was)::int, 0) then
      new.state := jsonb_set(new.state, '{kick}', (new.state -> 'kick') - v_was);
    end if;
    return new;
  end if;
  if new.kind not in ('rush', 'show', 'ludo') then
    return new;
  end if;
  if new.round_no = old.round_no
     and jsonb_array_length(coalesce(new.state -> v_key, '[]'::jsonb)) > jsonb_array_length(coalesce(old.state -> v_key, '[]'::jsonb)) then
    v_until := round(v_now + case when new.kind = 'ludo' then 7.5 else 6 end, 1);
    new.state := new.state || jsonb_build_object('pauseUntil', v_until);
    if new.deadline is not null and new.deadline is not distinct from old.deadline then
      new.deadline := greatest(new.deadline, now()) + make_interval(secs => (v_until - v_now)::double precision);
      return new;
    end if;
  end if;
  v_until := (new.state ->> 'pauseUntil')::numeric;
  if v_until > v_now and new.deadline is not null and new.deadline is distinct from old.deadline then
    new.deadline := new.deadline + make_interval(secs => (v_until - v_now)::double precision);
  end if;
  return new;
end;
$$;
revoke execute on function public._party_win_pause() from public, anon, authenticated;
