import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import i18n from '@/localization/i18n';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useWalletStore } from '@/state/walletStore';
import { useSessionStore } from '@/state/sessionStore';
import { walletService } from './walletService';

type Iap = typeof import('expo-iap');
type Purchase = import('expo-iap').Purchase;

let mod: Iap | null | undefined;
/** Google Play Billing, only when this app build has it (1.2.0+, Android). */
export function iap(): Iap | null {
  if (mod !== undefined) return mod;
  mod = Platform.OS === 'android' && requireOptionalNativeModule('ExpoIap') ? (require('expo-iap') as Iap) : null;
  return mod;
}
export const billingAvailable = () => iap() !== null;

let connected: Promise<boolean> | null = null;
const handled = new Set<string>();

export async function refreshWallet(): Promise<void> {
  const w = await walletService.get();
  useWalletStore.getState().set(w);
}

/** Send one Play purchase to the server; finish it on the phone once the server has it. */
async function settle(p: Purchase, quiet: boolean): Promise<void> {
  const token = (p as { purchaseToken?: string | null }).purchaseToken;
  if (!token || handled.has(token)) return;
  if (p.purchaseState === 'pending') {
    if (!quiet) showToast({ variant: 'info', title: i18n.t('aurex.pending') });
    return;
  }
  handled.add(token);
  try {
    const r = await walletService.verifyPurchase(p.productId, token);
    if (r.pending) {
      handled.delete(token);
      if (!quiet) showToast({ variant: 'info', title: i18n.t('aurex.pending') });
      return;
    }
    // The server already consumed it; this only clears the phone's queue (may say "already consumed").
    await iap()?.finishTransaction({ purchase: p, isConsumable: true }).catch(() => undefined);
    await refreshWallet().catch(() => undefined);
    if (r.credited && r.added) showToast({ variant: 'prize', title: i18n.t('aurex.added', { count: r.added }) });
  } catch (e) {
    handled.delete(token); // try again next time the shop opens / the app starts
    if (!quiet) showToast({ variant: 'error', title: errorMessage(e) });
  }
}

/** Connects once, listens for purchases and finishes any purchase left from last time. */
export function connectBilling(): Promise<boolean> {
  const m = iap();
  if (!m) return Promise.resolve(false);
  if (!connected) {
    connected = (async () => {
      try {
        await m.initConnection();
        m.purchaseUpdatedListener((p) => void settle(p, false));
        m.purchaseErrorListener((e) => {
          if (m.isUserCancelledError(e)) return;
          showToast({ variant: 'error', title: i18n.t('aurex.failed') });
        });
        const left = await m.getAvailablePurchases().catch(() => [] as Purchase[]);
        for (const p of left) await settle(p, true);
        return true;
      } catch {
        connected = null;
        return false;
      }
    })();
  }
  return connected;
}

/** Play's own prices (in the player's currency) for our packs. */
export async function playPrices(ids: string[]): Promise<Record<string, string>> {
  const m = iap();
  if (!m || !ids.length || !(await connectBilling())) return {};
  try {
    const list = (await m.fetchProducts({ skus: ids, type: 'in-app' })) ?? [];
    return Object.fromEntries((list as { id: string; displayPrice: string }[]).map((p) => [p.id, p.displayPrice]));
  } catch {
    return {};
  }
}

export async function buyPack(productId: string): Promise<void> {
  const m = iap();
  if (!m) throw new Error('BILLING_UNAVAILABLE');
  if (!(await connectBilling())) throw new Error('BILLING_UNAVAILABLE');
  const uid = useSessionStore.getState().session?.user.id;
  // Tie the purchase to this account: the server refuses it for anyone else.
  await m.requestPurchase({ request: { google: { skus: [productId], obfuscatedAccountId: uid ?? null } }, type: 'in-app' });
}
