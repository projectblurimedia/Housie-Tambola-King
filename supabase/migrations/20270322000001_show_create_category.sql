-- Show: the card category (Colours / Symbols / own names) and the seat count (3–10) are chosen on
-- the Create game screen. Own names (Premium) set the seats: one name per player. In the lobby the
-- host can still change the category or the names (more names = more seats; never fewer names than
-- players already in).

CREATE OR REPLACE FUNCTION public.create_party(p_kind text, p_rounds integer, p_entry integer DEFAULT 0, p_options jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind in ('draw', 'spy') then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
  v_look int;
  v_items jsonb;
  it jsonb;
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
      'cards', case when (p_options ->> 'cards')::int = 5 then 5 else 4 end,
      'maxPlayers', least(10, greatest(3, coalesce((p_options ->> 'maxPlayers')::int, 10))));
    -- Own cards (Premium): the host's names, one per player; the seats follow the names.
    if p_options ->> 'category' = 'custom' then
      if not public._premium_ok(v_uid) then
        raise exception 'PREMIUM_ONLY' using errcode = 'P0001';
      end if;
      if jsonb_typeof(p_options -> 'items') is distinct from 'array' or jsonb_array_length(p_options -> 'items') not between 3 and 10 then
        raise exception 'INVALID_ITEMS' using errcode = 'P0001';
      end if;
      v_items := '[]'::jsonb;
      for it in select * from jsonb_array_elements(p_options -> 'items') loop
        if coalesce(char_length(btrim(it ->> 'n')), 0) not between 1 and 16 then
          raise exception 'INVALID_ITEMS' using errcode = 'P0001';
        end if;
        v_items := v_items || jsonb_build_object('n', btrim(it ->> 'n'), 'e', coalesce(it ->> 'e', ''));
      end loop;
      v_opts := v_opts || jsonb_build_object('category', 'custom', 'items', v_items,
        'title', left(btrim(coalesce(p_options ->> 'catTitle', '')), 20), 'maxPlayers', jsonb_array_length(v_items));
    end if;
  elsif p_kind = 'ludo' then
    v_look := least(39, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'ludo', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(4, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 4))),
      'stars', coalesce((p_options ->> 'stars')::boolean, true),
      'look', v_look);
  elsif p_kind = 'rush' then
    v_look := least(48, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
    if not public._board_ok(v_uid, 'rush', v_look) then v_look := 0; end if;
    v_opts := jsonb_build_object(
      'maxPlayers', least(8, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 6))),
      'hand', case when (p_options ->> 'hand')::int = 5 then 5 else 7 end,
      'stack', coalesce((p_options ->> 'stack')::boolean, true),
      'look', v_look);
  elsif p_kind = 'draw' then
    v_look := least(39, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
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
    v_look := least(45, greatest(0, coalesce((p_options ->> 'look')::int, 0)));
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
$function$;

CREATE OR REPLACE FUNCTION public.set_party_options(p_game uuid, p_category text, p_items jsonb, p_title text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_items jsonb := '[]'::jsonb;
  it jsonb;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.host_id is distinct from v_uid then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  if g.kind <> 'show' or g.status <> 'lobby' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_category not in ('colors', 'symbols', 'custom') then
    raise exception 'INVALID_CATEGORY' using errcode = 'P0001';
  end if;
  if p_category = 'custom' then
    if not public._premium_ok(v_uid) then
      raise exception 'PREMIUM_ONLY' using errcode = 'P0001';
    end if;
    if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 3 and 10 then
      raise exception 'INVALID_ITEMS' using errcode = 'P0001';
    end if;
    for it in select * from jsonb_array_elements(p_items) loop
      if coalesce(char_length(btrim(it ->> 'n')), 0) not between 1 and 16 then
        raise exception 'INVALID_ITEMS' using errcode = 'P0001';
      end if;
      v_items := v_items || jsonb_build_object('n', btrim(it ->> 'n'), 'e', coalesce(it ->> 'e', ''));
    end loop;
  end if;
  if p_category = 'custom' and jsonb_array_length(v_items) < (select count(*) from public.party_players where game_id = p_game and active) then
    raise exception 'NOT_ENOUGH_ITEMS' using errcode = 'P0001';
  end if;
  update public.party_games
     set options = (options - 'category' - 'items' - 'title')
                   || case when p_category = 'custom'
                        then jsonb_build_object('category', 'custom', 'title', left(btrim(coalesce(p_title, '')), 20), 'items', v_items, 'maxPlayers', jsonb_array_length(v_items))
                        else jsonb_build_object('category', p_category) end,
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'players', '{}'::jsonb);
end;
$function$;
