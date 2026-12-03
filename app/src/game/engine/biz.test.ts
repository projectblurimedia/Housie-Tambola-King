import { describe, expect, it } from 'vitest';
import { BIZ_BOARD, BIZ_COLORS, BIZ_MAPS, bizCell, bizColors, bizGroupTiles, bizRent, bizTileGroup, bizTileName } from './biz';

const world = BIZ_MAPS.world;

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

  it('every map names every place and puts every city in a country', () => {
    for (const map of Object.values(BIZ_MAPS)) {
      expect(map.cities).toHaveLength(22);
      expect(map.groupOf).toHaveLength(22);
      expect(Math.max(...map.groupOf)).toBe(map.groups.length - 1);
      BIZ_BOARD.forEach((t, i) => {
        if (t.k === 'city' || t.k === 'air' || t.k === 'util') expect(bizTileName(map, i)).toBeTruthy();
      });
    }
  });

  it('countries: World 3 cities (2 at the ends), Pairs 2, Quads 4 (3 at the end), Sides one a side', () => {
    const sizes = (m: keyof typeof BIZ_MAPS) => BIZ_MAPS[m].groups.map((_, g) => bizGroupTiles(BIZ_MAPS[m], g).length);
    expect(sizes('world')).toEqual([2, 3, 3, 3, 3, 3, 3, 2]);
    expect(sizes('pairs')).toEqual(Array(11).fill(2));
    expect(sizes('quads')).toEqual([4, 4, 4, 4, 3, 3]);
    expect(sizes('sides')).toEqual([5, 6, 6, 5]);
    // Sides: every country sits on one side of the board
    BIZ_MAPS.sides.groups.forEach((_, g) => expect(new Set(bizGroupTiles(BIZ_MAPS.sides, g).map((i) => bizCell(i).side)).size).toBe(1));
  });

  it('puts the 40 tiles round the edge of an 11 × 11 grid, each in its own cell', () => {
    const cells = BIZ_BOARD.map((_, i) => bizCell(i));
    expect(new Set(cells.map((c) => `${c.col}:${c.row}`)).size).toBe(40);
    expect(cells.every((c) => c.col === 0 || c.col === 10 || c.row === 0 || c.row === 10)).toBe(true);
  });
});

describe('Business rent', () => {
  it('doubles a city with the whole country, then by houses', () => {
    const [a, b] = bizGroupTiles(world, 0);
    const base = (BIZ_BOARD[a] as { rent: number[] }).rent;
    expect(bizRent(world, a, { [a]: 'p1' }, {}, 7)).toBe(base[0]);
    expect(bizRent(world, a, { [a]: 'p1', [b]: 'p1' }, {}, 7)).toBe(base[0] * 2);
    expect(bizRent(world, a, { [a]: 'p1', [b]: 'p1' }, { [a]: 3 }, 7)).toBe(base[3]);
  });

  it('the whole country depends on the map', () => {
    const q = BIZ_MAPS.quads;
    const india = bizGroupTiles(q, 0);
    const owner = Object.fromEntries(india.slice(0, 2).map((i) => [i, 'p1']));
    expect(bizTileGroup(q, india[0])).toBe(0);
    expect(bizRent(q, india[0], owner, {}, 7)).toBe((BIZ_BOARD[india[0]] as { rent: number[] }).rent[0]);
    expect(bizRent(world, india[0], owner, {}, 7)).toBe((BIZ_BOARD[india[0]] as { rent: number[] }).rent[0] * 2);
  });

  it('airports 50 × how many, companies dice × 5 or × 10', () => {
    expect(bizRent(world, 5, { 5: 'p1' }, {}, 7)).toBe(50);
    expect(bizRent(world, 5, { 5: 'p1', 15: 'p1', 25: 'p1', 35: 'p1' }, {}, 7)).toBe(200);
    expect(bizRent(world, 12, { 12: 'p1' }, {}, 12)).toBe(60);
    expect(bizRent(world, 12, { 12: 'p1', 28: 'p1' }, {}, 12)).toBe(120);
  });
});

describe('Business colours', () => {
  it('10 colours; picked ones kept, the rest dealt without sharing', () => {
    expect(BIZ_COLORS).toHaveLength(10);
    const c = bizColors(['a', 'b', 'c'], { b: 'c0' });
    expect(c.b).toBe(BIZ_COLORS[0].color);
    expect(new Set(Object.values(c)).size).toBe(3);
  });
});
