import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';
import { callFunction } from './functions';

export interface AurexPack {
  productId: string;
  aurex: number;
  bonus: number;
  price: number;
}
export interface OwnedLook {
  code: string;
  kind: string;
  key: string | null;
  /** null = for good; else the look is mine until then. */
  expiresAt?: string | null;
}
/** A time a look can be bought for (admin: which are on sale + the default price factor). */
export type DurationCode = '1d' | '1w' | '1m' | '3m' | '6m' | '1y' | 'perm';
export interface StoreDuration {
  code: DurationCode;
  days: number | null;
  factor: number;
  /** Store-wide switch (an item may override it: StoreItem.durOn). Missing = on. */
  active?: boolean;
}
export interface Wallet {
  aurex: number;
  owned: OwnedLook[];
  packs: AurexPack[];
  durations?: StoreDuration[];
}
export interface StoreOffer {
  id: string;
  code: string;
  kind: string;
  key: string | null;
  duration: DurationCode;
  price: number;
  was: number | null;
  title: string | null;
  titleTe: string | null;
  name: string | null;
  nameTe: string | null;
  endsAt: string;
  popup: boolean;
  /** Every time on offer with its offer price (migration 20270218000001); older servers send only duration / price. */
  prices?: { duration: DurationCode; price: number; was: number | null }[];
}

export const DEFAULT_DURATIONS: StoreDuration[] = [
  { code: '1d', days: 1, factor: 0.1 },
  { code: '1w', days: 7, factor: 0.3 },
  { code: '1m', days: 30, factor: 0.6 },
  { code: 'perm', days: null, factor: 1 },
];

/** Aurex wallet (migrations 20270205000001, 20270214000001). Aurex is added only by the server. */
export const walletService = {
  async get(): Promise<Wallet> {
    return unwrap(await supabase.rpc('my_wallet')) as Wallet;
  },
  /** Buy a look for a time (or for good); an offer sets its own time and price. */
  async buyLook(code: string, duration: DurationCode = 'perm', offer?: string | null): Promise<{ owned: boolean; already?: boolean; aurex: number; expiresAt?: string | null }> {
    return unwrap(await supabase.rpc('buy_store_item', { p_code: code, p_duration: duration, p_offer: offer ?? null })) as { owned: boolean; already?: boolean; aurex: number; expiresAt?: string | null };
  },
  async offers(): Promise<StoreOffer[]> {
    return (unwrap(await supabase.rpc('get_offers')) as StoreOffer[]) ?? [];
  },
  /** Start today's bonus ads again (all watched) for Aurex. */
  async resetBonus(): Promise<{ aurex: number; resets: number }> {
    return unwrap(await supabase.rpc('reset_daily_bonus')) as { aurex: number; resets: number };
  },
  /** Google checks the purchase, the server credits it once and consumes it. */
  async verifyPurchase(productId: string, purchaseToken: string): Promise<{ credited?: boolean; already?: boolean; added?: number; aurex?: number; pending?: boolean }> {
    return callFunction('verify-purchase', { productId, purchaseToken });
  },
};
