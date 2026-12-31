import { BackHandler, Platform, TurboModuleRegistry } from 'react-native';
import { bumpChallenges } from '@/state/challengeBus';
import { useEffect } from 'react';
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';
import { useSessionStore } from '@/state/sessionStore';

type Gma = typeof import('react-native-google-mobile-ads');
export type AdKey = 'home_banner' | 'lists_banner' | 'between_games' | 'coins_reward' | 'list_native';

export interface AdConfig {
  enabled: boolean;
  testMode: boolean;
  units: Record<string, { unitId: string; on: boolean }>;
  /** Premium or a Remove ads pass: no ads at all (the server also says enabled = false). */
  noAds?: boolean;
  interstitial: { everyGames?: number; minMinutes?: number; onCreateJoin?: boolean };
  rewarded: { perDay: number; coins: number[]; today: number; next: number | null; resets?: number; resetAurex?: number; maxResets?: number };
  /** Sponsored cards in lists: the first after N items, then every M. */
  sponsored?: { firstAfter?: number; repeatEvery?: number };
}

let mod: Gma | null | undefined;
/** AdMob, only when this app build has it (1.2.0+). */
export function gma(): Gma | null {
  if (mod !== undefined) return mod;
  mod = Platform.OS !== 'web' && TurboModuleRegistry.get('RNGoogleMobileAdsModule') ? (require('react-native-google-mobile-ads') as Gma) : null;
  return mod;
}

interface AdsState {
  config: AdConfig | null;
  ready: boolean; // consent asked + SDK started
  personalized: boolean;
  /** A watched rewarded ad waiting for its "Claim reward" tap: the coins it pays (before / after = today's count). */
  pending: { coins: number; before: number } | null;
  /** Which card asks "Claim your reward?" right after the ad (one window, not one per card). */
  ask: string | null;
}
export const useAdsStore = create<AdsState>(() => ({ config: null, ready: false, personalized: false, pending: null, ask: null }));

let starting: Promise<void> | null = null;
let loadedAt = 0;

/** Settings from the admin site (ad_settings), then consent (UMP) and the SDK — once. */
export async function startAds(force = false): Promise<void> {
  const m = gma();
  if (!m || !useSessionStore.getState().session) return;
  if (!force && Date.now() - loadedAt < 30 * 60_000 && useAdsStore.getState().config) return;
  loadedAt = Date.now();
  const config = unwrap(await supabase.rpc('get_ad_config')) as AdConfig;
  useAdsStore.setState({ config });
  // Switched off (admin) or no-ads: drop an ad that was loaded ahead, so nothing plays.
  if (!config.enabled || config.noAds) {
    act = null;
    useActionAdStore.setState({ ready: false });
  }
  if (!config.enabled || useAdsStore.getState().ready) return;
  if (!starting) {
    starting = (async () => {
      let personalized = false;
      try {
        const info = await m.AdsConsent.gatherConsent();
        if (!info.canRequestAds) return;
        // Outside the EEA / UK (India and most players) no consent applies, so ads may be personalised.
        // Asking only for non-personalised ads there got almost no banner / native ads (no fill).
        const gdpr = info.status === 'NOT_REQUIRED' ? false : await m.AdsConsent.getGdprApplies().catch(() => true);
        if (!gdpr) personalized = true;
        else {
          const choices = await m.AdsConsent.getUserChoices().catch(() => null);
          personalized = !!choices?.selectPersonalisedAds;
        }
      } catch {
        // Consent form failed to load (offline): non-personalised ads only.
      }
      await m.default().initialize();
      useAdsStore.setState({ ready: true, personalized });
    })().finally(() => {
      starting = null;
    });
  }
  await starting;
}

/**
 * A live ad that fails to load is written once per session to the admin site's Crashes page
 * ("AdMob home_banner: 3 no-fill …"), so the reason (no fill, app not approved yet, bad unit id) can be seen.
 */
