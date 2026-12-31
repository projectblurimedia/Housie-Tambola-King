-- Challenges: keep a daily streak of tasks for N days, then claim a reward once.
-- Everything (tasks, rewards, days, order, on / off) is set from the admin site and
-- reaches phones without an app update (store "changed" broadcast).
--
-- Task kinds (tasks jsonb = [{kind, target}], all counted per day, Asia/Kolkata):
--   daily_bonus   rewarded ads claimed that day (target 0 = all of the day's ads = ad_settings rewarded.perDay)
--   games         Housie games played to the end (had tickets) + party games finished
--   housie_games  Housie games only
--   party_games   party games only
--   prizes        Housie prizes won
-- Reward (reward jsonb):
--   {type:'theme_pick', days}   choose any Premium pack, usable for that many days
--   {type:'premium_days', days} Premium membership for that many days
--   {type:'coins', amount} · {type:'aurex', amount}
-- requires = another challenge's code that must be claimed first (its claim day starts this one's streak).

alter table public.app_settings add column if not exists challenges_on boolean not null default true;

create table if not exists public.challenges (
  code text primary key check (code ~ '^[A-Z0-9_]{2,24}$'),
  title text not null,
  description text not null default '',
  days int not null check (days between 1 and 90),
  tasks jsonb not null default '[]'::jsonb,
  reward jsonb not null,
  requires text references public.challenges(code) on delete set null,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.challenge_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  code text not null references public.challenges(code) on delete cascade,
  completed_at timestamptz not null default now(),
  claimed_at timestamptz,
  reward jsonb,
  primary key (user_id, code)
);
create index if not exists challenge_progress_code_idx on public.challenge_progress (code);

alter table public.challenges enable row level security;
alter table public.challenge_progress enable row level security;
revoke all on public.challenges, public.challenge_progress from anon, authenticated;

-- rewards may come from a challenge
alter table public.owned_items drop constraint if exists owned_items_source_check;
alter table public.owned_items add constraint owned_items_source_check check (source = any (array['aurex', 'admin', 'offer', 'reward']));
alter table public.coin_ledger drop constraint if exists coin_ledger_reason_check;
alter table public.coin_ledger add constraint coin_ledger_reason_check check (reason = any (array['welcome', 'ticket', 'refund', 'prize', 'admin', 'ad', 'challenge']));
alter table public.aurex_ledger drop constraint if exists aurex_ledger_reason_check;
alter table public.aurex_ledger add constraint aurex_ledger_reason_check check (reason = any (array['purchase', 'spend', 'refund', 'admin', 'premium', 'challenge']));

-- seed: the owner's two challenges
insert into public.challenges (code, title, description, days, tasks, reward, requires, sort) values
  ('WEEK7', '7-day challenge', 'Every day for 7 days in a row: collect all of the daily bonus and play at least one game.', 7,
   '[{"kind":"daily_bonus","target":0},{"kind":"games","target":1}]', '{"type":"theme_pick","days":7}', null, 1),
  ('MONTH30', '30-day challenge', 'Every day for 30 days in a row: collect all of the daily bonus and play 5 games.', 30,
   '[{"kind":"daily_bonus","target":0},{"kind":"games","target":5}]', '{"type":"premium_days","days":30}', 'WEEK7', 2)
on conflict (code) do nothing;

