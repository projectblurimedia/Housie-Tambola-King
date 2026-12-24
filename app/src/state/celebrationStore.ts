import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

/**
 * Every player's chosen winner celebration and app theme (owner, 2026-12-23 / 24): read once per room
 * for its players, so the winner card plays the winner's own celebration and sound, in the winner's
 * own theme, on every phone.
 */
type State = {
  byUser: Record<string, string>;
  themeByUser: Record<string, string>;
  load: (ids: string[]) => Promise<void>;
};
/** Same players asked again only after a minute (a pick changed meanwhile shows on the next game). */
const asked = new Map<string, number>();

export const useCelebrationStore = create<State>((set, get) => ({
  byUser: {},
  themeByUser: {},
  load: async (ids) => {
    const key = [...ids].sort().join(',');
    if (!ids.length || Date.now() - (asked.get(key) ?? 0) < 60_000) return;
    asked.set(key, Date.now());
    const cel: Record<string, string> = {};
    const th: Record<string, string> = {};
    const looks = await supabase.rpc('get_player_looks', { p_ids: ids.slice(0, 60) });
    if (!looks.error) {
      for (const [id, v] of Object.entries((looks.data ?? {}) as Record<string, { c?: string | null; t?: string | null }>)) {
        if (v?.c) cel[id] = v.c;
        if (v?.t) th[id] = v.t;
      }
    } else {
      // Server without get_player_looks yet: celebrations only.
      const { data, error } = await supabase.rpc('get_celebrations', { p_ids: ids.slice(0, 60) });
      if (error) {
        asked.delete(key);
        return;
      }
      Object.assign(cel, (data ?? {}) as Record<string, string>);
    }
    const nextCel = { ...get().byUser };
    const nextTh = { ...get().themeByUser };
    ids.forEach((id) => {
      delete nextCel[id];
      delete nextTh[id];
    });
    set({ byUser: { ...nextCel, ...cel }, themeByUser: { ...nextTh, ...th } });
  },
}));
