-- Draw & Guess sync (owner, 2026-12-05: "the drawing is not updating to the others sometimes").
-- draw_sync = one light call a watching phone makes every second: the server's turn / phase / drawer
-- (so a phone that missed a turn change notices at once) and, for the turn it is on, every drawing
-- batch after the last one it has. A new turn clears the old drawing (Play again starts at turn 0).

create or replace function public._draw_turn(p_game uuid, p_idx int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order uuid[];
  v_n int;
  v_idx int := p_idx;
  v_drawer uuid;
  v_choices text[];
  v_k int;
begin
  -- A new turn starts on an empty canvas (also after Play again, when turn numbers start over).
  delete from public.draw_ops where game_id = p_game;
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_order from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_order, 1), 0);
  if v_n < 2 or v_idx >= g.rounds * v_n then
    perform public._draw_finish(p_game);
    return;
  end if;
  v_drawer := v_order[(v_idx % v_n) + 1];
  v_k := least(5, greatest(1, coalesce((g.options ->> 'choices')::int, 3)));
  select array_agg(w) into v_choices from (select w from unnest(public._draw_words()) w order by random() limit v_k) s;
  update public.party_secrets set role = null where game_id = p_game;
  insert into public.party_secrets (game_id, user_id, role)
  select p_game, u, case when u = v_drawer then 'choose:' || array_to_string(v_choices, '|') end from unnest(v_order) u
  on conflict (game_id, user_id) do update set role = excluded.role;
  update public.party_games
     set phase = 'choose', round_no = (v_idx / v_n) + 1, turn_no = v_idx,
         state = jsonb_build_object('drawer', v_drawer, 'turn', v_idx, 'turns', g.rounds * v_n, 'guessed', '[]'::jsonb,
                                    'points', '{}'::jsonb, 'ends', extract(epoch from now()) + 15),
         secret = jsonb_build_object('choices', to_jsonb(v_choices)),
         deadline = now() + interval '15 seconds', updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('drawer', v_drawer));
end;
$$;
revoke execute on function public._draw_turn(uuid, int) from public, anon, authenticated;

create or replace function public.draw_push(p_game uuid, p_turn int, p_ops jsonb)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_prev bigint;
  v_id bigint;
begin
  select * into g from public.party_games where id = p_game;
  if g.id is null or g.kind <> 'draw' or g.status <> 'playing' or g.phase <> 'draw'
     or g.state ->> 'drawer' is distinct from v_uid::text or (g.state ->> 'turn')::int is distinct from p_turn then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_ops) <> 'array' or pg_column_size(p_ops) > 200000 then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  -- One drawer pushes one batch at a time, so "prev" tells a phone whether it missed a batch.
  perform pg_advisory_xact_lock(hashtext('draw_push:' || p_game::text));
  select max(id) into v_prev from public.draw_ops where game_id = p_game and turn = p_turn;
  insert into public.draw_ops (game_id, turn, ops) values (p_game, p_turn, p_ops) returning id into v_id;
  delete from public.draw_ops where game_id = p_game and turn <> p_turn;
  perform public._party_broadcast(p_game, 'strokes',
    jsonb_build_object('turn', p_turn, 'seq', v_id, 'prev', coalesce(v_prev, 0))
    || case when pg_column_size(p_ops) <= 24000 then jsonb_build_object('ops', p_ops) else '{}'::jsonb end);
  return v_id;
end;
$$;
revoke execute on function public.draw_push(uuid, int, jsonb) from public, anon;
grant execute on function public.draw_push(uuid, int, jsonb) to authenticated;

create or replace function public.draw_sync(p_game uuid, p_turn int, p_after bigint)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_turn int;
begin
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid) then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  select * into g from public.party_games where id = p_game;
  if g.id is null or g.kind <> 'draw' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  v_turn := (g.state ->> 'turn')::int;
  return jsonb_build_object(
    'turn', v_turn,
    'phase', g.phase,
    'status', g.status,
    'drawer', g.state ->> 'drawer',
    'ops', case when v_turn is not distinct from p_turn then coalesce((
      select jsonb_agg(jsonb_build_object('seq', o.id, 'ops', o.ops) order by o.id)
        from public.draw_ops o
       where o.game_id = p_game and o.turn = p_turn and o.id > coalesce(p_after, 0)
    ), '[]'::jsonb) else '[]'::jsonb end);
end;
$$;
revoke execute on function public.draw_sync(uuid, int, bigint) from public, anon;
grant execute on function public.draw_sync(uuid, int, bigint) to authenticated;
