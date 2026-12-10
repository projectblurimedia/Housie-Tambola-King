import { useMemo, useState } from 'react';
import catalog from './premiumCatalog.json';
import { errorText, rpc } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';
import { useToast } from '@/components/Toast';

/* ---------- data ---------- */

interface Look {
  code: string;
  kind: string;
  key: string;
  svg?: string;
  theme?: { hero: string[]; page: string; pageBorder: string; createCard: string[]; joinCard: string[]; ray: string; primary: string };
  ticket?: { frame: string[]; paper: string; cell: string; cellBorder: string; ink: string; blankCell: string; strike: string };
  board?: { frame: string; edge: string; icon: string; tiles: string[] };
  /** Snakes boards: their own die faces; board games: matching pawns (SVG). */
  die?: string[];
  pawns?: string[];
}
export interface StoreItem {
  code: string;
  kind: string;
  key: string | null;
  name: string;
  nameTe: string | null;
  price: number;
  salePrice: number | null;
  badge: 'new' | 'hot' | 'sale' | null;
  active: boolean;
  built: boolean;
  sort: number;
}
export interface StorePlan {
  code: string;
  name: string;
  period: 'once' | 'month' | 'year';
  price: number;
  perks: string;
  active: boolean;
}
export interface StoreData {
  items: StoreItem[];
  plans: StorePlan[];
  ads: AdSettings;
}
export interface AdSettings {
  enabled: boolean;
  testMode: boolean;
  units: { key: string; type: string; unitId: string; where: string; on: boolean }[];
  interstitial: { everyGames: number; minMinutes: number };
  sponsored: { firstAfter: number; repeatEvery: number };
  rewarded: { perDay: number; coins: number[] };
}

const LOOKS = new Map((catalog as { items: Look[] }).items.map((l) => [l.code, l]));
const KINDS: { kind: string; title: string; where: string }[] = [
  { kind: 'theme', title: 'App themes', where: 'Changes the whole app: headers, Create / Join cards, lists' },
  { kind: 'ticket', title: 'Ticket sets', where: 'Housie tickets, each with its own strike' },
  { kind: 'celebration', title: 'Winner celebrations', where: 'Plays over the winner card' },
  { kind: 'snakes', title: 'Snakes & Ladders boards', where: 'Board + its own die and pawns, chosen on Create game' },
  { kind: 'chamma', title: 'Ashta Chamma boards', where: 'Board + matching pawns, chosen on Create game' },
  { kind: 'showBack', title: 'Show card backs', where: 'Cards passed round the Show table' },
  { kind: 'spyCard', title: 'Find the Spy cards', where: 'The secret word card' },
  { kind: 'biz', title: 'Business boards', where: 'Board, middle drawing and its own dice, chosen on Create game' },
  { kind: 'draw', title: 'Draw & Guess paper & brushes', where: 'The canvas and how lines look, chosen on Create game' },
  { kind: 'frame', title: 'Photo frames', where: 'Not drawn in the app yet' },
  { kind: 'badge', title: 'Name badges', where: 'Not drawn in the app yet' },
  { kind: 'bundle', title: 'Packs', where: 'Bundles of looks' },
];

export const useStore = () => useAsync(() => rpc<StoreData>('admin_get_store'));

export function NotReady({ error }: { error: unknown }) {
  return (
    <div className="panel">
      <strong>The store tables are not on the server yet.</strong>
      <p className="muted" style={{ margin: '6px 0 0' }}>
        Apply migration 20270125000001_store_plans_ads, then reload. ({errorText(error)})
      </p>
    </div>
  );
}

/* ---------- previews (drawn like the app) ---------- */

