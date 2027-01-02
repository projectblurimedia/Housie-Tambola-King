import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PublicParty, ShowItem } from '@/services/partyService';

export interface CustomCategory {
  id: string;
  title: string;
  items: ShowItem[];
}

/** Show categories this phone's player made (kept on the phone, sent to a game when chosen). */
export const usePartyStore = create<{
  categories: CustomCategory[];
  save: (c: CustomCategory) => void;
  remove: (id: string) => void;
  /** Public games I created or joined from the public list: the server leaves them out of
   *  get_public_parties, so the game's page adds them to Public games itself (owner, 2027-01-02). */
  myPublic: Record<string, PublicParty & { at: number }>;
  rememberPublic: (g: PublicParty) => void;
  forgetPublic: (ids: string[]) => void;
}>()(
  persist(
    (set) => ({
      categories: [],
      save: (c) => set((s) => ({ categories: [c, ...s.categories.filter((x) => x.id !== c.id)].slice(0, 12) })),
      remove: (id) => set((s) => ({ categories: s.categories.filter((x) => x.id !== id) })),
      myPublic: {},
      rememberPublic: (g) =>
        set((s) => {
          const cut = Date.now() - 24 * 3600 * 1000;
          const keep = Object.fromEntries(Object.entries(s.myPublic).filter(([, v]) => v.at > cut));
          return { myPublic: { ...keep, [g.id]: { ...g, at: Date.now() } } };
        }),
      forgetPublic: (ids) =>
        set((s) => {
          if (!ids.some((id) => s.myPublic[id])) return s;
          const next = { ...s.myPublic };
          for (const id of ids) delete next[id];
          return { myPublic: next };
        }),
    }),
    { name: 'party-storage', storage: createJSONStorage(() => AsyncStorage), partialize: ({ categories, myPublic }) => ({ categories, myPublic }) },
  ),
);
