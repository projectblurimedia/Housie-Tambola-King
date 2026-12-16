import { create } from 'zustand';

export interface CardPlayer {
  userId: string;
  name: string;
  avatarKey?: string | null;
  /** Short lines under the name (score, place, tickets …). */
  chips?: string[];
}

/** One profile card for the whole app (party games, history): tap a player → Add friend / report. */
export const usePlayerCardStore = create<{ player: CardPlayer | null }>(() => ({ player: null }));
export const openPlayerCard = (player: CardPlayer) => usePlayerCardStore.setState({ player });
export const closePlayerCard = () => usePlayerCardStore.setState({ player: null });
