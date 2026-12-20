-- Winner announcement plays out before the next call (Normal rule called the next number at once).
-- Winner pause 8 s → 9 s (longest celebration 7 s + card pop-in).
create or replace function public._winner_pause()
returns interval
language sql immutable set search_path = ''
as $$ select interval '9 seconds' $$;

CREATE OR REPLACE FUNCTION public._advance_game(p_game uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g public.games;
  r public.rooms;
  v_next smallint;
  v_called smallint[];
  v_settled int;
begin
  select * into g from public.games
   where id = p_game and status = 'running' and not paused and next_call_at <= now()
   for update skip locked;
  if not found then
    return;
  end if;
  select * into r from public.rooms where id = g.room_id;

  v_settled := public._settle_prizes(p_game);
  if g.check_open then
    update public.games set check_open = false where id = p_game;
  end if;

  if not exists (select 1 from public.game_prizes where game_id = p_game and prize = 'full_house' and status = 'open') then
    perform public._finish_game(p_game);
    return;
  end if;
  if coalesce(array_length(g.called_numbers, 1), 0) >= 90 then
    if g.final_check then
      perform public._finish_game(p_game);
      return;
    end if;
    -- Every number is out: one last chance for everyone to check and claim before the end.
    update public.games
       set final_check = true, check_open = true, check_round = check_round + 1,
           next_call_at = now() + case when r.check_claims and r.check_seconds = 0 then public._check_forever()
                                       else make_interval(secs => greatest(r.check_seconds, 15)) end
     where id = p_game
    returning * into g;
    perform public._broadcast(g.room_id, 'final_check', jsonb_build_object(
      'gameId', p_game, 'deadline', g.next_call_at, 'round', g.check_round));
    return;
  end if;

  -- Checked claims are announced only now (on settle): give the announcement its moment.
  -- (2026-12-20) every rule: the winner card + celebration finish before the next number.
  if v_settled > 0 and r.check_claims then
    update public.games set next_call_at = now() + public._winner_pause() where id = p_game;
    return;
  end if;

  select draw_order[coalesce(array_length(g.called_numbers, 1), 0) + 1] into v_next
    from public.game_secrets where game_id = p_game;
  v_called := g.called_numbers || v_next;

  update public.games
     set called_numbers = v_called,
         last_called_at = now(),
         next_call_at = now() + make_interval(secs => r.call_interval_seconds) - interval '500 milliseconds'
   where id = p_game;

  perform public._broadcast(g.room_id, 'call', jsonb_build_object(
    'gameId', p_game, 'n', v_next, 'index', array_length(v_called, 1),
    'nextCallAt', now() + make_interval(secs => r.call_interval_seconds) - interval '500 milliseconds'));

  if r.claim_mode = 'fair' and public._auto_award(p_game, v_called) then
    update public.games set next_call_at = now() + public._winner_pause() where id = p_game;
  end if;
end;
$function$
;

revoke execute on function public._advance_game(uuid) from public, anon, authenticated;
revoke execute on function public._winner_pause() from public, anon, authenticated;
