/**
 * Hide & Hunt — the building and walking times. Mirrors the server's _hunt_travel exactly, so a
 * walk drawn on a phone ends the moment the server counts the arrival.
 *
 * 3 floors × 6 spots: spot = floor × 6 + column (0–5 ground, 6–11 first, 12–17 second).
 * The door (−1) and the stairs are in the middle of every floor (column 2.5).
 */
export const HUNT_FLOORS = 3;
export const HUNT_COLS = 6;
export const HUNT_SPOTS = HUNT_FLOORS * HUNT_COLS;
/** The gun lies in one of these (both ends of every floor). */
export const HUNT_CORNERS = [0, 5, 6, 11, 12, 17] as const;
export const HUNT_DOOR = -1;
const MID = 2.5;
const PER_COL = 0.45;
const PER_FLOOR = 1.1;
const SETTLE = 0.3;

export const floorOf = (spot: number) => (spot < 0 ? 0 : Math.floor(spot / HUNT_COLS));
export const colOf = (spot: number) => (spot < 0 ? MID : spot % HUNT_COLS);
export const isCorner = (spot: number) => (HUNT_CORNERS as readonly number[]).includes(spot);

/** Seconds to walk from one spot to another (the same as the server). */
export function huntTravel(from: number, to: number): number {
  const ff = floorOf(from);
  const tf = floorOf(to);
  const fx = colOf(from);
  const tx = colOf(to);
  if (ff === tf) return Math.abs(fx - tx) * PER_COL + SETTLE;
  return (Math.abs(fx - MID) + Math.abs(tx - MID)) * PER_COL + Math.abs(ff - tf) * PER_FLOOR + SETTLE;
}

/** A point of a walk: column (0–5, 2.5 = stairs) and floor (fractional on the stairs). */
export type HuntPoint = { x: number; f: number };

/** The walk as corner points with the time each is reached (along the floor, up / down the stairs, along the floor). */
export function huntPath(from: number, to: number): { p: HuntPoint; t: number }[] {
  const start = { x: colOf(from), f: floorOf(from) };
  const end = { x: colOf(to), f: floorOf(to) };
  const pts: { p: HuntPoint; t: number }[] = [{ p: start, t: 0 }];
  let t = 0;
  if (start.f === end.f) {
    t += Math.abs(start.x - end.x) * PER_COL;
    pts.push({ p: end, t });
  } else {
    t += Math.abs(start.x - MID) * PER_COL;
    pts.push({ p: { x: MID, f: start.f }, t });
    t += Math.abs(start.f - end.f) * PER_FLOOR;
    pts.push({ p: { x: MID, f: end.f }, t });
    t += Math.abs(end.x - MID) * PER_COL;
    pts.push({ p: end, t });
  }
  return pts;
}

/** Where a walker is `elapsed` seconds into a walk (stops at the end). */
export function huntPointAt(from: number, to: number, elapsed: number): HuntPoint {
  const pts = huntPath(from, to);
  if (elapsed <= 0) return pts[0].p;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (elapsed <= b.t) {
      const k = b.t === a.t ? 1 : (elapsed - a.t) / (b.t - a.t);
      return { x: a.p.x + (b.p.x - a.p.x) * k, f: a.p.f + (b.p.f - a.p.f) * k };
    }
  }
  return pts[pts.length - 1].p;
}

/** Tic Tac Toe: the 8 lines; returns the winning line (cell indexes) or null. */
export const TTT_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export function tttLine(board: readonly number[]): number[] | null {
  for (const l of TTT_LINES) {
    const v = board[l[0]];
    if (v && v === board[l[1]] && v === board[l[2]]) return [...l];
  }
  return null;
}
