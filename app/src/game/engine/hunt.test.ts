import { describe, expect, it } from 'vitest';
import { huntPath, huntPointAt, huntTravel, isCorner, tttLine } from './hunt';

describe('Hide & Hunt walking', () => {
  it('matches the server travel times', () => {
    // door → ground corner 0: 2.5 columns × 0.45 + 0.3
    expect(huntTravel(-1, 0)).toBeCloseTo(1.425);
    // ground 0 → second floor 17: (2.5 + 2.5) × 0.45 + 2 × 1.1 + 0.3
    expect(huntTravel(0, 17)).toBeCloseTo(4.75);
    // same floor neighbours
    expect(huntTravel(7, 8)).toBeCloseTo(0.75);
  });

  it('walks along the floor, up the middle stairs, along the next floor', () => {
    const path = huntPath(0, 11);
    expect(path.map((p) => p.p)).toEqual([
      { x: 0, f: 0 },
      { x: 2.5, f: 0 },
      { x: 2.5, f: 1 },
      { x: 5, f: 1 },
    ]);
    expect(huntPointAt(0, 11, 0)).toEqual({ x: 0, f: 0 });
    const mid = huntPointAt(0, 11, 2.5 * 0.45 + 0.55);
    expect(mid.x).toBeCloseTo(2.5);
    expect(mid.f).toBeCloseTo(0.5);
    expect(huntPointAt(0, 11, 99)).toEqual({ x: 5, f: 1 });
  });

  it('knows the corners', () => {
    expect([0, 5, 6, 11, 12, 17].every(isCorner)).toBe(true);
    expect(isCorner(3)).toBe(false);
  });
});

describe('Tic Tac Toe lines', () => {
  it('finds a winning line', () => {
    expect(tttLine([1, 1, 1, 0, 2, 2, 0, 0, 0])).toEqual([0, 1, 2]);
    expect(tttLine([2, 1, 0, 1, 2, 0, 0, 1, 2])).toEqual([0, 4, 8]);
    expect(tttLine([1, 2, 1, 1, 2, 2, 2, 1, 1])).toBeNull();
  });
});
