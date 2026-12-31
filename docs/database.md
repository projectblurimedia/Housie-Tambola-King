
## challenges / challenge_progress (20270325000001 / 20270325000002)
- `challenges`: code pk, title, description, days 1–90, tasks jsonb [{kind, target}], reward jsonb {type theme_pick|premium_days|coins|aurex, days|amount}, requires → challenges.code, active, sort, live_from (set when switched on; days count from it). RLS on, no client access.
- `challenge_progress`: (user_id, code) pk, completed_at, claimed_at, reward. `app_settings.challenges_on` master switch. owned_items.source, coin_ledger.reason and aurex_ledger.reason allow 'reward' / 'challenge'.
