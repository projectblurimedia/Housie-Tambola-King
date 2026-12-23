-- Draw & Guess: a two-part word counts with or without the space ("clock tower" = "clocktower").

create or replace function public.draw_guess(p_game uuid, p_text text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
  v_word text;
  -- Exact word only (owner, 2026-12-03): "candle" / "Candle" are right, "candle." is not. Spaces at the ends are trimmed.
  v_guess text := lower(regexp_replace(btrim(coalesce(p_text, '')), '[[:space:]]+', ' ', 'g'));
  v_order int;
  v_pts int;
  v_left int;
  v_frac numeric;
  v_dpts int;
begin
  select * into g from public.party_games where id = p_game for update;
  if g.kind <> 'draw' or g.status <> 'playing' or g.phase <> 'draw' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if g.state ->> 'drawer' = v_uid::text or (g.state -> 'guessed') ? v_uid::text then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.party_players where game_id = p_game and user_id = v_uid and active) then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  if v_guess = '' or length(v_guess) > 40 then
    return jsonb_build_object('result', 'wrong');
  end if;
  v_word := lower(g.secret ->> 'word');
  -- Words of two parts (owner, 2026-12-23): "clock tower" and "clocktower" are both right — spaces are
  -- ignored when comparing.
  if replace(v_guess, ' ', '') = replace(v_word, ' ', '') then
    -- Faster = more (owner, 2026-12-03): by order (200, 160, 130, 110, then 100) plus up to 200 for the
    -- time left; the drawer gets 40 + up to 60 for each right guess, also by time left.
    v_order := jsonb_array_length(g.state -> 'guessed') + 1;
    v_frac := greatest(0, least(1, ((g.state ->> 'ends')::numeric - extract(epoch from now())) / greatest(1, coalesce((g.state ->> 'drawTime')::numeric, 80))));
    v_pts := (case v_order when 1 then 200 when 2 then 160 when 3 then 130 when 4 then 110 else 100 end) + round(200 * v_frac)::int;
    v_dpts := 40 + round(60 * v_frac)::int;
    update public.party_players set score = score + v_pts where game_id = p_game and user_id = v_uid;
    update public.party_players set score = score + v_dpts where game_id = p_game and user_id = (g.state ->> 'drawer')::uuid;
    update public.party_secrets set role = g.secret ->> 'word' where game_id = p_game and user_id = v_uid;
    update public.party_games
       set state = state || jsonb_build_object(
             'guessed', (state -> 'guessed') || to_jsonb(v_uid::text),
             'points', coalesce(state -> 'points', '{}'::jsonb) || jsonb_build_object(v_uid::text, v_pts, state ->> 'drawer', coalesce((state -> 'points' ->> (state ->> 'drawer'))::int, 0) + v_dpts)),
           updated_at = now()
     where id = p_game
    returning * into g;
    perform public._party_broadcast(p_game, 'guessed', jsonb_build_object('userId', v_uid, 'order', v_order, 'points', v_pts));
    select count(*) into v_left from public.party_players p
     where p.game_id = p_game and p.active and p.user_id::text <> g.state ->> 'drawer'
       and not ((g.state -> 'guessed') ? p.user_id::text);
    if v_left = 0 then
      perform public._draw_reveal(p_game);
    end if;
    return jsonb_build_object('result', 'correct', 'points', v_pts, 'word', g.secret ->> 'word');
  end if;
  if length(v_word) >= 3 and extensions.levenshtein(replace(v_guess, ' ', ''), replace(v_word, ' ', '')) = 1 then
    -- Everyone sees that this player is very close (not what they typed).
    perform public._party_broadcast(p_game, 'close', jsonb_build_object('userId', v_uid));
    return jsonb_build_object('result', 'close');
  end if;
  perform public._party_broadcast(p_game, 'guess', jsonb_build_object('userId', v_uid, 'text', left(btrim(p_text), 40)));
  return jsonb_build_object('result', 'wrong');
end;
$$;

