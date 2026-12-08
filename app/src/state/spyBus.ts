/**
 * Find the Spy: "X said — WORD" arriving on the party channel (the 'picked' broadcast carries the
 * word), handed straight to the board so the plate pops up at once — before the game reloads.
 */
export type SpySaid = { userId: string; text: string };

const listeners = new Map<string, Set<(s: SpySaid) => void>>();
const typingListeners = new Map<string, Set<(userId: string) => void>>();

/** "X is typing…" signals for the speaker. */
export const spyTypingBus = {
  emit(gameId: string, userId: string) {
    typingListeners.get(gameId)?.forEach((fn) => fn(userId));
  },
  on(gameId: string, fn: (userId: string) => void) {
    let set = typingListeners.get(gameId);
    if (!set) typingListeners.set(gameId, (set = new Set()));
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  },
};

export const spyBus = {
  emit(gameId: string, s: SpySaid) {
    listeners.get(gameId)?.forEach((fn) => fn(s));
  },
  on(gameId: string, fn: (s: SpySaid) => void) {
    let set = listeners.get(gameId);
    if (!set) listeners.set(gameId, (set = new Set()));
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  },
};
