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
}
export interface Wallet {
  aurex: number;
  owned: OwnedLook[];
  packs: AurexPack[];
}

/** Aurex wallet (migration 20270205000001_aurex_notify_ads). Aurex is added only by the server. */
export const walletService = {
  async get(): Promise<Wallet> {
    return unwrap(await supabase.rpc('my_wallet')) as Wallet;
  },
  async buyLook(code: string): Promise<{ owned: boolean; already?: boolean; aurex: number }> {
    return unwrap(await supabase.rpc('buy_store_item', { p_code: code })) as { owned: boolean; already?: boolean; aurex: number };
  },
  /** Google checks the purchase, the server credits it once and consumes it. */
  async verifyPurchase(productId: string, purchaseToken: string): Promise<{ credited?: boolean; already?: boolean; added?: number; aurex?: number; pending?: boolean }> {
    return callFunction('verify-purchase', { productId, purchaseToken });
  },
};
