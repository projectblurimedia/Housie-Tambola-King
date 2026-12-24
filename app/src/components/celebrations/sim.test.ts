import { describe, expect, it } from 'vitest';
import { REC_STRIDE, SCENE_CODES, record } from './sim';

describe('celebration scenes', () => {
  it('has the 26 picked scenes + 14 theme pack scenes + 15 ultra pack scenes', () => {
    expect(SCENE_CODES.length).toBe(55);
  });
  for (const code of SCENE_CODES) {
    it(`${code} records a playable, bounded scene (phone + store card)`, () => {
      for (const [W, H] of [
        [300, 650],
        [300, 300],
      ]) {
        const a = record(code, W, H);
        const b = record(code, W, H);
        // Same on every phone (seeded).
        expect(b.recs.length).toBe(a.recs.length);
        expect(a.recs.length).toBeLessThanOrEqual(260);
        for (const r of a.recs) {
          expect(r.f.length % REC_STRIDE).toBe(0);
          expect(r.f.every((v) => Number.isFinite(v))).toBe(true);
          expect(r.t0).toBeGreaterThanOrEqual(0);
        }
      }
    });
  }
});
