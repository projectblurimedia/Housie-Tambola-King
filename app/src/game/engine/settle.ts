/**
 * Settle up a ₹ Amount room: who pays whom so everyone's +/− comes out even, in the fewest payments
 * (at most players − 1). Greedy: the biggest debt pays the biggest credit, the smaller of the two
 * closes, repeat. A seed shuffles who is matched with whom first, so "Another way" gives a different
 * but equally short plan. Amounts are for scoring only — players settle in cash outside the app.
 */
export interface SettleNet {
  id: string;
  net: number;
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

/** Paise, so 0.1 + 0.2 sums stay exact. */
const toPaise = (n: number) => Math.round(Number(n) * 100);

/** Small seeded random (mulberry32), the same plan for the same seed on every phone. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function settleUp(nets: SettleNet[], seed = 0): Transfer[] {
  const owe = nets.filter((p) => toPaise(p.net) < 0).map((p) => ({ id: p.id, left: -toPaise(p.net) }));
  const get = nets.filter((p) => toPaise(p.net) > 0).map((p) => ({ id: p.id, left: toPaise(p.net) }));
  if (seed === 0) {
    // The natural plan: biggest first on both sides.
    owe.sort((a, b) => b.left - a.left);
    get.sort((a, b) => b.left - a.left);
  } else {
    const r = rng(seed);
    for (const list of [owe, get]) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    }
  }
  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < owe.length && j < get.length) {
    const pay = Math.min(owe[i].left, get[j].left);
    if (pay > 0) out.push({ from: owe[i].id, to: get[j].id, amount: pay / 100 });
    owe[i].left -= pay;
    get[j].left -= pay;
    if (owe[i].left === 0) i++;
    if (get[j].left === 0) j++;
  }
  return out;
}
