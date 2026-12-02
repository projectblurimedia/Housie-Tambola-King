import { describe, expect, it } from 'vitest';
import { HUNT_FLOORS, HUNT_FLOORS_MAP, HUNT_GUN_SPOTS, HUNT_H, HUNT_W, inBush, shoot, spawnPoint, stairs, tileAt, tttLine, walk } from './hunt';

describe('Hide & Hunt map', () => {
  it('is 3 floors of 30 × 30, the ground floor fenced in', () => {
    expect(HUNT_FLOORS).toBe(3);
    expect(HUNT_W).toBe(30);
    expect(HUNT_H).toBe(30);
    expect(HUNT_FLOORS_MAP.every((f) => f.length === HUNT_H && f.every((r) => r.length === HUNT_W))).toBe(true);
    const g = HUNT_FLOORS_MAP[0];
    expect(g[0]).toMatch(/^F+$/);
    expect(g[HUNT_H - 1]).toMatch(/^F+$/);
    expect(g.every((r) => r[0] === 'F' && r[HUNT_W - 1] === 'F')).toBe(true);
  });

  it('lists every gun spot (same as the server) and each one hides you', () => {
    const fromMap: { f: number; x: number; y: number }[] = [];
    HUNT_FLOORS_MAP.forEach((g, f) => g.forEach((r, y) => [...r].forEach((c, x) => c === 'G' && fromMap.push({ f, x: x + 0.5, y: y + 0.5 }))));
    const key = (p: { f: number; x: number; y: number }) => `${p.f}:${p.x}:${p.y}`;
    expect(fromMap.map(key).sort()).toEqual(HUNT_GUN_SPOTS.map(key).sort());
    expect(HUNT_GUN_SPOTS.every((p) => inBush(p.f, p.x, p.y))).toBe(true);
    // Every floor has at least one gun spot.
    expect(new Set(HUNT_GUN_SPOTS.map((p) => p.f)).size).toBe(3);
  });

  it('every up stair has a down stair on the same tile one floor up', () => {
    for (let f = 0; f < HUNT_FLOORS - 1; f++) {
      HUNT_FLOORS_MAP[f].forEach((r, y) =>
        [...r].forEach((c, x) => {
          if (c === '^') expect(HUNT_FLOORS_MAP[f + 1][y][x]).toBe('v');
        }),
      );
    }
  });

  it('starts everyone at the gate on the ground floor', () => {
    const s = spawnPoint(0);
    expect(tileAt(0, s.x, s.y)).toBe('S');
  });
});

describe('walking', () => {
  it('cannot walk through the fence, walls or off a balcony', () => {
    let p = { x: 1.5, y: 14.5 };
    for (let i = 0; i < 60; i++) p = walk(0, p, -1, 0, 0.05);
    expect(p.x).toBeGreaterThan(1.29);
    let q = { x: 5.5, y: 7.5 };
    for (let i = 0; i < 80; i++) q = walk(0, q, 1, 0, 0.05);
    expect(q.x).toBeLessThan(8);
    let b = { x: 6.5, y: 11.5 };
    for (let i = 0; i < 80; i++) b = walk(1, b, -1, 0, 0.05);
    expect(b.x).toBeGreaterThan(5);
  });

  it('is slower inside a bush', () => {
    const open = walk(0, { x: 10.5, y: 19.5 }, 1, 0, 0.1);
    const bush = walk(0, { x: 8.5, y: 20.5 }, 0, 1, 0.1);
    expect(open.x - 10.5).toBeGreaterThan(bush.y - 20.5);
  });

  it('takes the stairs up and down, once per step onto them', () => {
    const up = stairs(0, { x: 14.5, y: 7.5 }, false);
    expect(up).toEqual({ f: 1, onStair: true });
    expect(stairs(1, { x: 14.5, y: 7.5 }, true)).toEqual({ f: 1, onStair: true });
    expect(stairs(1, { x: 14.5, y: 8.5 }, true)).toEqual({ f: 1, onStair: false });
    expect(stairs(1, { x: 14.5, y: 7.5 }, false)).toEqual({ f: 0, onStair: true });
    expect(stairs(1, { x: 14.5, y: 16.5 }, false)).toEqual({ f: 2, onStair: true });
  });
});

describe('shooting', () => {
  it('hits the first person on the line, even in a bush', () => {
    const r = shoot(0, { x: 12.5, y: 19.5 }, { x: -1, y: 0 }, [
      { id: 'far', x: 4.5, y: 19.5 },
      { id: 'near', x: 9.5, y: 19.5 },
    ]);
    expect(r.hit).toBe('near');
  });

  it('is stopped by a wall', () => {
    const r = shoot(0, { x: 4.5, y: 11.5 }, { x: 1, y: 0 }, [{ id: 'inside', x: 10.5, y: 11.5 }]);
    expect(r.hit).toBeNull();
    expect(r.end.x).toBeLessThan(9);
  });
});

describe('Tic Tac Toe lines', () => {
  it('finds a winning line', () => {
    expect(tttLine([1, 1, 1, 0, 2, 2, 0, 0, 0])).toEqual([0, 1, 2]);
    expect(tttLine([2, 1, 0, 1, 2, 0, 0, 1, 2])).toEqual([0, 4, 8]);
    expect(tttLine([1, 2, 1, 1, 2, 2, 2, 1, 1])).toBeNull();
  });
});
