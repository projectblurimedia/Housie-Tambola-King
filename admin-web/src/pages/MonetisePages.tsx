import { useState } from 'react';
import { errorText, rpc } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { AurexIcon } from '@/components/AurexIcon';
import { DUR_LABEL, NotReady, durPrice, useStore, type AdSettings, type StoreData, type StoreDuration, type StoreOffer, type StorePlan } from './PremiumPage';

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
      <TimesPanel data={data} setData={setData} />
      <PassesPanel data={data} setData={setData} />
      <h3 className="sec-title">Premium membership</h3>
      <PlannedNote>
        Premium (monthly / yearly) turns on with Google Play subscriptions. Premium = no ads, choose your own tickets free and one theme pack
        while it lasts. Remove ads and All-in-one are timed passes above (sold for Aurex in the app's Store) — nothing is "forever".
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

/** Which times are sold (1 day … 1 year, for good) and the share of the "for good" price each one costs by default. */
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
            Share = part of the "For good" price, used when an item has no own price for that time (Store → Edit → Price for each time).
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
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={Math.round(d.factor * 100)}
                    onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, factor: Math.min(1, Math.max(0.01, (Number(e.target.value) || 1) / 100)) } : x)))}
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

/** The two passes (All-in-one, Remove ads): switch each time on / off (1 day … 1 year) and set its Aurex price, right here. */
function PassesPanel({ data, setData }: { data: StoreData; setData: (d: StoreData) => void }) {
  const passes = data.items.filter((i) => i.kind === 'pass');
  return (
    <>
      <h3 className="sec-title">Passes</h3>
      <div className="plan-grid" style={{ marginBottom: 20 }}>
        {passes.map((p) => (
          <PassEditor key={p.code + JSON.stringify(p.prices) + JSON.stringify(data.durations)} pass={p} data={data} setData={setData} />
        ))}
      </div>
    </>
  );
}

