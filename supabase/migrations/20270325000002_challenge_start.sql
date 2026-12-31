-- Challenges turned on later (owner, 2026-12-31): the 30-day challenge stays off until the admin switches
-- it on; a challenge counts days only from the moment it was last switched on (and, when it needs
-- another one, from that one's claim), so days played before it went live do not count.

alter table public.challenges add column if not exists live_from timestamptz not null default now();
update public.challenges set active = false where code = 'MONTH30';

create or replace function public._ch_live_from()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.active and (tg_op = 'INSERT' or not old.active) then
    new.live_from := now();
  end if;
  return new;
end;
$$;
drop trigger if exists challenges_live_from on public.challenges;
create trigger challenges_live_from before insert or update of active on public.challenges
  for each row execute function public._ch_live_from();
revoke execute on function public._ch_live_from() from public, anon, authenticated;

-- count days from live_from
CREATE OR REPLACE FUNCTION public._ch_state(p_uid uuid, c challenges)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_prog public.challenge_progress;
  v_req timestamptz;
  v_start date;
  v_status text;
  v_streak int := 0;
  v_today_done boolean;
  v_d date;
  v_tasks jsonb := '[]'::jsonb;
  t jsonb;
begin
  select * into v_prog from public.challenge_progress where user_id = p_uid and code = c.code;
  if c.requires is not null then
    select claimed_at into v_req from public.challenge_progress where user_id = p_uid and code = c.requires;
  end if;

  for t in select * from jsonb_array_elements(c.tasks) loop
    v_tasks := v_tasks || jsonb_build_array(jsonb_build_object(
      'kind', t ->> 'kind',
      'target', public._ch_target(t),
      'done', least(public._ch_count(p_uid, t ->> 'kind', v_today), public._ch_target(t))));
  end loop;
  v_today_done := public._ch_day_done(p_uid, c.tasks, v_today);

  if v_prog.claimed_at is not null then
    v_status := 'claimed';
    v_streak := c.days;
  elsif v_prog.completed_at is not null then
    v_status := 'ready';
    v_streak := c.days;
  elsif c.requires is not null and v_req is null then
    v_status := 'locked';
  else
    v_status := 'active';
    -- days count from when it went live, or from the claim of the one it needs (the later)
    v_start := greatest((v_req at time zone 'Asia/Kolkata')::date, (c.live_from at time zone 'Asia/Kolkata')::date);
    -- the streak runs back from today (or from yesterday while today is still open)
    v_d := case when v_today_done then v_today else v_today - 1 end;
    while v_streak < c.days and (v_start is null or v_d >= v_start) and public._ch_day_done(p_uid, c.tasks, v_d) loop
      v_streak := v_streak + 1;
      v_d := v_d - 1;
    end loop;
    if v_streak >= c.days then
      insert into public.challenge_progress (user_id, code) values (p_uid, c.code) on conflict do nothing;
      v_status := 'ready';
    end if;
  end if;

  return jsonb_build_object(
    'code', c.code, 'title', c.title, 'description', c.description, 'days', c.days,
    'reward', c.reward, 'requires', c.requires,
    'requiresTitle', (select title from public.challenges where code = c.requires),
    'status', v_status, 'streak', v_streak, 'todayDone', v_today_done,
    'daysLeft', greatest(c.days - v_streak, 0), 'tasks', v_tasks,
    'claimedAt', v_prog.claimed_at, 'claimedReward', v_prog.reward);
end;
$function$;
revoke execute on function public._ch_state(uuid, public.challenges) from public, anon, authenticated;
