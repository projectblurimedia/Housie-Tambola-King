-- First out = last place in every party game (owner, 2026-12-23): party_players.out_at is set when a
-- player goes out (bankrupt in Business, out of hearts, or leaves); the final list and history rank
-- players still in first, then everyone out, the latest out first.
alter table public.party_players add column if not exists out_at timestamptz;

create or replace function public._party_player_out_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.active and not new.active and new.out_at is null then
    new.out_at := clock_timestamp();
  end if;
  return new;
end;
$$;
revoke execute on function public._party_player_out_at() from public, anon, authenticated;
drop trigger if exists party_players_out_at on public.party_players;
create trigger party_players_out_at before update of active on public.party_players
  for each row execute function public._party_player_out_at();

CREATE OR REPLACE FUNCTION public._biz_out(p_game uuid, p_uid text, p_why text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_tile text;
begin
  select * into g from public.party_games where id = p_game;
  if coalesce(g.state -> 'out', '[]'::jsonb) ? p_uid then
    return;
  end if;
  for v_tile in select key from jsonb_each_text(g.state -> 'owner') where value = p_uid loop
    g.state := jsonb_set(g.state, '{owner}', (g.state -> 'owner') - v_tile);
    g.state := jsonb_set(g.state, '{level}', coalesce(g.state -> 'level', '{}'::jsonb) - v_tile);
    g.state := jsonb_set(g.state, '{mort}', coalesce(g.state -> 'mort', '{}'::jsonb) - v_tile);
  end loop;
  g.state := jsonb_set(g.state, '{out}', coalesce(g.state -> 'out', '[]'::jsonb) || to_jsonb(p_uid));
  g.state := jsonb_set(g.state, '{outWhy}', coalesce(g.state -> 'outWhy', '{}'::jsonb) || jsonb_build_object(p_uid, p_why));
  if g.state -> 'trade' is not null and jsonb_typeof(g.state -> 'trade') = 'object'
     and (g.state -> 'trade' ->> 'from' = p_uid or g.state -> 'trade' ->> 'to' = p_uid) then
    g.state := g.state || jsonb_build_object('trade', null);
  end if;
  update public.party_games set state = g.state where id = p_game;
  -- first out = last place (owner, 2026-12-23)
  update public.party_players set out_at = coalesce(out_at, clock_timestamp()) where game_id = p_game and user_id::text = p_uid;
  perform public._biz_log(p_game, jsonb_build_object('t', 'out', 'u', p_uid, 'why', p_why));
end;
$function$
;

CREATE OR REPLACE FUNCTION public._party_final_snapshot()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status = 'finished' and old.status is distinct from 'finished' then
    new.state := coalesce(new.state, '{}'::jsonb) || jsonb_build_object('final', coalesce((
      select jsonb_agg(jsonb_build_object('userId', p.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key,
                                          'seat', p.seat, 'score', p.score, 'active', p.active, 'outAt', p.out_at) order by p.seat)
        from public.party_players p join public.profiles pr on pr.id = p.user_id
       where p.game_id = new.id), '[]'::jsonb));
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public._party_save_history()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_st jsonb;
  v_stake text := case when new.entry_coins > 0 then 'coins' when new.options ->> 'stake' = 'amount' then 'amount' else 'free' end;
  v_amount int := coalesce((new.options ->> 'amount')::int, 0);
  v_each int := coalesce((new.state -> 'payout' ->> 'each')::int, (new.state -> 'payout' ->> 'pot')::int, 0);
  v_winners jsonb := coalesce(new.state -> 'winners', case when new.state ->> 'winnerId' is not null then jsonb_build_array(new.state ->> 'winnerId') end, '[]'::jsonb);
  v_n int;
begin
  if new.status <> 'finished' or old.status = 'finished' then
    return null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'userId', p.user_id, 'name', pr.display_name, 'avatarKey', pr.avatar_key, 'score', p.score,
           'wins', coalesce((new.state -> 'wins' ->> p.user_id::text)::int, 0), 'left', not p.active)
         order by p.active desc, coalesce((new.state -> 'wins' ->> p.user_id::text)::int, 0) desc, (p.out_at is null) desc, p.score desc, p.out_at desc nulls first, p.seat), '[]'::jsonb),
         count(*) filter (where p.active)
    into v_st, v_n
    from public.party_players p join public.profiles pr on pr.id = p.user_id
   where p.game_id = new.id;
  insert into public.party_history (user_id, game_id, kind, code, rounds, standings, winners, stake, entry, amount, earned, title, host_name)
  select p.user_id, new.id, new.kind, new.code, new.rounds, v_st, v_winners, v_stake, new.entry_coins, v_amount,
         case when not (v_winners ? p.user_id::text) then 0
              when v_stake = 'coins' then v_each
              when v_stake = 'amount' then (v_amount * greatest(v_n, 1)) / greatest(jsonb_array_length(v_winners), 1)
              else 0 end,
         new.title, (select display_name from public.profiles where id = new.host_id)
    from public.party_players p where p.game_id = new.id;
  return null;
end;
$function$
;

revoke execute on function public._biz_out(uuid, text, text) from public, anon, authenticated;
