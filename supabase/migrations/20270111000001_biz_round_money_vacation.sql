-- Business (owner, 2026-12-04): round money everywhere (rents, mortgage, pay back, sell, taxes:
-- under 100 to the nearest 5, from 100 to the nearest 10 — no more 198 / 199); landing exactly on
-- START pays +300 (passing +200); Vacation = sit out your next 2 turns; turns are longer (roll / buy
-- 30 s, the rest of the turn 120 s); a new surprise "Property tax": pay 25 per place you own + 50 per
-- house level, so a big owner pays more.

create or replace function public._biz_nice(p_n numeric)
returns int
language sql immutable set search_path = ''
as $$
  select case when p_n <= 0 then 0
              when p_n < 100 then greatest(5, (round(p_n / 5) * 5)::int)
              else (round(p_n / 10) * 10)::int end
$$;
revoke execute on function public._biz_nice(numeric) from public, anon, authenticated;

create or replace function public._biz_board()
returns jsonb
language sql immutable set search_path = ''
as $$ select '[{"k":"start"},{"k":"city","g":0,"price":60,"house":50,"rent":[5,20,60,180,260,320]},{"k":"treasure"},{"k":"city","g":0,"price":60,"house":50,"rent":[5,20,60,180,260,320]},{"k":"tax","pct":10},{"k":"air","price":200},{"k":"city","g":1,"price":100,"house":50,"rent":[5,30,90,270,390,480]},{"k":"surprise"},{"k":"city","g":1,"price":100,"house":50,"rent":[5,30,90,270,390,480]},{"k":"city","g":1,"price":120,"house":50,"rent":[5,35,110,320,460,560]},{"k":"jail"},{"k":"city","g":2,"price":140,"house":100,"rent":[10,40,120,360,520,640]},{"k":"util","price":150},{"k":"city","g":2,"price":140,"house":100,"rent":[10,40,120,360,520,640]},{"k":"city","g":2,"price":160,"house":100,"rent":[10,50,150,450,650,800]},{"k":"air","price":200},{"k":"city","g":3,"price":180,"house":100,"rent":[10,55,170,500,720,880]},{"k":"treasure"},{"k":"city","g":3,"price":180,"house":100,"rent":[10,55,170,500,720,880]},{"k":"city","g":3,"price":200,"house":100,"rent":[10,60,180,540,780,960]},{"k":"vacation"},{"k":"city","g":4,"price":220,"house":150,"rent":[15,65,200,590,850,1040]},{"k":"surprise"},{"k":"city","g":4,"price":220,"house":150,"rent":[15,65,200,590,850,1040]},{"k":"city","g":4,"price":240,"house":150,"rent":[15,70,210,630,910,1120]},{"k":"air","price":200},{"k":"city","g":5,"price":260,"house":150,"rent":[15,80,240,720,1040,1280]},{"k":"city","g":5,"price":260,"house":150,"rent":[15,80,240,720,1040,1280]},{"k":"util","price":150},{"k":"city","g":5,"price":280,"house":150,"rent":[15,85,260,770,1110,1360]},{"k":"gojail"},{"k":"city","g":6,"price":300,"house":200,"rent":[20,90,270,810,1170,1440]},{"k":"city","g":6,"price":300,"house":200,"rent":[20,90,270,810,1170,1440]},{"k":"treasure"},{"k":"city","g":6,"price":320,"house":200,"rent":[20,95,290,860,1240,1520]},{"k":"air","price":200},{"k":"surprise"},{"k":"city","g":7,"price":350,"house":200,"rent":[20,110,320,950,1370,1680]},{"k":"tax","tax":75},{"k":"city","g":7,"price":400,"house":200,"rent":[25,120,360,1080,1560,1920]}]'::jsonb $$;

