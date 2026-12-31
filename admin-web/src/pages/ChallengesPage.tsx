import { useCallback, useEffect, useState } from 'react';
import { errorText, rpc } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Switch } from '@/components/Form';

/**
 * Challenges (migration 20270325000001): players keep a daily streak of tasks for N days, then claim a
 * reward once. Everything here reaches phones at once (store "changed" broadcast) — no app update.
 */
type TaskKind = 'daily_bonus' | 'games' | 'housie_games' | 'party_games' | 'prizes';
type RewardType = 'theme_pick' | 'premium_days' | 'coins' | 'aurex';
interface Task {
  kind: TaskKind;
  target: number;
}
interface Reward {
  type: RewardType;
  days?: number;
  amount?: number;
}
interface Challenge {
  code: string;
  title: string;
  description: string;
  days: number;
  tasks: Task[];
  reward: Reward;
  requires: string | null;
  active: boolean;
  sort: number;
  completed?: number;
  claimed?: number;
}
interface Data {
  on: boolean;
  list: Challenge[];
  recent: { code: string; name: string; at: string; claimed: boolean; reward: Reward | null }[];
}

const TASKS: Record<TaskKind, string> = {
  daily_bonus: 'Collect the daily bonus (0 = all of the day)',
  games: 'Play games (Housie + party)',
  housie_games: 'Play Housie games',
  party_games: 'Play party games',
  prizes: 'Win Housie prizes',
};
const REWARDS: Record<RewardType, string> = {
  theme_pick: 'Pick any Premium theme pack for N days',
  premium_days: 'Premium membership for N days',
  coins: 'Coins',
  aurex: 'Aurex',
};

const rewardLine = (r: Reward) =>
  r.type === 'theme_pick' ? `Any Premium theme · ${r.days} days` : r.type === 'premium_days' ? `Premium · ${r.days} days` : r.type === 'coins' ? `${r.amount} coins` : `${r.amount} Aurex`;
const taskLine = (t: Task) => (t.kind === 'daily_bonus' && !t.target ? 'All of the daily bonus' : `${TASKS[t.kind].split(' (')[0]} × ${t.target}`);