export function noteAdFail(key: AdKey, e: unknown): void {
  if (useAdsStore.getState().config?.testMode) return;
  const err = e as { code?: string | number; message?: string } | undefined;
  // "No ad right now" is normal (new app, few ads for this audience) and filled the Crashes page:
  // only real faults (bad unit id, app not approved, internal errors) are written (owner, 2026-12-26).
  const text = `${err?.code ?? ''} ${err?.message ?? ''}`;
  if (/no-fill|no fill|lack of ad inventory|Too many recently failed/i.test(text)) return;
  const msg = `AdMob ${key}: ${err?.code ?? ''} ${err?.message ?? String(e)}`.slice(0, 300);
  import('./crashReporter').then((c) => c.reportCrash(new Error(msg))).catch(() => undefined);
}

/** Wait before trying a failed banner / sponsored ad again: 30 s, 60 s, 2 min, 4 min, then stop. */
export function adRetryDelay(tries: number): number | null {
  return tries < 4 ? 30_000 * 2 ** tries : null;
}

/** The unit to load for a placement, or null when it is off (test IDs in test mode). */
export function unitFor(key: AdKey): string | null {
  const m = gma();
  const { config, ready } = useAdsStore.getState();
  if (!m || !config?.enabled || !ready) return null;
  // Premium / Remove-ads pass: no banners, sponsored cards or full-screen ads — the daily bonus stays (it is the player's choice).
  if (config.noAds && key !== 'coins_reward') return null;
  const u = config.units[key];
  if (!u?.on) return null;
  // Live mode without a unit id = no ad (never Google's test ads to real players).
  if (!config.testMode && !u.unitId) return null;
  if (config.testMode) {
    return key === 'between_games' ? m.TestIds.INTERSTITIAL : key === 'coins_reward' ? m.TestIds.REWARDED : key === 'list_native' ? m.TestIds.NATIVE : m.TestIds.ADAPTIVE_BANNER;
  }
  return u.unitId;
}

/** A sponsored slot inside a list (its number keeps each card's ad stable). */
export interface SponsoredSlot {
  sponsored: number;
}

/**
 * Mixes sponsored slots into a list: after the first N items, then every M (admin Ads page);
 * a list shorter than N gets one after its last item.
 */
export function withSponsored<T>(items: T[]): Array<T | SponsoredSlot> {
  const { config, ready } = useAdsStore.getState();
  if (!ready || !config?.enabled || config.noAds || !config.units.list_native?.on || !gma()) return items;
  const first = Math.max(1, config.sponsored?.firstAfter ?? 3);
  const every = Math.max(2, config.sponsored?.repeatEvery ?? 6);
  const out: Array<T | SponsoredSlot> = [];
  let n = 0;
  items.forEach((it, i) => {
    out.push(it);
    const done = i + 1;
    if (done === first || (done > first && (done - first) % every === 0)) out.push({ sponsored: n++ });
  });
  // A short list (fewer than N items) still gets one card, after its last item.
  if (items.length > 0 && items.length < first) out.push({ sponsored: n++ });
  return out;
}

export const isSponsored = (x: unknown): x is SponsoredSlot => typeof x === 'object' && x !== null && 'sponsored' in x;

export const requestOptions = () => ({ requestNonPersonalizedAdsOnly: !useAdsStore.getState().personalized });

/**
 * While a full-screen ad is up (and a moment after it closes) the phone's Back button must not reach
 * the app: closing an ad with Back also popped the screen under it — "joined, then it went back".
 */
function holdBack(): () => void {
  const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
  return () => setTimeout(() => sub.remove(), 900);
}