create or replace function public._biz_start(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order jsonb;
  v_cash int;
begin
  select * into g from public.party_games where id = p_game;
  v_cash := coalesce((g.options ->> 'cash')::int, 1500);
  select jsonb_agg(user_id::text order by seat) into v_order from public.party_players where game_id = p_game and active;
  update public.party_games
     set status = 'playing', round_no = 1, turn_no = 1, phase = 'roll',
         state = jsonb_build_object(
           'order', v_order, 'turn', v_order ->> 0, 'round', 1, 'maxRounds', coalesce((g.options ->> 'maxRounds')::int, 25),
           'pos', (select jsonb_object_agg(u, 0) from jsonb_array_elements_text(v_order) u),
           'cash', (select jsonb_object_agg(u, v_cash) from jsonb_array_elements_text(v_order) u),
           'jail', '{}'::jsonb, 'owner', '{}'::jsonb, 'level', '{}'::jsonb, 'mort', '{}'::jsonb,
           'out', '[]'::jsonb, 'outWhy', '{}'::jsonb, 'misses', '{}'::jsonb, 'kick', '{}'::jsonb, 'pot', 0,
           'dice', '[0,0]'::jsonb, 'doubles', 0, 'log', '[]'::jsonb, 'trade', null),
         deadline = now() + interval '25 seconds', updated_at = now()
   where id = p_game;
  perform public._biz_scores(p_game);
end;
$$;

create or replace function public._biz_move(p_game uuid, p_uid text, p_to int, p_dice int, p_pass_start boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  t jsonb;
  v_owner text;
  v_rent int;
  v_card int;
  v_from int;
  v_amount int;
  v_trip int;
  v_cities int[];
  r record;
begin
  select * into g from public.party_games where id = p_game;
  v_from := coalesce((g.state -> 'pos' ->> p_uid)::int, 0);
  if p_pass_start and (p_to < v_from or (p_to = 0 and v_from <> 0)) then
    -- Landing exactly on START pays 300, passing it 200.
    perform public._biz_pay(p_game, p_uid, null, -(case when p_to = 0 then 300 else 200 end));
    perform public._biz_log(p_game, jsonb_build_object('t', 'start', 'u', p_uid, 'n', case when p_to = 0 then 300 else 200 end));
  end if;
  update public.party_games set state = jsonb_set(state, array['pos', p_uid], to_jsonb(p_to)) where id = p_game;
  select * into g from public.party_games where id = p_game;
  t := public._biz_board() -> p_to;
  if t ->> 'k' in ('city', 'air', 'util') then
    v_owner := g.state -> 'owner' ->> p_to::text;
    if v_owner is null then
      update public.party_games set phase = 'buy', deadline = now() + interval '30 seconds' where id = p_game;
      return;
    elsif v_owner <> p_uid and not (coalesce(g.state -> 'out', '[]'::jsonb) ? v_owner)
          and not (not coalesce((g.options ->> 'jailRent')::boolean, true) and coalesce((g.state -> 'jail' ->> v_owner)::int, 0) > 0) then
      v_rent := public._biz_rent(g.state, p_to, p_dice);
      if v_rent > 0 then
        perform public._biz_pay(p_game, p_uid, v_owner, v_rent);
        perform public._biz_log(p_game, jsonb_build_object('t', 'rent', 'u', p_uid, 'to', v_owner, 'n', v_rent, 'tile', p_to));
      end if;
    end if;
  elsif t ->> 'k' = 'tax' then
    v_amount := coalesce((t ->> 'tax')::int, public._biz_nice(greatest(0, coalesce((g.state -> 'cash' ->> p_uid)::int, 0) * coalesce((t ->> 'pct')::int, 10) / 100.0)));
    perform public._biz_fee(p_game, p_uid, v_amount);
    perform public._biz_log(p_game, jsonb_build_object('t', 'tax', 'u', p_uid, 'n', v_amount));
  elsif t ->> 'k' = 'vacation' then
    v_amount := coalesce((g.state ->> 'pot')::int, 0);
    if v_amount > 0 then
      perform public._biz_pay(p_game, p_uid, null, -v_amount);
      update public.party_games set state = state || jsonb_build_object('pot', 0) where id = p_game;
      perform public._biz_log(p_game, jsonb_build_object('t', 'vacation', 'u', p_uid, 'n', v_amount));
    end if;
    -- On vacation: the turn ends there and the next 2 turns are skipped (state.vac).
    update public.party_games set phase = 'act', deadline = now() + interval '3 seconds',
           state = state || jsonb_build_object('doubles', 0, 'autoEnd', turn_no, 'vac', coalesce(state -> 'vac', '{}'::jsonb) || jsonb_build_object(p_uid, 2)) where id = p_game;
    return;
  elsif t ->> 'k' = 'gojail' then
    perform public._biz_jail(p_game, p_uid);
    return;
  elsif t ->> 'k' = 'treasure' then
    -- Treasure: money.
    v_card := floor(random() * 8)::int;
    update public.party_games set state = state || jsonb_build_object('card', jsonb_build_object('d', 't', 'u', p_uid, 'c', v_card, 'at', extract(epoch from now()))) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'card', 'd', 't', 'u', p_uid, 'c', v_card));
    if v_card = 0 then perform public._biz_pay(p_game, p_uid, null, -200);
    elsif v_card = 1 then perform public._biz_pay(p_game, p_uid, null, -100);
    elsif v_card = 2 then perform public._biz_pay(p_game, p_uid, null, -50);
    elsif v_card = 3 then perform public._biz_fee(p_game, p_uid, 50);
    elsif v_card = 4 then perform public._biz_fee(p_game, p_uid, 100);
    elsif v_card = 5 then
      -- Birthday: 20 from every other player still in.
      for r in select u from jsonb_array_elements_text(g.state -> 'order') u where u <> p_uid and not (coalesce(g.state -> 'out', '[]'::jsonb) ? u) loop
        perform public._biz_pay(p_game, r.u, p_uid, 20);
      end loop;
    elsif v_card = 6 then perform public._biz_fee(p_game, p_uid, 75);
    else perform public._biz_pay(p_game, p_uid, null, -150);
    end if;
  elsif t ->> 'k' = 'surprise' then
    -- Surprise: trips and turns of luck.
    v_card := floor(random() * 9)::int;
    select array_agg(i - 1) into v_cities from jsonb_array_elements(public._biz_board()) with ordinality b(x, i) where b.x ->> 'k' = 'city';
    v_trip := v_cities[1 + floor(random() * array_length(v_cities, 1))::int];
    -- Property tax: 25 per place owned + 50 per house level (a big owner pays more).
    select coalesce(sum(25 + 50 * coalesce((g.state -> 'level' ->> k)::int, 0)), 0)::int into v_amount
      from jsonb_object_keys(coalesce(g.state -> 'owner', '{}'::jsonb)) k
     where g.state -> 'owner' ->> k = p_uid;
    update public.party_games set state = state || jsonb_build_object('card', jsonb_build_object('d', 's', 'u', p_uid, 'c', v_card, 'to', v_trip, 'n', v_amount, 'at', extract(epoch from now()))) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'card', 'd', 's', 'u', p_uid, 'c', v_card, 'tile', v_trip));
    if v_card = 0 then perform public._biz_move(p_game, p_uid, 0, p_dice, true); return;
    elsif v_card = 1 then perform public._biz_jail(p_game, p_uid); return;
    elsif v_card = 2 then perform public._biz_move(p_game, p_uid, (p_to + 37) % 40, p_dice, false); return;
    elsif v_card = 3 then perform public._biz_move(p_game, p_uid, case when p_to < 5 then 5 when p_to < 15 then 15 when p_to < 25 then 25 when p_to < 35 then 35 else 5 end, p_dice, true); return;
    elsif v_card = 4 then perform public._biz_move(p_game, p_uid, v_trip, p_dice, true); return;
    elsif v_card = 5 then perform public._biz_fee(p_game, p_uid, 15);
    elsif v_card = 6 then perform public._biz_pay(p_game, p_uid, null, -150);
    elsif v_card = 8 then
      if v_amount > 0 then perform public._biz_fee(p_game, p_uid, v_amount); end if;
    else perform public._biz_move(p_game, p_uid, case when p_to < 12 or p_to >= 28 then 12 else 28 end, p_dice, true); return;
    end if;
  end if;
  update public.party_games set phase = 'act', deadline = now() + interval '120 seconds' where id = p_game;
