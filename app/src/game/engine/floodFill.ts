/**
 * Paint-bucket fill for Draw & Guess (owner, 2026-12-03). The canvas is vector strokes (0–1000), so a
 * fill is worked out on a FILL_GRID × FILL_GRID grid: every stroke / earlier fill is painted into it in
 * order, then the touching cells of the tapped colour become the fill. A fill travels as rows of runs
 * [y, x0, x1, …] and is drawn as one path, so every phone shows the same shape.
 */
export const FILL_GRID = 200;
const UNIT = 1000;
/**
 * A rubbed-out cell (the eraser draws white lines). Erasing REMOVES paint (owner, 2026-12-06), so a rubbed-out
 * spot is not a white island: it joins whatever area is filled round it (fill a yellow canvas blue and the
 * erased spots turn blue too).
 */
const ERASED = -1;
const isEraser = (c: string) => c.toUpperCase() === '#FFFFFF';

/** A stroke, or a fill: f = its runs, o = the colour it replaced. */
export type PaintItem = { c: string; w: number; p: number[]; f?: number[]; o?: string };

/** The grid: a colour number per cell (0 = white / the empty canvas) and the colours by number. */
export function rasterize(items: PaintItem[]): { grid: Int32Array; colors: string[] } {
  const G = FILL_GRID;
  const grid = new Int32Array(G * G);
  const colors = ['#FFFFFF'];
  const idOf = (c: string) => {
    const k = c.toUpperCase();
    let i = colors.indexOf(k);
    if (i < 0) i = colors.push(k) - 1;
    return i;
  };
  const s = G / UNIT;
  for (const it of items) {
    const id = !it.f && isEraser(it.c) ? ERASED : idOf(it.c);
    if (it.f) {
      // Only the cells that had the replaced colour: the extra edge cell drawn under the lines is not
      // counted, so filling again and again never eats through a line.
      const from = it.o ? idOf(it.o) : -1;
      for (let i = 0; i + 2 < it.f.length; i += 3) {
        const y = it.f[i];
        for (let x = it.f[i + 1]; x <= it.f[i + 2]; x++) if (from < 0 || grid[y * G + x] === from || grid[y * G + x] === ERASED) grid[y * G + x] = id;
      }
      continue;
    }
    const r = Math.max(0.6, (it.w * s) / 2);
    const stamp = (cx: number, cy: number) => {
      const x0 = Math.max(0, Math.floor(cx - r));
      const x1 = Math.min(G - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r));
      const y1 = Math.min(G - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          if (dx * dx + dy * dy <= r * r + 0.25) grid[y * G + x] = id;
        }
    };
    const p = it.p;
    if (p.length < 2) continue;
    stamp(p[0] * s, p[1] * s);
    for (let i = 2; i + 1 < p.length; i += 2) {
      const ax = p[i - 2] * s;
      const ay = p[i - 1] * s;
      const bx = p[i] * s;
      const by = p[i + 1] * s;
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5));
      for (let k = 1; k <= n; k++) stamp(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
    }
  }
  return { grid, colors };
}

/**
 * Fill from a point (0–1000): the cells joined to it (up / down / left / right) with its colour, grown
 * by one cell so the fill tucks under the edge of the lines round it. Returns the runs and the colour
 * that was replaced (null when the tap already has that colour).
 */
export function floodFill(items: PaintItem[], x: number, y: number, color: string): { runs: number[]; replaced: string } | null {
  const G = FILL_GRID;
  const { grid, colors } = rasterize(items);
  const sx = Math.min(G - 1, Math.max(0, Math.floor((x / UNIT) * G)));
  const sy = Math.min(G - 1, Math.max(0, Math.floor((y / UNIT) * G)));
  // Tapping a rubbed-out spot = tapping the white canvas.
  const target = grid[sy * G + sx] === ERASED ? 0 : grid[sy * G + sx];
  if (colors[target] === color.toUpperCase()) return null;
  const inR = new Uint8Array(G * G);
  const stack = [sy * G + sx];
  inR[sy * G + sx] = 1;
  while (stack.length) {
    const i = stack.pop()!;
    const cx = i % G;
    const cy = (i - cx) / G;
    const next = [cx > 0 ? i - 1 : -1, cx < G - 1 ? i + 1 : -1, cy > 0 ? i - G : -1, cy < G - 1 ? i + G : -1];
    for (const j of next) {
      if (j >= 0 && !inR[j] && (grid[j] === target || grid[j] === ERASED)) {
        inR[j] = 1;
        stack.push(j);
      }
    }
  }
  // Grow by one cell.
  const grown = new Uint8Array(inR);
  for (let i = 0; i < G * G; i++) {
    if (!inR[i]) continue;
    const cx = i % G;
    if (cx > 0) grown[i - 1] = 1;
    if (cx < G - 1) grown[i + 1] = 1;
    if (i >= G) grown[i - G] = 1;
    if (i < G * (G - 1)) grown[i + G] = 1;
  }
  const runs: number[] = [];
  for (let yy = 0; yy < G; yy++) {
    let x0 = -1;
    for (let xx = 0; xx <= G; xx++) {
      const on = xx < G && grown[yy * G + xx];
      if (on && x0 < 0) x0 = xx;
      if (!on && x0 >= 0) {
        runs.push(yy, x0, xx - 1);
        x0 = -1;
      }
    }
  }
  return { runs, replaced: colors[target] };
}

