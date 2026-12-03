import { describe, expect, it } from 'vitest';
import { BIZ_BOARD, BIZ_MAPS, bizCell, bizGroupTiles, bizRent, bizTileName } from './biz';

describe('Business board', () => {
  it('has 32 tiles with the corners in place', () => {
    expect(BIZ_BOARD).toHaveLength(32);
    expect([0, 8, 16, 24].map((i) => BIZ_BOARD[i].k)).toEqual(['start', 'jail', 'rest', 'gojail']);
    expect(BIZ_BOARD.filter((t) => t.k === 'city')).toHaveLength(17);
    expect(BIZ_BOARD.filter((t) => t.k === 'air')).toHaveLength(4);
  });

  it('every map names every city, airport and utility', () => {
    for (const map of Object.values(BIZ_MAPS)) {
      expect(map.cities).toHaveLength(17);
      expect(map.groups).toHaveLength(8);
      BIZ_BOARD.forEach((t, i) => {
        if (t.k === 'city' || t.k === 'air' || t.k === 'util') expect(bizTileName(map, i)).toBeTruthy();
      });
    }
  });

  it('puts the 32 tiles round the edge of a 9 × 9 grid, each in its own cell', () => {
    const cells = BIZ_BOARD.map((_, i) => bizCell(i));
    expect(new Set(cells.map((c) => `${c.col}:${c.row}`)).size).toBe(32);
    expect(cells.every((c) => c.col === 0 || c.col === 8 || c.row === 0 || c.row === 8)).toBe(true);
    expect(bizCell(0)).toEqual({ col: 8, row: 8 });
  });
});

describe('Business rent', () => {
  it('doubles a city with the whole country, then by houses', () => {
    const [a, b] = bizGroupTiles(0);
    const base = (BIZ_BOARD[a] as { rent: number[] }).rent;
    expect(bizRent(a, { [a]: 'p1' }, {}, 7)).toBe(base[0]);
    expect(bizRent(a, { [a]: 'p1', [b]: 'p1' }, {}, 7)).toBe(base[0] * 2);
    expect(bizRent(a, { [a]: 'p1', [b]: 'p1' }, { [a]: 3 }, 7)).toBe(base[3]);
  });

  it('airports 25 × 2^(n−1), utilities dice × 4 or × 10', () => {
    const airs = BIZ_BOARD.map((t, i) => (t.k === 'air' ? i : -1)).filter((i) => i >= 0);
    const owner: Record<string, string> = { [airs[0]]: 'p1', [airs[1]]: 'p1', [airs[2]]: 'p1' };
    expect(bizRent(airs[0], owner, {}, 7)).toBe(100);
    expect(bizRent(10, { 10: 'p1' }, {}, 8)).toBe(32);
    expect(bizRent(10, { 10: 'p1', 27: 'p1' }, {}, 8)).toBe(80);
  });
});
