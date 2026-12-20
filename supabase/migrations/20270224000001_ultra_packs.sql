-- Ultra packs (2026-12-20): the owner's 8 approved redesigned packs, admin / premium-preview only for now.
-- They follow the theme packs: pack 15–22 (store codes PK15–PK22, kind bundle, hidden), rings F54–F61,
-- badges G81–G88, boards = pack slots v_from + 14 … v_from + 21.

insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, active, sort) values
  ('PK15','bundle','uhearts','Ultra Hearts','అల్ట్రా హార్ట్స్',399,true,false,201),
  ('PK16','bundle','ukisses','Ultra Kisses','అల్ట్రా కిస్సెస్',399,true,false,202),
  ('PK17','bundle','uroyal','Ultra Royal Gold','అల్ట్రా రాయల్ గోల్డ్',399,true,false,203),
  ('PK18','bundle','uice','Ultra Frozen Ice','అల్ట్రా ఫ్రోజెన్ ఐస్',399,true,false,204),
  ('PK19','bundle','ugalaxy','Ultra Galaxy','అల్ట్రా గెలాక్సీ',399,true,false,205),
  ('PK20','bundle','udiamond','Ultra Black Diamond','అల్ట్రా బ్లాక్ డైమండ్',399,true,false,206),
  ('PK21','bundle','usteel','Ultra Brushed Steel','అల్ట్రా బ్రష్డ్ స్టీల్',399,true,false,207),
  ('PK22','bundle','urose','Ultra Black Rose','అల్ట్రా బ్లాక్ రోజ్',399,true,false,208)
on conflict (code) do nothing;
insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, active, sort)
select 'F' || (53 + n), 'frame', 'F' || (53 + n), 'Ultra ring ' || n, 'అల్ట్రా రింగ్ ' || n, 99, true, false, 300 + n
  from generate_series(1, 8) n
on conflict (code) do nothing;
insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, active, sort)
select 'G' || (80 + n), 'badge', 'G' || (80 + n), 'Ultra badge ' || n, 'అల్ట్రా బ్యాడ్జ్ ' || n, 49, true, false, 320 + n
  from generate_series(1, 8) n
on conflict (code) do nothing;

create or replace function public._board_ok(p_uid uuid, p_kind text, p_n integer)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_code text;
  v_from int := case p_kind when 'rush' then 20 when 'ludo' then 11 when 'biz' then 17 when 'draw' then 11 end;
begin
  if p_n is null or p_n <= 0 then
    return true;
  end if;
  if v_from is not null and p_n between v_from and v_from + 21 then
    return public._look_ok(p_uid, 'PK' || lpad((p_n - v_from + 1)::text, 2, '0'));
  end if;
  select code into v_code from public.store_items where kind = p_kind and item_key = p_n::text;
  return v_code is not null and public._look_ok(p_uid, v_code);
end;
$$;

create or replace function public.create_party(p_kind text, p_rounds integer, p_entry integer default 0, p_options jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind in ('draw', 'spy') then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
  v_look int;
begin
  if p_kind not in ('spy', 'show', 'ludo', 'rush', 'draw', 'biz') then
    raise exception 'INVALID_PARTY_KIND' using errcode = 'P0001';
  end if;
  if v_rounds is null or v_rounds not between 1 and 20
     or (not public._party_board(p_kind) and p_kind not in ('draw', 'biz', 'spy') and v_rounds < 3) then
    raise exception 'INVALID_ROUNDS' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) not between 0 and 10000 then
    raise exception 'INVALID_ENTRY' using errcode = 'P0001';
  end if;
  if coalesce(p_entry, 0) > 0 and (select coins from public.profiles where id = v_uid) < p_entry then
    raise exception 'NOT_ENOUGH_COINS' using errcode = 'P0001';
  end if;
  if (select count(*) from public.party_games where host_id = v_uid and status in ('lobby', 'playing')) >= 3 then
    raise exception 'TOO_MANY_OPEN_PARTIES' using errcode = 'P0001';
  end if;
  if p_kind = 'show' then
    v_opts := jsonb_build_object(
      'category', case when p_options ->> 'category' = 'symbols' then 'symbols' else 'colors' end,
      'cards', case when (p_options ->> 'cards')::int = 5 then 5 else 4 end);
  elsif p_kind = 'ludo' then
    v_look := least(32, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'ludo', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(4, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'stars', coalesce((p_options ->> 'stars')::boolean, true),
      'look', v_look);
  elsif p_kind = 'rush' then
    v_look := least(41, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'rush', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(8, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 6))),
      'hand', case when (p_options ->> 'hand')::int = 5 then 5 else 7 end,
      'stack', coalesce((p_options ->> 'stack')::boolean, true),
      'look', v_look);
  elsif p_kind = 'draw' then
    v_look := least(32, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'draw', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))),
      'look', v_look);
  elsif p_kind = 'spy' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(3, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'clueTime', least(60, greatest(10, coalesce((p_options ->> 'clueTime')::int, 25))),
      'voteTime', least(60, greatest(20, coalesce((p_options ->> 'voteTime')::int, 30))));
  elsif p_kind = 'biz' then
    v_look := least(38, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'biz', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(6, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'map', case when p_options ->> 'map' in ('world', 'pairs', 'quads', 'sides') then p_options ->> 'map' else 'world' end,
      'auction', coalesce((p_options ->> 'auction')::boolean, true),
      'cash', least(5000, greatest(500, coalesce((p_options ->> 'cash')::int, 1500))),
      'maxRounds', least(60, greatest(0, coalesce((p_options ->> 'maxRounds')::int, 0))),
      'evenBuild', coalesce((p_options ->> 'evenBuild')::boolean, true),
      'vacationCash', coalesce((p_options ->> 'vacationCash')::boolean, true),
      'jailRent', coalesce((p_options ->> 'jailRent')::boolean, true),
      'mortgage', coalesce((p_options ->> 'mortgage')::boolean, true),
      'board', case when p_options ->> 'board' = 'gold' then 'gold' else 'grout' end,
      'shuffle', coalesce((p_options ->> 'shuffle')::boolean, true),
      'look', v_look);
  end if;
  v_opts := v_opts || jsonb_build_object('public', coalesce((p_options ->> 'public')::boolean, false));
  if p_options ->> 'stake' = 'amount' then
    v_opts := v_opts || jsonb_build_object('stake', 'amount', 'amount', least(100000, greatest(0, coalesce((p_options ->> 'amount')::numeric, 0))));
    p_entry := 0;
  end if;
  loop
    v_code := public._random_code();
    exit when not exists (select 1 from public.party_games where code = v_code)
          and not exists (select 1 from public.rooms where code = v_code);
  end loop;
  insert into public.party_games (code, kind, host_id, rounds, options, entry_coins)
  values (v_code, p_kind, v_uid, v_rounds, v_opts, coalesce(p_entry, 0))
  returning id into v_id;
  insert into public.party_players (game_id, user_id, seat) values (v_id, v_uid, 0);
  update public.party_games set title = nullif(left(btrim(regexp_replace(coalesce(p_options ->> 'title', ''), '[[:space:]]+', ' ', 'g')), 40), '')
   where id = v_id;
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;
