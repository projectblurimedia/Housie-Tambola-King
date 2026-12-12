import { create } from 'zustand';
import type { BlockedPlayer, ReportKind } from '@/services/moderationService';

export interface ModTarget {
  kind: ReportKind;
  targetId: string;
  name: string;
  avatarKey?: string;
  messageId?: number | null;
}

interface ModerationState {
  /** Players I blocked (id → info); their chat lines are hidden on this phone. */
  blocked: Record<string, BlockedPlayer>;
  loaded: boolean;
  /** Open window: report a message / player, confirm a block, or the blocked list. */
  sheet: { type: 'report' | 'block'; target: ModTarget } | { type: 'list' } | null;
  setBlocked: (list: BlockedPlayer[]) => void;
  addBlocked: (p: BlockedPlayer) => void;
  removeBlocked: (id: string) => void;
  open: (sheet: ModerationState['sheet']) => void;
  close: () => void;
}

export const useModerationStore = create<ModerationState>((set) => ({
  blocked: {},
  loaded: false,
  sheet: null,
  setBlocked: (list) => set({ blocked: Object.fromEntries(list.map((b) => [b.userId, b])), loaded: true }),
  addBlocked: (p) => set((s) => ({ blocked: { ...s.blocked, [p.userId]: p } })),
  removeBlocked: (id) =>
    set((s) => {
      const next = { ...s.blocked };
      delete next[id];
      return { blocked: next };
    }),
  open: (sheet) => set({ sheet }),
  close: () => set({ sheet: null }),
}));

export const openReport = (target: ModTarget) => useModerationStore.getState().open({ type: 'report', target });
export const openBlock = (target: ModTarget) => useModerationStore.getState().open({ type: 'block', target });
export const openBlockedList = () => useModerationStore.getState().open({ type: 'list' });
