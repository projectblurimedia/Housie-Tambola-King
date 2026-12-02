/**
 * Hide & Hunt — the compound map, walking with collisions and the gun's shot line.
 * Top-down tiles, 1 unit = 1 tile. Positions are tile coordinates (x right, y down).
 *
 *  F fence (nobody goes outside)   # wall   T tree      → solid
 *  B bush (walk through slowly, hides you)   G bush where the gun may lie
 *  , grass   . floor (rooms)   D doorway   S the gate where everyone starts
 */
export const HUNT_MAP = [
  'FFFFFFFFFFFFFFFFFFFFFF',
  'FGB,,,T,,,BB,,,T,,,BGF',
  'FBB,,,,,,,,,,,,,,,,BBF',
  'F,,,,,,,BB,,BB,,,,,,,F',
  'F,T,################,F',
  'F,,,#G....#..#....G#,F',
  'F,,,#.BB..#..#..BB.#,F',
  'F,,,#.....D..D.....#,F',
  'F,,,#.....#..#.....#,F',
  'F,,,###D###..###D###,F',
  'F,,,#.B...#..#...B.#,F',
  'F,,,#G...BD..DB...G#,F',
  'F,,,#.....#..#.....#,F',
  'F,T,#####.#..#.#####,F',
  'F,,,,,,,,,,,,,,,,,,,,F',
  'FBB,,T,,BBB,,BBB,,T,BF',
  'FBBB,,,,BGB,,BGB,,,BBF',
  'F,,,,,,,,,,,,,,,,,,,,F',
  'F,T,,BB,,,,,,,,BB,,T,F',
  'F,,,,BB,,,,S,,,,BB,,,F',
  'FGB,,,,,,,,,,,,,,,,BGF',
  'FFFFFFFFFFFFFFFFFFFFFF',
] as const;
export const HUNT_W = HUNT_MAP[0].length;
export const HUNT_H = HUNT_MAP.length;

/** The 10 bushes the gun may lie in (the server picks one: _hunt_gun_spots). */
export const HUNT_GUN_SPOTS = [
  { x: 1.5, y: 1.5 },
  { x: 20.5, y: 1.5 },
  { x: 5.5, y: 5.5 },
  { x: 18.5, y: 5.5 },
  { x: 5.5, y: 11.5 },
  { x: 18.5, y: 11.5 },
  { x: 9.5, y: 16.5 },
  { x: 14.5, y: 16.5 },
  { x: 1.5, y: 20.5 },
  { x: 20.5, y: 20.5 },
] as const;

export const tileAt = (x: number, y: number) => {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (ty < 0 || ty >= HUNT_H || tx < 0 || tx >= HUNT_W) return 'F';
  return HUNT_MAP[ty][tx];
};
export const isSolid = (c: string) => c === 'F' || c === '#' || c === 'T';
export const isBush = (c: string) => c === 'B' || c === 'G';
/** Standing in a bush (its centre is inside one). */
export const inBush = (x: number, y: number) => isBush(tileAt(x, y));

/** The gate: everyone starts here, a little apart. */
export function spawnPoint(index: number): { x: number; y: number } {
  for (let y = 0; y < HUNT_H; y++) {
    const x = HUNT_MAP[y].indexOf('S');
    if (x >= 0) {
      const ring = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5];
      return { x: x + 0.5 + ring[index % ring.length] * 0.6, y: y + 0.5 };
    }
  }
  return { x: 11, y: 19 };
}

/** Body radius (tiles). */
export const BODY = 0.3;
/** Tiles a second: on open ground / through a bush. */
export const SPEED = 3.2;
export const BUSH_SPEED = 2;

const blocked = (x: number, y: number) =>
  isSolid(tileAt(x - BODY, y - BODY)) || isSolid(tileAt(x + BODY, y - BODY)) || isSolid(tileAt(x - BODY, y + BODY)) || isSolid(tileAt(x + BODY, y + BODY));

/** One step of walking: slides along walls (x and y tried apart). dx / dy = −1…1 (joystick). */
export function walk(pos: { x: number; y: number }, dx: number, dy: number, dt: number): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return pos;
  const k = Math.min(1, len);
  const speed = (inBush(pos.x, pos.y) ? BUSH_SPEED : SPEED) * k * dt;
  const ux = (dx / len) * speed;
  const uy = (dy / len) * speed;
  let { x, y } = pos;
  if (!blocked(x + ux, y)) x += ux;
  if (!blocked(x, y + uy)) y += uy;
  return { x, y };
}

/** How far a shot flies (tiles) and how close it must pass to hit. */
export const SHOT_RANGE = 7;
export const HIT_RADIUS = 0.5;

/**
 * A shot from (x, y) in direction (dx, dy): flies until a wall / tree / fence or its range, and
 * hits the first target it passes (bushes do not stop it — that is how hiders are found).
 */
export function shoot(
  from: { x: number; y: number },
  dir: { x: number; y: number },
  targets: { id: string; x: number; y: number }[],
): { end: { x: number; y: number }; hit: string | null } {
  const len = Math.hypot(dir.x, dir.y) || 1;
  const ux = dir.x / len;
  const uy = dir.y / len;
  for (let d = 0.35; d <= SHOT_RANGE; d += 0.1) {
    const x = from.x + ux * d;
    const y = from.y + uy * d;
    if (isSolid(tileAt(x, y))) return { end: { x, y }, hit: null };
    const t = targets.find((p) => Math.hypot(p.x - x, p.y - y) <= HIT_RADIUS);
    if (t) return { end: { x: t.x, y: t.y }, hit: t.id };
  }
  return { end: { x: from.x + ux * SHOT_RANGE, y: from.y + uy * SHOT_RANGE }, hit: null };
}

/** The hunter sees a hider hidden in a bush only this close (tiles). */
export const SEE_IN_BUSH = 1.6;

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
