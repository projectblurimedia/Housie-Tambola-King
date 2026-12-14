import { useCallback, useEffect, useMemo, useState } from 'react';
import catalog from './premiumCatalog.json';
import { errorText, rpc } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';
import { useToast } from '@/components/Toast';
import { AurexIcon } from '@/components/AurexIcon';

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
  /** Aurex price per duration (1d, 1w, 1m, 3m, 6m, 1y, perm); a missing one = permanent price × the duration's factor. */
  prices?: Record<string, number> | null;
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
export interface StoreDuration {
  code: string;
  days: number | null;
  factor: number;
  active: boolean;
}
export interface StoreOffer {
  id: string;
  code: string;
  duration: string;
  price: number;
  title: string | null;
  titleTe: string | null;
  startsAt: string;
  endsAt: string;
  popup: boolean;
  active: boolean;
}
export interface StoreData {
  items: StoreItem[];
  plans: StorePlan[];
  durations: StoreDuration[];
  offers: StoreOffer[];
  ads: AdSettings;
}
export const DUR_LABEL: Record<string, string> = { '1d': '1 day', '1w': '1 week', '1m': '1 month', '3m': '3 months', '6m': '6 months', '1y': '1 year', perm: 'For good' };
/** What a player pays for this item and time (the server's _item_price, same rule). */
export function durPrice(it: StoreItem, d: StoreDuration): number | null {
  if (it.kind === 'pass' && d.code === 'perm') return null; // passes are always timed
  const set = it.prices?.[d.code];
  if (typeof set === 'number') return set;
  if (it.kind === 'pass') return null;
  const base = it.salePrice ?? it.price;
  return d.code === 'perm' ? base : Math.max(1, Math.round(base * d.factor));
}
export interface AdSettings {
  enabled: boolean;
  testMode: boolean;
  units: { key: string; type: string; unitId: string; where: string; on: boolean }[];
  interstitial: { everyGames: number; minMinutes: number; onCreateJoin?: boolean };
  sponsored: { firstAfter: number; repeatEvery: number };
  rewarded: { perDay: number; coins: number[]; resetAurex?: number; maxResets?: number };
}

const LOOKS = new Map((catalog as { items: Look[] }).items.map((l) => [l.code, l]));
const KINDS: { kind: string; title: string; where: string }[] = [
  { kind: 'pass', title: 'Passes', where: 'All-in-one (every look while it lasts) and Remove ads — always timed, never for good' },
  { kind: 'theme', title: 'App themes', where: 'Changes the whole app: headers, Create / Join cards, lists' },
  { kind: 'ticket', title: 'Ticket sets', where: 'Housie tickets, each with its own strike' },
  { kind: 'celebration', title: 'Winner celebrations', where: 'Plays over the winner card' },
  { kind: 'snakes', title: 'Snakes & Ladders boards', where: 'Board + its own die and pawns, chosen on Create game' },
  { kind: 'chamma', title: 'Ashta Chamma boards', where: 'Board + matching pawns, chosen on Create game' },
  { kind: 'showBack', title: 'Show card backs', where: 'Cards passed round the Show table' },
  { kind: 'spyCard', title: 'Find the Spy cards', where: 'The secret word card' },
  { kind: 'biz', title: 'Business boards', where: 'Board, middle drawing and its own dice, chosen on Create game' },
  { kind: 'draw', title: 'Draw & Guess paper & brushes', where: 'The canvas and how lines look, chosen on Create game' },
  { kind: 'frame', title: 'Profile rings', where: 'Around the player\'s photo everywhere (rooms, chat, players, winner cards); Profile → Profile ring' },
  { kind: 'badge', title: 'Name badges', where: 'Beside the player\'s name: players list, chat, Profile' },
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
  if (item.kind === 'pass')
    return (
      <div className={`pv pv-center pv-pass ${item.key ?? ''}`}>
        <span className="pv-pass-ico">{item.key === 'noads' ? '🚫' : '🔑'}</span>
        <b>{item.key === 'noads' ? 'NO ADS' : 'ALL LOOKS'}</b>
        <small>timed pass</small>
      </div>
    );
  return (
    <div className="pv pv-center pv-later">
      <span>{item.code}</span>
      <small>Coming next</small>
    </div>
  );
}

