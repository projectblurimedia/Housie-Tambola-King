import { useEffect, useMemo, useRef, useState } from 'react';
import { errorText, rpc } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { AurexIcon } from '@/components/AurexIcon';
import { FormCard, NumBox, SetRow, Switch } from '@/components/Form';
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
      <AutoStrikeCard />
      <div className="spacer" />
      <LimitsCard />
      <div className="spacer" />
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
  rush: 'Colour Rush deck',
  ludo: 'Home Run board',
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
      <SetRow title="On sale" desc="Shown on the app's Premium page">
        <Switch on={d.active} onChange={(v) => setD({ ...d, active: v })} label="On sale" />
      </SetRow>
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
  const save = async (settings: AdSettings = ads) => {
    setBusy(true);
    try {
      await rpc('admin_set_ad_settings', { p_settings: settings });
      toast('Ad settings saved — phones update in a few seconds');
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  const iv = ads.interstitial;
  return (
    <>
      <div className="panel info-strip">
        <strong>Live from app 1.2.0.</strong> Premium members and Remove-ads pass holders see no ads (the daily bonus stays). Full-screen ads play only when a
        game is created / joined (the button shows an “AD” tag) and after a game ends — never during play. Rewarded coins are paid by the server only when
        AdMob confirms the ad — server-side verification URL on <b>coins_reward</b>:{' '}
        <code style={{ userSelect: 'all' }}>https://lpquvqgguvwfmualfkkl.supabase.co/functions/v1/admob-ssv</code>
      </div>

      {!ads.enabled ? (
        <div className="panel info-strip ads-off-note">
          <strong>Ads are off.</strong> Nothing below is active until “Ads on” is switched on again.
        </div>
      ) : null}
      {/* With the master switch off, every other ad setting is faded and locked (owner, 2026-12-23). */}
      <div className={'form-grid' + (ads.enabled ? '' : ' ads-off')}>
        <FormCard icon="📣" title="Ads" sub="Master switches">
          <SetRow title="Ads on" desc="Off = no ads anywhere in the app (saved at once)">
            {/* Saved the moment it is flipped (it used to need the Save button at the bottom, so ads stayed on). */}
            <Switch
              on={ads.enabled}
              onChange={(v) => {
                const next = { ...ads, enabled: v };
                setData({ ...data, ads: next });
                void save(next);
              }}
              label="Ads on"
            />
          </SetRow>
          <SetRow title="Test mode" desc={ads.testMode ? 'Google test ads — no earnings' : 'Real ads — earning'}>
            <Switch on={ads.testMode} onChange={(v) => set({ testMode: v })} label="Test mode" />
          </SetRow>
        </FormCard>

        <FormCard icon="🎬" title="Full-screen ads" sub="On create / join and after a game">
          <SetRow title="On create / join" desc="Plays after Create / Join, before the game opens">
            <Switch on={!!iv.onCreateJoin} onChange={(v) => set({ interstitial: { ...iv, onCreateJoin: v } })} label="On create or join" />
          </SetRow>
          <SetRow title="After games" desc="Once every N finished games">
            <NumBox value={iv.everyGames} min={1} max={20} onChange={(n) => set({ interstitial: { ...iv, everyGames: n } })} suffix="games" />
          </SetRow>
          <SetRow title="Gap between ads" desc="Never closer than this">
            <NumBox value={iv.minMinutes} min={0} max={120} onChange={(n) => set({ interstitial: { ...iv, minMinutes: n } })} suffix="min" />
          </SetRow>
        </FormCard>

        <FormCard icon="🗂️" title="Sponsored cards" sub="Inside room / game lists">
          <SetRow title="First card after" desc="List items before the first one">
            <NumBox value={ads.sponsored.firstAfter} min={1} max={20} onChange={(n) => set({ sponsored: { ...ads.sponsored, firstAfter: n } })} suffix="items" />
          </SetRow>
          <SetRow title="Then every" desc="0 = only one card">
            <NumBox value={ads.sponsored.repeatEvery} min={0} max={50} onChange={(n) => set({ sponsored: { ...ads.sponsored, repeatEvery: n } })} suffix="items" />
          </SetRow>
        </FormCard>

        <FormCard icon="🎁" title="Daily bonus" sub="Watch an ad → coins">
          <SetRow title="Ads a day" desc="Steps in the Daily bonus card">
            <NumBox
              value={ads.rewarded.perDay}
              min={0}
              max={10}
              onChange={(perDay) => set({ rewarded: { ...ads.rewarded, perDay, coins: Array.from({ length: perDay }, (_, i) => ads.rewarded.coins[i] ?? 50) } })}
              suffix="ads"
            />
          </SetRow>
          <SetRow title="Coins per ad" desc={`Up to ${ads.rewarded.coins.reduce((a, b) => a + b, 0)} coins a round`}>
            <div className="coin-steps">
              {ads.rewarded.coins.map((c, i) => (
                <label key={i}>
                  <span>{i + 1}</span>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={c}
                    onChange={(e) => set({ rewarded: { ...ads.rewarded, coins: ads.rewarded.coins.map((x, j) => (j === i ? Math.min(1000, Math.max(0, Math.round(Number(e.target.value) || 0))) : x)) } })}
                  />
                </label>
              ))}
            </div>
          </SetRow>
          <SetRow title="Start again costs" desc="After all ads are watched">
            <NumBox value={ads.rewarded.resetAurex ?? 10} min={0} max={1000} onChange={(n) => set({ rewarded: { ...ads.rewarded, resetAurex: n } })} suffix="AX" />
          </SetRow>
          <SetRow title="Restarts a day" desc="0 = no restarts">
            <NumBox value={ads.rewarded.maxResets ?? 3} min={0} max={20} onChange={(n) => set({ rewarded: { ...ads.rewarded, maxResets: n } })} />
          </SetRow>
        </FormCard>
      </div>

      <div className={ads.enabled ? '' : 'ads-off-block'}>
      <FormCard icon="🧩" title="Ad units" sub="AdMob unit ids — switch a placement off without a new app build">
        <div className="unit-list">
          {ads.units.map((u, i) => (
            <div key={u.key} className="unit-row">
              <Switch on={u.on} onChange={(v) => set({ units: ads.units.map((x, j) => (j === i ? { ...x, on: v } : x)) })} label={u.key} />
              <div className="unit-name">
                <b>{u.key}</b>
                <span className="unit-type">{u.type}</span>
                <div className="muted">{u.where}</div>
              </div>
              <input placeholder="ca-app-pub-…/…" value={u.unitId} onChange={(e) => set({ units: ads.units.map((x, j) => (j === i ? { ...x, unitId: e.target.value.trim() } : x)) })} />
            </div>
          ))}
        </div>
      </FormCard>
      </div>

      <div className="save-bar">
        <button className="btn" disabled={busy} onClick={() => save()}>
          {busy ? 'Saving…' : 'Save ad settings'}
        </button>
      </div>
    </>
  );
}

interface Limits {
  housiePlayers: { free: number; premium: number };
  housieTickets: { free: number; premium: number };
  partyPlayers: { free: number; premium: number };
}
/**
 * Plans → Auto strike (owner, 2026-12-25): "Auto strike for money" off = free for every player and the
 * Auto strike pass is not sold; on = admins, Premium members, marked players or a bought pass only.
 * Saves at once; phones update straight away.
 */
function AutoStrikeCard() {
  const toast = useToast();
  const [on, setOn] = useState<boolean | null>(null);
  // the Auto strike pass price (Aurex for 24 hours) lives on the AUTO store row (prices['1d'])
  const [prices, setPrices] = useState<Record<string, number> | null>(null);
  const [price, setPrice] = useState(25);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    rpc('admin_get_auto_strike_paid')
      .then((v) => setOn(!!v))
      .catch((err) => toast(errorText(err), true));
    rpc<{ items: { code: string; prices?: Record<string, number> | null; price_inr?: number }[] }>('admin_get_store')
      .then((d) => {
        const it = d?.items?.find((x) => x.code === 'AUTO');
        const p = it?.prices ?? {};
        setPrices(p);
        setPrice(Number(p['1d'] ?? it?.price_inr ?? 25));
      })
      .catch((err) => toast(errorText(err), true));
  }, [toast]);
  if (on == null) return null;
  const savedPrice = Number(prices?.['1d'] ?? 25);
  return (
    <FormCard icon="⚡" title="Auto strike" sub="Housie: numbers struck by themselves">
      <SetRow
        title="Auto strike for money"
        desc={on ? 'On — players buy the Auto strike pass (price below). Free for admins, Premium and marked players.' : 'Off — Auto strike is free for every player and the pass is not sold.'}
      >
        <Switch
          on={on}
          label="Auto strike for money"
          onChange={async (v) => {
            setOn(v);
            try {
              await rpc('admin_set_auto_strike_paid', { p_on: v });
              toast(v ? 'Auto strike is paid again' : 'Auto strike is free for everyone');
            } catch (err) {
              setOn(!v);
              toast(errorText(err), true);
            }
          }}
        />
      </SetRow>
      <SetRow title="Price for 24 hours" desc={on ? 'What a player pays in Aurex for one day of Auto strike.' : 'Used when Auto strike for money is on.'}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <NumBox value={price} min={1} max={100000} onChange={setPrice} suffix="AX" />
          <button
            className="btn"
            disabled={saving || prices == null || price === savedPrice}
            onClick={async () => {
              setSaving(true);
              try {
                const next = { ...(prices ?? {}), '1d': price };
                await rpc('admin_set_item_prices', { p_code: 'AUTO', p_prices: next });
                setPrices(next);
                toast('Auto strike now costs ' + price + ' Aurex for 24 hours');
              } catch (err) {
                toast(errorText(err), true);
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </span>
      </SetRow>
    </FormCard>
  );
}

/** Plans → Play limits (owner, 2026-12-16): how big a room / game a free or Premium host may run. */
function LimitsCard() {
  const toast = useToast();
  const [l, setL] = useState<Limits | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    rpc('admin_get_limits')
      .then((v) => setL(v as Limits))
      .catch((err) => toast(errorText(err), true));
  }, [toast]);
  if (!l) return null;
  const rows: { key: keyof Limits; title: string; desc: string; min: number; max: number }[] = [
    { key: 'housiePlayers', title: 'Housie players', desc: 'Max players in a room they host', min: 2, max: 100 },
    { key: 'housieTickets', title: 'Housie tickets', desc: 'Max tickets each player may take', min: 1, max: 10 },
    { key: 'partyPlayers', title: 'Party game players', desc: 'Also capped by each game (Home Run 4, Business 6 …)', min: 2, max: 100 },
  ];
  const save = async () => {
    setBusy(true);
    try {
      setL((await rpc('admin_set_limits', { p: l })) as Limits);
      toast('Limits saved');
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <FormCard icon="📏" title="Play limits" sub="Free vs Premium hosts — applies to new rooms / games">
      <div className="limit-head">
        <span />
        <span>Free</span>
        <span>Premium</span>
      </div>
      {rows.map((r) => (
        <div key={r.key} className="limit-row">
          <div className="sr-text">
            <div className="sr-title">{r.title}</div>
            <div className="sr-desc">{r.desc}</div>
          </div>
          <NumBox value={l[r.key].free} min={r.min} max={r.max} onChange={(n) => setL({ ...l, [r.key]: { ...l[r.key], free: n } })} />
          <NumBox value={l[r.key].premium} min={r.min} max={r.max} onChange={(n) => setL({ ...l, [r.key]: { ...l[r.key], premium: n } })} />
        </div>
      ))}
      <div className="save-bar inline">
        <button className="btn" disabled={busy} onClick={save}>
          {busy ? 'Saving…' : 'Save limits'}
        </button>
      </div>
    </FormCard>
  );
}
