-- Find the Spy: the word said travels in the broadcast itself, so every phone shows "X said — WORD"
-- at once (also the last word of the round, when the vote starts right after it).
create or replace function public.spy_clue(p_game uuid, p_text text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  s public.party_secrets;
  v_text text := left(btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g')), 30);
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'spy' or g.status <> 'playing' or g.phase <> 'clue' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  select * into s from public.party_secrets where game_id = p_game and user_id = v_uid;
  if not found then
    raise exception 'NOT_IN_ROUND' using errcode = 'P0001';
  end if;
  if g.state ->> 'turn' is distinct from v_uid::text then
    raise exception 'NOT_YOUR_TURN' using errcode = 'P0001';
  end if;
  if v_text = '' then
    raise exception 'EMPTY_CLUE' using errcode = 'P0001';
  end if;
  if s.role like 'w:%' and (
       strpos(lower(v_text), lower(split_part(substr(s.role, 3), '|', 1))) > 0
    or strpos(v_text, split_part(substr(s.role, 3), '|', 2)) > 0) then
    raise exception 'CLUE_HAS_WORD' using errcode = 'P0001';
  end if;
  if exists (select 1 from jsonb_array_elements(coalesce(g.state -> 'clues', '[]'::jsonb)) c
              where lower(c ->> 'text') = lower(v_text)) then
    raise exception 'CLUE_TAKEN' using errcode = 'P0001';
  end if;
  update public.party_secrets set clue = v_text, pick = 1 where game_id = p_game and user_id = v_uid;
  update public.party_games
     set state = jsonb_set(state, '{clues}', coalesce(state -> 'clues', '[]'::jsonb)
                                            || jsonb_build_array(jsonb_build_object('userId', v_uid, 'text', v_text))),
         updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'picked', jsonb_build_object('userId', v_uid, 'text', v_text));
  perform public._spy_next_turn(p_game);
end;
$$;
create or replace function public._spy_pass(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game;
  if g.kind <> 'spy' or g.phase <> 'clue' or g.state ->> 'turn' is null then
    perform public._spy_next_turn(p_game);
    return;
  end if;
  update public.party_games
     set state = jsonb_set(state, '{clues}', coalesce(state -> 'clues', '[]'::jsonb)
                                            || jsonb_build_array(jsonb_build_object('userId', g.state ->> 'turn', 'text', '')))
   where id = p_game;
  perform public._party_broadcast(p_game, 'picked', jsonb_build_object('userId', g.state ->> 'turn', 'text', ''));
  perform public._spy_next_turn(p_game);
end;
$$;
