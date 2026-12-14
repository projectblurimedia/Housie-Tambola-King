import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { refreshWallet } from '@/services/billing';

/**
 * Store changes reach the phone at once (owner, 2026-12-14): the server sends a tiny "changed"
 * message on the public topic "store" whenever the admin changes a look, a time, a price, an offer,
 * a plan or an Aurex pack (migration 20270217000001). The phone then reloads the Store data once
 * (many quick edits are gathered into one reload), and again when the app comes back to the front.
 */
export function StoreSync() {
  const qc = useQueryClient();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reload = () => {
      if (timer) clearTimeout(timer);
      // A small random wait so thousands of phones do not all ask at the same moment.
      timer = setTimeout(() => {
        timer = null;
        qc.invalidateQueries({ queryKey: ['store'] });
        qc.invalidateQueries({ queryKey: ['offers'] });
        qc.invalidateQueries({ queryKey: ['premium'] });
        refreshWallet().catch(() => undefined);
      }, 400 + Math.random() * 1600);
    };
    const channel = supabase.channel('store').on('broadcast', { event: 'changed' }, reload).subscribe();
    let last = Date.now();
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' || Date.now() - last < 60_000) return;
      last = Date.now();
      reload();
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
      supabase.removeChannel(channel);
    };
  }, [qc]);
  return null;
}
