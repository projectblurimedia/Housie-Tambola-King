import { describe, expect, it } from 'vitest';
import { HUNT_GUN_SPOTS, HUNT_H, HUNT_MAP, HUNT_W, inBush, shoot, spawnPoint, tileAt, tttLine, walk } from './hunt';

describe('Hide & Hunt map', () => {
  it('is a closed 22 × 22 compound', () => {
    expect(HUNT_W).toBe(22);
    expect(HUNT_H).toBe(22);
    expect(HUNT_MAP.every((r) => r.length === HUNT_W)).toBe(true);
    expect(HUNT_MAP[0]).toMatch(/^F+$/);
    expect(HUNT_MAP[HUNT_H - 1]).toMatch(/^F+$/);
    expect(HUNT_MAP.every((r) => r[0] === 'F' && r[HUNT_W - 1] === 'F')).toBe(true);
  });

  it('lists every gun bush (same as the server) and they are bushes', () => {
    const fromMap: { x: number; y: number }[] = [];
    HUNT_MAP.forEach((r, y) => [...r].forEach((c, x) => c === 'G' && fromMap.push({ x: x + 0.5, y: y + 0.5 })));
    expect(fromMap).toEqual([...HUNT_GUN_SPOTS]);
    expect(HUNT_GUN_SPOTS.every((p) => inBush(p.x, p.y))).toBe(true);
  });

  it('starts everyone at the gate on open ground', () => {
    const s = spawnPoint(0);
    expect(tileAt(s.x, s.y)).toBe('S');
  });
});

describe('walking', () => {
  it('cannot walk through the fence or walls', () => {
    let p = { x: 1.5, y: 14.5 };
    for (let i = 0; i < 60; i++) p = walk(p, -1, 0, 0.05);
    expect(p.x).toBeGreaterThan(1.29);
    let q = { x: 3.5, y: 7.5 };
    for (let i = 0; i < 60; i++) q = walk(q, 1, 0, 0.05);
    expect(q.x).toBeLessThan(4);
  });

  it('is slower inside a bush', () => {
    const open = walk({ x: 11.5, y: 17.5 }, 1, 0, 0.1);
    const bush = walk({ x: 9.5, y: 15.5 }, 0, 1, 0.1);
    expect(open.x - 11.5).toBeGreaterThan(bush.y - 15.5);
  });
});

describe('shooting', () => {
  it('hits the first person on the line, even in a bush', () => {
    const r = shoot({ x: 11.5, y: 17.5 }, { x: -1, y: 0 }, [
      { id: 'far', x: 6.5, y: 17.5 },
      { id: 'near', x: 9.5, y: 17.5 },
    ]);
    expect(r.hit).toBe('near');
  });

  it('is stopped by a wall', () => {
    const r = shoot({ x: 2.5, y: 7.5 }, { x: 1, y: 0 }, [{ id: 'inside', x: 6.5, y: 7.5 }]);
    expect(r.hit).toBeNull();
    expect(r.end.x).toBeLessThan(5);
  });
});

describe('Tic Tac Toe lines', () => {
  it('finds a winning line', () => {
    expect(tttLine([1, 1, 1, 0, 2, 2, 0, 0, 0])).toEqual([0, 1, 2]);
    expect(tttLine([2, 1, 0, 1, 2, 0, 0, 1, 2])).toEqual([0, 4, 8]);
    expect(tttLine([1, 2, 1, 1, 2, 2, 2, 1, 1])).toBeNull();
  });
});
