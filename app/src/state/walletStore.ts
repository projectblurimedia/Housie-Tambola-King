import { create } from 'zustand';
import { DEFAULT_DURATIONS, type AurexPack, type OwnedLook, type StoreDuration, type Wallet } from '@/services/walletService';

interface WalletState {
  aurex: number;
  owned: OwnedLook[];
  packs: AurexPack[];
  durations: StoreDuration[];
  loaded: boolean;
  set: (w: Partial<Wallet>) => void;
  reset: () => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  aurex: 0,
  owned: [],
  packs: [],
  durations: DEFAULT_DURATIONS,
  loaded: false,
  set: (w) => set((s) => ({ ...s, ...w, durations: w.durations?.length ? w.durations : s.durations, loaded: true })),
  reset: () => set({ aurex: 0, owned: [], packs: [], durations: DEFAULT_DURATIONS, loaded: false }),
}));
