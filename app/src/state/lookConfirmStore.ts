import type { ReactNode } from 'react';
import { create } from 'zustand';

/** One look waiting for "Use this?" in Profile → Looks (owner, 2026-12-25: a tap used to apply it at once). */
export interface LookAsk {
  name: string;
  /** a bigger picture of the look in the window */
  preview: ReactNode;
  apply: () => void;
  /** the look is in use: the window asks to stop using it */
  stop?: boolean;
  /** extra "Preview" button (celebrations: the real winner card) */
  onPreview?: () => void;
}

export const useLookConfirmStore = create<{ ask: LookAsk | null; set: (a: LookAsk | null) => void }>((set) => ({
  ask: null,
  set: (ask) => set({ ask }),
}));

export const askLook = (a: LookAsk): void => useLookConfirmStore.getState().set(a);
