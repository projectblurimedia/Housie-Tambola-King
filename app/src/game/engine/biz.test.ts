import { describe, expect, it } from 'vitest';
import { BIZ_BOARD, BIZ_MAPS, bizCell, bizGroupTiles, bizRent, bizTileName } from './biz';

describe('Business board', () => {
  it('has 40 tiles, 10 a side, START top-left', () => {
    expect(BIZ_BOARD).toHaveLength(40);
    expect([0, 10, 20, 30].map((i) => BIZ_BOARD[i].k)).toEqual(['start', 'jail', 'vacation', 'gojail']);
    expect(BIZ_BOARD.filter((t) => t.k === 'city')).toHaveLength(22);
    expect(bizCell(0)).toEqual({ col: 0, row: 0, side: 'corner' });
  });

  it('has an airport in the middle of every side, two companies, treasures, surprises, taxes', () => {
    expect([5, 15, 25, 35].every((i) => BIZ_BOARD[i].k === 'air')).toBe(true);
    expect(BIZ_BOARD.filter((t) => t.k === 'util')).toHaveLength(2);
    expect(BIZ_BOARD.filter((t) => t.k === 'treasure').length).toBeGreaterThanOrEqual(3);
    expect(BIZ_BOARD.filter((t) => t.k === 'surprise').length).toBeGreaterThanOrEqual(3);
    expect(BIZ_BOARD.filter((t) => t.k === 'tax')).toHaveLength(2);
  });

  it('every map names every city, airport and company', () => {
    for (const map of Object.values(BIZ_MAPS)) {
      expect(map.cities).toHaveLength(22);
      expect(map.groups).toHaveLength(8);
      BIZ_BOARD.forEach((t, i) => {
        if (t.k === 'city' || t.k === 'air' || t.k === 'util') expect(bizTileName(map, i)).toBeTruthy();
      });
    }
  });

  it('puts the 40 tiles round the edge of an 11 × 11 grid, each in its own cell', () => {
    const cells = BIZ_BOARD.map((_, i) => bizCell(i));
    expect(new Set(cells.map((c) => `${c.col}:${c.row}`)).size).toBe(40);
    expect(cells.every((c) => c.col === 0 || c.col === 10 || c.row === 0 || c.row === 10)).toBe(true);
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

  it('airports 50 × how many, companies dice × 5 or × 10', () => {
    expect(bizRent(5, { 5: 'p1' }, {}, 7)).toBe(50);
    expect(bizRent(5, { 5: 'p1', 15: 'p1', 25: 'p1', 35: 'p1' }, {}, 7)).toBe(200);
    expect(bizRent(12, { 12: 'p1' }, {}, 12)).toBe(60);
    expect(bizRent(12, { 12: 'p1', 28: 'p1' }, {}, 12)).toBe(120);
  });
});
