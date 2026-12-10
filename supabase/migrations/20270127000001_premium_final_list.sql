-- 2026-12-10 (owner's premium final list): the Store holds exactly the picked looks.
-- Celebrations: the 16 old ones (W01–W16) are replaced by 26 new premium scenes (codes = the gallery
-- codes, e.g. W01-A, N-VL1) + Rose Petals (W03). Ticket sets: Gold Foil, Galaxy, Black Gold, Sapphire
-- Crystal and Emerald Jewel dropped, Sweet Kiss (TK03) added. Spy cards: Masquerade (SP05) added.
-- Business boards: Monaco Night, Tokyo Neon, Wall Street, Kyoto Blossom (BB01, BB04, BB06, BB14 =
-- board looks 13–16, admin only like the others). Sort order follows the app catalog.

delete from public.store_items
 where code in ('T01', 'T12', 'T32', 'T34', 'T35', 'W01', 'W02', 'W04', 'W05', 'W06', 'W07', 'W08',
                'W09', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16');

insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, sort) values
  ('TK03', 'ticket', 'sweetKiss', 'Sweet Kiss', 'స్వీట్ కిస్', 49, true, 0),
  ('W01-A', 'celebration', 'W01-A', 'Grand Finale', 'గ్రాండ్ ఫినాలే', 49, true, 0),
  ('W01-C', 'celebration', 'W01-C', 'Shaped Shells', 'ఆకారాల బాణసంచా', 49, true, 0),
  ('W02-B', 'celebration', 'W02-B', 'Coin Fountain', 'నాణేల ఫౌంటెన్', 49, true, 0),
  ('W03-B', 'celebration', 'W03-B', 'Rose Bloom', 'విరిసిన గులాబీ', 49, true, 0),
  ('W04-B', 'celebration', 'W04-B', 'Diya Garland', 'దీపాల మాల', 49, true, 0),
  ('W05-A', 'celebration', 'W05-A', 'Twin Cannons', 'జంట ఫిరంగులు', 49, true, 0),
  ('W05-B', 'celebration', 'W05-B', 'Confetti Bomb', 'కాన్ఫెట్టి బాంబు', 49, true, 0),
  ('W06-B', 'celebration', 'W06-B', 'Electric Arcs', 'విద్యుత్ మెరుపులు', 49, true, 0),
  ('W06-C', 'celebration', 'W06-C', 'Neon Strike', 'నియాన్ పిడుగు', 49, true, 0),
  ('W07-A', 'celebration', 'W07-A', 'Coronation', 'పట్టాభిషేకం', 49, true, 0),
  ('N-PK3', 'celebration', 'N-PK3', 'Peacock Mandala', 'నెమలి మండలం', 49, true, 0),
  ('W09-B', 'celebration', 'W09-B', 'Pop Party', 'బెలూన్ పాప్ పార్టీ', 49, true, 0),
  ('W09-C', 'celebration', 'W09-C', 'Heart Balloons', 'హృదయ బెలూన్లు', 49, true, 0),
  ('N-GX2', 'celebration', 'N-GX2', 'Galaxy Birth', 'గెలాక్సీ పుట్టుక', 49, true, 0),
  ('W10-C', 'celebration', 'W10-C', 'Wishing Star', 'కోరికల తార', 49, true, 0),
  ('N-TR1', 'celebration', 'N-TR1', 'Pirate Gold', 'సముద్రపు దొంగల బంగారం', 49, true, 0),
  ('N-VL1', 'celebration', 'N-VL1', 'Ruby Heartbeat', 'కెంపు గుండె చప్పుడు', 49, true, 0),
  ('N-VL2', 'celebration', 'N-VL2', 'Sealed with a Kiss', 'ముద్దు ముద్ర', 49, true, 0),
  ('N-VL3', 'celebration', 'N-VL3', 'Heart Fireworks', 'హృదయ బాణసంచా', 49, true, 0),
  ('W13-A', 'celebration', 'W13-A', 'Rocket Barrage', 'రాకెట్ల వర్షం', 49, true, 0),
  ('W14-A', 'celebration', 'W14-A', 'Colour Throw', 'రంగుల చల్లు', 49, true, 0),
  ('W14-B', 'celebration', 'W14-B', 'Gulal Rain', 'గులాల్ వాన', 49, true, 0),
  ('W14-C', 'celebration', 'W14-C', 'Pichkari Splash', 'పిచ్‌కారీ చిమ్ము', 49, true, 0),
  ('W15-A', 'celebration', 'W15-A', 'Gold Dust Curtain', 'బంగారు ధూళి తెర', 49, true, 0),
  ('W16-A', 'celebration', 'W16-A', 'Butterfly Garden', 'సీతాకోకచిలుకల తోట', 49, true, 0),
  ('W16-B', 'celebration', 'W16-B', 'Butterfly Burst', 'సీతాకోకచిలుకల గుంపు', 49, true, 0),
  ('SP05', 'spyCard', 'masquerade', 'Masquerade', 'మాస్క్వెరేడ్', 29, true, 0),
  ('BB01', 'biz', '13', 'Monaco Night', 'మొనాకో రాత్రి', 49, true, 0),
  ('BB04', 'biz', '14', 'Tokyo Neon', 'టోక్యో నియాన్', 49, true, 0),
  ('BB06', 'biz', '15', 'Wall Street', 'వాల్ స్ట్రీట్', 49, true, 0),
  ('BB14', 'biz', '16', 'Kyoto Blossom', 'క్యోటో పూలు', 49, true, 0)
on conflict (code) do nothing;

update public.store_items s set sort = v.sort
  from (values ('A01', 1), ('A02', 2), ('A04', 3), ('A05', 4), ('A06', 5), ('A07', 6), ('A10', 7), ('A12', 8), ('A13', 9), ('A14', 10), ('A15', 11), ('A17', 12), ('A20', 13), ('A21', 14), ('A23', 15), ('A25', 16), ('A26', 17), ('A27', 18), ('A29', 19), ('TK03', 20), ('T11', 21), ('T13', 22), ('T17', 23), ('T24', 24), ('T31', 25), ('T33', 26), ('T36', 27), ('T38', 28), ('T39', 29), ('T41', 30), ('T46', 31), ('T49', 32), ('T50', 33), ('T51', 34), ('T54', 35), ('T59', 36), ('T60', 37), ('W01-A', 38), ('W01-C', 39), ('W02-B', 40), ('W03-B', 41), ('W03', 42), ('W04-B', 43), ('W05-A', 44), ('W05-B', 45), ('W06-B', 46), ('W06-C', 47), ('W07-A', 48), ('N-PK3', 49), ('W09-B', 50), ('W09-C', 51), ('N-GX2', 52), ('W10-C', 53), ('N-TR1', 54), ('N-VL1', 55), ('N-VL2', 56), ('N-VL3', 57), ('W13-A', 58), ('W14-A', 59), ('W14-B', 60), ('W14-C', 61), ('W15-A', 62), ('W16-A', 63), ('W16-B', 64), ('N01', 65), ('N02', 66), ('N03', 67), ('N04', 68), ('N06', 69), ('N07', 70), ('N08', 71), ('N09', 72), ('N10', 73), ('N11', 74), ('N12', 75), ('C01', 76), ('C02', 77), ('C03', 78), ('C04', 79), ('C05', 80), ('C06', 81), ('C07', 82), ('C08', 83), ('C09', 84), ('C10', 85), ('K01', 86), ('K03', 87), ('K04', 88), ('K05', 89), ('K06', 90), ('K07', 91), ('K08', 92), ('K09', 93), ('K11', 94), ('K12', 95), ('K13', 96), ('K14', 97), ('K15', 98), ('K16', 99), ('K17', 100), ('K18', 101), ('K19', 102), ('K20', 103), ('K21', 104), ('K22', 105), ('SP05', 106), ('P01', 107), ('P02', 108), ('P03', 109), ('P04', 110), ('P06', 111), ('P07', 112), ('P08', 113), ('P09', 114), ('P10', 115), ('B06', 116), ('B07', 117), ('B08', 118), ('B09', 119), ('B10', 120), ('B11', 121), ('B12', 122), ('B13', 123), ('B14', 124), ('B15', 125), ('B16', 126), ('B17', 127), ('BB01', 128), ('BB04', 129), ('BB06', 130), ('BB14', 131), ('R01', 132), ('R02', 133), ('R05', 134), ('R07', 135), ('R08', 136), ('R09', 137), ('R10', 138), ('R11', 139), ('R12', 140), ('R14', 141)) as v(code, sort)
 where s.code = v.code;
update public.store_items set sort = 1000 + sort where not built and sort < 1000;

-- Business board looks 1–16 (13–16 new) from the admin; same function as 20270123000001 otherwise.
create or replace function public.create_party(p_kind text, p_rounds int, p_entry int default 0, p_options jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  v_code text;
  v_id uuid;
  v_rounds int := case when public._party_board(p_kind) or p_kind in ('draw', 'spy') then least(10, greatest(1, coalesce(p_rounds, 1)))
                       when p_kind = 'biz' then 1 else p_rounds end;
  v_opts jsonb := '{}'::jsonb;
  v_admin boolean := exists (select 1 from public.profiles where id = v_uid and role = 'admin');
begin
  if p_kind not in ('spy', 'show', 'snakes', 'chamma', 'draw', 'biz') then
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
    v_opts := '{"category":"colors"}'::jsonb;
  elsif p_kind = 'snakes' then
    v_opts := jsonb_build_object(
      'board', least(14, greatest(0, coalesce((p_options ->> 'board')::int, 0))),
      'theme', least(case when v_admin then 19 else 8 end, greatest(0, coalesce((p_options ->> 'theme')::int, 0))),
      'icons', coalesce((p_options ->> 'icons')::boolean, true));
  elsif p_kind = 'chamma' then
    v_opts := jsonb_build_object(
      'start', case when p_options ->> 'start' = 'board' then 'board' else 'enter' end,
      'safe', case when p_options ->> 'safe' = 'straight' then 'straight' else 'corners' end,
      'teams', coalesce((p_options ->> 'teams')::boolean, false),
      'needCut', coalesce((p_options ->> 'needCut')::boolean, true),
      'look', case when v_admin then least(10, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
  elsif p_kind = 'draw' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))),
      'look', case when v_admin then least(10, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
  elsif p_kind = 'spy' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(3, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'clueTime', least(60, greatest(10, coalesce((p_options ->> 'clueTime')::int, 25))),
      'voteTime', least(60, greatest(20, coalesce((p_options ->> 'voteTime')::int, 30))));
  elsif p_kind = 'biz' then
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
      'look', case when v_admin then least(16, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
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
  -- The room's name (optional, like Housie's room name).
  update public.party_games set title = nullif(left(btrim(regexp_replace(coalesce(p_options ->> 'title', ''), '[[:space:]]+', ' ', 'g')), 40), '')
   where id = v_id;
  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;
