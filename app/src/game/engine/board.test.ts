import { describe, expect, it } from 'vitest';
import { CHAMMA_SAFE, chammaCell, chammaSteps, chammaTarget, seedsValue, snlCell, snlJump, snlSteps } from './board';

describe('snakes & ladders', () => {
  it('lays squares out zig-zag from the bottom-left', () => {
    expect(snlCell(1)).toEqual({ row: 9, col: 0 });
    expect(snlCell(10)).toEqual({ row: 9, col: 9 });
    expect(snlCell(11)).toEqual({ row: 8, col: 9 });
    expect(snlCell(100)).toEqual({ row: 0, col: 0 });
  });
  it('follows ladders and snakes', () => {
    expect(snlJump(4)).toBe(14);
    expect(snlJump(98)).toBe(78);
    expect(snlJump(50)).toBe(50);
  });
  it('walks square by square', () => {
    expect(snlSteps(3, 6)).toEqual([4, 5, 6]);
    expect(snlSteps(97, 97)).toEqual([]);
  });
});

describe('ashta chamma', () => {
  it('starts each side in the middle of its edge', () => {
    expect(chammaCell(0, 0)).toBe(22); // bottom
    expect(chammaCell(1, 0)).toBe(14); // right
    expect(chammaCell(2, 0)).toBe(2); // top
    expect(chammaCell(3, 0)).toBe(10); // left
    expect([0, 1, 2, 3].every((s) => CHAMMA_SAFE.has(chammaCell(s, 0)))).toBe(true);
    expect(chammaCell(2, 24)).toBe(12); // everyone ends in the centre
  });
  it('visits all 25 squares once per side', () => {
    for (let side = 0; side < 4; side++) {
      const cells = new Set(Array.from({ length: 25 }, (_, i) => chammaCell(side, i)));
      expect(cells.size).toBe(25);
    }
  });
  it('enters only on 4 or 8 and circles the outer ring before a cut', () => {
    expect(chammaTarget(-1, 3, false)).toBeNull();
    expect(chammaTarget(-1, 4, false)).toBe(0);
    expect(chammaTarget(-1, 8, true)).toBe(0);
    expect(chammaTarget(14, 4, false)).toBe(2);
    expect(chammaTarget(14, 4, true)).toBe(18);
    expect(chammaTarget(22, 3, true)).toBeNull();
    expect(chammaTarget(24, 1, true)).toBeNull();
  });
  it('walks step by step, wrapping without a cut', () => {
    expect(chammaSteps(14, 2, false)).toEqual([15, 0, 1, 2]);
    expect(chammaSteps(14, 18, true)).toEqual([15, 16, 17, 18]);
    expect(chammaSteps(-1, 0, false)).toEqual([0]);
  });
  it('reads the seeds', () => {
    expect(seedsValue([false, false, false, false])).toBe(8);
    expect(seedsValue([true, false, true, false])).toBe(2);
    expect(seedsValue([true, true, true, true])).toBe(4);
  });
});

describe('snakes & ladders boards', () => {
  it('has 15 boards (5 per level) with upright ladders, no ladder to the top row, no shared ends', async () => {
    const { SNL_BOARDS, snlCell } = await import('./board');
    expect(SNL_BOARDS).toHaveLength(15);
    for (const b of SNL_BOARDS) {
      const ends = [...Object.entries(b.ladders), ...Object.entries(b.snakes)].flat().map(Number);
      expect(new Set(ends).size).toBe(ends.length);
      for (const [f, t] of Object.entries(b.ladders)) {
        expect(t).toBeLessThan(97);
        expect(Math.abs(snlCell(Number(f)).col - snlCell(t).col)).toBeLessThanOrEqual(1);
      }
      expect(Object.entries(b.snakes).filter(([h, t]) => snlCell(t).row - snlCell(Number(h)).row >= 5).length).toBeGreaterThanOrEqual(2);
      // One long snake (6+ rows) and one long ladder (5+ rows) on every board.
      expect(Object.entries(b.snakes).some(([h, t]) => snlCell(t).row - snlCell(Number(h)).row >= 6)).toBe(true);
      expect(Object.entries(b.ladders).some(([f, t]) => snlCell(Number(f)).row - snlCell(t).row >= 5)).toBe(true);
    }
  });
  it('puts more snakes and fewer ladders on harder boards', async () => {
    const { SNL_BOARDS, snlLevelOf } = await import('./board');
    const count = (lvl: string, k: 'snakes' | 'ladders') => Math.max(...SNL_BOARDS.filter((_, i) => snlLevelOf(i) === lvl).map((b) => Object.keys(b[k]).length));
    const least = (lvl: string, k: 'snakes' | 'ladders') => Math.min(...SNL_BOARDS.filter((_, i) => snlLevelOf(i) === lvl).map((b) => Object.keys(b[k]).length));
    expect(count('easy', 'snakes')).toBeLessThan(least('medium', 'snakes'));
    expect(count('medium', 'snakes')).toBeLessThan(least('hard', 'snakes'));
    expect(least('easy', 'ladders')).toBeGreaterThan(count('hard', 'ladders'));
    expect(snlLevelOf(0)).toBe('easy');
    expect(snlLevelOf(14)).toBe('hard');
  });
  it('spreads up to 10 tokens on one square, smaller as more share it', async () => {
    const { shareLayout } = await import('./board');
    expect(shareLayout(1).scale).toBe(1);
    const ten = shareLayout(10);
    expect(ten.offsets).toHaveLength(10);
    expect(ten.scale).toBeLessThan(0.5);
    expect(Math.max(...ten.offsets.map((o) => Math.abs(o.x)))).toBeLessThan(0.5);
  });
});

describe('ashta chamma groups', () => {
  it('lets an 8 bring one or two pawns in, a 4 only one', async () => {
    const { chammaOptions } = await import('./board');
    expect(chammaOptions([-1, -1, -1, -1], 8, false, 0).map((o) => o.count)).toEqual([1, 2]);
    expect(chammaOptions([-1, -1, -1, -1], 4, false, 0).map((o) => o.count)).toEqual([1]);
  });
  it('moves a pair on a plain square together, on an even throw, half as far', async () => {
    const { chammaOptions } = await import('./board');
    // idx 3 is a plain square for side 0: the pair must move together.
    expect(chammaOptions([3, 3, -1, -1], 3, false, 0)).toEqual([]);
    expect(chammaOptions([3, 3, -1, -1], 2, false, 0)).toEqual([{ pawn: 0, count: 2, to: 4 }]);
  });
  it('on a safe square lets me choose one pawn or the group', async () => {
    const { chammaOptions } = await import('./board');
    // idx 0 = the start square (safe): three pawns, throw 3 → one moves 3, or all three move 1.
    expect(chammaOptions([0, 0, 0, -1], 3, false, 0).map((o) => [o.count, o.to])).toEqual([
      [1, 3],
      [3, 1],
    ]);
  });
});
