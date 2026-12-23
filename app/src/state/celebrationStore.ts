import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

/**
 * Every player's chosen winner celebration (owner, 2026-12-23): read once per room for its players,
 * so the winner card plays the winner's own celebration and sound on every phone.
 */
type State = { byUser: Record<string, string>; load: (ids: string[]) => Promise<void> };
/** Same players asked again only after a minute (a pick changed meanwhile shows on the next game). */
const asked = new Map<string, number>();

export const useCelebrationStore = create<State>((set, get) => ({
  byUser: {},
  load: async (ids) => {
    const key = [...ids].sort().join(',');
    if (!ids.length || Date.now() - (asked.get(key) ?? 0) < 60_000) return;
    asked.set(key, Date.now());
    const { data, error } = await supabase.rpc('get_celebrations', { p_ids: ids.slice(0, 60) });
    if (error) {
      asked.delete(key);
      return;
    }
    const got = (data ?? {}) as Record<string, string>;
    const next = { ...get().byUser };
    ids.forEach((id) => delete next[id]);
    set({ byUser: { ...next, ...got } });
  },
}));
