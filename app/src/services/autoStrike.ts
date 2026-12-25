import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import i18n from '@/localization/i18n';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { walletService } from './walletService';
import { refreshWallet } from './billing';
import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';
import { useSettingsStore } from '@/state/settingsStore';
import { useWalletStore } from '@/state/walletStore';

/**
 * Auto strike is premium (owner, 2026-12-24): free for admins, Premium members and accounts the admin
 * marks; everyone else buys the AUTO pass (24 hours, price set by the admin on the Store page).
 */
export interface AutoStrike { ok: boolean; reason: 'freeForAll' | 'admin' | 'free' | 'premium' | 'pass' | null; until: string | null; price: number | null; /** sold for Aurex (admin switch); off = free for everyone */ paid?: boolean }

export const AUTO_STRIKE_KEY = ['autoStrike'] as const;

export function useAutoStrike(): AutoStrike {
  const role = useSettingsStore((s) => s.lastMe?.role);
  const isPremium = useSettingsStore((s) => !!s.lastMe?.isPremium);
  const owned = useWalletStore((s) => s.owned);
  const q = useQuery({
    queryKey: AUTO_STRIKE_KEY,
    queryFn: async () => unwrap(await supabase.rpc('my_auto_strike')) as AutoStrike,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
  // The pass can run out while the app is open: check its end time here too.
  const pass = owned.find((o) => o.code === 'AUTO' && (!o.expiresAt || new Date(o.expiresAt).getTime() > Date.now()));
  if (q.data) {
    const passLive = q.data.reason !== 'pass' || !q.data.until || new Date(q.data.until).getTime() > Date.now();
    return { ...q.data, ok: q.data.ok && passLive };
  }
  // not loaded yet: Auto strike is free for everyone while the admin's "Auto strike for money" is off
  void role;
  void isPremium;
  return { ok: true, reason: 'freeForAll', until: pass?.expiresAt ?? null, price: 25, paid: false };
}

/** Buys (or adds) 24 hours of Auto strike with Aurex and switches Auto on. Shared by game settings and Profile. */
export function useBuyAutoStrike() {
  const qc = useQueryClient();
  const [buying, setBuying] = useState(false);
  const buy = async (): Promise<boolean> => {
    setBuying(true);
    try {
      await walletService.buyLook('AUTO', '1d');
      await refreshWallet().catch(() => undefined);
      await qc.invalidateQueries({ queryKey: AUTO_STRIKE_KEY });
      useSettingsStore.getState().set({ strikeMode: 'auto' });
      showToast({ variant: 'success', title: i18n.t('game.autoBought') });
      return true;
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
      return false;
    } finally {
      setBuying(false);
    }
  };
  return { buy, buying };
}
