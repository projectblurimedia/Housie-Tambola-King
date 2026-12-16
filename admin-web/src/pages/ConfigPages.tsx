/**
 * App settings and the audit log. Settings are written directly through supabase-js; RLS
 * only lets admins write, and a DB trigger audit-logs every change.
 */
import { supabase, errorText, when } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';
import { useToast } from '@/components/Toast';
import { FormCard, NumBox, SetRow } from '@/components/Form';

async function must<T>(p: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw error;
  return data as T;
}

interface Settings {
  min_app_version: string;
  maintenance_message: string | null;
  /** Ended rooms (games, wins, chat) and old chat are deleted after this many days. */
  room_retention_days: number;
}

export function SettingsPage() {
  const toast = useToast();
  const { data, setData } = useAsync(() => must<Settings>(supabase.from('app_settings').select('*').eq('id', 1).single()));
  if (!data) return <p className="muted">Loading…</p>;
  const save = async () => {
    try {
      await must(
        supabase
          .from('app_settings')
          .update({
            min_app_version: data.min_app_version,
            maintenance_message: data.maintenance_message || null,
            room_retention_days: Math.min(365, Math.max(1, Math.round(Number(data.room_retention_days) || 30))),
            updated_at: new Date().toISOString(),
          })
          .eq('id', 1),
      );
      toast('Settings saved');
    } catch (err) {
      toast(errorText(err), true);
    }
  };
  return (
    <>
      <div className="form-grid single">
        <FormCard icon="⚙️" title="App" sub="What every player's app reads on start">
          <SetRow title="Minimum app version" desc="Older apps are asked to update">
            <input className="text-box" value={data.min_app_version} onChange={(e) => setData({ ...data, min_app_version: e.target.value })} />
          </SetRow>
          <SetRow title="Clean-up after" desc={'Ended rooms, their games, wins and chat are deleted this many days after the room ended (every night). Players see "Deletes in N days".'}>
            <NumBox value={data.room_retention_days ?? 30} min={1} max={365} onChange={(n) => setData({ ...data, room_retention_days: n })} suffix="days" />
          </SetRow>
          <div className="set-row stack">
            <div className="sr-text">
              <div className="sr-title">Home-screen notice</div>
              <div className="sr-desc">Shown on the app's Home screen — leave empty for none</div>
            </div>
            <textarea rows={3} value={data.maintenance_message ?? ''} onChange={(e) => setData({ ...data, maintenance_message: e.target.value })} />
          </div>
        </FormCard>
      </div>
      <div className="save-bar">
        <button className="btn" onClick={save}>
          Save settings
        </button>
      </div>
    </>
  );
}

interface AuditRow {
  id: number;
  actor_id: string | null;
  action: string;
  target: string | null;
  details: unknown;
  created_at: string;
}

export function AuditPage() {
  const { data } = useAsync(() => must<AuditRow[]>(supabase.from('audit_log').select('*').order('id', { ascending: false }).limit(200)));
  return (
    <>
      <p className="muted">Append-only record of admin actions and config changes (latest 200).</p>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Action</th>
              <th>Target</th>
              <th>Actor</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((a) => (
              <tr key={a.id}>
                <td className="small">{when(a.created_at)}</td>
                <td>
                  <b>{a.action}</b>
                </td>
                <td className="small">{a.target}</td>
                <td className="small muted">{a.actor_id?.slice(0, 8)}</td>
                <td>
                  <pre>{JSON.stringify(a.details)}</pre>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
