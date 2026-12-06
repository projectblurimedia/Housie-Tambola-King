import { describe, expect, it } from 'vitest';
import { FILL_GRID, floodFill, runsPath, type PaintItem } from './floodFill';

// A closed square outline from 200 to 800.
const square = { c: '#111827', w: 14, p: [200, 200, 800, 200, 800, 800, 200, 800, 200, 200] };
const cells = (runs: number[]) => {
  let n = 0;
  for (let i = 0; i < runs.length; i += 3) n += runs[i + 2] - runs[i + 1] + 1;
  return n;
};

describe('paint bucket', () => {
  it('fills only inside a closed shape', () => {
    const r = floodFill([square], 500, 500, '#EF4444')!;
    expect(r.replaced).toBe('#FFFFFF');
    const n = cells(r.runs);
    // inside ≈ (0.6 × 200)² minus the line, never the whole canvas
    expect(n).toBeGreaterThan(110 * 110);
    expect(n).toBeLessThan(124 * 124);
  });

  it('fills the outside without going in', () => {
    const r = floodFill([square], 50, 50, '#22C55E')!;
    expect(cells(r.runs)).toBeLessThan(FILL_GRID * FILL_GRID - 110 * 110);
  });

  it('a fill can be filled again in another colour, and the same colour does nothing', () => {
    const first = floodFill([square], 500, 500, '#EF4444')!;
    const items = [square, { c: '#EF4444', w: 0, p: [], f: first.runs, o: first.replaced }];
    expect(floodFill(items, 500, 500, '#EF4444')).toBeNull();
    const second = floodFill(items, 500, 500, '#3B82F6')!;
    expect(second.replaced).toBe('#EF4444');
    expect(runsPath(second.runs, 2).startsWith('M')).toBe(true);
    // refilling many times never leaks out of the square
    let all: PaintItem[] = [...items, { c: '#3B82F6', w: 0, p: [], f: second.runs, o: second.replaced }];
    for (const c of ['#22C55E', '#A855F7', '#F97316', '#EC4899']) {
      const r = floodFill(all, 500, 500, c)!;
      expect(cells(r.runs)).toBeLessThan(124 * 124);
      all = [...all, { c, w: 0, p: [], f: r.runs, o: r.replaced }];
    }
  });
  it('a rubbed-out spot is filled with the area round it (erasing removes paint)', () => {
    // The whole canvas yellow, then a rub-out in the middle, then fill the yellow blue.
    const yellow = floodFill([], 500, 500, '#FACC15')!;
    const items: PaintItem[] = [{ c: '#FACC15', w: 0, p: [], f: yellow.runs, o: yellow.replaced }, { c: '#FFFFFF', w: 40, p: [400, 500, 600, 500] }];
    const blue = floodFill(items, 100, 100, '#2563EB')!;
    expect(blue.replaced).toBe('#FACC15');
    const has = (x: number, y: number) => {
      const gx = Math.floor((x / 1000) * FILL_GRID), gy = Math.floor((y / 1000) * FILL_GRID);
      for (let i = 0; i < blue.runs.length; i += 3) if (blue.runs[i] === gy && gx >= blue.runs[i + 1] && gx <= blue.runs[i + 2]) return true;
      return false;
    };
    expect(has(500, 500)).toBe(true);
    expect(cells(blue.runs)).toBe(FILL_GRID * FILL_GRID);
  });
});
