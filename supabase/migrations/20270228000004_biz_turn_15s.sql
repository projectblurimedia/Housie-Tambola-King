-- Business: after the roll a player has 15 s to buy / build / end the turn (was 120 s; owner, 2026-12-23).
CREATE OR REPLACE FUNCTION public._biz_auction_end(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
         deadline = now() + interval '15 seconds', updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public._biz_move(p_game uuid, p_uid text, p_to integer, p_dice integer, p_pass_start boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  update public.party_games set phase = 'act', deadline = now() + interval '15 seconds' where id = p_game;
end;
$function$;

CREATE OR REPLACE FUNCTION public.biz_buy(p_game uuid, p_buy boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  update public.party_games set phase = 'act', deadline = now() + interval '15 seconds', updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'move', '{}'::jsonb);
end;
$function$;

