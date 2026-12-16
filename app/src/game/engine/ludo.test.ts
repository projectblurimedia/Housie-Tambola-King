import { describe, expect, it } from 'vitest';
import { LUDO_TRACK, ludoCell, ludoOptions, ludoPath, ludoSafe, ludoSquare } from './ludo';
import { rushCanPlay, rushSorted, rushValue } from './rush';

describe('ludo board', () => {
  it('has 52 different track squares', () => {
    expect(LUDO_TRACK).toHaveLength(52);
    expect(new Set(LUDO_TRACK.map(([r, c]) => r * 15 + c)).size).toBe(52);
  });
  it('neighbouring squares touch', () => {
    for (let i = 0; i < 52; i++) {
      const [a, b] = LUDO_TRACK[i];
      const [c, d] = LUDO_TRACK[(i + 1) % 52];
      expect(Math.abs(a - c) + Math.abs(b - d) <= 2).toBe(true);
    }
  });
  it('maps sides to their own start square', () => {
    expect(ludoSquare(0, 0)).toBe(0);
    expect(ludoSquare(1, 0)).toBe(13);
    expect(ludoSquare(3, 50)).toBe(37);
    expect(ludoSquare(2, 51)).toBeNull();
    expect(ludoCell(1, 0)).toEqual([1, 8]);
    expect(ludoCell(0, 51)).toEqual([7, 1]);
    expect(ludoCell(0, -1)).toBeNull();
  });
  it('knows the safe squares', () => {
    expect(ludoSafe(13, false)).toBe(true);
    expect(ludoSafe(8, true)).toBe(true);
    expect(ludoSafe(8, false)).toBe(false);
  });
  it('lists legal moves', () => {
    expect(ludoOptions([-1, -1, -1, -1], 5)).toEqual([]);
    expect(ludoOptions([-1, 3, 54, 56], 6).map((o) => o.token)).toEqual([0, 1]);
    expect(ludoOptions([55, -1, -1, -1], 1)).toEqual([{ token: 0, from: 55, to: 56 }]);
    expect(ludoPath(-1, 0)).toEqual([0]);
    expect(ludoPath(3, 6)).toEqual([4, 5, 6]);
  });
});

describe('rush cards', () => {
  it('reads values', () => {
    expect(rushValue(16 + 7)).toBe(7);
    expect(rushValue(32 + 10)).toBe('skip');
    expect(rushValue(65)).toBe('wild4');
  });
  it('matches colour or value', () => {
    const s = { top: 16 + 5, color: 1 };
    expect(rushCanPlay(s, 16 + 9)).toBe(true);
    expect(rushCanPlay(s, 48 + 5)).toBe(true);
    expect(rushCanPlay(s, 48 + 6)).toBe(false);
    expect(rushCanPlay(s, 64)).toBe(true);
    expect(rushCanPlay({ top: 64, color: 2 }, 32 + 3)).toBe(true);
  });
  it('only stacks on a waiting draw', () => {
    const s = { top: 12, color: 0, pending: 2, pendingKind: '2', stack: true };
    expect(rushCanPlay(s, 16 + 12)).toBe(true);
    expect(rushCanPlay(s, 65)).toBe(true);
    expect(rushCanPlay(s, 64)).toBe(false);
    expect(rushCanPlay({ ...s, stack: false }, 65)).toBe(false);
    expect(rushCanPlay({ ...s, pendingKind: '4' }, 16 + 12)).toBe(false);
  });
  it('sorts but keeps indexes', () => {
    expect(rushSorted([65, 3, 20])).toEqual([
      { card: 3, index: 1 },
      { card: 20, index: 2 },
      { card: 65, index: 0 },
    ]);
  });
});
