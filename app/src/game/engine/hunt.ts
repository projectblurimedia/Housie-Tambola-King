/**
 * Hide & Hunt — a fenced apartment compound on 3 floors (30 × 30 tiles each), walking with
 * collisions, stairs and the gun's shot line. 1 unit = 1 tile; x right, y down; f = floor (0–2).
 *
 *  Solid: F fence · # wall · T tree · X furniture · K car · O fountain · V the drop (upper floors)
 *  Hide:  B bush · P plant · G a bush / plant the gun may lie in
 *  Walk:  , grass · . floor · D doorway · = path · : balcony · S the gate (start)
 *  Stairs: ^ up to the next floor · v down (you land on the same tile one floor away)
 * Built by scripts in the repo history (genmap); the server's _hunt_gun_spots lists the same G's.
 */
export const HUNT_FLOORS_MAP = [
  // Floor 0 (ground: garden, car park, fountain, shed)
  [
    'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
    'FGB,,,,BB,,,,,,,,,,,,BB,,,,GBF',
    'FB,,,,,,,,,,,,BB,,,,,,,,,,,,BF',
    'F,,T,,,,,,,,T,,,,T,,,,,,,,T,,F',
    'F,,,,,,,,,,,,,,,,,,,,,,,,,,,,F',
    'F,,,,BB,,,,,,,,,,,,,,,,BB,,,,F',
    'F,,,,B,,##############,,B,,,,F',
    'F,,,,,,,#..P#.^^.#.XX#,,,,,,,F',
    'F,B,,,,,#XX.#...X#...#,,,,,B,F',
    'F,B,,,,,#G..#P...#P.P#,,,,,B,F',
    'F,,,,,,,##D###DD###D##,,,,,,,F',
    'F,,,,,,,#P...........#,,,,,,,F',
    'F,,T,,,,#...........P#,,,,T,,F',
    'F,,,,,,,##D###DD###D##,,,,,,,F',
    'F,,,,,,,#P..#...P#P.P#,,,,,,,F',
    'FB,,BB,,#XX.#X...#...#,,BB,,BF',
    'F,,,,B,,#..P#....#.XX#,,B,,,,F',
    'F,,,,,,,######DD######,,,,,,,F',
    'F,,,,,T,,,,,,,==,,,,,,,T,,,,,F',
    'F,,,,,,,,,,,,,==,,,,,,,,,,,,,F',
    'F,,,,,,,BB,,,,==,,,,BB,,,,,,,F',
    'F,,,,,,,,B,,,OOOO,,,B,,,,,,,,F',
    'F,KK,KK,,,,,,OOOO,,,,,,##D##,F',
    'F,KK,KK,,,,,,,==,,,,,,,#..X#,F',
    'F,,,,,,,,,,BB,==,BB,,,,#...#,F',
    'F,KK,KK,B,,,,,==,,,,,B,#G..#,F',
    'F,KK,KK,,,T,,,==,,,T,,,#####,F',
    'FB,,,,,,,,,,,,==,,,,,,,,,,,,BF',
    'FGB,,,B,,,,,,,SS,,,,,,,B,,,BGF',
    'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  ],
  // Floor 1 (first floor + balconies)
  [
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVV##############VVVVVVVV',
    'VVVVVVVV#..P#.vv.#.XX#VVVVVVVV',
    'VVVVVVVV#XX.#...X#...#VVVVVVVV',
    'VVVVVVVV#P..#P...#P.P#VVVVVVVV',
    'VVVVVVVV##D###DD###D##VVVVVVVV',
    'VVVVVG::DP...........D:::VVVVV',
    'VVVVV:::D...........PD::PVVVVV',
    'VVVVVVVV##D###DD###D##VVVVVVVV',
    'VVVVVVVV#G..#...P#P.G#VVVVVVVV',
    'VVVVVVVV#XX.#X...#...#VVVVVVVV',
    'VVVVVVVV#..P#.^^.#.XX#VVVVVVVV',
    'VVVVVVVV##############VVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  ],
  // Floor 2 (second floor)
  [
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVV##############VVVVVVVV',
    'VVVVVVVV#..P#.PP.#.XX#VVVVVVVV',
    'VVVVVVVV#XX.#...X#...#VVVVVVVV',
    'VVVVVVVV#P..#P...#P.G#VVVVVVVV',
    'VVVVVVVV##D###DD###D##VVVVVVVV',
    'VVVVVP::DP...........D:::VVVVV',
    'VVVVV:::D...........PD::GVVVVV',
    'VVVVVVVV##D###DD###D##VVVVVVVV',
    'VVVVVVVV#P..#...P#P.P#VVVVVVVV',
    'VVVVVVVV#XX.#X...#...#VVVVVVVV',
    'VVVVVVVV#..G#.vv.#.XX#VVVVVVVV',
    'VVVVVVVV##############VVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  ],
] as const;
export const HUNT_FLOORS = HUNT_FLOORS_MAP.length;
export const HUNT_W = HUNT_FLOORS_MAP[0][0].length;
export const HUNT_H = HUNT_FLOORS_MAP[0].length;

/** Where the gun may lie (the server picks one: _hunt_gun_spots). */
export const HUNT_GUN_SPOTS = [
  { f: 0, x: 1.5, y: 1.5 },
  { f: 0, x: 28.5, y: 28.5 },
  { f: 0, x: 27.5, y: 1.5 },
  { f: 0, x: 1.5, y: 28.5 },
  { f: 0, x: 24.5, y: 25.5 },
  { f: 0, x: 9.5, y: 9.5 },
  { f: 1, x: 20.5, y: 14.5 },
  { f: 1, x: 9.5, y: 14.5 },
  { f: 1, x: 5.5, y: 11.5 },
  { f: 2, x: 20.5, y: 9.5 },
  { f: 2, x: 11.5, y: 16.5 },
  { f: 2, x: 24.5, y: 12.5 },
] as const;

export const tileAt = (f: number, x: number, y: number): string => {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  const g = HUNT_FLOORS_MAP[f];
  if (!g || ty < 0 || ty >= HUNT_H || tx < 0 || tx >= HUNT_W) return 'V';
  return g[ty][tx];
};
export const isSolid = (c: string) => 'F#TXKOV'.includes(c);
export const isHide = (c: string) => c === 'B' || c === 'P' || c === 'G';
/** Standing in a bush / behind a plant (its centre is inside one). */
export const inBush = (f: number, x: number, y: number) => isHide(tileAt(f, x, y));

/** The gate: everyone starts here (ground floor), a little apart. */
export function spawnPoint(index: number): { x: number; y: number } {
  const ring = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5];
  return { x: 15 + ring[index % ring.length] * 0.6, y: 28.5 };
}

/** Body radius (tiles). */
export const BODY = 0.3;
/** Tiles a second: on open ground / through a bush. */
export const SPEED = 3.4;
export const BUSH_SPEED = 2;

const blocked = (f: number, x: number, y: number) =>
  isSolid(tileAt(f, x - BODY, y - BODY)) || isSolid(tileAt(f, x + BODY, y - BODY)) || isSolid(tileAt(f, x - BODY, y + BODY)) || isSolid(tileAt(f, x + BODY, y + BODY));

/** One step of walking: slides along walls (x and y tried apart). dx / dy = −1…1 (the move pad). */
export function walk(f: number, pos: { x: number; y: number }, dx: number, dy: number, dt: number): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return pos;
  const k = Math.min(1, len);
  const speed = (inBush(f, pos.x, pos.y) ? BUSH_SPEED : SPEED) * k * dt;
  const ux = (dx / len) * speed;
  const uy = (dy / len) * speed;
  let { x, y } = pos;
  if (!blocked(f, x + ux, y)) x += ux;
  if (!blocked(f, x, y + uy)) y += uy;
  return { x, y };
}

/**
 * Stairs: stepping onto ^ takes you up, onto v down — once per step onto them (you arrive on the
 * other floor's stair tile and must step off before it can take you back).
 */
export function stairs(f: number, pos: { x: number; y: number }, onStair: boolean): { f: number; onStair: boolean } {
  const c = tileAt(f, pos.x, pos.y);
  if (c !== '^' && c !== 'v') return { f, onStair: false };
  if (onStair) return { f, onStair: true };
  const to = c === '^' ? f + 1 : f - 1;
  if (to < 0 || to >= HUNT_FLOORS) return { f, onStair: true };
  return { f: to, onStair: true };
}

/** How far a shot flies (tiles) and how close it must pass to hit. */
export const SHOT_RANGE = 8;
export const HIT_RADIUS = 0.5;

/**
 * A shot on floor f from (x, y) in direction (dx, dy): flies until a wall / tree / furniture or its
 * range, and hits the first target it passes (bushes and plants do not stop it).
 */
export function shoot(
  f: number,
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
    const c = tileAt(f, x, y);
    if (isSolid(c) && c !== 'V') return { end: { x, y }, hit: null };
    const t = targets.find((p) => Math.hypot(p.x - x, p.y - y) <= HIT_RADIUS);
    if (t) return { end: { x: t.x, y: t.y }, hit: t.id };
  }
  return { end: { x: from.x + ux * SHOT_RANGE, y: from.y + uy * SHOT_RANGE }, hit: null };
}

/** The hunter sees someone hidden in a bush / behind a plant only this close (tiles). */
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
