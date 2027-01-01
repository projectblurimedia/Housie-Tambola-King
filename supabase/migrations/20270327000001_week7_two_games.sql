-- 7-day challenge: play 2 games a day, not 1 (owner, 2027-01-01). Only the seed row's game task
-- changes; the admin can still edit tasks on the Challenges page afterwards.
update public.challenges
set tasks = (
      select jsonb_agg(case when t ->> 'kind' = 'games' then jsonb_set(t, '{target}', '2') else t end order by ord)
      from jsonb_array_elements(tasks) with ordinality as x(t, ord)
    ),
    description = 'Every day for 7 days in a row: collect all of the daily bonus and play at least 2 games.'
where code = 'WEEK7'
  and tasks @> '[{"kind":"games","target":1}]';

-- phones reload the challenges at once (same public 'store' broadcast as any Store / challenge change)
do $$ begin perform realtime.send(jsonb_build_object('table', 'challenges'), 'changed', 'store', false); end $$;
