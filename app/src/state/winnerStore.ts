import { create } from 'zustand';
import { prizeOrder, PrizeType } from '@/game/engine/ticket';
import type { Winner } from '@/types/api';

export interface PrizeWin {
  prize: PrizeType;
  amount: number;
  winners: Winner[];
  /** Party games (owner, 2026-12-27: the Housie winner card for every game): shown instead of the prize name. */
  label?: string;
  /** Party games: the gold pill text (coins won) — none when absent. */
  pill?: string;
  /** Party games: which game (its winner music, no Housie ticket on the card). */
  party?: string;
}

export interface WinnerAnnouncement {
  /** gameId:callIndex — everything won on the same called number is one card. */
  id: string;
  gameId: string;
  /** When the card was created: wins arriving moments later join it instead of a new card. */
  at: number;
  items: PrizeWin[];
  /** A look preview (Profile / Store): play exactly this celebration on the real winner card. */
  preview?: string;
}

const MERGE_WINDOW_MS = 4000;

/**
 * Queue of winner announcements shown on every phone in the room. Prizes completed on the
 * same called number (e.g. Line 3 + Full Housie) merge into one card instead of showing one
 * after the other; a shared prize arriving again (first winner, then both) replaces its item.
 */
interface WinnerState {
  queue: WinnerAnnouncement[];
  announce: (a: PrizeWin & { gameId: string; callIndex: number }) => void;
  dismiss: () => void;
  clear: () => void;
  /** A party game's winner card (same card as Housie, the game's name in place of the prize). */
  announceParty: (id: string, item: PrizeWin) => void;
  /** Show the real winner card with this celebration (me as the Full Housie winner). */
  previewWin: (kind: string, me: Winner) => void;
}

export const useWinnerStore = create<WinnerState>((set) => ({
  queue: [],
  announce: ({ gameId, callIndex, ...win }) =>
    set((s) => {
      const id = `${gameId}:${callIndex}`;
      const now = Date.now();
      // Same number, or the same game within a few seconds (numbers pause after a win, so
      // nothing else can have been called) — e.g. Last Line + Full Housie on one card.
      const at = s.queue.findIndex((q) => q.id === id || (q.gameId === gameId && now - q.at < MERGE_WINDOW_MS));
      if (at < 0) return { queue: [...s.queue, { id, gameId, at: now, items: [win] }] };
      const entry = s.queue[at];
      const items = [...entry.items.filter((i) => i.prize !== win.prize), win].sort((a, b) => prizeOrder(a.prize) - prizeOrder(b.prize));
      const queue = s.queue.slice();
      queue[at] = { ...entry, items };
      return { queue };
    }),
  announceParty: (id, item) => set((s) => (s.queue.some((q) => q.id === id) ? s : { queue: [...s.queue, { id, gameId: id, at: Date.now(), items: [item] }] })),
  dismiss: () => set((s) => ({ queue: s.queue.slice(1) })),
  clear: () => set({ queue: [] }),
  previewWin: (kind, me) =>
    set(() => ({ queue: [{ id: `preview:${Date.now()}`, gameId: 'preview', at: Date.now(), items: [{ prize: 'full_house', amount: 500, winners: [me] }], preview: kind }] })),
}));