end;
$$;

create or replace function public._biz_next(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_turn text;
  v_order text[];
  v_n int;
  v_i int;
  v_k int;
  v_next text;
  v_round int;
  v_left int;
  v_vac int;
  v_steps int := 0;
begin
  select * into g from public.party_games where id = p_game;
  v_turn := g.state ->> 'turn';
  if coalesce((g.state -> 'cash' ->> v_turn)::int, 0) < 0 then
    perform public._biz_out(p_game, v_turn, 'broke');
  elsif not exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_turn and active) then
    perform public._biz_out(p_game, v_turn, 'left');
  end if;
  select * into g from public.party_games where id = p_game;
  select count(*) into v_left from jsonb_array_elements_text(g.state -> 'order') u
   where not (g.state -> 'out' ? u)
     and exists (select 1 from public.party_players where game_id = p_game and user_id::text = u and active);
  if v_left <= 1 then
    perform public._biz_finish(p_game);
    return;
  end if;
  select array_agg(x order by o) into v_order from jsonb_array_elements_text(g.state -> 'order') with ordinality t(x, o);
  v_n := array_length(v_order, 1);
  v_i := array_position(v_order, v_turn);
  v_round := (g.state ->> 'round')::int;
  -- The next player still in; one on Vacation sits this turn out (2 turns after landing there).
  v_k := 0;
  loop
    v_k := v_k + 1;
    exit when v_k > v_n * 3;
    v_next := v_order[((v_i - 1 + v_k) % v_n) + 1];
    continue when (g.state -> 'out' ? v_next)
          or not exists (select 1 from public.party_players where game_id = p_game and user_id::text = v_next and active);
    v_vac := coalesce((g.state -> 'vac' ->> v_next)::int, 0);
    if v_vac > 0 then
      g.state := jsonb_set(g.state, array['vac', v_next], to_jsonb(v_vac - 1));
      update public.party_games set state = jsonb_set(state, array['vac', v_next], to_jsonb(v_vac - 1)) where id = p_game;
      perform public._biz_log(p_game, jsonb_build_object('t', 'vacskip', 'u', v_next, 'n', v_vac - 1));
      continue;
    end if;
    exit;
  end loop;
  v_round := v_round + ((v_i - 1 + v_k) / v_n);
  if coalesce((g.state ->> 'maxRounds')::int, 0) > 0 and v_round > (g.state ->> 'maxRounds')::int then
    perform public._biz_finish(p_game);
    return;
  end if;
  update public.party_games
     set phase = 'roll', turn_no = turn_no + 1, round_no = v_round,
         state = state || jsonb_build_object('turn', v_next, 'doubles', 0, 'round', v_round),
         deadline = now() + interval '30 seconds', updated_at = now()
   where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_next));
