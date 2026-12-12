import { useState } from 'react';
import { errorText, rpc } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { NotReady, useStore, type AdSettings, type StorePlan } from './PremiumPage';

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
        Prepare the plans and prices here. They turn on together with Google Play Billing (one new app build after the Play review).
        Premium = every look + no ads while active. Remove ads = no banners, full-screen ads or sponsored cards.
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
        <strong>Live from app version 1.2.0.</strong> Ads never show during a live game, number calling, check rounds or winner cards.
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
                const coins = Array.from({ length: perDay }, (_, i) => ads.rewarded.coins[i] ?? 50 * (i + 1));
                set({ rewarded: { perDay, coins } });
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
              Up to {ads.rewarded.coins.reduce((a, b) => a + b, 0)} coins a day. Coins are only for play — never sold or cashed out.
            </span>
          </div>
        </div>
      </div>
      <button className="btn" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : 'Save ad settings'}
      </button>
    </>
  );
}
