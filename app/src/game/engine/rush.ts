/**
 * Colour Rush cards, shared with the server (_rush_can). Card = colour × 16 + value: colours 0–3,
 * values 0–9, 10 skip, 11 reverse, 12 draw two; 64 = wild, 65 = wild draw four, 66 = swap hands (one in the
 * deck: played like a wild, the player picks a colour and a player to swap whole hands with).
 */
export const RUSH_WILD = 64;
export const RUSH_WILD4 = 65;
export const RUSH_SWAP = 66;
export type RushValue = number | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4' | 'swap';

export const rushIsWild = (card: number) => card >= 64;
export const rushColor = (card: number) => (card >= 64 ? -1 : Math.floor(card / 16));
export function rushValue(card: number): RushValue {
  if (card === RUSH_WILD) return 'wild';
  if (card === RUSH_WILD4) return 'wild4';
  if (card === RUSH_SWAP) return 'swap';
  const v = card % 16;
  return v === 10 ? 'skip' : v === 11 ? 'reverse' : v === 12 ? 'draw2' : v;
}

export type RushTable = { top: number; color: number; pending?: number; pendingKind?: string | null; stack?: boolean };

/** Can this card go on the table now? */
export function rushCanPlay(s: RushTable, card: number): boolean {
  if ((s.pending ?? 0) > 0) {
    if (s.stack === false) return false;
    return card === RUSH_WILD4 || (card < 64 && card % 16 === 12 && s.pendingKind === '2');
  }
  if (card >= 64) return true;
  return Math.floor(card / 16) === s.color || (s.top < 64 && card % 16 === s.top % 16);
}

/** Sort a hand for showing: by colour, then value, wilds last (keeps each card's server index). */
export function rushSorted(hand: number[]): { card: number; index: number }[] {
  return hand.map((card, index) => ({ card, index })).sort((a, b) => a.card - b.card);
}