// ── Interstitial between games: every N finished games and at least M minutes apart ──
let gamesSince = 0;
let lastShown = 0;
const shownFor = new Set<string>();
const played = new Set<string>();
/** This phone watched / played this game live — only those games may end with an ad (not history). */
export function markPlayed(gameId: string): void {
  played.add(gameId);
}
export function afterGame(gameId: string): void {
  if (shownFor.has(gameId) || !played.has(gameId)) return;
  shownFor.add(gameId);
  bumpChallenges(); // a played game may move a challenge on
  gamesSince++;
  const m = gma();
  const unit = unitFor('between_games');
  const conf = useAdsStore.getState().config;
  const cfg = conf?.interstitial ?? {};
  // The admin's main switch and no-ads passes count here too (this check was missing).
  if (!m || !unit || !conf?.enabled || conf.noAds) return;
  if (gamesSince < (cfg.everyGames ?? 3) || Date.now() - lastShown < (cfg.minMinutes ?? 10) * 60_000) return;
  const ad = m.InterstitialAd.createForAdRequest(unit, requestOptions());
  const off = ad.addAdEventListener(m.AdEventType.LOADED, () => {
    off();
    gamesSince = 0;
    lastShown = Date.now();
    const release = holdBack();
    const offs = [ad.addAdEventListener(m.AdEventType.CLOSED, () => (offs.forEach((o) => o()), release())), ad.addAdEventListener(m.AdEventType.ERROR, () => (offs.forEach((o) => o()), release()))];
    ad.show().catch(() => (offs.forEach((o) => o()), release()));
  });
  ad.load();
}

// ── Full-screen ad on Create / Join (owner, 2026-12-16: ads only when a game is created / joined or
// after it ends — never in the middle). The ad is loaded ahead, the button shows an "AD" tag while
// one is ready, and it plays right after the create / join succeeds, before the game opens.
interface ActionAd {
  ad: ReturnType<Gma['InterstitialAd']['createForAdRequest']>;
  loaded: boolean;
  at: number;
}
let act: ActionAd | null = null;
export const useActionAdStore = create<{ ready: boolean }>(() => ({ ready: false }));
function actionAllowed(): boolean {
  const c = useAdsStore.getState().config;
  const cfg = c?.interstitial ?? {};
  return !!c?.enabled && !c.noAds && !!cfg.onCreateJoin && Date.now() - lastShown >= (cfg.minMinutes ?? 10) * 60_000;
}
export function preloadActionAd(): void {
  const m = gma();
  const unit = unitFor('between_games');
  if (!m || !unit || !actionAllowed()) {
    useActionAdStore.setState({ ready: false });
    return;
  }
  if (act && Date.now() - act.at < 50 * 60_000 && (act.loaded || Date.now() - act.at < 60_000)) {
    useActionAdStore.setState({ ready: act.loaded });
    return;
  }
  const cur: ActionAd = { ad: m.InterstitialAd.createForAdRequest(unit, requestOptions()), loaded: false, at: Date.now() };
  act = cur;
  cur.ad.addAdEventListener(m.AdEventType.LOADED, () => {
    cur.loaded = true;
    if (act === cur) useActionAdStore.setState({ ready: actionAllowed() });
  });
  cur.ad.addAdEventListener(m.AdEventType.ERROR, (e: unknown) => {
    noteAdFail('between_games', e);
    if (act === cur) {
      act = null;
      useActionAdStore.setState({ ready: false });
    }
  });
  cur.ad.load();
}
/** Plays the loaded ad (if any and allowed) and resolves once it is closed — then the game opens. */
export function showActionAd(): Promise<void> {
  const m = gma();
  const cur = act;
  if (!m || !cur?.loaded || !actionAllowed()) return Promise.resolve();
  act = null;
  useActionAdStore.setState({ ready: false });
  lastShown = Date.now();
  return new Promise((resolve) => {
    let done = false;
    const offs: (() => void)[] = [];
    const release = holdBack();
    const finish = () => {
      if (done) return;
      done = true;
      offs.forEach((o) => o());
      release();
      // Open the game a beat after the ad has gone, so no stray Back lands on the new screen.
      setTimeout(resolve, 250);
    };
    offs.push(cur.ad.addAdEventListener(m.AdEventType.CLOSED, finish));
    offs.push(cur.ad.addAdEventListener(m.AdEventType.ERROR, finish));
    cur.ad.show().catch(finish);
    setTimeout(finish, 120_000);
  });
}
/** True while a Create / Join button should show its "AD" tag (loads one when the screen opens). */
export function useActionAd(): boolean {
  const ready = useActionAdStore((st) => st.ready);
  const cfg = useAdsStore((st) => st.config);
  useEffect(() => {
    preloadActionAd();
  }, [cfg]);
  return ready && !!cfg?.enabled && !cfg.noAds;
}