create or replace function public._ch_target(p_task jsonb)
returns int language sql stable security definer set search_path = '' as $$
  select case
    when p_task ->> 'kind' = 'daily_bonus' and coalesce((p_task ->> 'target')::int, 0) <= 0
      then coalesce(((select settings from public.ad_settings where id = 1) #>> '{rewarded,perDay}')::int, 5)
    else greatest(coalesce((p_task ->> 'target')::int, 1), 1)
  end;
$$;

create or replace function public._ch_count(p_uid uuid, p_kind text, p_day date)
returns int language plpgsql stable security definer set search_path = '' as $$
declare
  v_h int := 0;
  v_p int := 0;
begin
  if p_kind = 'daily_bonus' then
    return (select count(*) from public.ad_rewards where user_id = p_uid and day = p_day);
  elsif p_kind = 'prizes' then
    return (select count(*) from public.prize_winners
      where user_id = p_uid and (created_at at time zone 'Asia/Kolkata')::date = p_day);
  end if;
  if p_kind in ('games', 'housie_games') then
    select count(distinct t.game_id) into v_h from public.tickets t join public.games g on g.id = t.game_id
      where t.user_id = p_uid and g.status = 'finished' and g.finished_at is not null
        and (g.finished_at at time zone 'Asia/Kolkata')::date = p_day;
  end if;
  if p_kind in ('games', 'party_games') then
    select count(*) into v_p from public.party_history
      where user_id = p_uid and (finished_at at time zone 'Asia/Kolkata')::date = p_day;
  end if;
  return v_h + v_p;
end;
$$;

-- is every task of the challenge done on that day?
create or replace function public._ch_day_done(p_uid uuid, p_tasks jsonb, p_day date)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  t jsonb;
begin
  if jsonb_array_length(p_tasks) = 0 then
    return false;
  end if;
  for t in select * from jsonb_array_elements(p_tasks) loop
    if public._ch_count(p_uid, t ->> 'kind', p_day) < public._ch_target(t) then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

-- one player's view of one challenge (records the completion the moment the streak is long enough)
create or replace function public._ch_state(p_uid uuid, c public.challenges)
returns jsonb language plpgsql security definer set search_path = '' as $$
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
    v_start := (v_req at time zone 'Asia/Kolkata')::date;  -- null when it needs nothing first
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
$$;

create or replace function public.get_my_challenges()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  c public.challenges;
  v_list jsonb := '[]'::jsonb;
begin
  if not coalesce((select challenges_on from public.app_settings where id = 1), true) then
    return jsonb_build_object('on', false, 'list', '[]'::jsonb);
  end if;
  for c in select * from public.challenges where active order by sort, created_at loop
    v_list := v_list || jsonb_build_array(public._ch_state(v_uid, c));
  end loop;
  return jsonb_build_object('on', true, 'list', v_list);
end;
$$;

create or replace function public.claim_challenge(p_code text, p_pack text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_player();
  c public.challenges;
  v_state jsonb;
  v_type text;
  v_days int;
  v_amt int;
  v_given jsonb;
begin
  if not coalesce((select challenges_on from public.app_settings where id = 1), true) then
    raise exception 'CHALLENGES_OFF' using errcode = 'P0001';
  end if;
  perform 1 from public.profiles where id = v_uid for update;
  select * into c from public.challenges where code = p_code and active;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  v_state := public._ch_state(v_uid, c);
  if v_state ->> 'status' = 'claimed' then
    raise exception 'ALREADY_CLAIMED' using errcode = 'P0001';
  elsif v_state ->> 'status' <> 'ready' then
    raise exception 'CHALLENGE_NOT_DONE' using errcode = 'P0001';
  end if;

  v_type := c.reward ->> 'type';
  v_days := greatest(coalesce((c.reward ->> 'days')::int, 7), 1);
  v_amt := greatest(coalesce((c.reward ->> 'amount')::int, 0), 0);
  if v_type = 'theme_pick' then
    if p_pack is null or p_pack in ('PK20', 'PK21') or not exists (
      select 1 from public.store_items where code = p_pack and kind = 'bundle' and active and built) then
      raise exception 'INVALID_PACK' using errcode = 'P0001';
    end if;
    insert into public.owned_items (user_id, code, source, expires_at)
      values (v_uid, p_pack, 'reward', now() + make_interval(days => v_days))
    on conflict (user_id, code) do update set expires_at = case
      when public.owned_items.expires_at is null then null  -- already owned for good
      else greatest(public.owned_items.expires_at, now()) + make_interval(days => v_days) end;
    v_given := jsonb_build_object('type', v_type, 'days', v_days, 'pack', p_pack);
  elsif v_type = 'premium_days' then
    update public.profiles set premium_until = greatest(coalesce(premium_until, now()), now()) + make_interval(days => v_days),
      updated_at = now() where id = v_uid;
    v_given := jsonb_build_object('type', v_type, 'days', v_days);
  elsif v_type = 'coins' then
    update public.profiles set coins = coins + v_amt, updated_at = now() where id = v_uid;
    insert into public.coin_ledger (user_id, delta, reason, note) values (v_uid, v_amt, 'challenge', 'challenge:' || c.code);
    v_given := jsonb_build_object('type', v_type, 'amount', v_amt);
  elsif v_type = 'aurex' then
    update public.profiles set aurex = aurex + v_amt, updated_at = now() where id = v_uid;
    insert into public.aurex_ledger (user_id, delta, reason, ref) values (v_uid, v_amt, 'challenge', 'challenge:' || c.code);
    v_given := jsonb_build_object('type', v_type, 'amount', v_amt);
  else
    raise exception 'INVALID_REWARD' using errcode = 'P0001';
  end if;

  update public.challenge_progress set claimed_at = now(), reward = v_given where user_id = v_uid and code = c.code;
  return jsonb_build_object('ok', true, 'reward', v_given);
end;
$$;

-- ---------- admin ----------
create or replace function public.admin_get_challenges()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_admin();
  return jsonb_build_object(
    'on', coalesce((select challenges_on from public.app_settings where id = 1), true),
    'list', coalesce((select jsonb_agg(jsonb_build_object(
      'code', c.code, 'title', c.title, 'description', c.description, 'days', c.days, 'tasks', c.tasks,
      'reward', c.reward, 'requires', c.requires, 'active', c.active, 'sort', c.sort,
      'completed', (select count(*) from public.challenge_progress p where p.code = c.code),
      'claimed', (select count(*) from public.challenge_progress p where p.code = c.code and p.claimed_at is not null)
    ) order by c.sort, c.created_at) from public.challenges c), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(x order by x ->> 'at' desc) from (
      select jsonb_build_object('code', p.code, 'name', pr.display_name, 'at', coalesce(p.claimed_at, p.completed_at),
        'claimed', p.claimed_at is not null, 'reward', p.reward) x
      from public.challenge_progress p join public.profiles pr on pr.id = p.user_id
      order by coalesce(p.claimed_at, p.completed_at) desc limit 50) s), '[]'::jsonb));
end;
$$;

create or replace function public.admin_set_challenges_on(p_on boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_admin();
  update public.app_settings set challenges_on = coalesce(p_on, true), updated_at = now() where id = 1;
  insert into public.audit_log (actor_id, action, target, details) values (auth.uid(), 'challenges_on', 'app_settings', jsonb_build_object('on', p_on));
  perform realtime.send(jsonb_build_object('table', 'challenges'), 'changed', 'store', false);
  return jsonb_build_object('on', coalesce(p_on, true));
end;
$$;

create or replace function public.admin_set_challenge(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_code text := upper(trim(p ->> 'code'));
  v_kinds text[] := array['daily_bonus', 'games', 'housie_games', 'party_games', 'prizes'];
  v_types text[] := array['theme_pick', 'premium_days', 'coins', 'aurex'];
  t jsonb;
begin
  perform public._require_admin();
  if v_code is null or v_code !~ '^[A-Z0-9_]{2,24}$' then
    raise exception 'INVALID_CODE' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p -> 'tasks') <> 'array' or jsonb_array_length(p -> 'tasks') = 0 then
    raise exception 'INVALID_TASKS' using errcode = 'P0001';
  end if;
  for t in select * from jsonb_array_elements(p -> 'tasks') loop
    if not (t ->> 'kind' = any (v_kinds)) then
      raise exception 'INVALID_TASKS' using errcode = 'P0001';
    end if;
  end loop;
  if not (p #>> '{reward,type}' = any (v_types)) then
    raise exception 'INVALID_REWARD' using errcode = 'P0001';
  end if;
  if nullif(p ->> 'requires', '') = v_code then
    raise exception 'INVALID_REQUIRES' using errcode = 'P0001';
  end if;
  insert into public.challenges (code, title, description, days, tasks, reward, requires, active, sort)
  values (v_code, coalesce(nullif(trim(p ->> 'title'), ''), v_code), coalesce(p ->> 'description', ''),
    least(greatest(coalesce((p ->> 'days')::int, 7), 1), 90), p -> 'tasks', p -> 'reward',
    nullif(p ->> 'requires', ''), coalesce((p ->> 'active')::boolean, true), coalesce((p ->> 'sort')::int, 0))
  on conflict (code) do update set title = excluded.title, description = excluded.description, days = excluded.days,
    tasks = excluded.tasks, reward = excluded.reward, requires = excluded.requires, active = excluded.active,
    sort = excluded.sort, updated_at = now();
  insert into public.audit_log (actor_id, action, target, details) values (auth.uid(), 'challenge_set', v_code, p);
  perform realtime.send(jsonb_build_object('table', 'challenges'), 'changed', 'store', false);
  return jsonb_build_object('ok', true, 'code', v_code);
end;
$$;

create or replace function public.admin_delete_challenge(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_admin();
  delete from public.challenges where code = p_code;
  insert into public.audit_log (actor_id, action, target, details) values (auth.uid(), 'challenge_delete', p_code, '{}'::jsonb);
  perform realtime.send(jsonb_build_object('table', 'challenges'), 'changed', 'store', false);
  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public._ch_target(jsonb), public._ch_count(uuid, text, date), public._ch_day_done(uuid, jsonb, date),
  public._ch_state(uuid, public.challenges) from public, anon, authenticated;
revoke execute on function public.get_my_challenges(), public.claim_challenge(text, text), public.admin_get_challenges(),
  public.admin_set_challenges_on(boolean), public.admin_set_challenge(jsonb), public.admin_delete_challenge(text) from public, anon;
grant execute on function public.get_my_challenges(), public.claim_challenge(text, text), public.admin_get_challenges(),
  public.admin_set_challenges_on(boolean), public.admin_set_challenge(jsonb), public.admin_delete_challenge(text) to authenticated;
