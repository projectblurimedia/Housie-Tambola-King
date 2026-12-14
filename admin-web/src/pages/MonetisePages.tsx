import { useEffect, useMemo, useRef, useState } from 'react';
import { errorText, rpc } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { AurexIcon } from '@/components/AurexIcon';
import { DUR_LABEL, NotReady, durPrice, useStore, type AdSettings, type StoreDuration, type StoreOffer, type StorePlan, type StoreData } from './PremiumPage';

function PlannedNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel planned" style={{ marginBottom: 16 }}>
      <strong>Planned — not live in the app yet</strong>
      <div className="muted" style={{ fontSize: 13 }}>
        {children}
      </div>
    </div>
  );
}

const PERIOD: Record<StorePlan['period'], string> = { once: 'one time', month: 'per month', year: 'per year' };

/** Remove ads + Premium plans: prepared here, switched on after the Play review and the owner's "go". */
export function PlansPage() {
  const { data, error, loading, setData } = useStore();
  const toast = useToast();
  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error || !data) return <NotReady error={error} />;
  return (
    <>
      <PlannedNote>
        Premium (monthly / yearly) turns on with Google Play subscriptions: no ads, choose your own tickets free and one theme pack while it lasts.
        Everything sold for Aurex (looks, theme packs, All-in-one and Remove-ads passes, the times on sale) is set on the Store page.
      </PlannedNote>
      <div className="plan-grid">
        {data.plans.map((p) => (
          <PlanCard
            key={p.code + p.price + p.name + p.active}
            plan={p}
            onSave={async (n) => {
              try {
                await rpc('admin_set_store_plan', { p_code: n.code, p_name: n.name, p_price: Math.round(Number(n.price) || 0), p_perks: n.perks, p_active: n.active });
                setData({ ...data, plans: data.plans.map((x) => (x.code === n.code ? n : x)) });
                toast(`${n.name} saved`);
              } catch (err) {
                toast(errorText(err), true);
              }
            }}
          />
        ))}
      </div>
    </>
  );
}

