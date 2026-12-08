-- Find the Spy: while the speaker types their word, everyone sees "X is typing…" (else "thinking…").
create or replace function public.spy_typing(p_game uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games;
begin
  select * into g from public.party_games where id = p_game;
  if not found or g.kind <> 'spy' or g.phase <> 'clue' or g.state ->> 'turn' is distinct from v_uid::text then
    return;
  end if;
  perform public._party_broadcast(p_game, 'spy_typing', jsonb_build_object('userId', v_uid));
end;
$$;
revoke execute on function public.spy_typing(uuid) from public, anon;
grant execute on function public.spy_typing(uuid) to authenticated;