/* ---------- one item card ---------- */

const priceOf = (i: StoreItem) => i.salePrice ?? i.price;
// Aurex (AX) prices: the number + the Aurex coin (owner's pick R4), never rupees in the Store.
const priceText = (n: number) => (n === 0 ? 'Free' : <span className="ax-price">{n} <AurexIcon size={16} /></span>);

function ItemCard({ item, onEdit }: { item: StoreItem; onEdit: () => void }) {
  const shown = priceOf(item);
  return (
    <button type="button" className={`store-card${item.active ? '' : ' off'}`} onClick={onEdit} title="Edit">
      <div className="store-art">
        <Preview item={item} />
        {item.badge ? <span className={`store-badge ${item.badge}`}>{item.badge.toUpperCase()}</span> : null}
        {!item.active ? <span className="store-hidden">Hidden</span> : null}
        <span className="store-editfab" aria-hidden>
          ✎
        </span>
      </div>
      <div className="store-meta">
        <div className="store-name">{item.name}</div>
        {item.nameTe ? <div className="store-te">{item.nameTe}</div> : null}
        <div className="store-foot">
          <span className="store-code">{item.code}</span>
          <span className="store-price">
            {item.salePrice != null ? <s>{item.price}</s> : null}
            <span className="price-pill">{priceText(shown)}</span>
          </span>
        </div>
      </div>
    </button>
  );
}

/* ---------- the editor (dialog on wide screens, bottom sheet on phones) ---------- */

const BADGES: { v: StoreItem['badge']; label: string }[] = [
  { v: null, label: 'None' },
  { v: 'new', label: 'New' },
  { v: 'hot', label: 'Hot' },
  { v: 'sale', label: 'Sale' },
];

