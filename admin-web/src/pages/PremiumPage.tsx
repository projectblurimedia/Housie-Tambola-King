import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import catalog from './premiumCatalog.json';
import packArt from './premiumPacks.json';
import { errorText, rpc } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';
import { useToast } from '@/components/Toast';
import { AurexIcon } from '@/components/AurexIcon';
import { NumInput, Switch } from '@/components/Form';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGripVertical, faPen } from '@fortawesome/free-solid-svg-icons';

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
  /** This item's own on / off per time (overrides the Store-wide switch). */
  durOn?: Record<string, boolean> | null;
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
  /** Offer price for each time on offer (migration 20270218000001). */
  prices?: Record<string, number>;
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
export const DUR_LABEL: Record<string, string> = { '1d': '1 day', '1w': '1 week', '1m': '1 month', '3m': '3 months', '6m': '6 months', '1y': '1 year', perm: 'Permanent' };
/** What a player pays for this item and time (the server's _item_price, same rule). */
export function durPrice(it: StoreItem, d: StoreDuration): number | null {
  if (it.kind === 'pass' && d.code === 'perm') return null; // passes are always timed
  if (!(it.durOn?.[d.code] ?? d.active)) return null;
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
/** Premium packs on sale (owner, 2026-12-30): store PK15…PK29 without White Diamond PK20 / Copper Steel PK21. */
const premiumPackNo = (code: string) => {
  const m = /^PK(\d{2})$/.exec(code);
  const n = m ? Number(m[1]) : 0;
  return n >= 15 && n <= 29 && n !== 20 && n !== 21 ? n - 15 : -1;
};
/** What the Store page lists: the passes and the Premium packs (the older premium looks are retired). */
const isListed = (i: { kind: string; code: string }) => i.kind === 'pass' || (i.kind === 'bundle' && premiumPackNo(i.code) >= 0);

const KINDS: { kind: string; title: string; where: string }[] = [
  { kind: 'pass', title: 'Passes', where: 'All-in-one (every look while it lasts) and Remove ads — always timed, never for good' },
  { kind: 'theme', title: 'App themes', where: 'Changes the whole app: headers, Create / Join cards, lists' },
  { kind: 'ticket', title: 'Ticket sets', where: 'Housie tickets, each with its own strike' },
  { kind: 'celebration', title: 'Winner celebrations', where: 'Plays over the winner card' },
  { kind: 'rush', title: 'Colour Rush decks', where: 'Card fronts, backs and table, chosen on Create game' },
  { kind: 'ludo', title: 'Home Run boards', where: 'Board + its own die and pawns, chosen on Create game' },
  { kind: 'showBack', title: 'Show card backs', where: 'Cards passed round the Show table' },
  { kind: 'spyCard', title: 'Find the Spy cards', where: 'The secret word card' },
  { kind: 'biz', title: 'Business boards', where: 'Board, middle drawing and its own dice, chosen on Create game' },
  { kind: 'draw', title: 'Draw & Guess paper & brushes', where: 'The canvas and how lines look, chosen on Create game' },
  { kind: 'frame', title: 'Profile rings', where: 'Around the player\'s photo everywhere (rooms, chat, players, winner cards); Profile → Profile ring' },
  { kind: 'badge', title: 'Name badges', where: 'Beside the player\'s name: players list, chat, Profile' },
  { kind: 'bundle', title: 'Premium packs', where: 'Every look of one theme at once: app theme, ticket, ring, badge, winner card and every game board / card (the older premium looks are retired)' },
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
  const u = premiumPackNo(item.code);
  if (u >= 0) {
    const hero = (packArt as Record<string, { hero: string[] }>)[u]?.hero ?? ['#1E1B4B', '#4338CA'];
    return (
      <div className="pv pv-pack" style={{ background: `linear-gradient(135deg, ${hero.join(', ')})` }}>
        <img className="pk-theme" src={`/packs/u${u}_theme.webp`} alt="" draggable={false} loading="lazy" />
        <div className="pk-row">
          <img src={`/packs/u${u}_back.webp`} alt="" draggable={false} loading="lazy" />
          <img className="pk-ring" src={`/packs/u${u}_ring.webp`} alt="" draggable={false} loading="lazy" />
          <img src={`/packs/u${u}_spy.webp`} alt="" draggable={false} loading="lazy" />
        </div>
        <img className="pk-ticket" src={`/packs/u${u}_ticket.webp`} alt="" draggable={false} loading="lazy" />
      </div>
    );
  }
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
        <span className="pv-pass-ico">{item.key === 'noads' ? '🚫' : item.key === 'auto' ? '⚡' : '🔑'}</span>
        <b>{item.key === 'noads' ? 'NO ADS' : item.key === 'auto' ? 'AUTO STRIKE' : 'ALL LOOKS'}</b>
        <small>{item.key === 'auto' ? '24 hours · Housie' : 'timed pass'}</small>
      </div>
    );
  return (
    <div className="pv pv-center pv-later">
      <span>{item.code}</span>
      <small>Coming next</small>
    </div>
  );
}