end;
$$;

create or replace function public.biz_mortgage(p_game uuid, p_tile int, p_on boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board(g.state ->> 'map') -> p_tile;
  v_price int;
  v_houses int;
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if t is null or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  v_price := (t ->> 'price')::int;
  -- Mortgage off for this game: places can only be sold back to the bank (biz_sell).
  if p_on and not coalesce((g.options ->> 'mortgage')::boolean, true) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_on then
    if coalesce((g.state -> 'mort' ->> p_tile::text)::boolean, false) then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    select coalesce(sum(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0)), 0) into v_houses
      from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
     where t ->> 'k' = 'city' and b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
    if v_houses > 0 then
      raise exception 'SELL_HOUSES_FIRST' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, -public._biz_nice(v_price / 2.0));
    update public.party_games set state = jsonb_set(state, array['mort', p_tile::text], 'true'::jsonb) where id = p_game;
  else
    if not coalesce((g.state -> 'mort' ->> p_tile::text)::boolean, false) then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < public._biz_nice(v_price * 0.55) then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, public._biz_nice(v_price * 0.55));
    update public.party_games set state = jsonb_set(state, '{mort}', (state -> 'mort') - p_tile::text) where id = p_game;
  end if;
  update public.party_games set updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public.biz_sell(p_game uuid, p_tile int)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board(g.state ->> 'map') -> p_tile;
  v_houses int;
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if coalesce((g.options ->> 'mortgage')::boolean, true) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if t is null or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  select coalesce(sum(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0)), 0) into v_houses
    from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
   where t ->> 'k' = 'city' and b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
  if v_houses > 0 then
    raise exception 'SELL_HOUSES_FIRST' using errcode = 'P0001';
  end if;
  perform public._biz_pay(p_game, v_uid::text, null, -public._biz_nice((t ->> 'price')::int / 2.0));
  update public.party_games
     set state = jsonb_set(jsonb_set(jsonb_set(state, '{owner}', coalesce(state -> 'owner', '{}'::jsonb) - p_tile::text),
                 '{level}', coalesce(state -> 'level', '{}'::jsonb) - p_tile::text),
                 '{mort}', coalesce(state -> 'mort', '{}'::jsonb) - p_tile::text),
         updated_at = now()
   where id = p_game;
  perform public._biz_log(p_game, jsonb_build_object('t', 'sell', 'u', v_uid, 'tile', p_tile, 'n', public._biz_nice((t ->> 'price')::int / 2.0)));
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public.biz_build(p_game uuid, p_tile int, p_up boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  t jsonb := public._biz_board(g.state ->> 'map') -> p_tile;
  v_lv int;
  v_all boolean;
  v_mort boolean;
  v_min int;
  v_max int;
  v_even boolean := coalesce((g.options ->> 'evenBuild')::boolean, false);
begin
  if g.phase not in ('roll', 'act') or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if t is null or t ->> 'k' <> 'city' or g.state -> 'owner' ->> p_tile::text is distinct from v_uid::text then
    raise exception 'NOT_YOURS' using errcode = 'P0001';
  end if;
  select bool_and(g.state -> 'owner' ->> (b.i - 1)::text = v_uid::text), bool_or(coalesce((g.state -> 'mort' ->> (b.i - 1)::text)::boolean, false))
    into v_all, v_mort
    from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
   where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g';
  v_lv := coalesce((g.state -> 'level' ->> p_tile::text)::int, 0);
  -- Lowest / highest level among the country's other cities (even build).
  select min(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0)), max(coalesce((g.state -> 'level' ->> (b.i - 1)::text)::int, 0))
    into v_min, v_max
    from jsonb_array_elements(public._biz_board(g.state ->> 'map')) with ordinality b(x, i)
   where b.x ->> 'k' = 'city' and b.x ->> 'g' = t ->> 'g' and (b.i - 1) <> p_tile;
  if p_up then
    if not v_all or v_mort then
      raise exception 'NEED_WHOLE_COUNTRY' using errcode = 'P0001';
    end if;
    if v_lv >= 5 then
      raise exception 'MAX_LEVEL' using errcode = 'P0001';
    end if;
    if v_even and v_min is not null and v_lv > v_min then
      raise exception 'BUILD_EVENLY' using errcode = 'P0001';
    end if;
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < (t ->> 'house')::int then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, (t ->> 'house')::int);
    update public.party_games set state = jsonb_set(state, array['level', p_tile::text], to_jsonb(v_lv + 1)) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'build', 'u', v_uid, 'tile', p_tile, 'n', v_lv + 1));
  else
    if v_lv <= 0 then
      raise exception 'NOT_NOW' using errcode = 'P0001';
    end if;
    if v_even and v_max is not null and v_lv < v_max then
      raise exception 'SELL_EVENLY' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, -public._biz_nice((t ->> 'house')::int / 2.0));
    update public.party_games set state = jsonb_set(state, array['level', p_tile::text], to_jsonb(v_lv - 1)) where id = p_game;
  end if;
  update public.party_games set updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public.biz_buy(p_game uuid, p_buy boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  v_tile int;
  v_price int;
begin
  if g.phase <> 'buy' or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  v_tile := (g.state -> 'pos' ->> v_uid::text)::int;
  v_price := (public._biz_board() -> v_tile ->> 'price')::int;
  if p_buy then
    if coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) < v_price then
      raise exception 'NOT_ENOUGH_CASH' using errcode = 'P0001';
    end if;
    perform public._biz_pay(p_game, v_uid::text, null, v_price);
    update public.party_games set state = jsonb_set(state, array['owner', v_tile::text], to_jsonb(v_uid::text)) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'buy', 'u', v_uid, 'tile', v_tile, 'n', v_price));
  end if;
  if not p_buy and coalesce((g.options ->> 'auction')::boolean, false) then
    perform public._biz_auction_start(p_game, v_tile);
    return;
  end if;
  update public.party_games set phase = 'act', deadline = now() + interval '120 seconds', updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public._biz_auction_end(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  a jsonb;
begin
  select * into g from public.party_games where id = p_game;
  a := g.state -> 'auction';
  if a ->> 'by' is not null and (a ->> 'bid')::int > 0 then
    perform public._biz_pay(p_game, a ->> 'by', null, (a ->> 'bid')::int);
    update public.party_games set state = jsonb_set(state, array['owner', a ->> 'tile'], to_jsonb(a ->> 'by')) where id = p_game;
    perform public._biz_log(p_game, jsonb_build_object('t', 'auction', 'u', a ->> 'by', 'tile', (a ->> 'tile')::int, 'n', (a ->> 'bid')::int));
  end if;
  update public.party_games set phase = 'act', state = state || jsonb_build_object('auction', null),
         deadline = now() + interval '120 seconds', updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$$;

create or replace function public.biz_end(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
begin
  if g.phase <> 'act' or g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  -- A double (and not in jail): roll again.
  if coalesce((g.state ->> 'doubles')::int, 0) > 0 and coalesce((g.state -> 'jail' ->> v_uid::text)::int, 0) = 0
     and coalesce((g.state -> 'cash' ->> v_uid::text)::int, 0) >= 0 then
    update public.party_games set phase = 'roll', deadline = now() + interval '30 seconds', updated_at = now() where id = p_game;
    perform public._party_broadcast(p_game, 'turn', jsonb_build_object('userId', v_uid));
    return;
  end if;
  perform public._biz_next(p_game);
end;
$$;

create or replace function public._biz_start(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_order jsonb;
  v_cash int;
  v_col text;
  r record;
begin
  select * into g from public.party_games where id = p_game;
  v_cash := coalesce((g.options ->> 'cash')::int, 1500);
  -- Randomize order on (default): a random first roller and order; off: the order they joined.
  select jsonb_agg(user_id::text order by case when coalesce((g.options ->> 'shuffle')::boolean, true) then random() else seat::double precision end)
    into v_order from public.party_players where game_id = p_game and active;
  update public.party_games
     set status = 'playing', round_no = 1, turn_no = 1, phase = 'roll',
         state = jsonb_build_object(
           'order', v_order, 'turn', v_order ->> 0, 'round', 1, 'maxRounds', coalesce((g.options ->> 'maxRounds')::int, 25),
           'pos', (select jsonb_object_agg(u, 0) from jsonb_array_elements_text(v_order) u),
           'cash', (select jsonb_object_agg(u, v_cash) from jsonb_array_elements_text(v_order) u),
           'jail', '{}'::jsonb, 'vac', '{}'::jsonb, 'owner', '{}'::jsonb, 'level', '{}'::jsonb, 'mort', '{}'::jsonb,
           'out', '[]'::jsonb, 'outWhy', '{}'::jsonb, 'misses', '{}'::jsonb, 'kick', '{}'::jsonb, 'pot', 0,
           'map', coalesce(g.options ->> 'map', 'world'), 'auction', null,
           'dice', '[0,0]'::jsonb, 'doubles', 0, 'log', '[]'::jsonb, 'trade', null),
         deadline = now() + interval '30 seconds', updated_at = now()
   where id = p_game;
  -- Everyone without a colour gets a free one at random (each colour once).
  for r in select p.user_id from public.party_players p where p.game_id = p_game and p.active
             and not (coalesce(g.options -> 'tokens', '{}'::jsonb) ? p.user_id::text) order by random() loop
    select c into v_col from unnest(array['c0','c1','c2','c3','c4','c5','c6','c7','c8','c9']) c
     where not exists (select 1 from jsonb_each_text(coalesce(g.options -> 'tokens', '{}'::jsonb)) t where t.value = c)
     order by random() limit 1;
    g.options := g.options || jsonb_build_object('tokens', coalesce(g.options -> 'tokens', '{}'::jsonb) || jsonb_build_object(r.user_id::text, v_col));
  end loop;
  update public.party_games set options = g.options where id = p_game;
  perform public._biz_scores(p_game);
end;
$$;
