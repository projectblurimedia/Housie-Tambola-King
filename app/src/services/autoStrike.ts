import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';
import { useSettingsStore } from '@/state/settingsStore';
import { useWalletStore } from '@/state/walletStore';

/**
 * Auto strike is premium (owner, 2026-12-24): free for admins, Premium members and accounts the admin
 * marks; everyone else buys the AUTO pass (24 hours, price set by the admin on the Store page).
 */
export interface AutoStrike { ok: boolean; reason: 'admin' | 'free' | 'premium' | 'pass' | null; until: string | null; price: number | null }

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
  const ok = role === 'admin' || isPremium || !!pass;
  return { ok, reason: role === 'admin' ? 'admin' : isPremium ? 'premium' : pass ? 'pass' : null, until: pass?.expiresAt ?? null, price: 25 };
}