function EditDialog({ item, durations, onClose, onSaved }: { item: StoreItem; durations: StoreDuration[]; onClose: () => void; onSaved: (i: StoreItem) => void }) {
  const toast = useToast();
  const [draft, setDraft] = useState(item);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(item);
  const kindTitle = KINDS.find((k) => k.kind === item.kind)?.title ?? item.kind;
  const saleBad = draft.salePrice != null && draft.salePrice >= draft.price;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const save = async () => {
    setBusy(true);
    try {
      await rpc('admin_set_store_item', {
        p_code: draft.code,
        p_name: draft.name.trim() || item.name,
        p_name_te: draft.nameTe ?? '',
        p_price: Math.max(0, Math.round(Number(draft.price) || 0)),
        p_sale_price: draft.salePrice == null ? null : Math.max(0, Math.round(Number(draft.salePrice))),
        p_badge: draft.badge,
        p_active: draft.active,
        p_sort: Math.round(Number(draft.sort) || 0),
      });
      if (JSON.stringify(draft.prices ?? {}) !== JSON.stringify(item.prices ?? {})) await rpc('admin_set_item_prices', { p_code: draft.code, p_prices: draft.prices ?? {} });
      onSaved({ ...draft, name: draft.name.trim() || item.name });
      toast(`${draft.name} saved`);
      onClose();
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };

  const num = (v: string) => (v === '' ? 0 : Math.max(0, Number(v)));
  return (
    <div className="sd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sd" role="dialog" aria-modal="true" aria-label={`Edit ${item.name}`}>
        <div className="sd-grab" />
        <div className="sd-head">
          <div>
            <div className="sd-kicker">
              {kindTitle} · {item.code}
              {item.built ? <span className="sd-tag ok">In the app</span> : <span className="sd-tag">Not built yet</span>}
            </div>
            <div className="sd-title">{draft.name || item.name}</div>
          </div>
          <button className="sd-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="sd-body">
          <div className="sd-preview">
            <div className="sd-art">
              <Preview item={draft} />
              {draft.badge ? <span className={`store-badge ${draft.badge}`}>{draft.badge.toUpperCase()}</span> : null}
            </div>
            <div className="sd-pricecard">
              <span className="muted">Players see</span>
              <span className="store-price big">
                {draft.salePrice != null ? <s>{draft.price}</s> : null}
                <span className="price-pill">{priceText(priceOf(draft))}</span>
              </span>
            </div>
          </div>

          <div className="sd-form">
            <section>
              <h4>Name</h4>
              <label className="field">
                English
                <input value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </label>
              <label className="field">
                Telugu
                <input value={draft.nameTe ?? ''} maxLength={80} placeholder="తెలుగు పేరు" onChange={(e) => setDraft({ ...draft, nameTe: e.target.value })} />
              </label>
            </section>

            <section>
              <h4>Price</h4>
              <div className="sd-two">
                <label className="field">
                  Price
                  <span className="sd-money">
                    <i><AurexIcon size={18} /></i>
                    <input type="number" inputMode="numeric" min={0} value={draft.price} onChange={(e) => setDraft({ ...draft, price: num(e.target.value) })} />
                  </span>
                </label>
                <label className="field">
                  Sale price
                  <span className="sd-money">
                    <i><AurexIcon size={18} /></i>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="No sale"
                      value={draft.salePrice ?? ''}
                      onChange={(e) => setDraft({ ...draft, salePrice: e.target.value === '' ? null : num(e.target.value) })}
                    />
                  </span>
                </label>
              </div>
              <div className="sd-quick">
                {[0, 29, 49, 79, 99, 149].map((p) => (
                  <button key={p} type="button" className={`chip${draft.price === p ? ' on' : ''}`} onClick={() => setDraft({ ...draft, price: p })}>
                    {priceText(p)}
                  </button>
                ))}
                {draft.salePrice != null ? (
                  <button type="button" className="chip" onClick={() => setDraft({ ...draft, salePrice: null })}>
                    Remove sale
                  </button>
                ) : null}
              </div>
              {saleBad ? <div className="sd-warn">The sale price should be lower than the price.</div> : null}
            </section>

            <section>
              <h4>Price for each time</h4>
              <div className="dur-grid">
                {durations
                  .filter((d) => !(item.kind === 'pass' && d.code === 'perm'))
                  .map((d) => {
                    const own = draft.prices?.[d.code];
                    const auto = durPrice({ ...draft, prices: null }, d);
                    return (
                      <label key={d.code} className={`dur-cell${d.active ? '' : ' off'}`}>
                        <span>
                          {DUR_LABEL[d.code] ?? d.code}
                          {!d.active ? <em> · off</em> : null}
                        </span>
                        <span className="sd-money">
                          <i><AurexIcon size={16} /></i>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            placeholder={auto == null ? 'set' : String(auto)}
                            value={own ?? ''}
                            onChange={(e) => {
                              const next = { ...(draft.prices ?? {}) };
                              if (e.target.value === '') delete next[d.code];
                              else next[d.code] = Math.max(0, Math.round(Number(e.target.value)));
                              setDraft({ ...draft, prices: next });
                            }}
                          />
                        </span>
                      </label>
                    );
                  })}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Empty = worked out from the price above (Plans → Times sets the share for each time). Times that are off are not sold.
              </div>
            </section>

            <section>
              <h4>Badge</h4>
              <div className="sd-seg">
                {BADGES.map((b) => (
                  <button key={b.label} type="button" className={`${draft.badge === b.v ? 'on' : ''} ${b.v ?? ''}`} onClick={() => setDraft({ ...draft, badge: b.v })}>
                    {b.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="sd-two">
              <label className="field">
                Order in the list
                <span className="sd-step">
                  <button type="button" onClick={() => setDraft({ ...draft, sort: draft.sort - 1 })}>
                    −
                  </button>
                  <input type="number" value={draft.sort} onChange={(e) => setDraft({ ...draft, sort: Number(e.target.value) || 0 })} />
                  <button type="button" onClick={() => setDraft({ ...draft, sort: draft.sort + 1 })}>
                    +
                  </button>
                </span>
              </label>
              <div className="field">
                Show in the app's Store
                <button type="button" className={`sd-switch${draft.active ? ' on' : ''}`} onClick={() => setDraft({ ...draft, active: !draft.active })} aria-pressed={draft.active}>
                  <span />
                  {draft.active ? 'Shown' : 'Hidden'}
                </button>
              </div>
            </section>
          </div>
        </div>

        <div className="sd-foot">
          <button className="btn ghost" disabled={!dirty || busy} onClick={() => setDraft(item)}>
            Undo
          </button>
          <span style={{ flex: 1 }} />
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={!dirty || busy || saleBad} onClick={save}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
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
  const [editing, setEditing] = useState<string | null>(null);
  const groups = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    return KINDS.filter((k) => kind === 'all' || k.kind === kind)
      .map((k) => ({ ...k, items: data.items.filter((i) => i.kind === k.kind && (!needle || `${i.code} ${i.name} ${i.nameTe ?? ''}`.toLowerCase().includes(needle))) }))
      .filter((g) => g.items.length);
  }, [data, kind, q]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of data?.items ?? []) m.set(i.kind, (m.get(i.kind) ?? 0) + 1);
    return m;
  }, [data]);
  const closeEdit = useCallback(() => setEditing(null), []);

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
  const hidden = data.items.filter((i) => !i.active).length;
  const onSale = data.items.filter((i) => i.salePrice != null).length;
  const editItem = editing ? data.items.find((i) => i.code === editing) : undefined;

  return (
    <>
      <div className="store-hero">
        <div className="store-hero-text">
          <div className="store-hero-kicker">💎 Premium looks</div>
          <h2>Store</h2>
          <p>Players see these in Profile → Store with these prices ("Coming soon" — nothing is sold yet). Admin accounts can use every look. Tap a card to edit it.</p>
        </div>
        <div className="store-stats">
          <div>
            <b>{data.items.length}</b>
            <span>Looks</span>
          </div>
          <div>
            <b>{built}</b>
            <span>In the app</span>
          </div>
          <div>
            <b>{onSale}</b>
            <span>On sale</span>
          </div>
          <div>
            <b>{hidden}</b>
            <span>Hidden</span>
          </div>
        </div>
      </div>

      <div className="store-bar panel">
        <label className="store-search">
          <span aria-hidden>🔍</span>
          <input placeholder="Search name or code" value={q} onChange={(e) => setQ(e.target.value)} />
          {q ? (
            <button type="button" onClick={() => setQ('')} aria-label="Clear">
              ✕
            </button>
          ) : null}
        </label>
        <div className="store-chips">
          {[{ kind: 'all', title: 'All' }, ...KINDS.filter((k) => counts.get(k.kind))].map((k) => (
            <button key={k.kind} className={`chip${kind === k.kind ? ' on' : ''}`} onClick={() => setKind(k.kind)}>
              {k.title}
              <em>{k.kind === 'all' ? data.items.length : counts.get(k.kind)}</em>
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="panel muted" style={{ textAlign: 'center' }}>
          Nothing matches “{q}”.
        </div>
      ) : null}

      {groups.map((g) => (
        <div key={g.kind} className="panel store-group">
          <div className="store-group-head">
            <div>
              <strong>{g.title}</strong> <span className="store-count">{g.items.length}</span>
              <div className="muted" style={{ fontSize: 12 }}>
                {g.where}
              </div>
            </div>
            <BulkPrice onApply={(price) => bulk(g.items, { price })} />
          </div>
          <div className="store-grid">
            {g.items.map((it) => (
              <ItemCard key={it.code} item={it} onEdit={() => setEditing(it.code)} />
            ))}
          </div>
        </div>
      ))}

      {editItem ? <EditDialog key={editItem.code} item={editItem} durations={data.durations ?? []} onClose={closeEdit} onSaved={onSaved} /> : null}
    </>
  );
}

function BulkPrice({ onApply }: { onApply: (price: number) => void }) {
  const [v, setV] = useState('');
  return (
    <div className="store-bulk">
      <span className="sd-money">
        <i><AurexIcon size={18} /></i>
        <input type="number" min={0} placeholder="Price for all" value={v} onChange={(e) => setV(e.target.value)} />
      </span>
      <button className="btn ghost small" disabled={v === ''} onClick={() => onApply(Math.round(Number(v)))}>
        Set all
      </button>
    </div>
  );
}
