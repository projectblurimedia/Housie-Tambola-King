-- Business: a player can declare bankrupt at any time (owner, 2026-12-23: the button is always there).
-- Their places go back to the bank, they watch from then on, and going out first = last place.
create or replace function public.biz_resign(p_game uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  v_left int;
begin
  if g.status <> 'playing' then
    raise exception 'GAME_NOT_RUNNING' using errcode = 'P0001';
  end if;
  if coalesce(g.state -> 'out', '[]'::jsonb) ? v_uid::text then
    return;
  end if;
  if g.state ->> 'turn' = v_uid::text then
    -- my turn: force the debt so _biz_next puts me out and moves on
    update public.party_games set state = jsonb_set(state, array['cash', v_uid::text], to_jsonb(-1)) where id = p_game;
    perform public._biz_next(p_game);
  else
    perform public._biz_out(p_game, v_uid::text, 'broke');
    select * into g from public.party_games where id = p_game;
    select count(*) into v_left from jsonb_array_elements_text(g.state -> 'order') u
     where not (g.state -> 'out' ? u)
       and exists (select 1 from public.party_players where game_id = p_game and user_id::text = u and active);
    if v_left <= 1 then
      perform public._biz_finish(p_game);
    end if;
  end if;
  perform public._party_broadcast(p_game, 'state', jsonb_build_object('userId', v_uid));
end;
$$;
revoke execute on function public.biz_resign(uuid) from public, anon;
grant execute on function public.biz_resign(uuid) to authenticated;
