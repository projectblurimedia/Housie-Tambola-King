/**
 * Royal Pachisi rules shared with the server (_ludo_options / _ludo_square / _ludo_safe).
 * Token progress: -1 = yard, 0–50 = round the track (0 = own start), 51–55 = own home column,
 * 56 = home. Track square = (side × 13 + progress) mod 52.
 */
export const LUDO_HOME = 56;
export const LUDO_STARTS = [0, 13, 26, 39];
export const LUDO_STARS = [8, 21, 34, 47];

/** The 52 track squares on the 15 × 15 board as [row, col], square 0 = side 0's start. */
export const LUDO_TRACK: [number, number][] = (() => {
  const t: [number, number][] = [];
  for (let c = 1; c <= 5; c++) t.push([6, c]);
  for (let r = 5; r >= 0; r--) t.push([r, 6]);
  t.push([0, 7]);
  for (let r = 0; r <= 5; r++) t.push([r, 8]);
  for (let c = 9; c <= 14; c++) t.push([6, c]);
  t.push([7, 14]);
  for (let c = 14; c >= 9; c--) t.push([8, c]);
  for (let r = 9; r <= 14; r++) t.push([r, 8]);
  t.push([14, 7]);
  for (let r = 14; r >= 9; r--) t.push([r, 6]);
  for (let c = 5; c >= 0; c--) t.push([8, c]);
  t.push([7, 0]);
  t.push([6, 0]);
  return t;
})();

/** Each side's home column (progress 51–55) as [row, col]. */
export const LUDO_HOME_COL: [number, number][][] = [
  [1, 2, 3, 4, 5].map((c) => [7, c] as [number, number]),
  [1, 2, 3, 4, 5].map((r) => [r, 7] as [number, number]),
  [13, 12, 11, 10, 9].map((c) => [7, c] as [number, number]),
  [13, 12, 11, 10, 9].map((r) => [r, 7] as [number, number]),
];

/** Top-left cell of each side's 6 × 6 yard. */
export const LUDO_YARD: [number, number][] = [
  [0, 0],
  [0, 9],
  [9, 9],
  [9, 0],
];

export const ludoSquare = (side: number, prog: number): number | null => (prog >= 0 && prog <= 50 ? (side * 13 + prog) % 52 : null);
export const ludoSafe = (square: number, stars: boolean) => LUDO_STARTS.includes(square) || (stars && LUDO_STARS.includes(square));

/** The cell [row, col] of a token on the track / home column; null in the yard or home. */
export function ludoCell(side: number, prog: number): [number, number] | null {
  if (prog >= 0 && prog <= 50) return LUDO_TRACK[(side * 13 + prog) % 52];
  if (prog >= 51 && prog <= 55) return LUDO_HOME_COL[side][prog - 51];
  return null;
}

export type LudoOption = { token: number; from: number; to: number };

/** Legal moves for a roll (same as the server's _ludo_options). */
export function ludoOptions(tokens: number[], roll: number): LudoOption[] {
  const out: LudoOption[] = [];
  tokens.forEach((p, i) => {
    if (p === -1) {
      if (roll === 6) out.push({ token: i, from: -1, to: 0 });
    } else if (p < LUDO_HOME && p + roll <= LUDO_HOME) out.push({ token: i, from: p, to: p + roll });
  });
  return out;
}

/** The progress steps a token walks through (from → to), for the move animation. */
export function ludoPath(from: number, to: number): number[] {
  if (from === -1) return [0];
  const out: number[] = [];
  for (let p = from + 1; p <= to; p++) out.push(p);
  return out;
}
