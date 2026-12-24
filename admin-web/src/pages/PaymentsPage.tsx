import { useCallback, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRotateLeft, faCoins, faCrown, faIndianRupeeSign, faReceipt, faUsers, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';
import { errorText, rpc } from '@/lib/supabase';
import { AurexIcon } from '@/components/AurexIcon';
import { TopbarRefresh } from '@/components/Topbar';

interface PayRow {
  kind: 'money' | 'aurex';
  at: string;
  userId: string;
  name: string | null;
  phone: string | null;
  item: string;
  ref: string | null;
  inr: number;
  aurex: number;
  status: string;
}
interface Totals {
  revenueInr: number;
  refundedInr: number;
  purchases: number;
  buyers: number;
  last30Inr: number;
  aurexSold: number;
  aurexSpent: number;
  premiumMembers: number;
}

const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const when = (s: string) => new Date(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** What a row bought, in plain words. */
function itemLabel(r: PayRow): string {
  if (r.kind === 'money') return `${r.aurex} Aurex pack`;
  if (r.item.startsWith('premium:')) return r.item.endsWith('X06') ? 'Premium · yearly' : 'Premium · monthly';
  if (r.item === 'tickets') return 'Chosen tickets';
  if (r.status === 'spend' && /^PK\d+/.test(r.item)) return `Theme pack ${r.item}`;
  if (r.item === 'ALL') return 'All-in-one pass';
  if (r.item === 'NOADS') return 'Remove-ads pass';
  if (r.item === 'AUTO') return 'Auto strike (24 h)';
  return r.item;
}

const FILTERS: { key: 'all' | 'money' | 'aurex'; label: string }[] = [
  { key: 'all', label: 'Everything' },
  { key: 'money', label: 'Aurex bought (₹)' },
  { key: 'aurex', label: 'Aurex spent' },
];

/** Payments (owner, 2026-12-16): every Aurex purchase through Google Play and every Aurex spend. */
export function PaymentsPage() {
  const [kind, setKind] = useState<'all' | 'money' | 'aurex'>('all');
  const [q, setQ] = useState('');
  const [data, setData] = useState<{ rows: PayRow[]; totals: Totals } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [limit, setLimit] = useState(100);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData((await rpc('admin_list_payments', { p_kind: kind, p_search: q || null, p_limit: limit, p_offset: 0 })) as { rows: PayRow[]; totals: Totals });
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [kind, q, limit]);
  useEffect(() => {
    const id = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(id);
  }, [load, q]);

  const t = data?.totals;
  const stats: [string, string, IconDefinition, string][] = t
    ? [
        ['Revenue (Google Play)', inr(t.revenueInr), faIndianRupeeSign, 'linear-gradient(135deg,#047857,#34d399)'],
        ['Last 30 days', inr(t.last30Inr), faReceipt, 'linear-gradient(135deg,#0e7490,#22d3ee)'],
        ['Purchases · buyers', `${t.purchases} · ${t.buyers}`, faUsers, 'linear-gradient(135deg,#7c3aed,#c084fc)'],
        ['Aurex sold · spent', `${t.aurexSold.toLocaleString('en-IN')} · ${t.aurexSpent.toLocaleString('en-IN')}`, faCoins, 'linear-gradient(135deg,#b45309,#facc15)'],
        ['Premium members', String(t.premiumMembers), faCrown, 'linear-gradient(135deg,#7c3aed,#f5b700)'],
        ['Refunded', inr(t.refundedInr), faArrowRotateLeft, 'linear-gradient(135deg,#b91c1c,#f87171)'],
      ]
    : [];

  return (
    <>
      <TopbarRefresh onClick={load} busy={loading} />
      {t ? (
        <div className="grid pay-stats">
          {stats.map(([label, value, icon, gradient]) => (
            <div key={label} className="panel stat">
              <span className="stat-icon" style={{ background: gradient }}>
                <FontAwesomeIcon icon={icon} />
              </span>
              <div>
                <div className="value">{value}</div>
                <div className="label">{label}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      <div className="spacer" />
      <div className="panel">
        <div className="pay-tools">
          <div className="seg">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" className={kind === f.key ? 'on' : ''} onClick={() => setKind(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
          <input className="pay-search" placeholder="Search name, phone, item or order id" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {error ? <p className="error">{error}</p> : null}
        {!data && loading ? <p className="muted">Loading…</p> : null}
        {data && data.rows.length === 0 ? <p className="muted" style={{ padding: '18px 4px' }}>Nothing here yet.</p> : null}
        {data && data.rows.length ? (
          <div className="table-wrap">
            <table className="pay-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Player</th>
                  <th>What</th>
                  <th className="num">Paid</th>
                  <th className="num">Aurex</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r, i) => (
                  <tr key={`${r.at}-${i}`}>
                    <td className="muted nowrap">{when(r.at)}</td>
                    <td>
                      <Link to={`/players/${r.userId}`} className="pay-player">
                        <b>{r.name ?? '—'}</b>
                        <span className="muted">{r.phone ? `+${r.phone}` : ''}</span>
                      </Link>
                    </td>
                    <td>
                      <div className="pay-item">
                        <span className={`pay-kind ${r.kind}`}>{r.kind === 'money' ? '₹' : 'AX'}</span>
                        <span>
                          {itemLabel(r)}
                          {r.kind === 'money' && r.ref ? <div className="muted tiny">{r.ref}</div> : null}
                        </span>
                      </div>
                    </td>
                    <td className="num">{r.kind === 'money' ? <b>{inr(r.inr)}</b> : <span className="muted">—</span>}</td>
                    <td className="num">
                      <span className={`pay-ax ${r.kind === 'money' ? 'plus' : 'minus'}`}>
                        {r.kind === 'money' ? '+' : '−'}
                        {r.aurex.toLocaleString('en-IN')} <AurexIcon size={16} />
                      </span>
                    </td>
                    <td>
                      <span className={`pay-status ${r.status}`}>{r.status === 'credited' ? 'Paid' : r.status === 'refunded' ? 'Refunded' : r.status === 'spend' || r.status === 'premium' ? 'Spent' : r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {data && data.rows.length >= limit ? (
          <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 100)}>
            Show more
          </button>
        ) : null}
      </div>
    </>
  );
}