/** Every look inside a premium pack, as the app draws it now. */
const PACK_LOOKS: [string, string][] = [
  ['theme', 'App theme'],
  ['ticket', 'Housie ticket'],
  ['win', 'Winner card'],
  ['ring', 'Profile ring'],
  ['badge', 'Name tag'],
  ['back', 'Show card'],
  ['spy', 'Spy secret card'],
  ['rushback', 'Colour Rush deck'],
  ['ludo', 'Home Run board'],
  ['biz', 'Business board'],
  ['draw', 'Draw & Guess board'],
];
function PackGallery({ u }: { u: number }) {
  return (
    <div className="pk-gallery">
      {PACK_LOOKS.map(([k, label]) => (
        <figure key={k} className={k}>
          <img src={`/packs/u${u}_${k}.webp`} alt={label} loading="lazy" />
          <figcaption>{label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/* ---------- one item card ---------- */

const priceOf = (i: StoreItem) => i.salePrice ?? i.price;
// Aurex (AX) prices: the number + the Aurex coin (owner's pick R4), never rupees in the Store.
const priceText = (n: number) => (n === 0 ? 'Free' : <span className="ax-price">{n} <AurexIcon size={16} /></span>);

interface DragProps {
  canDrag: boolean;
  dragging: boolean;
  over: boolean;
  onDragStart: () => void;
  onDragOver: () => void;
  onDrop: () => void;
  onDragEnd: () => void;
}

const ItemCard = memo(function ItemCard({ item, durations, onEdit, drag }: { item: StoreItem; durations: StoreDuration[]; onEdit: (code: string) => void; drag: DragProps }) {
  const all = durations.map((d) => durPrice(item, d)).filter((p): p is number => p != null);
  const shown = all.length ? Math.min(...all) : null;
  return (
    <button
      type="button"
      className={`store-card${item.active ? '' : ' off'}${drag.dragging ? ' dragging' : ''}${drag.over ? ' drop-here' : ''}`}
      onClick={() => onEdit(item.code)}
      title={drag.canDrag ? 'Click to edit · drag to move' : 'Edit'}
      draggable={drag.canDrag}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.code);
        drag.onDragStart();
      }}
      onDragOver={(e) => {
        if (!drag.canDrag) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        drag.onDragOver();
      }}
      onDrop={(e) => {
        e.preventDefault();
        drag.onDrop();
      }}
      onDragEnd={drag.onDragEnd}
    >
      <div className="store-art">
        <Preview item={item} />
        {item.badge ? <span className={`store-badge ${item.badge}`}>{item.badge.toUpperCase()}</span> : null}
        {!item.active ? <span className="store-hidden">Hidden</span> : null}
        <span className="store-editfab" aria-hidden>
          <FontAwesomeIcon icon={faPen} />
        </span>
        {drag.canDrag ? (
          <span className="store-grip" aria-hidden>
            <FontAwesomeIcon icon={faGripVertical} />
          </span>
        ) : null}
      </div>
      <div className="store-meta">
        <div className="store-name">{item.name}</div>
        <div className="store-foot">
          <span className="store-code">{item.code}</span>
          <span className="store-price">
            {shown == null ? <span className="muted" style={{ fontSize: 12 }}>Not sold</span> : <span className="price-pill">from {priceText(shown)}</span>}
          </span>
        </div>
      </div>
    </button>
  );
},
(a, b) => a.item === b.item && a.durations === b.durations && a.drag.canDrag === b.drag.canDrag && a.drag.dragging === b.drag.dragging && a.drag.over === b.drag.over);

/** What players pay: pick any time that is on (1 day first) to see its price — nothing to set here. */
function PlayersSee({ item, durations }: { item: StoreItem; durations: StoreDuration[] }) {
  const on = durations.map((d) => ({ d, p: durPrice(item, d) })).filter((x): x is { d: StoreDuration; p: number } => x.p != null);
  const [pick, setPick] = useState('1d');
  const cur = on.find((x) => x.d.code === pick) ?? on[0];
  return (
    <div className="see">
      <div className="see-head">
        <span>Players see</span>
        {cur ? (
          <span className="price-pill see-price">
            {cur.p} <AurexIcon size={14} />
          </span>
        ) : (
          <span className="muted">Not sold</span>
        )}
      </div>
      <div className="see-chips">
        {on.map((x) => (
          <button key={x.d.code} type="button" className={`see-chip${cur?.d.code === x.d.code ? ' on' : ''}`} onClick={() => setPick(x.d.code)}>
            {DUR_LABEL[x.d.code] ?? x.d.code}
          </button>
        ))}
      </div>
    </div>
  );
}

/** One time (1 day … permanent): a clear switch + its Aurex price, in its own little card. */
function TimeRow({ label, on, onToggle, value, fallback, onValue }: { label: string; on: boolean; onToggle: () => void; value: number | undefined; fallback: number | null; onValue: (v: number | undefined) => void }) {
  return (
    <div className={`trow${on ? ' on' : ''}`}>
      <div className="trow-head">
        <span className="trow-name">{label}</span>
        <button type="button" className={`tog${on ? ' on' : ''}`} onClick={onToggle} aria-pressed={on} aria-label={`${label}: ${on ? 'on' : 'off'}`}>
          <i />
        </button>
      </div>
      <label className="trow-price">
        <AurexIcon size={18} />
        <NumInput disabled={!on} placeholder={on ? 'price' : 'not sold'} value={value ?? fallback} onChange={onValue} onEmpty={() => onValue(undefined)} aria-label={`${label} price`} />
        <em>AX</em>
      </label>
    </div>
  );
}

/* ---------- the editor (dialog on wide screens, bottom sheet on phones) ---------- */

const BADGES: { v: StoreItem['badge']; label: string }[] = [
  { v: null, label: 'None' },
  { v: 'new', label: 'New' },
  { v: 'hot', label: 'Hot' },
  { v: 'sale', label: 'Sale' },
];

function EditDialog({ item, packs, durations, onClose, onSaved }: { item: StoreItem; packs: StoreItem[]; durations: StoreDuration[]; onClose: () => void; onSaved: (list: StoreItem[]) => void }) {
  const u = premiumPackNo(item.code);
  const [forAll, setForAll] = useState(false);
  const toast = useToast();
  const [draft, setDraft] = useState(item);
  const [busy, setBusy] = useState(false);
  const dirty = forAll || JSON.stringify(draft) !== JSON.stringify(item);
  const kindTitle = KINDS.find((k) => k.kind === item.kind)?.title ?? item.kind;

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
      if (JSON.stringify(draft.durOn ?? {}) !== JSON.stringify(item.durOn ?? {})) await rpc('admin_set_item_durations', { p_code: draft.code, p_on: draft.durOn ?? {} });
      const saved: StoreItem[] = [{ ...draft, name: draft.name.trim() || item.name }];
      if (forAll) {
        for (const p of packs.filter((x) => x.code !== draft.code)) {
          await rpc('admin_set_item_prices', { p_code: p.code, p_prices: draft.prices ?? {} });
          await rpc('admin_set_item_durations', { p_code: p.code, p_on: draft.durOn ?? {} });
          saved.push({ ...p, prices: draft.prices, durOn: draft.durOn });
        }
      }
      onSaved(saved);
      toast(forAll ? `Saved for all ${saved.length} premium packs` : `${draft.name} saved`);
      onClose();
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };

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
            <PlayersSee item={draft} durations={durations} />
            {u >= 0 ? <PackGallery u={u} /> : null}
          </div>

          <div className="sd-form">
            <section>
              <h4>Name</h4>
              <label className="field">
                Name in the app
                <input value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </label>
            </section>

            <section>
              <h4>Times and prices for this item</h4>
              <div className="trow-grid">
                {durations
                  .filter((d) => !(item.kind === 'pass' && d.code === 'perm'))
                  .map((d) => {
                    const isOn = draft.durOn?.[d.code] ?? d.active;
                    const auto = durPrice({ ...draft, prices: null, durOn: { [d.code]: true } }, d);
                    return (
                      <TimeRow
                        key={d.code}
                        label={DUR_LABEL[d.code] ?? d.code}
                        on={isOn}
                        onToggle={() => setDraft({ ...draft, durOn: { ...(draft.durOn ?? {}), [d.code]: !isOn } })}
                        value={draft.prices?.[d.code]}
                        fallback={auto}
                        onValue={(v) => {
                          const next = { ...(draft.prices ?? {}) };
                          if (v == null) delete next[d.code];
                          else next[d.code] = v;
                          setDraft({ ...draft, prices: next });
                        }}
                      />
                    );
                  })}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                Switch each time on or off for this item only — players see the change at once. Each box shows the price players pay; type a new one to change it.{' '}
                {draft.durOn && Object.keys(draft.durOn).length ? (
                  <button type="button" className="linkish" onClick={() => setDraft({ ...draft, durOn: null })}>
                    Follow the Store-wide switches again
                  </button>
                ) : null}
              </div>
              {u >= 0 ? (
                <div className="pk-all">
                  <div>
                    <b>Same for every premium pack</b>
                    <span>Saving puts these times and prices on all {packs.length} packs.</span>
                  </div>
                  <Switch on={forAll} onChange={setForAll} label="Same for every premium pack" />
                </div>
              ) : null}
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
              <div className="field">
                Show in the app's Store
                <button type="button" className={`tog big${draft.active ? ' on' : ''}`} onClick={() => setDraft({ ...draft, active: !draft.active })} aria-pressed={draft.active}>
                  <i />
                </button>
              </div>
              <div className="field">
                Order in the list
                <span className="muted" style={{ fontWeight: 500, marginTop: 6 }}>
                  Drag the cards on the Store page to change the order.
                </span>
              </div>
            </section>
          </div>
        </div>

        <div className="sd-foot">
          <button className="btn ghost" disabled={!dirty || busy} onClick={() => { setDraft(item); setForAll(false); }}>
            Undo
          </button>
          <span style={{ flex: 1 }} />
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={!dirty || busy} onClick={save}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Which times are sold (1 day … 1 year, permanent) and the share of the permanent price each one costs by default. */
function TimesPanel({ data, setData }: { data: StoreData; setData: (d: StoreData) => void }) {
  const toast = useToast();
  const [list, setList] = useState<StoreDuration[]>(data.durations ?? []);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(list) !== JSON.stringify(data.durations ?? []);
  const save = async () => {
    setBusy(true);
    try {
      await rpc('admin_set_durations', { p_list: list.map((d) => ({ code: d.code, active: d.active, factor: d.factor })) });
      setData({ ...data, durations: list });
      toast('Times saved');
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="panel" style={{ marginBottom: 16 }}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <strong>Times sold in the Store</strong>
          <div className="muted" style={{ fontSize: 13 }}>
            Every look (themes, packs, rings, badges, tickets, boards…) can be bought for these times. Buying again adds to the time left.
            Share = part of the permanent price, used when an item has no own price for that time (Store → Edit → Price for each time).
          </div>
        </div>
        <button className="btn small" disabled={!dirty || busy} onClick={save}>
          {busy ? 'Saving…' : 'Save times'}
        </button>
      </div>
      <div className="times-grid">
        {list.map((d, i) => (
          <div key={d.code} className={`time-card${d.active ? ' on' : ''}`}>
            <button type="button" className={`sd-switch${d.active ? ' on' : ''}`} onClick={() => setList(list.map((x, j) => (j === i ? { ...x, active: !x.active } : x)))} aria-pressed={d.active}>
              <span />
              {DUR_LABEL[d.code] ?? d.code}
            </button>
            {d.code === 'perm' ? (
              <div className="muted" style={{ fontSize: 12 }}>Full price · not for passes</div>
            ) : (
              <label className="field" style={{ margin: 0 }}>
                Share of full price
                <span className="row" style={{ gap: 6 }}>
                  <NumInput
                    min={1}
                    max={100}
                    value={Math.round(d.factor * 100)}
                    onChange={(n) => setList(list.map((x, j) => (j === i ? { ...x, factor: n / 100 } : x)))}
                    style={{ width: 70 }}
                  />
                  %
                </span>
              </label>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A pass (All-in-one, No ads, Auto strike): one main switch (saves at once), its times and their Aurex prices. */
function PassEditor({ pass, data, setData }: { pass: StoreData['items'][number]; data: StoreData; setData: (d: StoreData) => void }) {
  const toast = useToast();
  const times = (data.durations ?? []).filter((d) => d.code !== 'perm');
  // each pass has its own times; one never switched follows the Store-wide times
  const savedOn = Object.fromEntries(times.map((d) => [d.code, pass.durOn?.[d.code] ?? d.active]));
  const isAuto = pass.key === 'auto';
  // the main switch: Auto strike = "for money" (off = free for everyone); the others = on sale in the Store
  const [main, setMain] = useState<boolean | null>(isAuto ? null : pass.active);
  useEffect(() => {
    if (!isAuto) return;
    rpc('admin_get_auto_strike_paid')
      .then((v) => setMain(!!v))
      .catch((err) => toast(errorText(err), true));
  }, [isAuto, toast]);
  const flip = async (v: boolean) => {
    const before = main;
    setMain(v);
    try {
      if (isAuto) await rpc('admin_set_auto_strike_paid', { p_on: v });
      else {
        await rpc('admin_set_store_item', { p_code: pass.code, p_name: pass.name, p_name_te: pass.nameTe ?? '', p_price: pass.price, p_sale_price: pass.salePrice, p_badge: pass.badge, p_active: v, p_sort: pass.sort });
        setData({ ...data, items: data.items.map((x) => (x.code === pass.code ? { ...x, active: v } : x)) });
      }
      toast(isAuto ? (v ? 'Auto strike is paid now' : 'Auto strike is free for everyone now') : `${pass.name} is ${v ? 'on sale' : 'off'}`);
    } catch (err) {
      setMain(before);
      toast(errorText(err), true);
    }
  };
  const [on, setOn] = useState<Record<string, boolean>>(savedOn);
  const [prices, setPrices] = useState<Record<string, number>>({ ...(pass.prices ?? {}) });
  const [busy, setBusy] = useState(false);
  const durDirty = times.some((d) => on[d.code] !== savedOn[d.code]);
  const dirty = durDirty || JSON.stringify(prices) !== JSON.stringify(pass.prices ?? {});
  const missing = times.filter((d) => on[d.code] && !(prices[d.code] > 0));
  const save = async () => {
    setBusy(true);
    try {
      await rpc('admin_set_item_prices', { p_code: pass.code, p_prices: prices });
      if (durDirty) await rpc('admin_set_item_durations', { p_code: pass.code, p_on: on });
      setData({
        ...data,
        items: data.items.map((x) => (x.code === pass.code ? { ...x, prices, durOn: durDirty ? on : x.durOn } : x)),
      });
      toast(`${pass.name} saved`);
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`pass-card ${pass.key ?? ''}${main === false ? ' off' : ''}`}>
      <div className="pass-head">
        <span className="pass-ico">{pass.key === 'noads' ? '🚫' : isAuto ? '⚡' : '🔑'}</span>
        <div className="pass-title">
          <div className="pass-name">{pass.name}</div>
          <div className="muted" style={{ fontSize: 12.5 }}>
            {isAuto ? (main === false ? 'Off — free for every player, the pass is not sold.' : 'Housie numbers struck by themselves. Free for admins, Premium and marked players.') : pass.key === 'noads' ? 'No banners, sponsored cards or full-screen ads. The daily bonus stays.' : 'Every theme, pack, ring, badge, ticket and board while it lasts — not Premium perks.'}
          </div>
        </div>
        {main == null ? null : (
          <label className="pass-main">
            <span>{main ? 'On' : 'Off'}</span>
            <Switch on={main} onChange={flip} label={`${pass.name} on or off`} />
          </label>
        )}
      </div>
      <div className="trow-grid">
        {times.map((d) => (
          <TimeRow
            key={d.code}
            label={DUR_LABEL[d.code] ?? d.code}
            on={!!on[d.code]}
            onToggle={() => setOn({ ...on, [d.code]: !on[d.code] })}
            value={prices[d.code]}
            fallback={null}
            onValue={(v) => {
              const next = { ...prices };
              if (v == null) delete next[d.code];
              else next[d.code] = v;
              setPrices(next);
            }}
          />
        ))}
      </div>
      {missing.length ? <div className="sd-warn">Set a price for {missing.map((d) => DUR_LABEL[d.code]).join(', ')} — a pass time without a price is not sold.</div> : null}
      <div className="muted" style={{ fontSize: 12 }}>These times and prices are for this pass only.</div>
      <div className="pass-foot">
        <button className="btn ghost small" disabled={!dirty || busy} onClick={() => { setOn(savedOn); setPrices({ ...(pass.prices ?? {}) }); }}>
          Undo
        </button>
        <span style={{ flex: 1 }} />
        <button className="btn small" disabled={!dirty || busy} onClick={save}>
          {busy ? 'Saving…' : 'Save'}
        </button>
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
      .map((k) => ({ ...k, items: data.items.filter((i) => isListed(i) && i.kind === k.kind && (!needle || `${i.code} ${i.name}`.toLowerCase().includes(needle))) }))
      .filter((g) => g.items.length);
  }, [data, kind, q]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of data?.items ?? []) if (isListed(i)) m.set(i.kind, (m.get(i.kind) ?? 0) + 1);
    return m;
  }, [data]);
  const closeEdit = useCallback(() => setEditing(null), []);
  const [dragCode, setDragCode] = useState<string | null>(null);
  const [overCode, setOverCode] = useState<string | null>(null);
  // Cards are memoised, so the drop reads the newest values from refs (never an old render's copy).
  const dragRef = useRef<string | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error || !data) return <NotReady error={error} />;

  // Drag a card onto another one: it takes that place and the rest move along (one save for the whole kind).
  const moveTo = async (target: string) => {
    const from = dragRef.current;
    const data = dataRef.current;
    dragRef.current = null;
    setDragCode(null);
    setOverCode(null);
    if (!from || from === target || !data) return;
    const kindOf = data.items.find((i) => i.code === target)?.kind;
    const codes = data.items
      .filter((i) => i.kind === kindOf)
      .sort((x, y) => x.sort - y.sort)
      .map((i) => i.code);
    const a = codes.indexOf(from);
    const b = codes.indexOf(target);
    if (a < 0 || b < 0) return;
    codes.splice(a, 1);
    codes.splice(b, 0, from);
    const sortOf = new Map(codes.map((c, n) => [c, (n + 1) * 10]));
    const before = data;
    setData({ ...data, items: data.items.map((x) => (sortOf.has(x.code) ? { ...x, sort: sortOf.get(x.code)! } : x)) });
    try {
      await rpc('admin_set_store_order', { p_codes: codes });
      toast('Order saved');
    } catch (err) {
      setData(before);
      toast(errorText(err), true);
    }
  };
  const onSaved = (list: StoreItem[]) => setData({ ...data, items: data.items.map((x) => list.find((i) => i.code === x.code) ?? x) });
  const built = data.items.filter((i) => isListed(i) && i.built).length;
  const hidden = data.items.filter((i) => isListed(i) && !i.active).length;
  const onSale = data.items.filter((i) => isListed(i) && i.salePrice != null).length;
  const editItem = editing ? data.items.find((i) => i.code === editing) : undefined;

  return (
    <>
      <div className="store-hero">
        <div className="store-hero-text">
          <div className="store-hero-kicker">💎 Premium looks</div>
          <h2>Store</h2>
          <p>Everything players can buy with Aurex: looks, theme packs and passes, the times on sale and every price. Changes show in every player's app at once. Tap a card to edit it.</p>
        </div>
        <div className="store-stats">
          <div>
            <b>{data.items.filter(isListed).length}</b>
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

      <TimesPanel data={data} setData={setData} />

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
              <em>{k.kind === 'all' ? data.items.filter(isListed).length : counts.get(k.kind)}</em>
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
          </div>
          {g.kind === 'pass' ? (
            <div className="pass-grid">
              {g.items.map((it) => (
                <PassEditor key={it.code + JSON.stringify(it.prices) + JSON.stringify(it.durOn) + JSON.stringify(data.durations)} pass={it} data={data} setData={setData} />
              ))}
            </div>
          ) : null}
          {g.kind !== 'pass' ? (
          <div className={`store-grid${g.kind === 'theme' ? ' three' : g.kind === 'bundle' ? ' packs' : ''}`}>
            {[...g.items]
              .sort((a, b) => a.sort - b.sort)
              .map((it) => (
                <ItemCard
                  key={it.code}
                  item={it}
                  durations={data.durations ?? []}
                  onEdit={setEditing}
                  drag={{
                    canDrag: !q.trim(),
                    dragging: dragCode === it.code,
                    over: overCode === it.code && dragCode !== it.code,
                    onDragStart: () => {
                      dragRef.current = it.code;
                      setDragCode(it.code);
                    },
                    onDragOver: () => setOverCode(it.code),
                    onDrop: () => moveTo(it.code),
                    onDragEnd: () => {
                      dragRef.current = null;
                      setDragCode(null);
                      setOverCode(null);
                    },
                  }}
                />
              ))}
          </div>
          ) : null}
        </div>
      ))}

      {editItem ? <EditDialog key={editItem.code} item={editItem} packs={data.items.filter((i) => premiumPackNo(i.code) >= 0)} durations={data.durations ?? []} onClose={closeEdit} onSaved={onSaved} /> : null}
    </>
  );
}
