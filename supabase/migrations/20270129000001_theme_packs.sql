-- 2026-12-11 (owner): 14 theme packs (Hearts Valentine, Kisses Valentine, Royal Gold, Frozen Ice, Galaxy,
-- Wooden Classic, Obsidian Glass, Brushed Steel, Black Rose, Diwali Lights, Moonlight, Butterfly Garden, Phoenix
-- Fire, Neon). Each pack = app theme, profile ring, ticket, celebration, Snakes board (design 20–33), Ashta Chamma
-- look (11–24), Business look (17–30), Draw & Guess paper (11–24), Show card back and Spy card — all drawn in the
-- app (theme/themePacks.ts). In the Store as whole packs (kind bundle, PK01–PK14, coming soon; admin can apply).
-- The pack rings (F40–F53) get frame rows (built, hidden as single items) so set_my_frame accepts them.

-- The old placeholder packs (never built) are replaced by the real ones.
delete from public.store_items where kind = 'bundle' and code like 'X%';

insert into public.store_items (code, kind, item_key, name, name_te, price_inr, built, active, sort) values
  ('PK01', 'bundle', 'hearts', 'Hearts Valentine pack', 'హార్ట్స్ వాలెంటైన్ ప్యాక్', 199, true, true, 1),
  ('PK02', 'bundle', 'kisses', 'Kisses Valentine pack', 'కిస్సెస్ వాలెంటైన్ ప్యాక్', 199, true, true, 2),
  ('PK03', 'bundle', 'royal', 'Royal Gold pack', 'రాయల్ గోల్డ్ ప్యాక్', 199, true, true, 3),
  ('PK04', 'bundle', 'ice', 'Frozen Ice pack', 'ఫ్రోజెన్ ఐస్ ప్యాక్', 199, true, true, 4),
  ('PK05', 'bundle', 'galaxy', 'Galaxy pack', 'గెలాక్సీ ప్యాక్', 199, true, true, 5),
  ('PK06', 'bundle', 'wood', 'Wooden Classic pack', 'వుడెన్ క్లాసిక్ ప్యాక్', 199, true, true, 6),
  ('PK07', 'bundle', 'obsidian', 'Obsidian Glass pack', 'అబ్సిడియన్ గ్లాస్ ప్యాక్', 199, true, true, 7),
  ('PK08', 'bundle', 'steel', 'Brushed Steel pack', 'బ్రష్డ్ స్టీల్ ప్యాక్', 199, true, true, 8),
  ('PK09', 'bundle', 'blackrose', 'Black Rose pack', 'బ్లాక్ రోజ్ ప్యాక్', 199, true, true, 9),
  ('PK10', 'bundle', 'diwali', 'Diwali Lights pack', 'దీపావళి దీపాలు ప్యాక్', 199, true, true, 10),
  ('PK11', 'bundle', 'moon', 'Moonlight pack', 'వెన్నెల ప్యాక్', 199, true, true, 11),
  ('PK12', 'bundle', 'butterfly', 'Butterfly Garden pack', 'సీతాకోకచిలుకల తోట ప్యాక్', 199, true, true, 12),
  ('PK13', 'bundle', 'phoenix', 'Phoenix Fire pack', 'ఫీనిక్స్ ఫైర్ ప్యాక్', 199, true, true, 13),
  ('PK14', 'bundle', 'neon', 'Neon pack', 'నియాన్ ప్యాక్', 199, true, true, 14),
  ('F40', 'frame', 'F40', 'Hearts Valentine ring', 'హార్ట్స్ వాలెంటైన్ రింగ్', 29, true, false, 3000),
  ('F41', 'frame', 'F41', 'Kisses Valentine ring', 'కిస్సెస్ వాలెంటైన్ రింగ్', 29, true, false, 3001),
  ('F42', 'frame', 'F42', 'Royal Gold ring', 'రాయల్ గోల్డ్ రింగ్', 29, true, false, 3002),
  ('F43', 'frame', 'F43', 'Frozen Ice ring', 'ఫ్రోజెన్ ఐస్ రింగ్', 29, true, false, 3003),
  ('F44', 'frame', 'F44', 'Galaxy ring', 'గెలాక్సీ రింగ్', 29, true, false, 3004),
  ('F45', 'frame', 'F45', 'Wooden Classic ring', 'వుడెన్ క్లాసిక్ రింగ్', 29, true, false, 3005),
  ('F46', 'frame', 'F46', 'Obsidian Glass ring', 'అబ్సిడియన్ గ్లాస్ రింగ్', 29, true, false, 3006),
  ('F47', 'frame', 'F47', 'Brushed Steel ring', 'బ్రష్డ్ స్టీల్ రింగ్', 29, true, false, 3007),
  ('F48', 'frame', 'F48', 'Black Rose ring', 'బ్లాక్ రోజ్ రింగ్', 29, true, false, 3008),
  ('F49', 'frame', 'F49', 'Diwali Lights ring', 'దీపావళి దీపాలు రింగ్', 29, true, false, 3009),
  ('F50', 'frame', 'F50', 'Moonlight ring', 'వెన్నెల రింగ్', 29, true, false, 3010),
  ('F51', 'frame', 'F51', 'Butterfly Garden ring', 'సీతాకోకచిలుకల తోట రింగ్', 29, true, false, 3011),
  ('F52', 'frame', 'F52', 'Phoenix Fire ring', 'ఫీనిక్స్ ఫైర్ రింగ్', 29, true, false, 3012),
  ('F53', 'frame', 'F53', 'Neon ring', 'నియాన్ రింగ్', 29, true, false, 3013)
on conflict (code) do update set kind = excluded.kind, item_key = excluded.item_key, name = excluded.name, name_te = excluded.name_te, built = true, active = excluded.active;

-- Pack boards: create_party accepts the pack looks from the admin (Snakes 0–33, Ashta Chamma 0–24, Draw 0–24, Business 0–30).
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
      'theme', least(case when v_admin then 33 else 8 end, greatest(0, coalesce((p_options ->> 'theme')::int, 0))),
      'icons', coalesce((p_options ->> 'icons')::boolean, true));
  elsif p_kind = 'chamma' then
    v_opts := jsonb_build_object(
      'start', case when p_options ->> 'start' = 'board' then 'board' else 'enter' end,
      'safe', case when p_options ->> 'safe' = 'straight' then 'straight' else 'corners' end,
      'teams', coalesce((p_options ->> 'teams')::boolean, false),
      'needCut', coalesce((p_options ->> 'needCut')::boolean, true),
      'look', case when v_admin then least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
  elsif p_kind = 'draw' then
    v_opts := jsonb_build_object(
      'maxPlayers', least(12, greatest(2, coalesce((p_options ->> 'maxPlayers')::int, 8))),
      'drawTime', least(180, greatest(30, coalesce((p_options ->> 'drawTime')::int, 80))),
      'hints', least(5, greatest(0, coalesce((p_options ->> 'hints')::int, 2))),
      'choices', least(5, greatest(1, coalesce((p_options ->> 'choices')::int, 3))),
      'look', case when v_admin then least(24, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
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
      'look', case when v_admin then least(30, greatest(0, coalesce((p_options ->> 'look')::int, 0))) else 0 end);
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
