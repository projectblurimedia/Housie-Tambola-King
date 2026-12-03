-- biz_trade_reply: the out-of-date check named its rows "v", the same as the loop variable
-- ("column reference v is ambiguous" on every accept). Rows are now e(x).
create or replace function public.biz_trade_reply(p_game uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := public._require_player();
  g public.party_games := public._biz_mine(p_game);
  tr jsonb := g.state -> 'trade';
  v text;
  v_stale boolean := false;
begin
  if tr is null or jsonb_typeof(tr) <> 'object' then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if not (tr ->> 'to' = v_uid::text or (tr ->> 'from' = v_uid::text and not p_accept)) then
    raise exception 'NOT_NOW' using errcode = 'P0001';
  end if;
  if p_accept then
    -- Places changed hands, got houses / a mortgage, or the money is not there any more since the
    -- offer was made: the offer is out of date — cancelled, nothing moves.
    select exists (select 1 from jsonb_array_elements_text(tr -> 'give') e(x)
                    where g.state -> 'owner' ->> x is distinct from tr ->> 'from' or coalesce((g.state -> 'level' ->> x)::int, 0) > 0
                       or coalesce((g.state -> 'mort' ->> x)::boolean, false))
        or exists (select 1 from jsonb_array_elements_text(tr -> 'get') e(x)
                    where g.state -> 'owner' ->> x is distinct from tr ->> 'to' or coalesce((g.state -> 'level' ->> x)::int, 0) > 0
                       or coalesce((g.state -> 'mort' ->> x)::boolean, false))
        or coalesce((g.state -> 'cash' ->> (tr ->> 'from'))::int, 0) < coalesce((tr ->> 'giveCash')::int, 0)
        or coalesce((g.state -> 'cash' ->> (tr ->> 'to'))::int, 0) < coalesce((tr ->> 'getCash')::int, 0)
        or coalesce(g.state -> 'out', '[]'::jsonb) ? (tr ->> 'from')
      into v_stale;
    if v_stale then
      update public.party_games set state = state || jsonb_build_object('trade', null), updated_at = now() where id = p_game;
      perform public._party_broadcast(p_game, 'trade', jsonb_build_object('done', true, 'accepted', false, 'stale', true));
      return 'stale';
    end if;
    for v in select jsonb_array_elements_text(tr -> 'give') loop
      g.state := jsonb_set(g.state, array['owner', v], to_jsonb(tr ->> 'to'));
    end loop;
    for v in select jsonb_array_elements_text(tr -> 'get') loop
      g.state := jsonb_set(g.state, array['owner', v], to_jsonb(tr ->> 'from'));
    end loop;
    update public.party_games set state = g.state where id = p_game;
    perform public._biz_pay(p_game, tr ->> 'from', tr ->> 'to', (tr ->> 'giveCash')::int);
    perform public._biz_pay(p_game, tr ->> 'to', tr ->> 'from', (tr ->> 'getCash')::int);
    perform public._biz_log(p_game, jsonb_build_object('t', 'trade', 'u', tr ->> 'from', 'to', tr ->> 'to'));
  end if;
  update public.party_games set state = state || jsonb_build_object('trade', null), updated_at = now() where id = p_game;
  perform public._biz_scores(p_game);
  perform public._party_broadcast(p_game, 'trade', jsonb_build_object('done', true, 'accepted', p_accept));
  return case when p_accept then 'accepted' else 'declined' end;
end;
$$;
revoke execute on function public.biz_trade_reply(uuid, boolean) from public, anon;
grant execute on function public.biz_trade_reply(uuid, boolean) to authenticated;