function PassEditor({ pass, data, setData }: { pass: StoreData['items'][number]; data: StoreData; setData: (d: StoreData) => void }) {
  const toast = useToast();
  const times = (data.durations ?? []).filter((d) => d.code !== 'perm');
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(times.map((d) => [d.code, d.active])));
  const [prices, setPrices] = useState<Record<string, number>>({ ...(pass.prices ?? {}) });
  const [busy, setBusy] = useState(false);
  const durDirty = times.some((d) => on[d.code] !== d.active);
  const dirty = durDirty || JSON.stringify(prices) !== JSON.stringify(pass.prices ?? {});
  const missing = times.filter((d) => on[d.code] && !(prices[d.code] > 0));
  const save = async () => {
    setBusy(true);
    try {
      await rpc('admin_set_item_prices', { p_code: pass.code, p_prices: prices });
      if (durDirty) await rpc('admin_set_durations', { p_list: times.map((d) => ({ code: d.code, active: on[d.code], factor: d.factor })) });
      setData({
        ...data,
        items: data.items.map((x) => (x.code === pass.code ? { ...x, prices } : x)),
        durations: (data.durations ?? []).map((d) => (d.code in on ? { ...d, active: on[d.code] } : d)),
      });
      toast(`${pass.name} saved`);
    } catch (err) {
      toast(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`pass-card ${pass.key ?? ''}`}>
      <div className="pass-head">
        <span className="pass-ico">{pass.key === 'noads' ? '🚫' : '🔑'}</span>
        <div>
          <div className="pass-name">{pass.name}</div>
          <div className="muted" style={{ fontSize: 12.5 }}>
            {pass.key === 'noads' ? 'No banners, sponsored cards or full-screen ads. The daily bonus stays.' : 'Every theme, pack, ring, badge, ticket and board while it lasts — not Premium perks.'}
          </div>
        </div>
      </div>
      <div className="pass-rows">
        {times.map((d) => (
          <div key={d.code} className={`pass-row${on[d.code] ? '' : ' off'}`}>
            <button type="button" className={`sd-switch${on[d.code] ? ' on' : ''}`} onClick={() => setOn({ ...on, [d.code]: !on[d.code] })} aria-pressed={on[d.code]}>
              <span />
              {DUR_LABEL[d.code] ?? d.code}
            </button>
            <span className="sd-money">
              <i><AurexIcon size={16} /></i>
              <input
                type="number"
                min={0}
                placeholder="price"
                value={prices[d.code] ?? ''}
                onChange={(e) => {
                  const next = { ...prices };
                  if (e.target.value === '') delete next[d.code];
                  else next[d.code] = Math.max(0, Math.round(Number(e.target.value)));
                  setPrices(next);
                }}
              />
            </span>
          </div>
        ))}
      </div>
      {missing.length ? <div className="sd-warn">Set a price for {missing.map((d) => DUR_LABEL[d.code]).join(', ')} — a pass time without a price is not sold.</div> : null}
      <div className="muted" style={{ fontSize: 12 }}>Switching a time on or off here changes it for the whole Store (every look).</div>
      <div className="pass-foot">
        <button className="btn ghost small" disabled={!dirty || busy} onClick={() => { setOn(Object.fromEntries(times.map((d) => [d.code, d.active]))); setPrices({ ...(pass.prices ?? {}) }); }}>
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
      const id = await rpc<string>('admin_save_offer', { p: o });
      const full = { ...o, id } as StoreOffer;
      const offers = o.id ? data.offers.map((x) => (x.id === o.id ? full : x)) : [full, ...(data.offers ?? [])];
      setData({ ...data, offers });
      setEdit(null);
      toast('Offer saved');
    } catch (err) {
      toast(errorText(err), true);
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
    return { code: items.find((i) => i.kind === 'bundle')?.code ?? items[0]?.code, duration: '1m', price: 99, title: "Today's offer", titleTe: 'ఈ రోజు ఆఫర్', startsAt: day(start), endsAt: day(end), popup: true, active: true };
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
          const d = (data.durations ?? []).find((x) => x.code === o.duration);
          const normal = it && d ? durPrice(it, d) : null;
          const st = state(o);
          return (
            <div key={o.id} className={`offer-card ${st === 'Live' ? 'live' : ''}`}>
              <div className="offer-top">
                <span className={`offer-state s-${st.replace(/ /g, '').toLowerCase()}`}>{st}</span>
                {normal && normal > o.price ? <span className="offer-off">{Math.round((1 - o.price / normal) * 100)}% OFF</span> : null}
              </div>
              <div className="offer-title">{o.title || "Today's offer"}</div>
              <div className="offer-item">
                {it?.name ?? o.code} · {DUR_LABEL[o.duration] ?? o.duration}
              </div>
              <div className="offer-price">
                {normal ? <s>{normal}</s> : null} <span className="ax-price">{o.price} <AurexIcon size={16} /></span>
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
      {edit ? <OfferDialog offer={edit} items={items} durations={data.durations ?? []} onClose={() => setEdit(null)} onSave={save} /> : null}
    </>
  );
}

function OfferDialog({ offer, items, durations, onClose, onSave }: { offer: Partial<StoreOffer>; items: StoreData['items']; durations: StoreDuration[]; onClose: () => void; onSave: (o: Partial<StoreOffer>) => void }) {
  const [d, setD] = useState(offer);
  const it = items.find((i) => i.code === d.code);
  const durs = durations.filter((x) => !(it?.kind === 'pass' && x.code === 'perm'));
  const dur = durations.find((x) => x.code === d.duration);
  const normal = it && dur ? durPrice(it, dur) : null;
  const bad = !d.code || !d.duration || !d.endsAt || (d.price ?? -1) < 0 || (d.startsAt && d.endsAt && d.startsAt >= d.endsAt);
  return (
    <div className="sd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sd" role="dialog" aria-modal="true" style={{ maxWidth: 560 }}>
        <div className="sd-head">
          <div>
            <div className="sd-kicker">Offer</div>
            <div className="sd-title">{d.id ? 'Edit offer' : 'Create offer'}</div>
          </div>
          <button className="sd-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="sd-form" style={{ padding: 18 }}>
          <label className="field">
            Look on offer
            <select value={d.code} onChange={(e) => setD({ ...d, code: e.target.value })}>
              {items.map((i) => (
                <option key={i.code} value={i.code}>
                  {i.kind} · {i.name} ({i.code})
                </option>
              ))}
            </select>
          </label>
          <div className="sd-two">
            <label className="field">
              Time
              <select value={d.duration} onChange={(e) => setD({ ...d, duration: e.target.value })}>
                {durs.map((x) => (
                  <option key={x.code} value={x.code}>
                    {DUR_LABEL[x.code] ?? x.code}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Offer price (Aurex){normal ? <span className="muted"> · normally {normal}</span> : null}
              <input type="number" min={0} value={d.price ?? 0} onChange={(e) => setD({ ...d, price: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />
            </label>
          </div>
          <div className="sd-two">
            <label className="field">
              Title (English)
              <input maxLength={60} value={d.title ?? ''} onChange={(e) => setD({ ...d, title: e.target.value })} />
            </label>
            <label className="field">
              Title (Telugu)
              <input maxLength={80} value={d.titleTe ?? ''} onChange={(e) => setD({ ...d, titleTe: e.target.value })} />
            </label>
          </div>
          <div className="sd-two">
            <label className="field">
              Starts
              <input type="datetime-local" value={d.startsAt ?? ''} onChange={(e) => setD({ ...d, startsAt: e.target.value })} />
            </label>
            <label className="field">
              Ends
              <input type="datetime-local" value={d.endsAt ?? ''} onChange={(e) => setD({ ...d, endsAt: e.target.value })} />
            </label>
          </div>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={!!d.popup} onChange={(e) => setD({ ...d, popup: e.target.checked })} /> Show as a pop-up when the app opens
          </label>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={d.active !== false} onChange={(e) => setD({ ...d, active: e.target.checked })} /> Offer on
          </label>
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
