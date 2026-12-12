import { create } from 'zustand';
import type { AurexPack, OwnedLook, Wallet } from '@/services/walletService';

interface WalletState {
  aurex: number;
  owned: OwnedLook[];
  packs: AurexPack[];
  loaded: boolean;
  set: (w: Partial<Wallet>) => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  aurex: 0,
  owned: [],
  packs: [],
  loaded: false,
  set: (w) => set((s) => ({ ...s, ...w, loaded: true })),
}));
