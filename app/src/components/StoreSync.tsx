import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { refreshWallet } from '@/services/billing';
import { startAds } from '@/services/ads';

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
        qc.invalidateQueries({ queryKey: ['autoStrike'] });
        qc.invalidateQueries({ queryKey: ['challenges'] });
        refreshWallet().catch(() => undefined);
      }, 400 + Math.random() * 1600);
    };
    // Ad settings changed in the admin site (e.g. ads switched off): reload them at once.
    const onChange = (msg: { payload?: { table?: string } }) => {
      if (msg?.payload?.table === 'ad_settings') setTimeout(() => startAds(true).catch(() => undefined), Math.random() * 1500);
      else reload();
    };
    const channel = supabase.channel('store').on('broadcast', { event: 'changed' }, onChange).subscribe();
    let last = Date.now();
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' || Date.now() - last < 60_000) return;
      last = Date.now();
      reload();
      startAds(true).catch(() => undefined);
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
      supabase.removeChannel(channel);
    };
  }, [qc]);
  return null;
}
