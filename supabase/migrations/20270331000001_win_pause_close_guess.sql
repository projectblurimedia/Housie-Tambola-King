-- (owner, 2027-01-02)
-- 1. Draw & Guess: a guess one letter off is shown to everyone (it was shown only to the player who typed it).
-- 2. Colour Rush, Show and Home Run stop for a moment when a player takes a place, so their celebration plays on
--    every phone: state.pauseUntil (server seconds), and whatever turn / round time starts then is that much longer.

CREATE OR REPLACE FUNCTION public.draw_guess(p_game uuid, p_text text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    -- One letter off: everyone sees the word itself, so all can guess faster (owner, 2027-01-02).
    perform public._party_broadcast(p_game, 'close', jsonb_build_object('userId', v_uid, 'text', left(btrim(p_text), 40)));
    return jsonb_build_object('result', 'close');
  end if;
  perform public._party_broadcast(p_game, 'guess', jsonb_build_object('userId', v_uid, 'text', left(btrim(p_text), 40)));
  return jsonb_build_object('result', 'wrong');
end;
$function$;

create or replace function public._party_win_pause()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_key text := case when new.kind = 'show' then 'shows' else 'done' end;
  v_now numeric := extract(epoch from now());
  v_until numeric;
begin
  if new.kind not in ('rush', 'show', 'ludo') or new.status <> 'playing' or old.status <> 'playing' then
    return new;
  end if;
  if new.round_no = old.round_no
     and jsonb_array_length(coalesce(new.state -> v_key, '[]'::jsonb)) > jsonb_array_length(coalesce(old.state -> v_key, '[]'::jsonb)) then
    -- the last card / coin lands first, then about 5 seconds of celebration
    new.state := new.state || jsonb_build_object('pauseUntil', round(v_now + case when new.kind = 'ludo' then 7.5 else 6 end, 1));
  end if;
  v_until := (new.state ->> 'pauseUntil')::numeric;
  if v_until > v_now and new.deadline is not null and new.deadline is distinct from old.deadline then
    new.deadline := new.deadline + make_interval(secs => (v_until - v_now)::double precision);
  end if;
  return new;
end;
$$;
revoke execute on function public._party_win_pause() from public, anon, authenticated;
drop trigger if exists party_games_win_pause on public.party_games;
create trigger party_games_win_pause before update on public.party_games
  for each row execute function public._party_win_pause();