/** Offers: a look at a lower Aurex price for a while; shown in the app as a pop-up when it opens and under Profile → Offers. */
export function OffersPage() {
  const { data, error, loading, setData } = useStore();
  const toast = useToast();
  const [edit, setEdit] = useState<Partial<StoreOffer> | null>(null);
  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error || !data) return <NotReady error={error} />;
  const items = data.items.filter((i) => i.built && i.active);
  const byCode = new Map(data.items.map((i) => [i.code, i]));
  const now = Date.now();
  const state = (o: StoreOffer) => (!o.active ? 'Off' : new Date(o.endsAt).getTime() < now ? 'Ended' : new Date(o.startsAt).getTime() > now ? 'Starts later' : 'Live');
  const save = async (o: Partial<StoreOffer>) => {
    try {
      const id = await rpc<string>('admin_save_offer', { p: { ...o, active: true } });
      const first = (data.durations ?? []).find((d) => o.prices && d.code in o.prices);
      const full = { ...o, id, duration: first?.code ?? o.duration, price: first ? o.prices![first.code] : o.price } as StoreOffer;
      const offers = o.id ? data.offers.map((x) => (x.id === o.id ? full : x)) : [full, ...(data.offers ?? [])];
      setData({ ...data, offers });
      setEdit(null);
      toast('Offer saved');
    } catch (err) {
      const m = (err as { message?: string })?.message;
      toast(m === 'OFFER_EXISTS' ? 'This look already has an offer running or coming — edit that one instead.' : errorText(err), true);
    }
  };
  const remove = async (o: StoreOffer) => {
    if (!confirm('Delete this offer?')) return;
    try {
      await rpc('admin_delete_offer', { p_id: o.id });
      setData({ ...data, offers: data.offers.filter((x) => x.id !== o.id) });
      toast('Offer deleted');
    } catch (err) {
      toast(errorText(err), true);
    }
  };
  const day = (d: Date) => d.toISOString().slice(0, 16);
  const fresh = (): Partial<StoreOffer> => {
    const start = new Date();
    const end = new Date(start.getTime() + 24 * 3600_000);
    return { code: undefined, prices: {}, title: "Today's offer", startsAt: day(start), endsAt: day(end), popup: true, active: true };
  };
  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <div className="muted" style={{ fontSize: 14, maxWidth: 640 }}>
          Put one look (for example a theme pack) on offer for a while. Players see it in a centred pop-up when they open the app (once a day) and under
          Profile → Offers, and buy it for the offer price in Aurex.
        </div>
        <button className="btn" onClick={() => setEdit(fresh())}>
          + Create offer
        </button>
      </div>
      {(data.offers ?? []).length === 0 ? <div className="panel muted">No offers yet.</div> : null}
      <div className="offer-grid">
        {(data.offers ?? []).map((o) => {
          const it = byCode.get(o.code);
          const st = state(o);
          return (
            <div key={o.id} className={`offer-card ${st === 'Live' ? 'live' : ''}`}>
              <div className="offer-top">
                <span className={`offer-state s-${st.replace(/ /g, '').toLowerCase()}`}>{st}</span>
              </div>
              <div className="offer-title">{o.title || "Today's offer"}</div>
              <div className="offer-item">{it?.name ?? o.code}</div>
              <div className="offer-times">
                {(data.durations ?? [])
                  .filter((x) => (o.prices ?? { [o.duration]: o.price })[x.code] != null)
                  .map((x) => {
                    const p = (o.prices ?? { [o.duration]: o.price })[x.code];
                    const was = it ? durPrice(it, x) : null;
                    return (
                      <span key={x.code} className="offer-time">
                        <b>{DUR_LABEL[x.code] ?? x.code}</b>
                        {was && was > p ? <s>{was}</s> : null}
                        <span className="ax-price">
                          {p} <AurexIcon size={14} />
                        </span>
                      </span>
                    );
                  })}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                {new Date(o.startsAt).toLocaleString()} → {new Date(o.endsAt).toLocaleString()}
                {o.popup ? ' · pop-up' : ''}
              </div>
              <div className="row" style={{ gap: 8, marginTop: 8 }}>
                <button className="btn small" onClick={() => setEdit({ ...o, startsAt: day(new Date(o.startsAt)), endsAt: day(new Date(o.endsAt)) })}>
                  Edit
                </button>
                <button className="btn small ghost" onClick={() => remove(o)}>
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {edit ? <OfferDialog offer={edit} items={items.filter((i) => !(data.offers ?? []).some((x) => x.code === i.code && x.id !== edit.id && new Date(x.endsAt).getTime() > now))} durations={data.durations ?? []} onClose={() => setEdit(null)} onSave={save} /> : null}
    </>
  );
}

const KIND_LABEL: Record<string, string> = {
  bundle: 'Theme pack',
  theme: 'App theme',
  pass: 'Pass',
  frame: 'Profile ring',
  badge: 'Name badge',
  ticket: 'Ticket',
  celebration: 'Celebration',
  snakes: 'Snakes board',
  chamma: 'Ashta Chamma',
  biz: 'Business board',
  draw: 'Draw & Guess',
  showBack: 'Show card back',
  spyCard: 'Spy card',
};

/** A clean dropdown that stays inside its box: search on top, looks grouped by kind, scrolls inside. */
function LookPicker({ items, value, onChange }: { items: StoreData['items']; value?: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [open]);
  const sel = items.find((i) => i.code === value);
  const needle = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const m = new Map<string, StoreData['items']>();
    for (const i of items) {
      if (needle && !`${i.name} ${i.code} ${KIND_LABEL[i.kind] ?? i.kind}`.toLowerCase().includes(needle)) continue;
      m.set(i.kind, [...(m.get(i.kind) ?? []), i]);
    }
    return [...m.entries()];
  }, [items, needle]);
  return (
    <div className="pick" ref={box}>
      <button type="button" className={`pick-btn${open ? ' open' : ''}`} onClick={() => setOpen(!open)}>
        {sel ? (
          <>
            <span className="pick-kind">{KIND_LABEL[sel.kind] ?? sel.kind}</span>
            <span className="pick-name">{sel.name}</span>
            <span className="pick-code">{sel.code}</span>
          </>
        ) : (
          <span className="pick-ph">Choose a look…</span>
        )}
        <span className="pick-arrow" aria-hidden>
          ▾
        </span>
      </button>
      {open ? (
        <div className="pick-pop">
          <input autoFocus className="pick-search" placeholder="Search looks" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="pick-list">
            {groups.length === 0 ? <div className="pick-empty">Nothing found (a look that already has an offer is not listed).</div> : null}
            {groups.map(([kind, list]) => (
              <div key={kind}>
                <div className="pick-group">{KIND_LABEL[kind] ?? kind}</div>
                {list.map((i) => (
                  <button
                    key={i.code}
                    type="button"
                    className={`pick-item${i.code === value ? ' on' : ''}`}
                    onClick={() => {
                      onChange(i.code);
                      setOpen(false);
                      setQ('');
                    }}
                  >
                    <span>{i.name}</span>
                    <em>{i.code}</em>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function OfferDialog({ offer, items, durations, onClose, onSave }: { offer: Partial<StoreOffer>; items: StoreData['items']; durations: StoreDuration[]; onClose: () => void; onSave: (o: Partial<StoreOffer>) => void }) {
  const [d, setD] = useState<Partial<StoreOffer>>({ ...offer, prices: offer.prices ?? (offer.duration && offer.price != null ? { [offer.duration]: offer.price } : {}) });
  const it = items.find((i) => i.code === d.code);
  const durs = durations.filter((x) => !(it?.kind === 'pass' && x.code === 'perm'));
  const prices = d.prices ?? {};
  const picked = Object.keys(prices);
  const missing = picked.some((k) => !(prices[k] >= 0) || Number.isNaN(prices[k]));
  const bad = !d.code || picked.length === 0 || missing || !d.endsAt || (d.startsAt && d.endsAt && d.startsAt >= d.endsAt);
  const toggle = (code: string) => {
    const next = { ...prices };
    if (code in next) delete next[code];
    else next[code] = NaN;
    setD({ ...d, prices: next });
  };
  return (
    <div className="sd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sd" role="dialog" aria-modal="true" style={{ maxWidth: 600 }}>
        <div className="sd-head">
          <div>
            <div className="sd-kicker">Offer</div>
            <div className="sd-title">{d.id ? 'Edit offer' : 'Create offer'}</div>
          </div>
          <button className="sd-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="sd-form of-form" style={{ padding: 18, overflowY: 'auto' }}>
          <section>
            <h4>Look on offer</h4>
            <LookPicker items={items} value={d.code} onChange={(code) => setD({ ...d, code })} />
          </section>
          <section>
            <h4>Times and offer prices</h4>
            {!it ? (
              <div className="muted" style={{ fontSize: 13 }}>
                Choose a look first.
              </div>
            ) : (
              <div className="trow-grid">
                {durs.map((x) => {
                  const on = x.code in prices;
                  const normal = durPrice({ ...it, durOn: { ...(it.durOn ?? {}), [x.code]: true } }, x);
                  const v = prices[x.code];
                  return (
                    <div key={x.code} className={`trow${on ? ' on' : ''}`}>
                      <div className="trow-head">
                        <span className="trow-name">{DUR_LABEL[x.code] ?? x.code}</span>
                        <button type="button" className={`tog${on ? ' on' : ''}`} onClick={() => toggle(x.code)} aria-pressed={on} aria-label={DUR_LABEL[x.code]}>
                          <i />
                        </button>
                      </div>
                      <label className="trow-price">
                        <AurexIcon size={18} />
                        <input
                          type="number"
                          min={0}
                          disabled={!on}
                          placeholder={on ? 'offer price' : 'not on offer'}
                          value={on && !Number.isNaN(v) ? v : ''}
                          onChange={(e) => setD({ ...d, prices: { ...prices, [x.code]: e.target.value === '' ? NaN : Math.max(0, Math.round(Number(e.target.value))) } })}
                        />
                        <em>AX</em>
                      </label>
                      {normal != null ? <div className="trow-hint">Normally {normal} AX</div> : null}
                    </div>
                  );
                })}
              </div>
            )}
            {missing ? <div className="sd-warn">Type an offer price for every time that is on.</div> : null}
          </section>
          <section>
            <h4>Title and dates</h4>
            <label className="field">
              Title
              <input maxLength={60} value={d.title ?? ''} onChange={(e) => setD({ ...d, title: e.target.value })} />
            </label>
            <div className="of-two">
              <label className="field">
                Starts
                <input type="datetime-local" value={d.startsAt ?? ''} onChange={(e) => setD({ ...d, startsAt: e.target.value })} />
              </label>
              <label className="field">
                Ends
                <input type="datetime-local" value={d.endsAt ?? ''} onChange={(e) => setD({ ...d, endsAt: e.target.value })} />
              </label>
            </div>
            <div className="of-switch">
              <span>Pop-up when the app opens</span>
              <button type="button" className={`tog${d.popup ? ' on' : ''}`} onClick={() => setD({ ...d, popup: !d.popup })} aria-pressed={!!d.popup} aria-label="Pop-up">
                <i />
              </button>
            </div>
          </section>
        </div>
        <div className="sd-foot">
          <span style={{ flex: 1 }} />
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn"
            disabled={!!bad}
            onClick={() => onSave({ ...d, startsAt: d.startsAt ? new Date(d.startsAt).toISOString() : undefined, endsAt: d.endsAt ? new Date(d.endsAt).toISOString() : undefined })}
          >
            Save offer
          </button>
        </div>
      </div>
    </div>
  );
}

function PlanCard({ plan, onSave }: { plan: StorePlan; onSave: (p: StorePlan) => void }) {
  const [d, setD] = useState(plan);
  const dirty = JSON.stringify(d) !== JSON.stringify(plan);
  return (
    <div className={`plan-card ${plan.period}`}>
      <div className="plan-head">
        <span className="plan-crown">{plan.period === 'once' ? '🚫' : '👑'}</span>
        <div>
          <div className="plan-name">{d.name}</div>
          <div className="plan-price">
            ₹{d.price} <small>{PERIOD[d.period]}</small>
          </div>
        </div>
      </div>
      <label className="field">
        Name
        <input value={d.name} maxLength={60} onChange={(e) => setD({ ...d, name: e.target.value })} />
      </label>
      <label className="field">
        Price ₹ ({PERIOD[d.period]})
        <input type="number" min={0} value={d.price} onChange={(e) => setD({ ...d, price: Number(e.target.value) })} />
      </label>
      <label className="field">
        What it gives
        <textarea rows={2} maxLength={300} value={d.perks} onChange={(e) => setD({ ...d, perks: e.target.value })} />
      </label>
      <label className="row" style={{ gap: 8, fontSize: 13 }}>
        <input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />
        Offer this plan (when the store opens)
      </label>
      <button className="btn small" disabled={!dirty} onClick={() => onSave(d)}>
        Save
      </button>
    </div>
  );
}

/** The ad set-up (AdMob): prepared here, used by the app after the ads build. */
export function AdsPage() {
  const { data, error, loading, setData } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (loading && !data) return <p className="muted">Loading…</p>;
  if (error || !data) return <NotReady error={error} />;
  const ads = data.ads;
  const set = (patch: Partial<AdSettings>) => setData({ ...data, ads: { ...ads, ...patch } });
  const save = async () => {
    setBusy(true);
    try {
      await rpc('admin_set_ad_settings', { p_settings: ads });
      toast('Ad settings saved');
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  const num = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
  return (
    <>
      <div className="panel" style={{ marginBottom: 16, fontSize: 14, lineHeight: 1.5 }}>
        <strong>Live from app version 1.2.0.</strong> Premium members and Remove-ads pass holders see no ads (the daily bonus stays). Ads never show during a live game, number calling, check rounds or winner cards.
        Banners: Home bottom, My rooms, Join Room, party game pages. Full-screen: between games (limits below). Rewarded coins are
        given by the server only when AdMob confirms the ad was watched — set this <em>server-side verification</em> URL on the
        coins_reward unit in AdMob:{' '}
        <code style={{ userSelect: 'all' }}>https://lpquvqgguvwfmualfkkl.supabase.co/functions/v1/admob-ssv</code>
      </div>

      <div className="panel" style={{ marginBottom: 16, display: 'grid', gap: 12 }}>
        <label className="row" style={{ gap: 8 }}>
          <input type="checkbox" checked={ads.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
          <strong>Ads on</strong> <span className="muted">(master switch)</span>
        </label>
        <label className="row" style={{ gap: 8 }}>
          <input type="checkbox" checked={ads.testMode} onChange={(e) => set({ testMode: e.target.checked })} />
          Test mode <span className="muted">(Google's test ads — keep on until the build is released)</span>
        </label>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <strong>Ad units</strong>
        <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          {ads.units.map((u, i) => (
            <div key={u.key} className="ad-unit">
              <label className="row" style={{ gap: 8, minWidth: 190 }}>
                <input
                  type="checkbox"
                  checked={u.on}
                  onChange={(e) => set({ units: ads.units.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)) })}
                />
                <span>
                  <b>{u.key}</b> <span className="badge admin" style={{ marginLeft: 4 }}>{u.type}</span>
                  <div className="muted" style={{ fontSize: 12 }}>{u.where}</div>
                </span>
              </label>
              <input
                placeholder="ca-app-pub-…/…"
                value={u.unitId}
                onChange={(e) => set({ units: ads.units.map((x, j) => (j === i ? { ...x, unitId: e.target.value.trim() } : x)) })}
                style={{ flex: 1, minWidth: 220 }}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="panel" style={{ display: 'grid', gap: 10 }}>
          <strong>Full-screen (between games)</strong>
          <label className="field">
            Show after every N games
            <input type="number" min={1} max={20} value={ads.interstitial.everyGames} onChange={(e) => set({ interstitial: { ...ads.interstitial, everyGames: num(e.target.value, 1, 20) } })} />
          </label>
          <label className="field">
            At least this many minutes apart
            <input type="number" min={0} max={120} value={ads.interstitial.minMinutes} onChange={(e) => set({ interstitial: { ...ads.interstitial, minMinutes: num(e.target.value, 0, 120) } })} />
          </label>
          <label className="row" style={{ gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={!!ads.interstitial.onCreateJoin} onChange={(e) => set({ interstitial: { ...ads.interstitial, onCreateJoin: e.target.checked } })} />
            Also after creating / joining a game (same minutes apart)
          </label>
        </div>
        <div className="panel" style={{ display: 'grid', gap: 10 }}>
          <strong>Sponsored cards in lists</strong>
          <label className="field">
            First one after N cards
            <input type="number" min={1} max={20} value={ads.sponsored.firstAfter} onChange={(e) => set({ sponsored: { ...ads.sponsored, firstAfter: num(e.target.value, 1, 20) } })} />
          </label>
          <label className="field">
            Then one every N cards (0 = only one)
            <input type="number" min={0} max={50} value={ads.sponsored.repeatEvery} onChange={(e) => set({ sponsored: { ...ads.sponsored, repeatEvery: num(e.target.value, 0, 50) } })} />
          </label>
        </div>
        <div className="panel" style={{ display: 'grid', gap: 10 }}>
          <strong>Rewarded (watch an ad → coins)</strong>
          <label className="field">
            Ads a day per player
            <input
              type="number"
              min={0}
              max={10}
              value={ads.rewarded.perDay}
              onChange={(e) => {
                const perDay = num(e.target.value, 0, 10);
                const coins = Array.from({ length: perDay }, (_, i) => ads.rewarded.coins[i] ?? 50);
                set({ rewarded: { ...ads.rewarded, perDay, coins } });
              }}
            />
          </label>
          <div className="field">
            Coins for ad 1, 2, 3 …
            <div className="row" style={{ gap: 6 }}>
              {ads.rewarded.coins.map((c, i) => (
                <input
                  key={i}
                  type="number"
                  min={0}
                  max={1000}
                  value={c}
                  style={{ width: 70 }}
                  onChange={(e) => set({ rewarded: { ...ads.rewarded, coins: ads.rewarded.coins.map((x, j) => (j === i ? num(e.target.value, 0, 1000) : x)) } })}
                />
              ))}
            </div>
            <span className="muted" style={{ fontSize: 12 }}>
              Up to {ads.rewarded.coins.reduce((a, b) => a + b, 0)} coins a round. Coins are only for play — never sold or cashed out.
            </span>
          </div>
          <div className="sd-two">
            <label className="field">
              Start again costs (Aurex)
              <input type="number" min={0} max={1000} value={ads.rewarded.resetAurex ?? 10} onChange={(e) => set({ rewarded: { ...ads.rewarded, resetAurex: num(e.target.value, 0, 1000) } })} />
            </label>
            <label className="field">
              Restarts a day (0 = off)
              <input type="number" min={0} max={20} value={ads.rewarded.maxResets ?? 3} onChange={(e) => set({ rewarded: { ...ads.rewarded, maxResets: num(e.target.value, 0, 20) } })} />
            </label>
          </div>
        </div>
      </div>
      <button className="btn" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : 'Save ad settings'}
      </button>
    </>
  );
}
