import { Platform, TurboModuleRegistry } from 'react-native';
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';
import { useSessionStore } from '@/state/sessionStore';

type Gma = typeof import('react-native-google-mobile-ads');
export type AdKey = 'home_banner' | 'lists_banner' | 'between_games' | 'coins_reward';

export interface AdConfig {
  enabled: boolean;
  testMode: boolean;
  units: Record<string, { unitId: string; on: boolean }>;
  interstitial: { everyGames?: number; minMinutes?: number };
  rewarded: { perDay: number; coins: number[]; today: number; next: number | null };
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
}
export const useAdsStore = create<AdsState>(() => ({ config: null, ready: false, personalized: false }));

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
  if (!config.enabled || useAdsStore.getState().ready) return;
  if (!starting) {
    starting = (async () => {
      let personalized = false;
      try {
        const info = await m.AdsConsent.gatherConsent();
        if (!info.canRequestAds) return;
        const choices = await m.AdsConsent.getUserChoices().catch(() => null);
        personalized = !!choices?.selectPersonalisedAds;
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

/** The unit to load for a placement, or null when it is off (test IDs in test mode). */
export function unitFor(key: AdKey): string | null {
  const m = gma();
  const { config, ready } = useAdsStore.getState();
  if (!m || !config?.enabled || !ready) return null;
  const u = config.units[key];
  if (!u?.on) return null;
  if (config.testMode || !u.unitId) {
    return key === 'between_games' ? m.TestIds.INTERSTITIAL : key === 'coins_reward' ? m.TestIds.REWARDED : m.TestIds.ADAPTIVE_BANNER;
  }
  return u.unitId;
}

export const requestOptions = () => ({ requestNonPersonalizedAdsOnly: !useAdsStore.getState().personalized });

// ── Interstitial between games: every N finished games and at least M minutes apart ──
let gamesSince = 0;
let lastShown = 0;
const shownFor = new Set<string>();
export function afterGame(gameId: string): void {
  if (shownFor.has(gameId)) return;
  shownFor.add(gameId);
  gamesSince++;
  const m = gma();
  const unit = unitFor('between_games');
  const cfg = useAdsStore.getState().config?.interstitial ?? {};
  if (!m || !unit) return;
  if (gamesSince < (cfg.everyGames ?? 3) || Date.now() - lastShown < (cfg.minMinutes ?? 10) * 60_000) return;
  const ad = m.InterstitialAd.createForAdRequest(unit, requestOptions());
  const off = ad.addAdEventListener(m.AdEventType.LOADED, () => {
    off();
    gamesSince = 0;
    lastShown = Date.now();
    ad.show().catch(() => undefined);
  });
  ad.load();
}

// ── Rewarded: coins are given by the server (AdMob → admob-ssv), never by the phone ──
export function showRewarded(): Promise<'earned' | 'closed' | 'failed'> {
  const m = gma();
  const unit = unitFor('coins_reward');
  const uid = useSessionStore.getState().session?.user.id;
  if (!m || !unit || !uid) return Promise.resolve('failed');
  return new Promise((resolve) => {
    let earned = false;
    const ad = m.RewardedAd.createForAdRequest(unit, { ...requestOptions(), serverSideVerificationOptions: { userId: uid, customData: String(Date.now()) } });
    const subs = [
      ad.addAdEventListener(m.RewardedAdEventType.LOADED, () => ad.show().catch(() => done('failed'))),
      ad.addAdEventListener(m.RewardedAdEventType.EARNED_REWARD, () => (earned = true)),
      ad.addAdEventListener(m.AdEventType.CLOSED, () => done(earned ? 'earned' : 'closed')),
      ad.addAdEventListener(m.AdEventType.ERROR, () => done('failed')),
    ];
    function done(r: 'earned' | 'closed' | 'failed') {
      subs.forEach((s) => s());
      resolve(r);
    }
    ad.load();
  });
}
