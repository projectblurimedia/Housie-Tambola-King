-- Achievement name badges: harder goals and more of them (owner, 2026-12-17: "very easy, too few").
-- G60–G80 (21 badges), free and never sold. Counts = Housie + party games together.
--   Prizes        G60 10 · G61 100 · G62 500 · G63 1500
--   Full Housies  G64 25 · G65 100
--   Fast prizes   G66 100      Lines G67 250      Columns G68 25
--   Games played  G69 100 · G70 500 · G71 2000
--   Party wins    G72 25 · G73 150
--   Per game wins G74 Draw & Guess 30 · G75 Find the Spy 30 · G76 Business 20
--                 G77 Colour Rush 30 · G78 Royal Pachisi 30 · G80 Show 30
--   Friends       G79 15
create or replace function public._achievements(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles;
  v_games int; v_party int; v_prizes int;
  v_full int; v_fast int; v_lines int; v_cols int;
  v_draw int; v_spy int; v_biz int; v_rush int; v_ludo int; v_show int;
  v_friends int;
begin
  select * into p from public.profiles where id = p_uid;
  if not found then
    return '[]'::jsonb;
  end if;
  select count(*) filter (where h.winners ? p_uid::text),
         count(*),
         count(*) filter (where h.kind = 'draw' and h.winners ? p_uid::text),
         count(*) filter (where h.kind = 'spy'  and h.winners ? p_uid::text),
         count(*) filter (where h.kind = 'biz'  and h.winners ? p_uid::text),
         count(*) filter (where h.kind = 'rush' and h.winners ? p_uid::text),
         count(*) filter (where h.kind = 'ludo' and h.winners ? p_uid::text),
         count(*) filter (where h.kind = 'show' and h.winners ? p_uid::text)
    into v_party, v_games, v_draw, v_spy, v_biz, v_rush, v_ludo, v_show
    from public.party_history h where h.user_id = p_uid;
  v_prizes := p.prizes_won + v_party;
  v_games := p.games_played + v_games;
  select count(*) filter (where w.prize = 'full_house'),
         count(*) filter (where w.prize::text like 'fast%'),
         count(*) filter (where w.prize::text like 'line%'),
         count(*) filter (where w.prize::text like 'col%')
    into v_full, v_fast, v_lines, v_cols
    from public.prize_winners w where w.user_id = p_uid;
  select count(*) into v_friends from public.friends f where f.user_id = p_uid;
  return jsonb_build_array(
    jsonb_build_object('code', 'G60', 'kind', 'prizes', 'goal', 10, 'have', v_prizes),
    jsonb_build_object('code', 'G61', 'kind', 'prizes', 'goal', 100, 'have', v_prizes),
    jsonb_build_object('code', 'G62', 'kind', 'prizes', 'goal', 500, 'have', v_prizes),
    jsonb_build_object('code', 'G63', 'kind', 'prizes', 'goal', 1500, 'have', v_prizes),
    jsonb_build_object('code', 'G64', 'kind', 'fullHouse', 'goal', 25, 'have', v_full),
    jsonb_build_object('code', 'G65', 'kind', 'fullHouse', 'goal', 100, 'have', v_full),
    jsonb_build_object('code', 'G66', 'kind', 'fast', 'goal', 100, 'have', v_fast),
    jsonb_build_object('code', 'G67', 'kind', 'lines', 'goal', 250, 'have', v_lines),
    jsonb_build_object('code', 'G68', 'kind', 'columns', 'goal', 25, 'have', v_cols),
    jsonb_build_object('code', 'G69', 'kind', 'games', 'goal', 100, 'have', v_games),
    jsonb_build_object('code', 'G70', 'kind', 'games', 'goal', 500, 'have', v_games),
    jsonb_build_object('code', 'G71', 'kind', 'games', 'goal', 2000, 'have', v_games),
    jsonb_build_object('code', 'G72', 'kind', 'partyWins', 'goal', 25, 'have', v_party),
    jsonb_build_object('code', 'G73', 'kind', 'partyWins', 'goal', 150, 'have', v_party),
    jsonb_build_object('code', 'G74', 'kind', 'drawWins', 'goal', 30, 'have', v_draw),
    jsonb_build_object('code', 'G75', 'kind', 'spyWins', 'goal', 30, 'have', v_spy),
    jsonb_build_object('code', 'G76', 'kind', 'bizWins', 'goal', 20, 'have', v_biz),
    jsonb_build_object('code', 'G77', 'kind', 'rushWins', 'goal', 30, 'have', v_rush),
    jsonb_build_object('code', 'G78', 'kind', 'ludoWins', 'goal', 30, 'have', v_ludo),
    jsonb_build_object('code', 'G80', 'kind', 'showWins', 'goal', 30, 'have', v_show),
    jsonb_build_object('code', 'G79', 'kind', 'friends', 'goal', 15, 'have', v_friends)
  );
end;
$$;
revoke execute on function public._achievements(uuid) from public, anon, authenticated;

create or replace function public._is_achievement(p_code text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p_code ~ '^G(6[0-9]|7[0-9]|80)$', false);
$$;

-- Anyone wearing a badge they no longer qualify for (the goals went up) takes it off.
update public.profiles p
   set avatar_key = regexp_replace(p.avatar_key, '\|G(6[0-9]|7[0-9]|80)', '')
 where p.avatar_key ~ '\|G(6[0-9]|7[0-9]|80)'
   and not public._achievement_earned(p.id, substring(p.avatar_key from '\|(G[0-9]{2})'));
