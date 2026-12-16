import { describe, expect, it } from 'vitest';
import { settleUp } from './settle';

const totals = (nets: { id: string; net: number }[], seed: number) => {
  const got = new Map<string, number>();
  for (const t of settleUp(nets, seed)) {
    got.set(t.from, (got.get(t.from) ?? 0) - t.amount);
    got.set(t.to, (got.get(t.to) ?? 0) + t.amount);
  }
  return got;
};

describe('settleUp', () => {
  const nets = [
    { id: 'a', net: 150 },
    { id: 'b', net: -100 },
    { id: 'c', net: -50 },
    { id: 'd', net: 30 },
    { id: 'e', net: -30 },
  ];
  it('pays everyone back to even in at most players − 1 payments', () => {
    for (const seed of [0, 1, 2, 3, 99]) {
      const plan = settleUp(nets, seed);
      expect(plan.length).toBeLessThanOrEqual(nets.length - 1);
      const got = totals(nets, seed);
      for (const p of nets) expect(Math.round((got.get(p.id) ?? 0) * 100)).toBe(Math.round(p.net * 100));
    }
  });
  it('two players: the loser pays the winner', () => {
    expect(settleUp([{ id: 'x', net: 75.5 }, { id: 'y', net: -75.5 }])).toEqual([{ from: 'y', to: 'x', amount: 75.5 }]);
  });
  it('nobody owes anything when all are even', () => {
    expect(settleUp([{ id: 'x', net: 0 }, { id: 'y', net: 0 }])).toEqual([]);
  });
});