// ── Rewarded: coins are given by the server (AdMob → admob-ssv), never by the phone ──
interface Preloaded {
  ad: ReturnType<Gma['RewardedAd']['createForAdRequest']>;
  unit: string;
  at: number;
  loaded: boolean;
  failed: boolean;
  waiters: ((ok: boolean) => void)[];
  off: (() => void)[];
}
let rw: Preloaded | null = null;

/**
 * Loads the next rewarded ad in the background (Daily bonus / Coins window open), so a tap shows
 * it at once instead of waiting for it to load. Kept up to 50 min (AdMob keeps an ad ~1 h).
 */
export function preloadRewarded(): void {
  const m = gma();
  const unit = unitFor('coins_reward');
  const uid = useSessionStore.getState().session?.user.id;
  if (!m || !unit || !uid) return;
  if (rw && !rw.failed && rw.unit === unit && Date.now() - rw.at < 50 * 60_000) return;
  rw?.off.forEach((o) => o());
  const ad = m.RewardedAd.createForAdRequest(unit, { ...requestOptions(), serverSideVerificationOptions: { userId: uid, customData: String(Date.now()) } });
  const r: Preloaded = { ad, unit, at: Date.now(), loaded: false, failed: false, waiters: [], off: [] };
  r.off = [
    ad.addAdEventListener(m.RewardedAdEventType.LOADED, () => {
      r.loaded = true;
      r.waiters.splice(0).forEach((w) => w(true));
    }),
    ad.addAdEventListener(m.AdEventType.ERROR, (e: unknown) => {
      noteAdFail('coins_reward', e);
      r.failed = true;
      r.waiters.splice(0).forEach((w) => w(false));
    }),
  ];
  rw = r;
  ad.load();
}

/** Shows a rewarded ad (the preloaded one, else loads one — at most 15 s). */
export async function showRewarded(): Promise<'earned' | 'closed' | 'failed'> {
  const m = gma();
  if (!m) return 'failed';
  preloadRewarded();
  const r: Preloaded | null = rw as Preloaded | null;
  if (!r) return 'failed';
  if (!r.loaded) {
    const ok = await new Promise<boolean>((res) => {
      if (r.failed) return res(false);
      r.waiters.push(res);
      setTimeout(() => res(false), 15_000);
    });
    if (!ok) {
      if (rw === r) {
        r.off.forEach((o) => o());
        rw = null;
      }
      return 'failed';
    }
  }
  if (rw === r) rw = null; // this one is used up
  const used = r;
  return new Promise((resolve) => {
    let earned = false;
    const subs = [
      r.ad.addAdEventListener(m.RewardedAdEventType.EARNED_REWARD, () => (earned = true)),
      r.ad.addAdEventListener(m.AdEventType.CLOSED, () => done(earned ? 'earned' : 'closed')),
      r.ad.addAdEventListener(m.AdEventType.ERROR, () => done('failed')),
    ];
    let finished = false;
    function done(x: 'earned' | 'closed' | 'failed') {
      if (finished) return;
      finished = true;
      subs.forEach((s) => s());
      used.off.forEach((o) => o());
      resolve(x);
      setTimeout(preloadRewarded, 800); // the next step's ad starts loading at once
    }
    r.ad.show().catch(() => done('failed'));
  });
}

/**
 * Test mode only: Google's sample test ads never send AdMob's server callback to us, so the
 * server lets the phone claim a watched test ad (claim_test_ad_reward; refused in live mode).
 */
export async function claimTestReward(): Promise<boolean> {
  if (!useAdsStore.getState().config?.testMode) return false;
  const { data } = await supabase.rpc('claim_test_ad_reward');
  return !!(data as { granted?: boolean } | null)?.granted;
}
