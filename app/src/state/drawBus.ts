/**
 * Draw & Guess: drawing batches arriving on the party channel ("strokes"), handed straight to the
 * canvas without reloading the game.
 */
export type DrawOp =
  | { t: 's'; id: string; c: string; w: number; i: number; p: number[] }
  | { t: 'f'; id: string; c: string; f: number[]; o?: string }
  | { t: 'u'; id: string }
  | { t: 'c' };
export type DrawBatch = { turn: number; seq: number; prev: number; ops?: DrawOp[] };

const listeners = new Map<string, Set<(b: DrawBatch) => void>>();

export const drawBus = {
  emit(gameId: string, b: DrawBatch) {
    listeners.get(gameId)?.forEach((fn) => fn(b));
  },
  on(gameId: string, fn: (b: DrawBatch) => void) {
    let set = listeners.get(gameId);
    if (!set) listeners.set(gameId, (set = new Set()));
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  },
};
