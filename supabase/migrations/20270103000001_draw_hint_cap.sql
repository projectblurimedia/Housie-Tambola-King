-- Draw & Guess: at most 1 hint letter for words of up to 4 letters, 2 for longer words (owner).

create or replace function public._draw_start(p_game uuid, p_word text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  g public.party_games;
  v_time int;
  v_hints int;
  v_letters int;
  v_now numeric := extract(epoch from now());
  v_times jsonb := '[]'::jsonb;
  i int;
begin
  select * into g from public.party_games where id = p_game;
  v_time := least(180, greatest(30, coalesce((g.options ->> 'drawTime')::int, 80)));
  v_letters := length(replace(p_word, ' ', ''));
  -- Owner, 2026-12-03: hints never give the word away — at most 1 for words of up to 4 letters, 2 for longer ones.
  v_hints := least(coalesce((g.options ->> 'hints')::int, 2), case when v_letters <= 4 then 1 else 2 end);
  for i in 1..v_hints loop
    v_times := v_times || to_jsonb(v_now + v_time * i::numeric / (v_hints + 1));
  end loop;
  update public.party_secrets set role = p_word where game_id = p_game and user_id = (g.state ->> 'drawer')::uuid;
  update public.party_games
     set phase = 'draw',
         state = state || jsonb_build_object('mask', regexp_replace(p_word, '[^ ]', '_', 'g'), 'ends', v_now + v_time, 'drawTime', v_time,
                                             'startedAt', v_now),
         secret = jsonb_build_object('word', p_word, 'hints', v_times),
         deadline = to_timestamp(least(v_now + v_time, coalesce((v_times ->> 0)::numeric, v_now + v_time))), updated_at = now()
   where id = p_game;
  perform public._party_broadcast(p_game, 'draw', jsonb_build_object('length', length(p_word)));
end;
$$;
