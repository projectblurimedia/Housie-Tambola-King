-- biz_trade_reply was recreated (it now returns 'accepted' / 'declined' / 'stale'): signed-in players only.
revoke execute on function public.biz_trade_reply(uuid, boolean) from public, anon;
grant execute on function public.biz_trade_reply(uuid, boolean) to authenticated;
