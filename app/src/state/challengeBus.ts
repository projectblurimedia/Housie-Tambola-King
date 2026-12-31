import { create } from 'zustand';

/**
 * Something that may move a challenge on just happened (a daily bonus ad was claimed, a game ended):
 * ChallengeWatch reloads the challenges after a short wait and shows what changed.
 */
interface ChallengeBus {
  tick: number;
  bump: () => void;
}

export const useChallengeBus = create<ChallengeBus>((set) => ({
  tick: 0,
  bump: () => set((s) => ({ tick: s.tick + 1 })),
}));

export const bumpChallenges = () => useChallengeBus.getState().bump();