const svgHtml = (svg: string) => ({ __html: svg.replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet" ') });

function Preview({ item }: { item: StoreItem }) {
  const look = LOOKS.get(item.code);
  if (look?.theme) {
    const t = look.theme;
    return (
      <div className="pv pv-theme" style={{ background: t.page }}>
        <div className="pv-hero" style={{ background: `linear-gradient(135deg, ${t.hero.join(', ')})` }}>
          <span style={{ color: t.ray }}>◆</span>
          <b>HOUSIE</b>
        </div>
        <div className="pv-gold" />
        <div className="pv-cards">
          <div style={{ background: `linear-gradient(135deg, ${t.createCard.join(', ')})` }}>Create</div>
          <div style={{ background: `linear-gradient(135deg, ${t.joinCard.join(', ')})` }}>Join</div>
        </div>
        <div className="pv-row" style={{ background: t.pageBorder }} />
        <div className="pv-row short" style={{ background: t.pageBorder }} />
      </div>
    );
  }
  if (look?.ticket) {
    const t = look.ticket;
    const rows = [
      [7, 0, 31, 0, 47],
      [0, 18, 0, 65, 0],
      [9, 0, 52, 0, 88],
    ];
    return (
      <div className="pv pv-center">
        <div className="pv-ticket" style={{ background: `linear-gradient(135deg, ${t.frame.join(', ')})` }}>
          <div className="pv-paper" style={{ background: t.paper }}>
            {rows.map((r, i) => (
              <div key={i} className="pv-trow">
                {r.map((n, j) => (
                  <div
                    key={j}
                    className="pv-cell"
                    style={n ? { background: t.cell, borderColor: t.cellBorder, color: t.ink } : { background: t.blankCell, borderColor: 'transparent' }}
                  >
                    {n || ''}
                    {n === 31 || n === 65 || n === 88 ? <span className="pv-strike" dangerouslySetInnerHTML={svgHtml(t.strike)} /> : null}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (look?.svg && (look.die || look.pawns)) {
    return (
      <div className="pv pv-kitwrap">
        <div className="pv-svg" dangerouslySetInnerHTML={svgHtml(look.svg)} />
        <div className="pv-kit">
          {(look.die ?? []).map((d, i) => (
            <span key={`d${i}`} className="pv-die" dangerouslySetInnerHTML={svgHtml(d)} />
          ))}
          {(look.pawns ?? []).map((d, i) => (
            <span key={`p${i}`} className="pv-pawn" dangerouslySetInnerHTML={svgHtml(d)} />
          ))}
        </div>
      </div>
    );
  }
  if (look?.board) {
    const b = look.board;
    return (
      <div className="pv pv-center">
        <div className="pv-board" style={{ background: b.frame, borderColor: b.edge }}>
          {b.tiles.map((c, i) => (
            <span key={i} style={{ background: c }} />
          ))}
          <em>{b.icon}</em>
        </div>
      </div>
    );
  }
  if (look?.svg) {
    return (
      <div className={`pv pv-center${item.kind === 'celebration' || item.kind === 'biz' ? ' pv-flush' : ''}`}>
        <div className="pv-svg" dangerouslySetInnerHTML={svgHtml(look.svg)} />
      </div>
    );
  }
  return (
    <div className="pv pv-center pv-later">
      <span>{item.code}</span>
      <small>Coming next</small>
    </div>
  );
}

/* ---------- one item card with its editor ---------- */

function ItemCard({ item, onSaved }: { item: StoreItem; onSaved: (i: StoreItem) => void }) {
  const toast = useToast();
  const [draft, setDraft] = useState(item);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(item);
  const save = async () => {
    setBusy(true);
    try {
      await rpc('admin_set_store_item', {
        p_code: draft.code,
        p_name: draft.name,
        p_name_te: draft.nameTe ?? '',
        p_price: Math.round(Number(draft.price) || 0),
        p_sale_price: draft.salePrice == null || String(draft.salePrice) === '' ? null : Math.round(Number(draft.salePrice)),
        p_badge: draft.badge,
        p_active: draft.active,
        p_sort: Math.round(Number(draft.sort) || 0),
      });
      onSaved(draft);
      toast(`${draft.name} saved`);
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  const shown = draft.salePrice ?? draft.price;
  return (
    <div className={`store-card${draft.active ? '' : ' off'}`}>
      <div className="store-art">
        <Preview item={draft} />
        {draft.badge ? <span className={`store-badge ${draft.badge}`}>{draft.badge.toUpperCase()}</span> : null}
        {!draft.active ? <span className="store-hidden">Hidden</span> : null}
      </div>
      <div className="store-meta">
        <span className="premium-code">{draft.code}</span>
        <div className="premium-name">{draft.name}</div>
        <div className="row" style={{ gap: 6 }}>
          {draft.salePrice != null ? <s className="muted">₹{draft.price}</s> : null}
          <span className="price-pill">{shown === 0 ? 'Free' : `₹${shown}`}</span>
          <button className="btn ghost small" style={{ marginLeft: 'auto' }} onClick={() => setOpen((o) => !o)}>
            {open ? 'Close' : 'Edit'}
          </button>
        </div>
      </div>
      {open ? (
        <div className="store-edit">
          <label className="field">
            Name
            <input value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </label>
          <label className="field">
            Name in Telugu
            <input value={draft.nameTe ?? ''} maxLength={80} onChange={(e) => setDraft({ ...draft, nameTe: e.target.value })} />
          </label>
          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            <label className="field" style={{ flex: 1 }}>
              Price ₹
              <input type="number" min={0} value={draft.price} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} />
            </label>
            <label className="field" style={{ flex: 1 }}>
              Sale ₹
              <input
                type="number"
                min={0}
                placeholder="none"
                value={draft.salePrice ?? ''}
                onChange={(e) => setDraft({ ...draft, salePrice: e.target.value === '' ? null : Number(e.target.value) })}
              />
            </label>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            <label className="field" style={{ flex: 1 }}>
              Badge
              <select value={draft.badge ?? ''} onChange={(e) => setDraft({ ...draft, badge: (e.target.value || null) as StoreItem['badge'] })}>
                <option value="">None</option>
                <option value="new">New</option>
                <option value="hot">Hot</option>
                <option value="sale">Sale</option>
              </select>
            </label>
            <label className="field" style={{ flex: 1 }}>
              Order
              <input type="number" value={draft.sort} onChange={(e) => setDraft({ ...draft, sort: Number(e.target.value) })} />
            </label>
          </div>
          <label className="row" style={{ gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
            Show in the app's Store
          </label>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small" disabled={!dirty || busy} onClick={save}>
              {busy ? 'Saving…' : 'Save'}
            </button>
            <button className="btn ghost small" disabled={!dirty || busy} onClick={() => setDraft(item)}>
              Undo
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- the page ---------- */

/** Store: every premium look drawn like the app, with its price — all editable. */
export function PremiumPage() {
  const { data, error, loading, setData } = useStore();
  const toast = useToast();
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    return KINDS.filter((k) => kind === 'all' || k.kind === kind)
      .map((k) => ({ ...k, items: data.items.filter((i) => i.kind === k.kind && (!needle || `${i.code} ${i.name}`.toLowerCase().includes(needle))) }))
      .filter((g) => g.items.length);
  }, [data, kind, q]);

  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error || !data) return <NotReady error={error} />;

  const onSaved = (i: StoreItem) => setData({ ...data, items: data.items.map((x) => (x.code === i.code ? i : x)) });
  const bulk = async (list: StoreItem[], patch: Partial<StoreItem>) => {
    try {
      for (const it of list) {
        const n = { ...it, ...patch };
        await rpc('admin_set_store_item', { p_code: n.code, p_name: n.name, p_name_te: n.nameTe ?? '', p_price: n.price, p_sale_price: n.salePrice, p_badge: n.badge, p_active: n.active, p_sort: n.sort });
      }
      const codes = new Set(list.map((l) => l.code));
      setData({ ...data, items: data.items.map((x) => (codes.has(x.code) ? { ...x, ...patch } : x)) });
      toast(`${list.length} items saved`);
    } catch (err) {
      toast(errorText(err), true);
    }
  };
  const built = data.items.filter((i) => i.built).length;

  return (
    <>
      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
          <div>
            <strong style={{ fontSize: 18 }}>
              {data.items.length} looks · {built} in the app
            </strong>
            <div className="muted" style={{ fontSize: 13 }}>
              Players see them in Profile → Store with these prices ("Coming soon" — nothing is sold yet). Admin accounts can use every look.
            </div>
          </div>
          <input placeholder="Search name or code" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 220 }} />
        </div>
        <div className="chips" style={{ marginTop: 12 }}>
          {[{ kind: 'all', title: 'All' }, ...KINDS].map((k) => (
            <button key={k.kind} className={`chip${kind === k.kind ? ' on' : ''}`} onClick={() => setKind(k.kind)}>
              {k.title}
            </button>
          ))}
        </div>
      </div>

      {groups.map((g) => (
        <div key={g.kind} className="panel" style={{ marginBottom: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12, gap: 8 }}>
            <div>
              <strong>{g.title}</strong> <span className="muted">· {g.items.length}</span>
              <div className="muted" style={{ fontSize: 12 }}>{g.where}</div>
            </div>
            <BulkPrice onApply={(price) => bulk(g.items, { price })} />
          </div>
          <div className="store-grid">
            {g.items.map((it) => (
              <ItemCard key={it.code + it.price + it.name + it.active + it.badge + it.salePrice + it.sort} item={it} onSaved={onSaved} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function BulkPrice({ onApply }: { onApply: (price: number) => void }) {
  const [v, setV] = useState('');
  return (
    <div className="row" style={{ gap: 6 }}>
      <input type="number" min={0} placeholder="₹ for all" value={v} onChange={(e) => setV(e.target.value)} style={{ width: 100 }} />
      <button className="btn ghost small" disabled={v === ''} onClick={() => onApply(Math.round(Number(v)))}>
        Set all
      </button>
    </div>
  );
}
