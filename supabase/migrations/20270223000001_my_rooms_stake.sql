-- My rooms also sends each room's stake mode (free / coins / amount), so a room I left can show
-- Split money (₹ Amount rooms) on its history page (owner, 2026-12-17).
CREATE OR REPLACE FUNCTION public.get_my_rooms(p_limit integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with mine as (
    select m.room_id, m.joined_at as at, true as is_member
      from public.room_members m where m.user_id = auth.uid()
    union all
    select g.room_id, max(t.created_at) as at, false as is_member
      from public.tickets t join public.games g on g.id = t.game_id
     where t.user_id = auth.uid()
       and not exists (select 1 from public.room_members m where m.room_id = g.room_id and m.user_id = auth.uid())
     group by g.room_id
  )
  select coalesce(jsonb_agg(x order by (x ->> 'joinedAt') desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'id', r.id, 'code', r.code, 'title', r.title, 'kind', r.kind, 'status', r.status,
      'isHost', r.host_id = auth.uid(), 'isMember', mi.is_member,
      'gamesPlayed', r.games_played, 'totalGames', r.total_games,
      -- Ended rooms: everyone who played (members who left are counted too).
      'memberCount', case when r.status = 'ended'
                          then greatest(r.member_count, (select count(distinct t.user_id) from public.tickets t
                                                            join public.games g on g.id = t.game_id where g.room_id = r.id))
                          else r.member_count end,
      'joinedAt', mi.at,
      'endedAt', r.ended_at,
      'stakeMode', r.stake_mode,
      'deleteAt', case when r.status = 'ended'
                       then coalesce(r.ended_at, r.created_at) + make_interval(days => public._retention_days()) end,
      'gameStatus', (select status from public.games where id = r.current_game_id),
      'myWon', coalesce((select sum(amount) from public.prize_winners w
                          where w.room_id = r.id and w.user_id = auth.uid()), 0)
    ) as x
    from mine mi join public.rooms r on r.id = mi.room_id
    where not exists (select 1 from public.hidden_rooms h where h.user_id = auth.uid() and h.room_id = r.id)
    order by mi.at desc
    limit least(greatest(p_limit, 1), 50)
  ) s;
$function$;