export function ChallengesPage() {
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [edit, setEdit] = useState<Challenge | null>(null);
  const load = useCallback(async () => {
    try {
      setData(await rpc<Data>('admin_get_challenges'));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="panel muted">{error}</div>;
  if (!data) return <p className="muted">Loading…</p>;

  const setOn = async (on: boolean) => {
    setData({ ...data, on });
    try {
      await rpc('admin_set_challenges_on', { p_on: on });
      toast(on ? 'Challenges are on' : 'Challenges are off');
    } catch (e) {
      setData({ ...data, on: !on });
      toast(errorText(e), true);
    }
  };
  const save = async (c: Challenge) => {
    try {
      await rpc('admin_set_challenge', { p: c });
      setEdit(null);
      toast('Challenge saved — phones update in a few seconds');
      load();
    } catch (e) {
      toast(errorText(e), true);
    }
  };
  const remove = async (c: Challenge) => {
    if (!confirm(`Delete "${c.title}"? Players' progress on it is deleted too.`)) return;
    try {
      await rpc('admin_delete_challenge', { p_code: c.code });
      toast('Deleted');
      load();
    } catch (e) {
      toast(errorText(e), true);
    }
  };
  const fresh = (): Challenge => ({
    code: '',
    title: '',
    description: '',
    days: 7,
    tasks: [{ kind: 'daily_bonus', target: 0 }],
    reward: { type: 'coins', amount: 500 },
    requires: null,
    active: true,
    sort: (data.list[data.list.length - 1]?.sort ?? 0) + 1,
  });

  return (
    <>
      <section className="panel form-card" style={{ marginBottom: 16 }}>
        <div className="row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ maxWidth: 680 }}>
            <h3 style={{ margin: 0 }}>Challenges</h3>
            <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
              Players do every task of a challenge each day, days in a row. A missed day starts the streak again. When the streak reaches its days, the
              player claims the reward once. A challenge that needs another one starts counting on the day that one is claimed. Changes reach phones at once.
            </div>
          </div>
          <div className="row" style={{ gap: 10 }}>
            <span className="muted" style={{ fontSize: 13 }}>{data.on ? 'On' : 'Off'}</span>
            <Switch on={data.on} onChange={setOn} label="Challenges on" />
            <button className="btn" onClick={() => setEdit(fresh())}>
              + Add challenge
            </button>
          </div>
        </div>
      </section>

      <div className="offer-grid" style={{ opacity: data.on ? 1 : 0.5 }}>
        {data.list.map((c) => (
          <div key={c.code} className={`offer-card ${c.active ? 'live' : ''}`}>
            <div className="offer-top">
              <span className={`offer-state ${c.active ? 's-live' : 's-ended'}`}>{c.active ? 'Live' : 'Off'}</span>
              <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>{c.code}</span>
            </div>
            <div className="offer-title">{c.title}</div>
            <div className="muted" style={{ fontSize: 13 }}>{c.description}</div>
            <div style={{ fontSize: 13 }}>
              <b>{c.days} days in a row</b> · every day:
              <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                {c.tasks.map((t, i) => (
                  <li key={i}>{taskLine(t)}</li>
                ))}
              </ul>
            </div>
            <div style={{ fontSize: 13 }}>
              🎁 <b>{rewardLine(c.reward)}</b>
            </div>
            {c.requires ? <div className="muted" style={{ fontSize: 12 }}>🔒 Opens after {data.list.find((x) => x.code === c.requires)?.title ?? c.requires} is claimed</div> : null}
            <div className="muted" style={{ fontSize: 12 }}>
              {c.completed ?? 0} completed · {c.claimed ?? 0} claimed
            </div>
            <div className="row" style={{ gap: 8, marginTop: 8 }}>
              <button className="btn small" onClick={() => setEdit({ ...c, tasks: c.tasks.map((t) => ({ ...t })), reward: { ...c.reward } })}>
                Edit
              </button>
              <button className="btn small ghost" onClick={() => remove(c)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <section className="panel" style={{ marginTop: 18 }}>
        <h3 style={{ marginTop: 0 }}>Latest completions</h3>
        {data.recent.length === 0 ? (
          <div className="muted">Nobody has finished a challenge yet.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Challenge</th>
                <th>Status</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td>{data.list.find((c) => c.code === r.code)?.title ?? r.code}</td>
                  <td>{r.claimed ? `Claimed${r.reward ? ` · ${rewardLine(r.reward)}${(r.reward as { pack?: string }).pack ? ` (${(r.reward as { pack?: string }).pack})` : ''}` : ''}` : 'Ready to claim'}</td>
                  <td>{new Date(r.at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {edit ? <ChallengeDialog c={edit} all={data.list} onClose={() => setEdit(null)} onSave={save} /> : null}
    </>
  );
}

function ChallengeDialog({ c, all, onClose, onSave }: { c: Challenge; all: Challenge[]; onClose: () => void; onSave: (c: Challenge) => void }) {
  const [d, setD] = useState<Challenge>(c);
  const isNew = !all.some((x) => x.code === c.code);
  const setTask = (i: number, t: Partial<Task>) => setD({ ...d, tasks: d.tasks.map((x, j) => (j === i ? { ...x, ...t } : x)) });
  const num = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
  const usesDays = d.reward.type === 'theme_pick' || d.reward.type === 'premium_days';
  return (
    <div className="sd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sd" role="dialog" aria-modal="true" style={{ maxWidth: 620 }}>
        <div className="sd-head">
          <div>
            <div className="sd-kicker">Challenge</div>
            <div className="sd-title">{isNew ? 'Add challenge' : 'Edit challenge'}</div>
          </div>
          <button className="sd-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="sd-form of-form" style={{ padding: 18, overflowY: 'auto', display: 'grid', gap: 14 }}>
          <div className="trow-grid">
            <label className="field">
              Code (capital letters, numbers, _)
              <input value={d.code} disabled={!isNew} onChange={(e) => setD({ ...d, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 24) })} placeholder="WEEK7" />
            </label>
            <label className="field">
              Days in a row
              <input type="number" min={1} max={90} value={d.days} onChange={(e) => setD({ ...d, days: num(e.target.value, 1, 90) })} />
            </label>
          </div>
          <label className="field">
            Title (shown to players)
            <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value.slice(0, 40) })} placeholder="7-day challenge" />
          </label>
          <label className="field">
            What to do (shown to players)
            <input value={d.description} onChange={(e) => setD({ ...d, description: e.target.value.slice(0, 160) })} />
          </label>

          <div className="field">
            Every day the player must:
            {d.tasks.map((t, i) => (
              <div key={i} className="trow-grid" style={{ alignItems: 'end' }}>
                <select value={t.kind} onChange={(e) => setTask(i, { kind: e.target.value as TaskKind })}>
                  {Object.entries(TASKS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <div className="row" style={{ gap: 8 }}>
                  <input type="number" min={0} max={50} value={t.target} onChange={(e) => setTask(i, { target: num(e.target.value, 0, 50) })} style={{ flex: 1 }} />
                  <button type="button" className="btn small ghost" disabled={d.tasks.length < 2} onClick={() => setD({ ...d, tasks: d.tasks.filter((_, j) => j !== i) })}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="btn small" style={{ justifySelf: 'start' }} onClick={() => setD({ ...d, tasks: [...d.tasks, { kind: 'games', target: 1 }] })}>
              + Add task
            </button>
          </div>

          <div className="trow-grid">
            <label className="field">
              Reward
              <select value={d.reward.type} onChange={(e) => setD({ ...d, reward: { type: e.target.value as RewardType, days: d.reward.days ?? 7, amount: d.reward.amount ?? 500 } })}>
                {Object.entries(REWARDS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              {usesDays ? 'Days of the reward' : 'Amount'}
              <input
                type="number"
                min={1}
                max={usesDays ? 365 : 100000}
                value={usesDays ? d.reward.days ?? 7 : d.reward.amount ?? 0}
                onChange={(e) => setD({ ...d, reward: usesDays ? { type: d.reward.type, days: num(e.target.value, 1, 365) } : { type: d.reward.type, amount: num(e.target.value, 1, 100000) } })}
              />
            </label>
          </div>

          <div className="trow-grid">
            <label className="field">
              Opens only after
              <select value={d.requires ?? ''} onChange={(e) => setD({ ...d, requires: e.target.value || null })}>
                <option value="">Open to everyone</option>
                {all
                  .filter((x) => x.code !== d.code)
                  .map((x) => (
                    <option key={x.code} value={x.code}>
                      {x.title} is claimed
                    </option>
                  ))}
              </select>
            </label>
            <label className="field">
              Order on the phone
              <input type="number" min={0} max={999} value={d.sort} onChange={(e) => setD({ ...d, sort: num(e.target.value, 0, 999) })} />
            </label>
          </div>
          <div className="row" style={{ gap: 10 }}>
            <Switch on={d.active} onChange={(v) => setD({ ...d, active: v })} label="Live" />
            <span style={{ fontSize: 14 }}>{d.active ? 'Live — players see it' : 'Off — hidden from players'}</span>
          </div>
          <div className="row" style={{ gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn ghost" onClick={onClose}>
              Cancel
            </button>
            <button className="btn" disabled={!d.code || d.tasks.length === 0} onClick={() => onSave(d)}>
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