/**
 * The fill as one SVG path at q pixels a cell. Each row overlaps the next by more than a whole pixel
 * (owner, 2026-12-06: with a hair of overlap the soft edges of two rows let a faint stripe of the old
 * drawing under the fill show through — the "rubbed out marks" came back slightly after a fill).
 */
export function runsPath(runs: number[], q: number): string {
  let d = '';
  const over = 1.4;
  for (let i = 0; i + 2 < runs.length; i += 3) {
    const y = runs[i] * q;
    const x = runs[i + 1] * q - 0.3;
    const w = (runs[i + 2] - runs[i + 1] + 1) * q + 0.6;
    d += `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${(q + over).toFixed(1)}h${(-w).toFixed(1)}z`;
  }
  return d;
}

/** A run list's box in 0–1000 units (to find the lines round a fill). */
export function runsBox(runs: number[]): [number, number, number, number] {
  let x0 = FILL_GRID, y0 = FILL_GRID, x1 = 0, y1 = 0;
  for (let i = 0; i + 2 < runs.length; i += 3) {
    y0 = Math.min(y0, runs[i]);
    y1 = Math.max(y1, runs[i]);
    x0 = Math.min(x0, runs[i + 1]);
    x1 = Math.max(x1, runs[i + 2]);
  }
  const k = UNIT / FILL_GRID;
  return [x0 * k, y0 * k, (x1 + 1) * k, (y1 + 1) * k];
}

/**
 * The eraser REALLY removes lines (owner, 2026-12-06: after a fill, rubbed-out lines still showed faintly,
 * because they were only painted over in white and came back at the soft edges). Every eraser stroke cuts
 * the earlier lines it touches: a line is split where it runs under the eraser (its whole width inside the
 * eraser's reach), and the rubbed-out part is gone. Worked out the same way on every phone from the same
 * strokes, so nothing new is sent. Fills are not cut (the white eraser still paints over them, and a later
 * fill joins the rubbed-out spot). Results are cached, so redrawing while drawing stays cheap.
 */
export type Cuttable = PaintItem & { id: string };
const cutCache = new Map<string, number[][] | null>();

/** The pieces of line `p` (width w) left after eraser `e` (width ew), or null when it is not touched. */
export function cutLine(p: number[], w: number, e: number[], ew: number): number[][] | null {
  if (p.length < 2 || e.length < 2) return null;
  const reach = ew / 2 + w / 2;
  const r2 = reach * reach;
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i + 1 < e.length; i += 2) {
    bx0 = Math.min(bx0, e[i]);
    bx1 = Math.max(bx1, e[i]);
    by0 = Math.min(by0, e[i + 1]);
    by1 = Math.max(by1, e[i + 1]);
  }
  bx0 -= reach; by0 -= reach; bx1 += reach; by1 += reach;
  const under = (x: number, y: number) => {
    if (x < bx0 || x > bx1 || y < by0 || y > by1) return false;
    if (e.length < 4) return (x - e[0]) ** 2 + (y - e[1]) ** 2 < r2;
    for (let i = 2; i + 1 < e.length; i += 2) {
      const ax = e[i - 2], ay = e[i - 1], dx = e[i] - ax, dy = e[i + 1] - ay;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
      if ((x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2 < r2) return true;
    }
    return false;
  };
  const pieces: number[][] = [];
  let cur: number[] = [];
  let touched = false;
  const visit = (x: number, y: number) => {
    if (under(x, y)) {
      touched = true;
      if (cur.length) pieces.push(cur);
      cur = [];
    } else cur.push(x, y);
  };
  visit(p[0], p[1]);
  for (let i = 2; i + 1 < p.length; i += 2) {
    const ax = p[i - 2], ay = p[i - 1], bx = p[i], by = p[i + 1];
    // A part far from the eraser keeps its own points; near it, it is checked every 2 units.
    if (Math.max(ax, bx) < bx0 || Math.min(ax, bx) > bx1 || Math.max(ay, by) < by0 || Math.min(ay, by) > by1) {
      visit(bx, by);
      continue;
    }
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
    for (let k = 1; k <= n; k++) visit(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
  }
  if (cur.length) pieces.push(cur);
  return touched ? pieces : null;
}

/** The strokes with every eraser applied: lines cut into what is left (piece ids `id~n`), the rest as they are. */
export function eraseLines<T extends Cuttable>(items: T[]): T[] {
  if (cutCache.size > 20000) cutCache.clear();
  const out: T[] = [];
  for (const it of items) {
    if (!it.f && isEraser(it.c) && it.p.length >= 2) {
      for (let i = out.length - 1; i >= 0; i--) {
        const a = out[i];
        if (a.f || isEraser(a.c)) continue;
        const key = `${a.id}|${a.p.length}|${it.id}|${it.p.length}`;
        let pieces = cutCache.get(key);
        if (pieces === undefined) {
          pieces = cutLine(a.p, a.w, it.p, it.w);
          cutCache.set(key, pieces);
        }
        if (pieces) out.splice(i, 1, ...pieces.map((p, n) => ({ ...a, id: `${a.id}~${n}`, p })));
      }
    }
    out.push(it);
  }
  return out;
}
