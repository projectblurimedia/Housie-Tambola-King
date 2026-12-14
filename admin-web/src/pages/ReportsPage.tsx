import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorText, rpc, when } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';
import { useToast } from '@/components/Toast';
import { TopbarRefresh } from '@/components/Topbar';

interface Person {
  id: string;
  name: string;
  phone: string | null;
}
interface ReportRow {
  id: number;
  kind: 'room_chat' | 'party_chat' | 'player';
  reason: 'abuse' | 'sexual' | 'spam' | 'cheating' | 'other';
  note: string | null;
  status: 'open' | 'dismissed' | 'actioned';
  action: string | null;
  body: string | null;
  hasTickets: boolean;
  messageId: number | null;
  roomName: string | null;
  roomCode: string | null;
  gameCode: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: Person;
  target: Person & { isBanned: boolean; chatMutedUntil: string | null; reportsTotal: number; reporters24h: number };
}

const REASON: Record<ReportRow['reason'], string> = {
  abuse: 'Abusive or hateful',
  sexual: 'Sexual or nudity',
  spam: 'Spam or ads',
  cheating: 'Cheating',
  other: 'Something else',
};
const KIND: Record<ReportRow['kind'], string> = { room_chat: 'Housie chat', party_chat: 'Party game chat', player: 'Player' };
const ACTION: Record<string, string> = {
  dismiss: 'Dismissed',
  delete: 'Message deleted',
  warn: 'Warned',
  mute24: 'Chat muted 24 h',
  mute7: 'Chat muted 7 days',
  mute_forever: 'Chat muted for good',
  unmute: 'Unmuted',
  ban: 'Banned',
  auto_mute: 'Auto-muted 24 h',
};

/** Reports from players (owner, 2026-12-12): check each one and act — every action is audit-logged. */
export function ReportsPage() {
  const toast = useToast();
  const [status, setStatus] = useState<'open' | 'all'>('open');
  const [busy, setBusy] = useState<number | null>(null);
  const { data, loading, reload } = useAsync(() => rpc<{ openCount: number; reports: ReportRow[] }>('admin_list_reports', { p_status: status, p_limit: 200 }), [status]);

  const act = async (r: ReportRow, action: string) => {
    let message: string | null = null;
    if (action === 'warn') {
      const m = prompt('Warning shown to the player (leave empty for the standard "keep chat friendly" note):', '');
      if (m === null) return;
      message = m;
    }
    if (action === 'ban') {
      const m = prompt(`Ban ${r.target.name}? They are signed out at once and cannot sign in again.\nReason (shown to the player):`, REASON[r.reason]);
      if (m === null) return;
      message = m;
    }
    if (action === 'mute_forever' && !confirm(`Mute ${r.target.name}'s chat for good?`)) return;
    setBusy(r.id);
    try {
      await rpc('admin_resolve_report', { p_id: r.id, p_action: action, p_message: message });
      toast(ACTION[action] ?? 'Done');
      reload();
    } catch (e) {
      toast(errorText(e), true);
    } finally {
      setBusy(null);
    }
  };

  const mutedNow = (r: ReportRow) => !!r.target.chatMutedUntil && new Date(r.target.chatMutedUntil) > new Date();

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div className="row" style={{ gap: 8 }}>
          <button className={`btn small ${status === 'open' ? '' : 'ghost'}`} onClick={() => setStatus('open')}>
            Open{data ? ` · ${data.openCount}` : ''}
          </button>
          <button className={`btn small ${status === 'all' ? '' : 'ghost'}`} onClick={() => setStatus('all')}>
            All
          </button>
        </div>
        <TopbarRefresh onClick={reload} busy={loading} />
      </div>
      <p className="muted" style={{ marginTop: -4, marginBottom: 14, fontSize: 13 }}>
        3 different players reporting the same person within 24 hours mutes their chat for 24 hours automatically until you decide. Closed reports are kept for a year.
      </p>
      <div className="panel">
        {loading && !data ? <p className="muted">Loading…</p> : null}
        {data && data.reports.length === 0 ? <p className="muted">{status === 'open' ? 'No open reports. 🎉' : 'No reports yet.'}</p> : null}
        {data?.reports.map((r) => (
          <div key={r.id} style={{ borderBottom: '1px solid rgba(127,127,127,0.2)', padding: '14px 0' }}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <strong style={{ color: '#f87171' }}>{REASON[r.reason]}</strong>
                <span className="muted"> · {KIND[r.kind]}</span>
                {r.status !== 'open' ? <span className="badge active" style={{ marginLeft: 8 }}>{ACTION[r.action ?? r.status] ?? r.status}</span> : null}
                <div className="muted" style={{ fontSize: 12 }}>
                  {when(r.createdAt)}
                  {r.roomName || r.roomCode ? ` · room ${r.roomName ?? ''} ${r.roomCode ? `(${r.roomCode})` : ''}` : ''}
                  {r.gameCode ? ` · game ${r.gameCode}` : ''}
                </div>
              </div>
            </div>
            <div className="row" style={{ gap: 16, marginTop: 8, flexWrap: 'wrap', fontSize: 14 }}>
              <div>
                <span className="muted">Reported: </span>
                <Link to={`/players/${r.target.id}`}>
                  <strong>{r.target.name}</strong>
                </Link>{' '}
                <span className="muted">{r.target.phone ?? ''}</span>
                {r.target.isBanned ? <span className="badge banned" style={{ marginLeft: 6 }}>Banned</span> : null}
                {mutedNow(r) ? <span className="badge lobby" style={{ marginLeft: 6 }}>Chat muted until {when(r.target.chatMutedUntil)}</span> : null}
                <div className="muted" style={{ fontSize: 12 }}>
                  {r.target.reportsTotal} reports in total · {r.target.reporters24h} players in the last 24 h
                </div>
              </div>
              <div>
                <span className="muted">By: </span>
                <Link to={`/players/${r.reporter.id}`}>{r.reporter.name}</Link>
              </div>
            </div>
            {r.body || r.hasTickets ? (
              <blockquote style={{ margin: '10px 0 0', padding: '8px 12px', borderLeft: '3px solid #f87171', background: 'rgba(248,113,113,0.08)', borderRadius: 8, wordBreak: 'break-word' }}>
                {r.hasTickets ? <em>Shared ticket picture</em> : r.body}
              </blockquote>
            ) : null}
            {r.note ? <div style={{ marginTop: 6, fontSize: 13 }}><span className="muted">Note: </span>{r.note}</div> : null}
            {r.status === 'open' ? (
              <div className="row" style={{ gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                <button className="btn ghost small" disabled={busy === r.id} onClick={() => act(r, 'dismiss')}>Dismiss</button>
                {r.messageId ? <button className="btn small" disabled={busy === r.id} onClick={() => act(r, 'delete')}>Delete message</button> : null}
                <button className="btn small" disabled={busy === r.id} onClick={() => act(r, 'warn')}>Warn</button>
                <button className="btn small" disabled={busy === r.id} onClick={() => act(r, 'mute24')}>Mute 24 h</button>
                <button className="btn small" disabled={busy === r.id} onClick={() => act(r, 'mute7')}>Mute 7 days</button>
                <button className="btn small" disabled={busy === r.id} onClick={() => act(r, 'mute_forever')}>Mute for good</button>
                {mutedNow(r) ? <button className="btn success small" disabled={busy === r.id} onClick={() => act(r, 'unmute')}>Unmute</button> : null}
                {!r.target.isBanned ? <button className="btn danger small" disabled={busy === r.id} onClick={() => act(r, 'ban')}>Ban</button> : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </>
  );
}
