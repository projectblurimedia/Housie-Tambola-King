-- Party card games show each player's own premium look to everyone (owner, 2026-12-27):
-- Colour Rush card backs (options.rushLooks[user] = the player's Colour Rush deck) and Find the Spy secret cards
-- (options.spyCards[user] = the spyCard store code). Each phone sends its own pick with party_set_look; a look
-- the player may not use is stored as the free one. Colour Rush: the first turn of a round gets 5 more seconds
-- (25 s) while the app shuffles and deals the cards round the table.

create or replace function public.party_set_look(p_game uuid, p_kind text, p_value text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_key text;
  v_val jsonb;
  v_n int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.id is null or g.status not in ('lobby', 'playing') then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  perform public._party_member(p_game, v_uid);
  if p_kind = 'rush' and g.kind = 'rush' then
    v_key := 'rushLooks';
    v_n := case when coalesce(p_value, '') ~ '^[0-9]{1,2}$' then p_value::int else 0 end;
    if v_n > 49 or not public._board_ok(v_uid, 'rush', v_n) then v_n := 0; end if;
    v_val := to_jsonb(v_n);
  elsif p_kind = 'spy' and g.kind = 'spy' then
    v_key := 'spyCards';
    v_val := 'null'::jsonb;
    if exists (select 1 from public.store_items where code = p_value and ((kind = 'spyCard' and built) or kind = 'bundle'))
       and public._look_ok(v_uid, p_value) then
      v_val := to_jsonb(p_value);
    end if;
  else
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if (g.options -> v_key -> v_uid::text) is not distinct from v_val then
    return;
  end if;
  update public.party_games
     set options = options || jsonb_build_object(v_key, coalesce(options -> v_key, '{}'::jsonb) || jsonb_build_object(v_uid::text, v_val)),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'players', '{}'::jsonb);
end;
$$;
grant execute on function public.party_set_look(uuid, text, text) to authenticated;

CREATE OR REPLACE FUNCTION public._rush_deal(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.party_games;
  v_users uuid[];
  v_n int;
  v_deck smallint[] := public._rush_deck();
  v_size int;
  v_counts jsonb := '{}'::jsonb;
  v_order jsonb := '[]'::jsonb;
  v_top smallint;
  v_pos int;
  i int;
begin
  select * into g from public.party_games where id = p_game;
  select array_agg(user_id order by seat) into v_users from public.party_players where game_id = p_game and active;
  v_n := coalesce(array_length(v_users, 1), 0);
  v_size := case when (g.options ->> 'hand')::int = 5 then 5 else 7 end;
  for i in 1..v_n loop
    insert into public.party_secrets (game_id, user_id, hand) values (p_game, v_users[i], v_deck[(i - 1) * v_size + 1 : i * v_size]);
    v_counts := v_counts || jsonb_build_object(v_users[i]::text, v_size);
    v_order := v_order || to_jsonb(v_users[i]::text);
  end loop;
  v_deck := v_deck[v_n * v_size + 1:];
  -- The first face-up card is a plain number card.
  select min(o) into v_pos from unnest(v_deck) with ordinality t(c, o) where c < 64 and c % 16 <= 9;
  v_top := v_deck[v_pos];
  v_deck := v_deck[:v_pos - 1] || v_deck[v_pos + 1:];
  update public.party_players set score = 0 where game_id = p_game;
  update public.party_games
     set status = 'playing', round_no = g.round_no + 1, turn_no = 1, phase = 'play',
         secret = jsonb_build_object('deck', to_jsonb(v_deck), 'discard', '[]'::jsonb),
         state = jsonb_build_object('order', v_order, 'turn', v_users[1 + (g.round_no % v_n)]::text, 'dir', 1,
                                    'top', v_top, 'color', v_top / 16, 'pending', 0, 'pendingKind', null,
                                    'stack', coalesce((g.options ->> 'stack')::boolean, true),
                                    'counts', v_counts, 'misses', '{}'::jsonb, 'last', null,
                                    'wins', coalesce(g.state -> 'wins', '{}'::jsonb), 'roundWinners', g.state -> 'roundWinners'),
         deadline = now() + interval '25 seconds', updated_at = now()
   where id = p_game;
end;
$function$;
