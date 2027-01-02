/**
 * The owner's picked winner celebrations (final list, docs/premium/picks-round2.md) — a port of the
 * premium gallery's particle system (scratch gallery engine.js / r3.js). The scene is simulated once
 * for the screen size (seeded, so every phone sees the same), every particle's path is recorded, and
 * the player plays those paths on the native animation clock. Drawn scenery (rose, garland, chest,
 * heart, galaxy …) lives in backs.tsx; the sounds are the gallery's own, rendered to WAV
 * (scripts/make-celebration-scenes.cjs → assets/sounds/cel_<code>.wav).
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
const TAU = Math.PI * 2;
export const FIRE = ['#ff3b6b', '#ffd23f', '#3bf0ff', '#b86bff', '#4dff88', '#ff8a3d'];
export const GOLD = ['#fff1b0', '#ffd34d', '#f5b700', '#ffb020'];
export const PINK = ['#ff7aa2', '#ff4f7b', '#ffc2d4', '#e11d48'];
export const HOLI = ['#ff2e93', '#ffd400', '#22e06b', '#2bb8ff', '#ff7a1a', '#a64dff'];
export const WING = ['#ff7ad9', '#a66bff', '#4cc9ff', '#ffd23f', '#ff9f43'];

export type Kind =
  | 'spark' | 'glit' | 'streak' | 'smoke' | 'cloud' | 'ring' | 'bolt'
  | 'coin' | 'petal' | 'heart' | 'conf' | 'ribbon' | 'balloon' | 'star5' | 'gem' | 'drop' | 'fly' | 'rocket';

export interface P {
  id: number;
  k: Kind;
  x: number; y: number; vx: number; vy: number; ax: number; ay: number;
  drag: number; s: number; c: string; life: number; age: number; a: number;
  rot: number; vr: number; fi?: number; fo?: number; tw?: number; ph?: number;
  g0?: number; g1?: number; flip?: number; wob?: number; wf?: number; fl?: number;
  trail?: number; tc?: string; ta?: number; floor?: number; bnc?: number; pts?: [number, number][];
}

/** Seeded random (mulberry32) so the scene is the same on every phone. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Sys {
  W: number; H: number; u: number; t = 0;
  ps: P[] = [];
  flash = 0; flashC = '#ffffff'; shk = 0;
  acc: Record<string, number> = {};
  R: () => number;
  nextId = 0;
  /** Called with each new particle (recording). */
  onAdd?: (p: P) => void;
  tint?: (c: string) => string;
  /** Flash / shake moments (seconds, peak, colour). */
  flashes: { t: number; a: number; c: string }[] = [];
  shakes: { t: number; a: number }[] = [];
  constructor(W: number, H: number, seed: number) {
    this.W = W; this.H = H; this.u = Math.min(W, H) / 300; this.R = seeded(seed);
  }
  add(q: Partial<P> & { k: Kind; x: number; y: number; s: number; life: number }) {
    if (this.ps.length > 900) return q as P;
    const p = q as P;
    p.id = this.nextId++;
    p.age = 0; p.a = p.a ?? 1; p.rot = p.rot ?? 0; p.vr = p.vr ?? 0; p.drag = p.drag ?? 1;
    p.ax = p.ax ?? 0; p.ay = p.ay ?? 0; p.vx = p.vx ?? 0; p.vy = p.vy ?? 0; p.c = p.c ?? '#ffffff';
    if (this.tint) { p.c = this.tint(p.c); if (p.tc) p.tc = this.tint(p.tc); }
    this.ps.push(p);
    this.onAdd?.(p);
    return p;
  }
  emit(key: string, rate: number, dt: number, fn: () => void) {
    this.acc[key] = (this.acc[key] || 0) + rate * dt;
    while (this.acc[key] >= 1) { this.acc[key]--; fn(); }
  }
  setFlash(a: number, c = '#ffffff') { if (this.tint) c = this.tint(c); this.flash = a; this.flashC = c; this.flashes.push({ t: this.t, a, c }); }
  setShake(a: number) { this.shk = a; this.shakes.push({ t: this.t, a }); }
  step(dt: number, d: Scene, ev: { i: number }) {
    this.t += dt;
    while (ev.i < d.ev.length && d.ev[ev.i][0] <= this.t) { d.ev[ev.i][1](this); ev.i++; }
    d.loop?.(this, this.t, dt);
    const R = this.R;
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const p = this.ps[i];
      p.age += dt;
      if (p.age >= p.life) { this.ps.splice(i, 1); continue; }
      p.vx += p.ax * dt; p.vy += p.ay * dt;
      if (p.drag !== 1) { const k = p.drag ** dt; p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt + (p.wob ? Math.cos(p.age * (p.wf ?? 1) + (p.ph || 0)) * p.wob * dt : 0);
      p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.floor != null && p.y > p.floor && p.vy > 0) {
        p.y = p.floor; p.vy *= -(p.bnc ?? 0.35); p.vx *= 0.5; p.vr *= 0.4;
        if (Math.abs(p.vy) < 25 * this.u) { p.vy = 0; p.ay = 0; p.vx = 0; p.vr = 0; }
      }
      if (p.trail) {
        p.ta = (p.ta || 0) + dt * p.trail;
        while (p.ta >= 1) {
          p.ta--;
          this.add({ k: 'glit', x: p.x, y: p.y, vx: p.vx * 0.05, vy: p.vy * 0.05 + 12 * this.u, ay: 30 * this.u, s: p.s * 0.7, c: p.tc || p.c, life: 0.5 + R() * 0.6, tw: 12 });
        }
      }
    }
    this.flash *= Math.exp(-dt * 9); this.shk *= Math.exp(-dt * 10);
  }
}

/** Opacity of a particle as the gallery draws it. */
export function alphaOf(p: P) {
  const u = p.age / p.life;
  const fi = p.fi ?? 0.06;
  const fo = p.fo ?? 0.7;
  let a = p.a * (u < fi ? u / fi : u > fo ? (1 - u) / (1 - fo) : 1);
  if (p.tw) a *= 0.35 + 0.65 * Math.abs(Math.sin(p.age * p.tw + (p.ph || 0)));
  return Math.max(0, Math.min(1, a));
}
/** Size factor (g0 → g1 grow) at this age. */
export function growOf(p: P) {
  if (p.g1 == null) return 1;
  const u = p.age / p.life;
  return (p.g0 ?? 1) + (p.g1 - (p.g0 ?? 1)) * (1 - (1 - u) ** 2);
}

type Ev = [number, (S: Sys) => void];
export interface Scene {
  code: string;
  dur: number;
  bg: [string, string];
  glow: string;
  /** A moment that shows the scene at its best (still posters). */
  poster: number;
  ev: Ev[];
  loop?: (S: Sys, t: number, dt: number) => void;
  /** Recolours every piece (an ultra pack playing its base pack's scene in its own colours). */
  tint?: (c: string) => string;
}

/* ── gallery helpers ── */
type BurstOpts = { k?: Kind; shape?: 'ring' | 'heart' | 'star'; cols: string[]; n?: number; sp?: number; grav?: number; drag?: number; s?: number; life?: number; trail?: number; tc?: string; tw?: number; fo?: number; spin?: number; flip?: number; ring?: boolean };
function burst(S: Sys, x: number, y: number, o: BurstOpts) {
  const R = S.R, u = S.u, n = o.n || 60, sp = (o.sp || 120) * u;
  for (let i = 0; i < n; i++) {
    let a: number, v: number;
    if (o.shape === 'ring') { a = (i / n) * TAU; v = sp; }
    else if (o.shape === 'heart') {
      const th = (i / n) * TAU, hx = 16 * Math.sin(th) ** 3, hy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th));
      a = Math.atan2(hy, hx); v = (sp * Math.hypot(hx, hy)) / 17;
    } else if (o.shape === 'star') { const th = (i / n) * TAU; a = th - Math.PI / 2; v = sp * (0.45 + 0.55 * Math.abs(Math.cos(th * 2.5))); }
    else { a = R() * TAU; v = sp * (0.35 + 0.65 * Math.sqrt(R())); }
    S.add({ k: o.k || 'streak', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: (o.grav ?? 40) * u, drag: o.drag ?? 0.35, s: (o.s || 3) * u * (0.7 + R() * 0.6), c: o.cols[i % o.cols.length], life: (o.life || 1.6) * (0.75 + R() * 0.5), trail: o.trail || 0, tc: o.tc, tw: o.tw || 0, ph: R() * 6, fo: o.fo ?? 0.6, rot: R() * TAU, vr: (R() - 0.5) * (o.spin || 0), flip: o.flip || 0 });
  }
  S.add({ k: 'spark', x, y, s: sp * 0.75, c: o.cols[0], life: 0.35, fi: 0.01, fo: 0.1, a: 0.55 });
  if (o.ring !== false) S.add({ k: 'ring', x, y, s: sp * 1.05, g0: 0.1, g1: 1, c: o.cols[1] || o.cols[0], life: 0.6, fi: 0.01, fo: 0.2 });
}
function rise(S: Sys, x: number, y: number, dur: number, c?: string) {
  const u = S.u;
  S.add({ k: 'spark', x: x + (S.R() - 0.5) * 6 * u, y: S.H + 5, vx: 0, vy: -(S.H + 5 - y) / dur, s: 3.2 * u, c: c || '#fff1b0', life: dur, trail: 70, tc: '#ffb020', fi: 0.01, fo: 0.97 });
}
function spark(S: Sys, x: number, y: number, c: string, s: number, life?: number) {
  S.add({ k: 'spark', x, y, s: s * S.u, c, life: life || 0.4, fi: 0.02, fo: 0.2 });
}
function powder(S: Sys, x: number, y: number, c: string, n = 6) {
  const R = S.R, u = S.u;
  for (let i = 0; i < n; i++) S.add({ k: 'cloud', x: x + (R() - 0.5) * 30 * u, y: y + (R() - 0.5) * 20 * u, vx: (R() - 0.5) * 70 * u, vy: (R() - 0.5) * 50 * u - 10 * u, drag: 0.4, s: 30 * u, g0: 0.3, g1: 2.4, c, life: 2.4, a: 0.75, fi: 0.04, fo: 0.4 });
  burst(S, x, y, { k: 'spark', cols: [c, '#fff'], n: 26, sp: 170, grav: 160, life: 1.1, s: 2.4, ring: false });
}
export function boltPts(R: () => number, x0: number, y0: number, x1: number, y1: number, n: number, j: number) {
  const pts: [number, number][] = [[x0, y0]];
  for (let i = 1; i < n; i++) { const f = i / n; pts.push([x0 + (x1 - x0) * f + (R() - 0.5) * j, y0 + (y1 - y0) * f + (R() - 0.5) * j * 0.3]); }
  pts.push([x1, y1]);
  return pts;
}

/* ── the scenes ── */
const SCENES: Scene[] = [];
function def(code: string, dur: number, bg: [string, string], glow: string, poster: number, build: (ev: Ev[], d: Scene) => void) {
  const d: Scene = { code, dur, bg, glow, poster, ev: [] };
  build(d.ev, d);
  d.ev.sort((a, b) => a[0] - b[0]);
  SCENES.push(d);
}
const at = (ev: Ev[], t: number, f: (S: Sys) => void) => ev.push([t, f]);
function launch(ev: Ev[], t: number, x: number, y: number, climb: number, cols: string[]) {
  at(ev, t, (S) => { const u = S.u; S.add({ k: 'rocket', x: x * S.W, y: S.H + 20 * u, vy: -(S.H + 20 * u - y * S.H) / climb, s: 9 * u, life: climb, fo: 0.99, fi: 0.01, trail: 40, tc: '#ffb020' }); });
  for (let k = 0; k < 6; k++) at(ev, t + (climb * k) / 6, (S) => { const yy = S.H + 20 * S.u - (S.H + 20 * S.u - y * S.H) * k / 6; S.add({ k: 'smoke', x: x * S.W, y: yy + 14 * S.u, vx: (S.R() - 0.5) * 20 * S.u, vy: 10 * S.u, s: 12 * S.u, g0: 0.6, g1: 2.2, c: '#94a3b8', life: 1.4, a: 0.45 }); });
  at(ev, t + climb, (S) => { burst(S, x * S.W, y * S.H, { cols, n: 80, sp: 140 }); S.setFlash(0.12); });
}

// Fireworks
def('W01-A', 6, ['#03041a', '#160d3a'], '#ff3b6b', 4.35, (ev) => {
  ([[0.6, 0.3, 0.32], [1.25, 0.7, 0.26], [1.85, 0.48, 0.45], [2.5, 0.25, 0.55], [3.05, 0.74, 0.5]] as const).forEach(([t, x, y], i) => {
    at(ev, t - 0.55, (S) => rise(S, x * S.W, y * S.H, 0.55));
    at(ev, t, (S) => burst(S, x * S.W, y * S.H, { cols: [FIRE[i % 6], FIRE[(i + 2) % 6], '#fff'], n: 70, sp: 130 }));
  });
  ([[0.3, 0.3], [0.7, 0.28], [0.5, 0.2]] as const).forEach(([x, y], i) => {
    at(ev, 3.6, (S) => rise(S, x * S.W, y * S.H, 0.55));
    at(ev, 4.15 + i * 0.08, (S) => { burst(S, x * S.W, y * S.H, { cols: [FIRE[(i * 2 + 1) % 6], '#fff', FIRE[i]], n: 90, sp: 150, trail: 1.5 }); S.setShake(6 * S.u); S.setFlash(0.25); });
  });
});
def('W01-C', 6, ['#0a0322', '#22093a'], '#ff7ad9', 3.95, (ev) => {
  const S5: ['heart' | 'ring' | 'star', number, number, string[]][] = [['heart', 0.5, 0.36, ['#ff4f7b', '#ffc2d4']], ['ring', 0.28, 0.3, ['#3bf0ff', '#b86bff']], ['star', 0.72, 0.3, ['#ffd23f', '#fff']], ['ring', 0.5, 0.4, ['#4dff88', '#ff8a3d']]];
  S5.forEach(([sh, x, y, cols], i) => {
    const t = 0.7 + i * 1.05;
    at(ev, t - 0.55, (S) => rise(S, x * S.W, y * S.H, 0.55));
    at(ev, t, (S) => {
      burst(S, x * S.W, y * S.H, { shape: sh, cols, n: sh === 'ring' ? 64 : 80, sp: sh === 'heart' ? 95 : 110, drag: 0.4, grav: 18, life: 1.8 });
      if (sh === 'ring') burst(S, x * S.W, y * S.H, { shape: 'ring', cols: [cols[1]], n: 36, sp: 55, drag: 0.4, grav: 18, ring: false });
      if (i === 3) S.setShake(5 * S.u);
    });
  });
});
// Coin rain
def('W02-B', 5.5, ['#140b00', '#402a05'], '#ffd34d', 1.0, (ev) => {
  [0.2, 1.6, 3].forEach((t) => at(ev, t, (S) => {
    const u = S.u, R = S.R;
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.1, v = (260 + R() * 140) * u; S.add({ k: 'coin', x: S.W / 2, y: S.H + 10 * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 380 * u, s: (7 + R() * 5) * u, life: 2.6, flip: 10, ph: R() * 6, vr: (R() - 0.5) * 6, fo: 0.85 }); }
    for (let i = 0; i < 14; i++) S.add({ k: 'glit', x: S.W / 2 + (R() - 0.5) * 40 * u, y: S.H - 10 * u, vx: (R() - 0.5) * 80 * u, vy: -(200 + R() * 200) * u, ay: 260 * u, s: 3 * u, c: GOLD[i % 4], life: 1.6, tw: 14 });
  }));
});
// Rose petals
def('W03-B', 6, ['#1e0410', '#4a0b24'], '#ff4f7b', 1.6, (ev) => {
  at(ev, 2.1, (S) => { burst(S, S.W / 2, S.H * 0.45, { k: 'petal', cols: PINK, n: 60, sp: 150, drag: 0.4, grav: 50, life: 3.6, s: 7, spin: 4, flip: 4, fo: 0.8 }); S.setFlash(0.2, '#ffc2d4'); });
});
// Diya lights
def('W04-B', 6, ['#120612', '#2b0d06'], '#ffb020', 3.4, (ev, d) => {
  d.loop = (S, _t, dt) => S.emit('g', 12, dt, () => S.add({ k: 'glit', x: S.R() * S.W, y: -4, vy: (30 + S.R() * 30) * S.u, s: 2.2 * S.u, c: GOLD[(S.R() * 4) | 0], life: 4, tw: 9 }));
});
// Confetti cannon
def('W05-A', 5.5, ['#0c0a2a', '#2a1260'], '#3bf0ff', 1.1, (ev) => {
  [0.3, 2.3].forEach((v) => at(ev, v, (S) => {
    const u = S.u, R = S.R;
    ([[1, 30 * u], [-1, S.W - 30 * u]] as const).forEach(([dir, x0]) => {
      const mx = x0 + dir * 26 * u, my = S.H - 48 * u;
      S.add({ k: 'spark', x: mx, y: my, s: 40 * u, c: '#fff1b0', life: 0.25, fi: 0.01 });
      for (let i = 0; i < 4; i++) S.add({ k: 'smoke', x: mx, y: my, vx: dir * (20 + R() * 30) * u, vy: -(20 + R() * 30) * u, s: 18 * u, g0: 0.5, g1: 2, c: '#cbd5e1', life: 1.2, a: 0.5 });
      for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + dir * (0.15 + R() * 0.6), vv = (330 + R() * 200) * u; S.add({ k: i % 5 ? 'conf' : 'ribbon', x: mx, y: my, vx: Math.cos(a) * vv, vy: Math.sin(a) * vv, ay: 300 * u, drag: 0.25, s: (4 + R() * 3) * u, c: FIRE[i % 6], life: 3.4, flip: 8 + R() * 6, ph: R() * 6, vr: (R() - 0.5) * 8, wob: 30 * u, wf: 4, fo: 0.85 }); }
    });
    S.setShake(5 * u);
  }));
});
def('W05-B', 5, ['#0e0726', '#3a0f4a'], '#ff3b6b', 1.85, (ev, d) => {
  d.loop = (S, t, dt) => {
    if (t < 1.4) { const x = S.W * 0.15 + S.W * 0.35 * (t / 1.4); S.emit('f', 60, dt, () => S.add({ k: 'glit', x, y: S.H * 0.5, vx: (S.R() - 0.5) * 60 * S.u, vy: -(20 + S.R() * 60) * S.u, ay: 120 * S.u, s: 1.6 * S.u, c: '#ffd34d', life: 0.3 })); }
  };
  at(ev, 1.4, (S) => {
    burst(S, S.W / 2, S.H * 0.5, { k: 'conf', cols: FIRE, n: 90, sp: 260, drag: 0.3, grav: 120, life: 3, s: 5, spin: 10, flip: 10, fo: 0.8 });
    burst(S, S.W / 2, S.H * 0.5, { k: 'ribbon', cols: FIRE, n: 16, sp: 220, drag: 0.3, grav: 120, life: 3, s: 6, ring: false });
    burst(S, S.W / 2, S.H * 0.5, { k: 'streak', cols: ['#fff', '#ffd23f'], n: 30, sp: 200, life: 0.8, ring: false });
    S.setFlash(0.7); S.setShake(10 * S.u);
    for (let i = 0; i < 6; i++) S.add({ k: 'smoke', x: S.W / 2, y: S.H * 0.5, vx: (S.R() - 0.5) * 80 * S.u, vy: (S.R() - 0.5) * 80 * S.u, s: 26 * S.u, g0: 0.5, g1: 2.4, c: '#a5b4fc', life: 1.6, a: 0.45 });
  });
});
// Lightning
def('W06-B', 5, ['#05021a', '#1b0b3f'], '#a855f7', 3.45, (ev, d) => {
  d.loop = (S, t, dt) => {
    if (t < 3.3) S.emit('z', 20, dt, () => { const x = S.W * (0.15 + S.R() * 0.7); S.add({ k: 'glit', x, y: S.H * 0.48 + (S.R() - 0.5) * 30 * S.u, vx: (S.R() - 0.5) * 90 * S.u, vy: (S.R() - 0.5) * 90 * S.u, s: 2 * S.u, c: '#e9d5ff', life: 0.4 }); });
  };
  at(ev, 3.3, (S) => {
    S.setFlash(1, '#f3e8ff'); S.setShake(12 * S.u);
    burst(S, S.W / 2, S.H * 0.48, { k: 'streak', cols: ['#fff', '#d8b4fe', '#a855f7'], n: 70, sp: 220, grav: 20, life: 1.2, s: 2.4 });
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.48, s: (120 + r * 50) * S.u, g0: 0.05, g1: 1, c: '#c084fc', life: 0.6 + r * 0.2, fi: 0.01 });
  });
});
def('W06-C', 5, ['#08001a', '#2a0040'], '#f0abfc', 2.3, (ev, d) => {
  ([[0.5, 0.5], [2.2, 0.35], [2.35, 0.65], [3.6, 0.5]] as const).forEach(([t, x]) => at(ev, t, (S) => {
    const gx = x * S.W, gy = S.H * 0.55;
    S.add({ k: 'bolt', x: 0, y: 0, s: 1, pts: boltPts(S.R, gx, 0, gx, gy, 10, 30 * S.u), c: '#f0abfc', life: 0.4, fi: 0.01, fo: 0.35 });
    S.setFlash(0.45, '#f5d0fe'); S.setShake(6 * S.u);
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x: gx, y: gy, s: (70 + r * 40) * S.u, g0: 0.05, g1: 1, c: ['#f0abfc', '#22d3ee', '#a855f7'][r], life: 0.7 + r * 0.15, fi: 0.01 });
    burst(S, gx, gy, { k: 'glit', cols: ['#f0abfc', '#22d3ee', '#fff'], n: 30, sp: 140, grav: 120, life: 1.4, s: 2.4, ring: false });
  }));
  d.loop = (S, _t, dt) => S.emit('n', 10, dt, () => S.add({ k: 'glit', x: S.R() * S.W, y: -5, vy: (40 + S.R() * 40) * S.u, s: 2 * S.u, c: S.R() < 0.5 ? '#f0abfc' : '#22d3ee', life: 3.5, tw: 10 }));
});
// Crown drop
def('W07-A', 6, ['#120a00', '#2e1c04'], '#ffd34d', 2.9, (ev, d) => {
  at(ev, 2.6, (S) => {
    S.setShake(6 * S.u);
    burst(S, S.W / 2, S.H * 0.5, { k: 'star5', cols: GOLD, n: 26, sp: 160, grav: 80, life: 1.8, s: 5, spin: 6, fo: 0.7 });
    burst(S, S.W / 2, S.H * 0.5, { k: 'glit', cols: GOLD, n: 40, sp: 120, grav: 40, life: 1.6, s: 2.4, ring: false });
  });
  d.loop = (S, t, dt) => { if (t > 2.6) S.emit('g', 14, dt, () => S.add({ k: 'glit', x: S.R() * S.W, y: -4, vy: (30 + S.R() * 40) * S.u, s: 2.2 * S.u, c: GOLD[(S.R() * 4) | 0], life: 3.4, tw: 9 })); };
});
// Balloon party
def('W09-B', 6, ['#1a0b3f', '#3b0e5c'], '#ffd23f', 2.5, (ev) => {
  ([[1.2, 0.25, 0.3], [1.8, 0.7, 0.25], [2.4, 0.45, 0.38], [3, 0.2, 0.22], [3.5, 0.8, 0.35], [4, 0.55, 0.2]] as const).forEach(([tp, x, y], i) => {
    const riseT = 1.1;
    at(ev, tp - riseT, (S) => S.add({ k: 'balloon', x: x * S.W, y: S.H + 20 * S.u, vy: -(S.H + 20 * S.u - y * S.H) / riseT, s: 14 * S.u, c: ['#ff3b6b', '#3bf0ff', '#ffd23f', '#b86bff', '#4dff88', '#ff8a3d'][i], life: riseT, fo: 0.99, fi: 0.02, wob: 10 * S.u, wf: 3 }));
    at(ev, tp, (S) => { burst(S, x * S.W, y * S.H, { k: 'conf', cols: FIRE, n: 30, sp: 150, grav: 140, drag: 0.35, life: 2.4, s: 4, flip: 10, spin: 8, fo: 0.8 }); S.setFlash(0.08); });
  });
});
def('W09-C', 6, ['#2a0618', '#5a0f3a'], '#ff7aa2', 3.0, (ev, d) => {
  d.loop = (S, t, dt) => S.emit('g', 14, dt, () => {
    const cx = S.W / 2 + Math.sin(t * 1.2) * 14 * S.u, cy = S.H + 60 * S.u - t * 55 * S.u * (S.H / 300 / S.u) - 50 * S.u;
    S.add({ k: 'glit', x: cx + (S.R() - 0.5) * 90 * S.u, y: cy, vy: (40 + S.R() * 40) * S.u, s: 2 * S.u, c: S.R() < 0.5 ? '#ffd1de' : '#ffd23f', life: 2.5, tw: 10 });
  });
});
// Star shower
def('W10-C', 5.5, ['#020316', '#101a4a'], '#fde68a', 2.2, (ev, d) => {
  at(ev, 0.2, (S) => { const u = S.u; S.add({ k: 'star5', x: -20 * u, y: S.H * 0.2, vx: ((S.W + 40 * u) / 1.6) * 0.62, vy: (S.H * 0.25) / 1.6, s: 12 * u, c: '#fff3b0', life: 1.6, vr: 3, trail: 80, tc: '#fde68a', fo: 0.98 }); });
  at(ev, 1.8, (S) => { burst(S, S.W * 0.62, S.H * 0.45, { k: 'star5', cols: ['#fff3b0', '#fde68a', '#fff'], n: 30, sp: 150, grav: 90, drag: 0.5, life: 2.6, s: 5, spin: 4 }); S.setFlash(0.35, '#fef3c7'); });
  d.loop = (S, t, dt) => { if (t > 1.9) S.emit('s', 12, dt, () => S.add({ k: 'star5', x: S.R() * S.W, y: -8, vy: (50 + S.R() * 40) * S.u, s: (3 + S.R() * 3) * S.u, c: S.R() < 0.5 ? '#fff' : '#fde68a', life: 3, vr: 2 })); };
});
// Rocket launch
def('W13-A', 5.5, ['#02030f', '#151a45'], '#ff8a3d', 2.05, (ev) => {
  ([[0.1, 0.2, 0.3], [0.5, 0.8, 0.26], [0.9, 0.4, 0.4], [1.3, 0.62, 0.2], [1.7, 0.3, 0.5], [2.1, 0.7, 0.45]] as const).forEach(([t, x, y], i) => launch(ev, t, x, y, 0.7, [FIRE[i], FIRE[(i + 3) % 6], '#fff']));
});
// Holi colours
def('W14-A', 5.5, ['#1a0a24', '#2a0a3a'], '#ff2e93', 3.8, (ev) => {
  ([[0.3, 0.3, 0.35], [1.1, 0.7, 0.3], [1.9, 0.4, 0.62], [2.7, 0.75, 0.65], [3.5, 0.5, 0.45]] as const).forEach(([t, x, y], i) => at(ev, t, (S) => { powder(S, x * S.W, y * S.H, HOLI[i]); S.setFlash(0.12, HOLI[i]); }));
});
def('W14-B', 5.5, ['#20061f', '#0a1a3a'], '#ffd400', 3.0, (ev, d) => {
  d.loop = (S, _t, dt) => {
    S.emit('c', 6, dt, () => S.add({ k: 'cloud', x: S.R() * S.W, y: -30 * S.u, vy: (50 + S.R() * 30) * S.u, s: 34 * S.u, g0: 0.6, g1: 1.6, c: HOLI[(S.R() * 6) | 0], life: 5, a: 0.55, fo: 0.8 }));
    S.emit('d', 40, dt, () => S.add({ k: 'spark', x: S.R() * S.W, y: -5, vy: (60 + S.R() * 50) * S.u, s: 2 * S.u, c: HOLI[(S.R() * 6) | 0], life: 4 }));
  };
});
def('W14-C', 5.5, ['#081428', '#24083a'], '#2bb8ff', 2.0, (ev, d) => {
  const J = [[0.3, 1, 0], [1.2, -1, 1], [2.1, 1, 2], [3, -1, 3]] as const;
  J.forEach(([t, dir, i]) => at(ev, t + 0.6, (S) => { const x = S.W * (0.5 + dir * 0.05), y = S.H * 0.5; burst(S, x, y, { k: 'drop', cols: [HOLI[i]], n: 26, sp: 170, grav: 300, life: 1.4, s: 4, spin: 0 }); powder(S, x, y, HOLI[i], 3); }));
  d.loop = (S, t, dt) => J.forEach(([ts, dir, i]) => {
    if (t > ts && t < ts + 0.6) S.emit('j' + i, 70, dt, () => { const u = S.u, x0 = dir > 0 ? -5 : S.W + 5; S.add({ k: 'drop', x: x0, y: S.H * 0.75, vx: (dir * S.W * 0.5) / 0.6, vy: -260 * u * Math.sqrt(S.H / 300 / u), ay: 520 * u * (0.85 + S.R() * 0.3), s: 3.4 * u, c: HOLI[i], life: 0.7, rot: dir * 1.1 }); });
  });
});
// Golden rain
def('W15-A', 5, ['#120c02', '#2e1d04'], '#ffd34d', 2.5, (ev, d) => {
  d.loop = (S, _t, dt) => S.emit('g', 120, dt, () => S.add({ k: 'glit', x: S.R() * S.W, y: -4, vy: (70 + S.R() * 70) * S.u, s: (1.2 + S.R() * 1.6) * S.u, c: GOLD[(S.R() * 4) | 0], life: 3, tw: 6 + S.R() * 10, ph: S.R() * 6 }));
  for (let i = 0; i < 10; i++) at(ev, 0.2 + i * 0.45, (S) => {
    const x = (0.1 + S.R() * 0.8) * S.W, y = (0.1 + S.R() * 0.8) * S.H;
    S.add({ k: 'star5', x, y, s: 8 * S.u, c: '#fff8dc', life: 0.5, g0: 0.2, g1: 1.3, fi: 0.3, fo: 0.5, vr: 3 });
    spark(S, x, y, '#ffd34d', 22, 0.5);
  });
});
// Butterflies
def('W16-A', 6.5, ['#06281e', '#0c3b2a'], '#4dff88', 3.0, (ev) => {
  for (let i = 0; i < 12; i++) {
    const t = 0.1 + i * 0.4, dir = i % 2 ? -1 : 1, y = 0.15 + ((i * 0.37) % 1) * 0.7;
    at(ev, t, (S) => { const u = S.u; S.add({ k: 'fly', x: dir > 0 ? -20 * u : S.W + 20 * u, y: y * S.H, vx: dir * (70 + S.R() * 30) * u * (S.W / 300 / u), s: (9 + S.R() * 4) * u, c: WING[i % 5], life: 4.8, wob: 60 * u, wf: 3, ph: S.R() * 6, fl: 20, trail: 5, tc: WING[i % 5], rot: dir * 0.25 }); });
  }
});
def('W16-B', 5, ['#0a1f30', '#1c0f3a'], '#ff7ad9', 1.5, (ev) => {
  at(ev, 0.6, (S) => {
    const u = S.u;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, v = (90 + S.R() * 60) * u; S.add({ k: 'fly', x: S.W / 2, y: S.H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.8, s: (8 + S.R() * 5) * u, c: WING[i % 5], life: 3.6, wob: 30 * u, wf: 4, ph: S.R() * 6, fl: 24, rot: a + Math.PI / 2, trail: 3, tc: WING[i % 5] }); }
    S.setFlash(0.25, '#ffd6f5');
  });
});
// Peacock mandala
def('N-PK3', 6.5, ['#06101f', '#0a2a2a'], '#ffd34d', 3.2, (ev, d) => {
  d.loop = (S, t, dt) => { if (t > 1.4) S.emit('g', 14, dt, () => { const a = S.R() * TAU, r = (60 + S.R() * 80) * S.u; S.add({ k: 'glit', x: S.W / 2 + Math.cos(a) * r, y: S.H / 2 + Math.sin(a) * r, vx: Math.cos(a) * 20 * S.u, vy: Math.sin(a) * 20 * S.u, s: 2 * S.u, c: S.R() < 0.5 ? '#ffd34d' : '#2ee6d6', life: 1.2, tw: 10 }); }); };
});
// Love hearts
def('N-VL1', 6, ['#2a0010', '#5c0423'], '#ff4f7b', 1.9, (ev) => {
  [0.5, 1.7, 2.9, 4.1].forEach((b) => at(ev, b, (S) => {
    const u = S.u;
    burst(S, S.W / 2, S.H * 0.47, { k: 'heart', shape: 'ring', cols: ['#ff4f7b', '#ffc2d4', '#e11d48'], n: 16, sp: 150, drag: 0.5, grav: 10, life: 1.6, s: 6.5, fo: 0.6 });
    S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.47, s: 150 * u, g0: 0.15, g1: 1, c: '#ffd1de', life: 0.8, fi: 0.01 });
    burst(S, S.W / 2, S.H * 0.47, { k: 'glit', cols: ['#fff', '#ffd34d'], n: 14, sp: 120, grav: 20, life: 1, s: 2.2, ring: false });
  }));
});
export const KISSES: [number, number, number, string, number][] = [[0.4, 0.22, 0.25, '#d1003f', -0.2], [0.85, 0.75, 0.2, '#e11d74', 0.25], [1.3, 0.3, 0.7, '#b0003a', 0.15], [1.7, 0.78, 0.62, '#ff2e63', -0.25], [2.1, 0.52, 0.18, '#c2185b', 0.05], [2.45, 0.15, 0.47, '#e0004d', 0.3], [2.8, 0.86, 0.4, '#a3003a', -0.15], [3.15, 0.6, 0.82, '#d81b60', 0.2]];
export const KISS_BIG = 3.7;
def('N-VL2', 6.5, ['#3a0a1e', '#7a1b3e'], '#ff7aa2', 4.1, (ev, d) => {
  KISSES.forEach(([tt, x, y]) => at(ev, tt, (S) => {
    burst(S, x * S.W, y * S.H, { k: 'heart', cols: ['#ff4f7b', '#ffc2d4'], n: 7, sp: 90, grav: 40, drag: 0.5, life: 1.1, s: 4, ring: false });
    burst(S, x * S.W, y * S.H, { k: 'glit', cols: ['#fff', '#ffd1de'], n: 8, sp: 70, life: 0.6, s: 1.8, ring: false });
  }));
  at(ev, KISS_BIG, (S) => { S.setFlash(0.3, '#ffd1de'); burst(S, S.W / 2, S.H / 2, { k: 'heart', cols: PINK, n: 30, sp: 200, drag: 0.45, grav: 80, life: 2.4, s: 6, spin: 3, flip: 3 }); S.setShake(4 * S.u); });
  d.loop = (S, t, dt) => { if (t > KISS_BIG) S.emit('h', 12, dt, () => S.add({ k: 'heart', x: S.R() * S.W, y: -10, vy: (60 + S.R() * 40) * S.u, s: (4 + S.R() * 4) * S.u, c: PINK[(S.R() * 4) | 0], life: 3, flip: 3, ph: S.R() * 6, wob: 16 * S.u, wf: 2 })); };
});
def('N-VL3', 6.5, ['#0a0214', '#2a0626'], '#ff4f7b', 2.85, (ev) => {
  ([[0.8, 0.3, 0.32, ['#ff4f7b', '#ffc2d4']], [1.7, 0.7, 0.28, ['#ffd34d', '#fff1b0']], [2.6, 0.5, 0.4, ['#e11d48', '#ff7aa2']], [3.5, 0.25, 0.5, ['#ff7ad9', '#fff']], [4.2, 0.72, 0.48, ['#ffd34d', '#ff4f7b']]] as [number, number, number, string[]][]).forEach(([t, x, y, cols], i) => {
    at(ev, t - 0.6, (S) => rise(S, x * S.W, y * S.H, 0.6, '#ffd1de'));
    at(ev, t, (S) => {
      burst(S, x * S.W, y * S.H, { k: 'spark', shape: 'heart', cols, n: 70, sp: 85, drag: 0.45, grav: 14, life: 2.2, s: 3, trail: 0.8, tc: cols[0] });
      burst(S, x * S.W, y * S.H, { k: 'spark', shape: 'heart', cols: [cols[1]], n: 40, sp: 48, drag: 0.45, grav: 14, life: 2, s: 2.4, ring: false });
      if (i === 4) { S.setFlash(0.25); S.setShake(5 * S.u); }
    });
  });
});
// Galaxy birth
export const GX_IGNITE = 2.4;
def('N-GX2', 7, ['#000006', '#0d0520'], '#ff8fd0', 3.6, (ev) => {
  at(ev, GX_IGNITE, (S) => { S.setFlash(0.7, '#f3e8ff'); S.setShake(6 * S.u); burst(S, S.W / 2, S.H / 2, { k: 'streak', cols: ['#fff', '#cfe3ff', '#ff8fd0'], n: 50, sp: 200, grav: 0, life: 1.2, s: 2 }); });
});
// Pirate gold
export const TR = { rattles: [0.4, 0.95, 1.5], lock: 2.05, open: 2.3 };
def('N-TR1', 6.5, ['#0b0703', '#2a1806'], '#ffb020', 3.6, (ev) => {
  at(ev, TR.open + 0.35, (S) => {
    const u = S.u, R = S.R, cx = S.W / 2, y0 = S.H * 0.84 - 62 * u * 1.02;
    S.setFlash(0.55, '#fff1b0'); S.setShake(8 * u);
    for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.7, v = (230 + R() * 230) * u; S.add({ k: i % 3 ? 'coin' : 'gem', x: cx + (R() - 0.5) * 30 * u, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 400 * u, s: (5 + R() * 5) * u, c: ['#38bdf8', '#ff3b6b', '#4dff88', '#a66bff'][i % 4], life: 3.6, floor: S.H * (0.86 + R() * 0.1), bnc: 0.3, flip: i % 3 ? 10 : 0, vr: (R() - 0.5) * 10, fo: 0.9, trail: i % 4 === 0 ? 6 : 0, tc: '#fff1b0' }); }
    burst(S, cx, y0, { k: 'glit', cols: GOLD, n: 40, sp: 220, grav: 70, life: 1.5, s: 2.6 });
  });
});

/* ── Theme packs (owner, 2026-12-11): one scene per pack, in the pack's colours ── */
const fall = (S: Sys, k: Kind, cols: string[], s: number, v: number, extra: Partial<P> = {}) =>
  S.add({ k, x: S.R() * S.W, y: -10 * S.u, vy: (v + S.R() * v * 0.6) * S.u, s: (s + S.R() * s * 0.6) * S.u, c: cols[(S.R() * cols.length) | 0], life: 4, ph: S.R() * 6, ...extra });
// Hearts Valentine: three heart-shaped bursts, then hearts drift down.
def('PK-hearts', 6, ['#1f000b', '#6d0019'], '#ff2d55', 1.9, (ev, d) => {
  [0.4, 1.6, 2.8].forEach((t, i) => at(ev, t, (S) => {
    burst(S, S.W / 2, S.H * 0.45, { k: 'heart', shape: 'heart', cols: ['#ff2d55', '#ffc2cf', '#c2183b'], n: 34, sp: 120 + i * 20, drag: 0.5, grav: 30, life: 1.8, s: 5.5, fo: 0.6 });
    S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.45, s: 160 * S.u, g0: 0.1, g1: 1, c: '#ffc2cf', life: 0.7, fi: 0.01 });
    if (i === 2) S.setFlash(0.25, '#ffd0da');
  }));
  d.loop = (S, t, dt) => { if (t > 0.8) S.emit('h', 9, dt, () => fall(S, 'heart', ['#ff2d55', '#ff7a96', '#ffc2cf'], 4, 55, { flip: 3, wob: 16 * S.u, wf: 2 })); };
});
// Kisses Valentine: kisses pop all over with little hearts, then a big burst.
def('PK-kisses', 6.5, ['#3b0326', '#9d174d'], '#f472b6', 3.2, (ev, d) => {
  KISSES.slice(0, 7).forEach(([tt, x, y]) => at(ev, tt * 0.8, (S) => {
    burst(S, x * S.W, y * S.H, { k: 'heart', cols: ['#e11d74', '#fbcfe8', '#f6cbb7'], n: 9, sp: 95, grav: 40, drag: 0.5, life: 1.2, s: 4.5, ring: false });
    spark(S, x * S.W, y * S.H, '#ffd1de', 26, 0.4);
  }));
  at(ev, 3.0, (S) => { S.setFlash(0.3, '#fbcfe8'); burst(S, S.W / 2, S.H / 2, { k: 'heart', cols: ['#e11d74', '#f472b6', '#fbcfe8', '#f6cbb7'], n: 34, sp: 210, drag: 0.45, grav: 80, life: 2.2, s: 6, spin: 3, flip: 3 }); });
  d.loop = (S, _t, dt) => S.emit('g', 10, dt, () => fall(S, 'glit', ['#fbcfe8', '#f6cbb7', '#fff'], 1.6, 40, { tw: 10 }));
});
// Royal Gold: coins fountain up twice, a crown of gold stars bursts, gold rain.
def('PK-royal', 6, ['#0a0702', '#2d2005'], '#f5b700', 1.4, (ev, d) => {
  [0.2, 2.0].forEach((t) => at(ev, t, (S) => {
    const u = S.u, R = S.R;
    for (let i = 0; i < 28; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.2, v = (260 + R() * 150) * u; S.add({ k: 'coin', x: S.W / 2, y: S.H + 10 * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 380 * u, s: (7 + R() * 5) * u, c: GOLD[i % 4], life: 2.6, flip: 10, ph: R() * 6 }); }
  }));
  at(ev, 1.2, (S) => { S.setFlash(0.3, '#fff1b0'); S.setShake(5 * S.u); burst(S, S.W / 2, S.H * 0.4, { k: 'star5', shape: 'star', cols: GOLD, n: 40, sp: 170, grav: 60, life: 2, s: 5, spin: 6 }); });
  d.loop = (S, _t, dt) => S.emit('g', 30, dt, () => fall(S, 'glit', GOLD, 1.6, 60, { tw: 8 }));
});
// Frozen Ice: snow falls, an ice-shard burst with a cold flash, then a sparkling ring.
def('PK-ice', 5, ['#020f1f', '#0c4a6e'], '#38bdf8', 1.6, (ev, d) => {
  at(ev, 1.2, (S) => {
    S.setFlash(0.45, '#e0f2fe'); S.setShake(5 * S.u);
    burst(S, S.W / 2, S.H * 0.45, { k: 'gem', cols: ['#e0f2fe', '#bae6fd', '#ffffff', '#38bdf8'], n: 40, sp: 200, grav: 120, drag: 0.4, life: 2, s: 5, spin: 6 });
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.45, s: (90 + r * 50) * S.u, g0: 0.05, g1: 1, c: ['#ffffff', '#bae6fd', '#38bdf8'][r], life: 0.7 + r * 0.15, fi: 0.01 });
  });
  at(ev, 3.0, (S) => burst(S, S.W / 2, S.H * 0.45, { k: 'star5', shape: 'ring', cols: ['#ffffff', '#e0f2fe'], n: 24, sp: 120, grav: 20, life: 1.6, s: 4, spin: 3 }));
  d.loop = (S, _t, dt) => S.emit('s', 16, dt, () => fall(S, 'star5', ['#ffffff', '#e0f2fe', '#bae6fd'], 2.4, 40, { wob: 20 * S.u, wf: 1.5, vr: 1 }));
});
// Galaxy: a turning star spiral, a starburst, shooting stars.
def('PK-galaxy', 7, ['#03010b', '#2e1065'], '#c084fc', 2.6, (ev, d) => {
  at(ev, 2.4, (S) => { S.setFlash(0.5, '#f5d0fe'); burst(S, S.W / 2, S.H / 2, { k: 'star5', cols: ['#f0abfc', '#c084fc', '#ffffff', '#f472b6'], n: 36, sp: 190, grav: 0, drag: 0.5, life: 2.2, s: 4.5, spin: 4 }); burst(S, S.W / 2, S.H / 2, { k: 'streak', cols: ['#fff', '#cfe3ff', '#f0abfc'], n: 40, sp: 210, grav: 0, life: 1.1, s: 2, ring: false }); });
  [1.0, 3.2, 4.4].forEach((t, i) => at(ev, t, (S) => { const u = S.u; S.add({ k: 'star5', x: S.W * (0.9 - i * 0.2), y: S.H * 0.08, vx: -S.W * 0.55, vy: S.H * 0.3, s: 6 * u, c: '#ffffff', life: 1, vr: 4, trail: 60, tc: '#f0abfc', fo: 0.9 }); }));
  d.loop = (S, t, dt) => { if (t < 2.4) S.emit('sp', 40, dt, () => { const arm = S.R() < 0.5 ? 0 : Math.PI, r = (10 + S.R() * 120) * S.u, a = arm + r * 0.035 + t * 1.6; S.add({ k: 'glit', x: S.W / 2 + Math.cos(a) * r, y: S.H / 2 + Math.sin(a) * r * 0.6, s: (1.2 + S.R() * 1.6) * S.u, c: ['#f0abfc', '#c084fc', '#ffffff', '#93c5fd'][(S.R() * 4) | 0], life: 1.2, tw: 10 }); }); };
});
// Wooden Classic: autumn leaves blow in on two gusts and drift down.
def('PK-wood', 6.8, ['#1a0d04', '#4a2511'], '#c8963e', 1.8, (ev, d) => {
  [0.3, 2.2].forEach((t) => at(ev, t, (S) => burst(S, S.W * 0.15, S.H * 0.3, { k: 'petal', cols: ['#b45309', '#d97706', '#92400e', '#ca8a04', '#c2410c'], n: 30, sp: 220, drag: 0.4, grav: 50, life: 3.4, s: 7, spin: 4, flip: 4, ring: false })));
  d.loop = (S, _t, dt) => S.emit('l', 10, dt, () => fall(S, 'petal', ['#b45309', '#d97706', '#92400e', '#ca8a04'], 5, 45, { flip: 4, vr: 2, wob: 30 * S.u, wf: 1.6 }));
});
// Obsidian Glass (timed to its sound, Neon Strike: hits at 0.5, 2.2, 2.35, 3.6 s): each hit cracks the black
// glass — flash, shards of violet / cyan glass flying to every edge, rings; glints drift all the time.
def('PK-obsidian', 5, ['#020206', '#0f0b1e'], '#a78bfa', 2.3, (ev, d) => {
  ([[0.5, 0.5, 0.45], [2.2, 0.3, 0.35], [2.35, 0.7, 0.55], [3.6, 0.5, 0.5]] as const).forEach(([t, x, y], i) => at(ev, t, (S) => {
    const gx = x * S.W, gy = y * S.H;
    S.setFlash(i === 3 ? 0.7 : 0.45, '#e0e7ff'); S.setShake((i === 3 ? 9 : 6) * S.u);
    burst(S, gx, gy, { k: 'gem', cols: ['#a78bfa', '#67e8f9', '#e0e7ff', '#7c3aed'], n: i === 3 ? 60 : 36, sp: i === 3 ? 300 : 230, grav: 140, drag: 0.3, life: 2.2, s: 5.5, spin: 8 });
    burst(S, gx, gy, { k: 'streak', cols: ['#fff', '#67e8f9', '#a78bfa'], n: 34, sp: 260, grav: 20, life: 0.9, s: 2, ring: false });
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x: gx, y: gy, s: (90 + r * 55) * S.u, g0: 0.05, g1: 1, c: ['#67e8f9', '#a78bfa', '#e0e7ff'][r], life: 0.7 + r * 0.15, fi: 0.01 });
  }));
  d.loop = (S, _t, dt) => S.emit('g', 18, dt, () => S.add({ k: 'glit', x: S.R() * S.W, y: S.R() * S.H, s: 2.2 * S.u, c: S.R() < 0.5 ? '#67e8f9' : '#a78bfa', life: 0.8, tw: 14 }));
});
// Brushed Steel (timed to its sound, Coin Fountain: hits at 0.2, 1.6, 3.0 s): three fountains of polished steel
// discs and grinder sparks fill the card from the bottom to the top; spark showers rain from the top edge.
def('PK-steel', 5.5, ['#090b0e', '#1f2937'], '#f59e0b', 1.0, (ev, d) => {
  ([[0.2, 0.5], [1.6, 0.25], [3.0, 0.75]] as const).forEach(([t, x]) => at(ev, t, (S) => {
    const u = S.u, R = S.R, x0 = x * S.W;
    S.setShake(4 * u);
    for (let i = 0; i < 24; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.3, v = (300 + R() * 170) * u; S.add({ k: 'coin', x: x0, y: S.H + 10 * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 380 * u, s: (7 + R() * 5) * u, c: ['#f3f4f6', '#a1a7b0', '#d1d5db', '#6b7280'][i % 4], life: 2.8, flip: 10, ph: R() * 6 }); }
    for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.6, v = (240 + R() * 260) * u; S.add({ k: 'spark', x: x0, y: S.H - 4 * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 420 * u, s: 1.7 * u, c: R() < 0.6 ? '#fbbf24' : '#fff7ed', life: 1.4, trail: 0.6 }); }
    S.add({ k: 'ring', x: x0, y: S.H - 6 * u, s: 120 * u, g0: 0.05, g1: 1, c: '#fde68a', life: 0.6, fi: 0.01 });
  }));
  d.loop = (S, _t, dt) => S.emit('s', 40, dt, () => S.add({ k: 'spark', x: S.R() * S.W, y: -4, vx: (S.R() - 0.5) * 60 * S.u, vy: (120 + S.R() * 120) * S.u, ay: 300 * S.u, s: 1.4 * S.u, c: S.R() < 0.6 ? '#fbbf24' : '#e5e7eb', life: 1.6 }));
});
// Black Rose: a rose bursts into petals, dark red petals fall.
def('PK-blackrose', 6, ['#050003', '#2a0610'], '#e11d48', 1.5, (ev, d) => {
  at(ev, 1.2, (S) => { S.setFlash(0.25, '#fecdd3'); burst(S, S.W / 2, S.H * 0.45, { k: 'petal', cols: ['#e11d48', '#9f1239', '#fb7185', '#7f1d1d'], n: 60, sp: 160, drag: 0.4, grav: 50, life: 3.4, s: 7, spin: 4, flip: 4, fo: 0.8 }); burst(S, S.W / 2, S.H * 0.45, { k: 'glit', cols: ['#f5b700', '#ffe27a'], n: 20, sp: 120, life: 1.2, s: 2.2, ring: false }); });
  d.loop = (S, _t, dt) => S.emit('p', 8, dt, () => fall(S, 'petal', ['#e11d48', '#9f1239', '#7f1d1d'], 5, 40, { flip: 4, vr: 2, wob: 24 * S.u, wf: 1.4 }));
});
// Diwali Lights: rockets climb and burst in festival gold, a gold shower.
def('PK-diwali', 6, ['#1a0500', '#5a1a02'], '#f59e0b', 2.2, (ev, d) => {
  ([[0.1, 0.25, 0.3], [0.6, 0.75, 0.26], [1.1, 0.5, 0.36], [1.6, 0.3, 0.45], [2.1, 0.7, 0.42]] as const).forEach(([t, x, y], i) => launch(ev, t, x, y, 0.7, [['#fbbf24', '#f59e0b', '#fff7cf'], ['#ef4444', '#fbbf24', '#fff'], ['#22c55e', '#fde68a', '#fff'], ['#ec4899', '#fbbf24', '#fff'], ['#fde68a', '#f97316', '#fff']][i]));
  d.loop = (S, t, dt) => { if (t > 1) S.emit('g', 20, dt, () => fall(S, 'glit', GOLD, 1.8, 50, { tw: 9 })); };
});
// Moonlight: shooting stars cross the night, a soft gold star burst, stars drift down.
def('PK-moon', 5.5, ['#020617', '#0f1e3d'], '#fde68a', 2.4, (ev, d) => {
  [0.3, 1.2, 2.1].forEach((t, i) => at(ev, t, (S) => { const u = S.u; S.add({ k: 'star5', x: -20 * u, y: S.H * (0.12 + i * 0.1), vx: S.W * 0.75, vy: S.H * 0.18, s: 9 * u, c: '#fff3b0', life: 1.5, vr: 3, trail: 70, tc: '#fde68a', fo: 0.95 }); }));
  at(ev, 2.3, (S) => { S.setFlash(0.3, '#fef3c7'); burst(S, S.W / 2, S.H * 0.42, { k: 'star5', cols: ['#fde68a', '#fffbea', '#c7d2fe'], n: 30, sp: 140, grav: 60, drag: 0.5, life: 2.4, s: 5, spin: 3 }); });
  d.loop = (S, t, dt) => { if (t > 2.3) S.emit('s', 12, dt, () => fall(S, 'star5', ['#fde68a', '#ffffff', '#c7d2fe'], 3, 45, { vr: 2 })); };
});
// Butterfly Garden: butterflies burst from the middle and flutter across.
def('PK-butterfly', 5, ['#1a0b2e', '#6b21a8'], '#f0abfc', 1.6, (ev) => {
  const W2 = ['#f0abfc', '#c026d3', '#fbcfe8', '#a78bfa', '#fde68a'];
  at(ev, 0.5, (S) => {
    const u = S.u;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, v = (90 + S.R() * 60) * u; S.add({ k: 'fly', x: S.W / 2, y: S.H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.8, s: (8 + S.R() * 5) * u, c: W2[i % 5], life: 3.6, wob: 30 * u, wf: 4, ph: S.R() * 6, fl: 24, rot: a + Math.PI / 2, trail: 3, tc: W2[i % 5] }); }
    S.setFlash(0.25, '#fbcfe8');
  });
  for (let i = 0; i < 6; i++) at(ev, 2.2 + i * 0.45, (S) => { const u = S.u, dir = i % 2 ? -1 : 1; S.add({ k: 'fly', x: dir > 0 ? -20 * u : S.W + 20 * u, y: S.H * (0.2 + ((i * 0.37) % 1) * 0.6), vx: dir * 90 * u * (S.W / 300 / u), s: (10 + S.R() * 4) * u, c: W2[i % 5], life: 3.4, wob: 50 * u, wf: 3, ph: S.R() * 6, fl: 20, trail: 4, tc: W2[i % 5], rot: dir * 0.25 }); });
});
// Phoenix Fire (timed to its sound, Grand Finale: shells at 0.6, 1.25, 1.85, 2.5, 3.05 s, finale 4.15–4.31 s):
// fire shells climb and burst across the sky, then three big blazes together; embers rise all the time.
def('PK-phoenix', 6, ['#120200', '#7c1d06'], '#f97316', 4.35, (ev, d) => {
  const F = ['#fde047', '#f97316', '#dc2626', '#fff7ed', '#fb923c'];
  ([[0.6, 0.3, 0.32], [1.25, 0.7, 0.26], [1.85, 0.48, 0.45], [2.5, 0.22, 0.55], [3.05, 0.76, 0.5]] as const).forEach(([t, x, y], i) => {
    at(ev, t - 0.55, (S) => rise(S, x * S.W, y * S.H, 0.55, '#fde047'));
    at(ev, t, (S) => burst(S, x * S.W, y * S.H, { cols: [F[i % 5], F[(i + 1) % 5], '#fff'], n: 70, sp: 135, trail: 1 }));
  });
  ([[0.3, 0.3], [0.7, 0.28], [0.5, 0.2]] as const).forEach(([x, y], i) => {
    at(ev, 3.6, (S) => rise(S, x * S.W, y * S.H, 0.55, '#fde047'));
    at(ev, 4.15 + i * 0.08, (S) => { burst(S, x * S.W, y * S.H, { k: 'spark', shape: i === 2 ? 'star' : undefined, cols: [F[i], '#fff', F[(i + 2) % 5]], n: 90, sp: 160, trail: 1.5 }); S.setShake(7 * S.u); S.setFlash(0.35, '#fed7aa'); });
  });
  d.loop = (S, _t, dt) => S.emit('e', 26, dt, () => S.add({ k: 'spark', x: S.R() * S.W, y: S.H + 5, vy: -(60 + S.R() * 90) * S.u, s: (1.4 + S.R() * 1.4) * S.u, c: ['#fde047', '#f97316', '#ef4444'][(S.R() * 3) | 0], life: 3, wob: 14 * S.u, wf: 2, ph: S.R() * 6 }));
});
// Neon: lightning bolts strike in cyan and magenta with neon rings.
def('PK-neon', 5, ['#02010a', '#1a0533'], '#22d3ee', 1.8, (ev, d) => {
  ([[0.4, 0.3], [1.3, 0.7], [2.2, 0.5], [3.1, 0.35], [3.3, 0.65]] as const).forEach(([t, x], i) => at(ev, t, (S) => {
    const gx = x * S.W, gy = S.H * 0.55, c = i % 2 ? '#f0abfc' : '#22d3ee';
    S.add({ k: 'bolt', x: 0, y: 0, s: 1, pts: boltPts(S.R, gx, 0, gx, gy, 10, 30 * S.u), c, life: 0.4, fi: 0.01, fo: 0.35 });
    S.setFlash(0.4, c); S.setShake(5 * S.u);
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x: gx, y: gy, s: (60 + r * 40) * S.u, g0: 0.05, g1: 1, c: ['#22d3ee', '#f0abfc', '#a5f3fc'][r], life: 0.7 + r * 0.15, fi: 0.01 });
    burst(S, gx, gy, { k: 'glit', cols: ['#22d3ee', '#f0abfc', '#fff'], n: 26, sp: 140, grav: 120, life: 1.3, s: 2.4, ring: false });
  }));
  d.loop = (S, _t, dt) => S.emit('n', 10, dt, () => fall(S, 'glit', ['#22d3ee', '#f0abfc'], 1.8, 50, { tw: 10 }));
});

// ── Ultra packs with their own scenes (each timed to its own 5 s sound, in the pack's colours) ──
// Ultra Thunder Storm (u14_win.wav: rain all through, cracks at 0.36, 1.48, 2.28, the big one 3.26, rumble to 4):
// rain streaks slant down, each crack = a forked bolt from the top to the ground with a white-blue flash,
// splash ring + sparks where it lands; the big strike splits in three and shakes the card.
def('PK-ustorm', 5, ['#060912', '#1e293b'], '#7dd3fc', 3.3, (ev, d) => {
  const SB = ['#e0f2fe', '#7dd3fc', '#60a5fa', '#ffffff'];
  const strike = (S: Sys, x: number, big: boolean) => {
    const u = S.u, gx = x * S.W, gy = S.H * (big ? 0.82 : 0.7 + S.R() * 0.12);
    S.add({ k: 'bolt', x: 0, y: 0, s: big ? 1.6 : 1, pts: boltPts(S.R, gx + (S.R() - 0.5) * 40 * u, 0, gx, gy, 12, 34 * u), c: '#e0f2fe', life: big ? 0.5 : 0.32, fi: 0.01, fo: 0.3 });
    if (big) for (const dx of [-70, 70]) S.add({ k: 'bolt', x: 0, y: 0, s: 1, pts: boltPts(S.R, gx, gy * 0.45, gx + dx * u, gy * 0.9, 7, 22 * u), c: '#93c5fd', life: 0.4, fi: 0.01, fo: 0.3 });
    S.setFlash(big ? 0.75 : 0.45, '#dbeafe'); S.setShake((big ? 10 : 5) * u);
    for (let r = 0; r < (big ? 3 : 2); r++) S.add({ k: 'ring', x: gx, y: gy, s: (50 + r * 45) * u, g0: 0.05, g1: 1, c: SB[r], life: 0.6 + r * 0.15, fi: 0.01 });
    burst(S, gx, gy, { k: 'spark', cols: SB, n: big ? 46 : 24, sp: big ? 220 : 150, grav: 260, life: 1, s: 2.2, ring: false });
  };
  ([[0.36, 0.3, false], [1.48, 0.72, false], [2.28, 0.4, false], [3.26, 0.55, true]] as const).forEach(([t, x, b]) => at(ev, t, (S) => strike(S, x, b)));
  d.loop = (S, t, dt) => {
    const rate = t < 4.2 ? 70 : 70 * Math.max(0, 1 - (t - 4.2) / 0.8);
    S.emit('r', rate, dt, () => { const u = S.u; S.add({ k: 'streak', x: S.R() * S.W * 1.2 - 0.1 * S.W, y: -10 * u, vx: -60 * u, vy: (520 + S.R() * 160) * u, s: 1.3 * u, c: S.R() < 0.7 ? '#93c5fd' : '#e0f2fe', life: 1.3, a: 0.55, fo: 0.9 }); });
    S.emit('c', t < 4 ? 3 : 0, dt, () => S.add({ k: 'cloud', x: S.R() * S.W, y: (S.R() * 0.15) * S.H, vx: (S.R() - 0.5) * 20 * S.u, s: 50 * S.u, g0: 0.6, g1: 1.4, c: '#334155', life: 2.4, a: 0.35 }));
  };
});
// Ultra Pure Black (u10_win.wav: a slow swell 0.2–1.0, quiet shimmer, the hit at 3.2):
// silver dust is drawn into the middle while the sound swells, a ring of light opens, then at the hit a
// black-silver star explodes with silver roses' petals and diamond shards; silver glints twinkle.
def('PK-unoir', 5, ['#000000', '#121212'], '#e5e7eb', 3.3, (ev, d) => {
  const SV = ['#ffffff', '#e5e7eb', '#b8bec6', '#f1f5f9'];
  at(ev, 1.0, (S) => { S.setFlash(0.25, '#f1f5f9'); for (let r = 0; r < 3; r++) S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.45, s: (60 + r * 40) * S.u, g0: 0.05, g1: 1, c: SV[r], life: 0.9 + r * 0.2, fi: 0.01 }); burst(S, S.W / 2, S.H * 0.45, { k: 'star5', shape: 'ring', cols: SV, n: 16, sp: 90, grav: 0, drag: 0.6, life: 1.8, s: 3.5, spin: 2, ring: false }); });
  at(ev, 3.22, (S) => {
    const x = S.W / 2, y = S.H * 0.45;
    S.setFlash(0.7, '#ffffff'); S.setShake(8 * S.u);
    burst(S, x, y, { k: 'streak', shape: 'star', cols: ['#ffffff', '#cbd5e1'], n: 30, sp: 300, grav: 10, life: 0.9, s: 2.4, ring: false });
    burst(S, x, y, { k: 'petal', cols: ['#e5e7eb', '#9ca3af', '#f8fafc', '#6b7280'], n: 24, sp: 210, drag: 0.4, grav: 70, life: 2.6, s: 6.5, spin: 4, flip: 4, ring: false });
    burst(S, x, y, { k: 'gem', cols: ['#ffffff', '#d1d5db', '#9ca3af'], n: 14, sp: 250, drag: 0.35, grav: 150, life: 2, s: 5, spin: 7 });
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x, y, s: (90 + r * 60) * S.u, g0: 0.05, g1: 1, c: SV[r], life: 0.7 + r * 0.15, fi: 0.01 });
  });
  d.loop = (S, t, dt) => {
    if (t > 0.15 && t < 1.0) S.emit('in', 36, dt, () => { const a = S.R() * TAU, r = (110 + S.R() * 60) * S.u, x = S.W / 2, y = S.H * 0.45; S.add({ k: 'glit', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r / 0.7, vy: -Math.sin(a) * r / 0.7, s: 1.8 * S.u, c: SV[(S.R() * 4) | 0], life: 0.7, fo: 0.8 }); });
    S.emit('tw', 14, dt, () => S.add({ k: 'star5', x: S.R() * S.W, y: S.R() * S.H, s: (1.6 + S.R() * 1.6) * S.u, c: S.R() < 0.6 ? '#ffffff' : '#b8bec6', life: 1.1, tw: 9, vr: 1 }));
    if (t > 3.4) S.emit('p', 8, dt, () => fall(S, 'petal', ['#e5e7eb', '#9ca3af', '#6b7280'], 5, 45, { flip: 4, vr: 2, wob: 22 * S.u, wf: 1.4 }));
  };
});
// Ultra Sakura Night (u8_win.wav: chimes at 0, 0.9, 1.7, 2.5, a last bloom at 3.7):
// on each chime a blossom opens somewhere in the sky (pink petal ring + glow), then at 3.7 a big blossom in the
// middle; sakura petals drift down in a breeze all the time.
def('PK-usakura', 5, ['#070b18', '#3b0764'], '#f9a8d4', 3.8, (ev, d) => {
  const SK = ['#fbcfe8', '#f9a8d4', '#ec4899', '#fff1f2'];
  ([[0.05, 0.3, 0.28], [0.9, 0.72, 0.22], [1.7, 0.22, 0.55], [2.5, 0.78, 0.5]] as const).forEach(([t, x, y]) => at(ev, t, (S) => {
    burst(S, x * S.W, y * S.H, { k: 'petal', shape: 'ring', cols: SK, n: 14, sp: 85, drag: 0.5, grav: 25, life: 2, s: 5.5, spin: 2, flip: 3, ring: false });
    S.add({ k: 'ring', x: x * S.W, y: y * S.H, s: 70 * S.u, g0: 0.1, g1: 1, c: '#fbcfe8', life: 0.7, fi: 0.01 });
    spark(S, x * S.W, y * S.H, '#ffe4f1', 24, 0.45);
  }));
  at(ev, 3.7, (S) => { S.setFlash(0.3, '#fce7f3'); burst(S, S.W / 2, S.H * 0.45, { k: 'petal', shape: 'star', cols: SK, n: 40, sp: 190, drag: 0.45, grav: 50, life: 2.4, s: 6.5, spin: 3, flip: 4 }); for (let r = 0; r < 2; r++) S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.45, s: (90 + r * 50) * S.u, g0: 0.05, g1: 1, c: ['#fbcfe8', '#ec4899'][r], life: 0.8, fi: 0.01 }); });
  d.loop = (S, _t, dt) => {
    S.emit('p', 14, dt, () => fall(S, 'petal', SK, 4.5, 40, { vx: 40 * S.u, flip: 4, vr: 2, wob: 26 * S.u, wf: 1.5 }));
    S.emit('g', 8, dt, () => S.add({ k: 'glit', x: S.R() * S.W, y: S.R() * S.H, s: 1.8 * S.u, c: '#fff1f2', life: 1, tw: 10 }));
  };
});
// Ultra Rose Gold Luxe (u9_win.wav: a bright hit at 0.2, soft notes at 1.8 / 2.0, a glint at 2.7, a sparkle at 3.18):
// rose-gold butterflies burst out of the middle on the hit and flutter off, two more waves cross the card,
// a ring of rose-gold sparkle at 3.2; rose-gold glitter falls.
def('PK-urosegold', 5, ['#12060e', '#4a1832'], '#f3c29e', 1.0, (ev) => {
  const RG = ['#f3c29e', '#ffd7c2', '#b06a4e', '#fff8f0', '#e8a598'];
  at(ev, 0.2, (S) => {
    const u = S.u;
    S.setFlash(0.3, '#ffe4d6');
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, v = (95 + S.R() * 60) * u; S.add({ k: 'fly', x: S.W / 2, y: S.H * 0.45, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.8, s: (8 + S.R() * 5) * u, c: RG[i % 5], life: 3.4, wob: 30 * u, wf: 4, ph: S.R() * 6, flip: 14 }); }
    S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.45, s: 140 * u, g0: 0.1, g1: 1, c: '#ffd7c2', life: 0.7, fi: 0.01 });
  });
  [1.8, 2.0].forEach((t, j) => { for (let i = 0; i < 3; i++) at(ev, t + i * 0.18, (S) => { const u = S.u, dir = (i + j) % 2 ? -1 : 1; S.add({ k: 'fly', x: dir > 0 ? -20 * u : S.W + 20 * u, y: S.H * (0.2 + ((i * 0.31 + j * 0.17) % 1) * 0.6), vx: dir * (S.W + 40 * u) / 2.4, vy: -10 * u, s: (10 + S.R() * 4) * u, c: RG[(i + j) % 5], life: 2.6, wob: 40 * u, wf: 3, ph: S.R() * 6, flip: 14 }); }); });
  at(ev, 3.2, (S) => { burst(S, S.W / 2, S.H * 0.45, { k: 'star5', shape: 'ring', cols: RG, n: 26, sp: 140, grav: 30, life: 1.8, s: 4, spin: 3 }); });
});
// Ultra Brushed Steel (u6_win.wav: builds to a big hit at 1.4, then metal beats 1.9–3.7, last hit 4.0):
// a steel gear ring spins out at 1.4 with grinder sparks spraying from both bottom corners on every beat,
// steel discs ring out, the last hit throws a shower of sparks over the whole card.
def('PK-usteel', 5, ['#0b0c0e', '#1f2937'], '#f59e0b', 1.5, (ev, d) => {
  const ST = ['#f3f4f6', '#a1a7b0', '#d1d5db', '#6b7280'];
  const spray = (S: Sys, x: number, n: number) => { const u = S.u, R = S.R; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (x < 0.5 ? 0.6 : -0.6) + (R() - 0.5) * 0.9, v = (260 + R() * 260) * u; S.add({ k: 'spark', x: x * S.W, y: S.H - 4 * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 460 * u, s: 1.6 * u, c: R() < 0.6 ? '#fbbf24' : '#fff7ed', life: 1.4, trail: 6, tc: '#f59e0b' }); } };
  at(ev, 1.4, (S) => {
    const u = S.u, x = S.W / 2, y = S.H * 0.45;
    S.setFlash(0.45, '#fde68a'); S.setShake(7 * u);
    burst(S, x, y, { k: 'coin', shape: 'ring', cols: ST, n: 20, sp: 200, drag: 0.4, grav: 160, life: 2.2, s: 7, spin: 8, ring: false });
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x, y, s: (80 + r * 50) * u, g0: 0.05, g1: 1, c: ['#f3f4f6', '#fbbf24', '#a1a7b0'][r], life: 0.7 + r * 0.15, fi: 0.01 });
    spray(S, 0.02, 30); spray(S, 0.98, 30);
  });
  [1.9, 2.5, 2.9, 3.1, 3.4, 3.7].forEach((t, i) => at(ev, t, (S) => { spray(S, i % 2 ? 0.98 : 0.02, 18); S.add({ k: 'ring', x: S.W / 2, y: S.H * 0.45, s: 70 * S.u, g0: 0.2, g1: 1, c: '#d1d5db', life: 0.4, fi: 0.01, a: 0.6 }); }));
  at(ev, 4.0, (S) => { S.setFlash(0.4, '#fff7ed'); S.setShake(6 * S.u); burst(S, S.W / 2, S.H * 0.4, { k: 'spark', cols: ['#fbbf24', '#fff7ed', '#f59e0b'], n: 70, sp: 260, grav: 300, life: 1.6, s: 2.2, trail: 4, ring: false }); spray(S, 0.02, 24); spray(S, 0.98, 24); });
  d.loop = (S, t, dt) => { if (t > 1.4) S.emit('s', 22, dt, () => S.add({ k: 'spark', x: S.R() * S.W, y: -4, vx: (S.R() - 0.5) * 50 * S.u, vy: (120 + S.R() * 100) * S.u, ay: 280 * S.u, s: 1.3 * S.u, c: S.R() < 0.6 ? '#fbbf24' : '#e5e7eb', life: 1.5 })); };
});
// Ultra Black Diamond (u5_win.wav: the hit at 1.5–1.7, a second at 2.0, sparkle at 3.5 and 4.2):
// a black diamond cracks open at the hit — white / platinum diamond shards fly to every edge, rings of light,
// then two smaller diamond bursts; brilliant white glints twinkle all over.
def('PK-udiamond', 5, ['#050506', '#2a2a30'], '#f8fafc', 1.7, (ev, d) => {
  const DM = ['#ffffff', '#e5e7eb', '#d1d5db', '#9ca3af'];
  at(ev, 1.55, (S) => {
    const x = S.W / 2, y = S.H * 0.45;
    S.setFlash(0.65, '#ffffff'); S.setShake(8 * S.u);
    burst(S, x, y, { k: 'gem', cols: DM, n: 46, sp: 270, drag: 0.32, grav: 130, life: 2.3, s: 6, spin: 8 });
    burst(S, x, y, { k: 'streak', shape: 'star', cols: ['#ffffff', '#e5e7eb'], n: 40, sp: 300, grav: 10, life: 0.8, s: 2, ring: false });
    for (let r = 0; r < 3; r++) S.add({ k: 'ring', x, y, s: (90 + r * 55) * S.u, g0: 0.05, g1: 1, c: DM[r], life: 0.7 + r * 0.15, fi: 0.01 });
  });
  ([[2.0, 0.25, 0.3], [3.5, 0.75, 0.32], [4.2, 0.5, 0.62]] as const).forEach(([t, x, y]) => at(ev, t, (S) => { burst(S, x * S.W, y * S.H, { k: 'gem', cols: DM, n: 18, sp: 160, drag: 0.4, grav: 110, life: 1.7, s: 4.5, spin: 6 }); spark(S, x * S.W, y * S.H, '#ffffff', 30, 0.4); }));
  d.loop = (S, _t, dt) => S.emit('g', 22, dt, () => S.add({ k: 'star5', x: S.R() * S.W, y: S.R() * S.H, s: (1.6 + S.R() * 2) * S.u, c: S.R() < 0.7 ? '#ffffff' : '#d1d5db', life: 0.9, tw: 12, vr: 1 }));
});


/* ── Premium packs: every blast sits on a hit of the pack's own 5 s sound (owner, 2027-01-02: Molten Lava's
   blasts did not match). The times below are measured from assets/ultra/u{n}_win.wav. ── */
type Hit = [t: number, x: number, y: number, power: number];
const hits = (ev: Ev[], list: readonly Hit[], f: (S: Sys, x: number, y: number, p: number, i: number) => void) =>
  list.forEach(([t, x, y, p], i) => at(ev, t, (S) => f(S, x * S.W, y * S.H, p, i)));
const rings = (S: Sys, x: number, y: number, n: number, s: number, cols: string[]) => {
  for (let r = 0; r < n; r++) S.add({ k: 'ring', x, y, s: (s + r * s * 0.55) * S.u, g0: 0.05, g1: 1, c: cols[r % cols.length], life: 0.55 + r * 0.14, fi: 0.01 });
};
const bang = (S: Sys, c: string, flash: number, shake: number) => { S.setFlash(flash, c); if (shake) S.setShake(shake * S.u); };

// Hearts (u0): a heartbeat — lub-dub at 0.02 / 0.22, 1.22 / 1.42, 2.42 / 2.62, 3.62 / 3.82, a soft chime between.
def('PK-uhearts', 5, ['#1f000b', '#6d0019'], '#ff2d55', 1.5, (ev, d) => {
  const C = ['#ff2d55', '#ffc2cf', '#c2183b'];
  [0.02, 1.22, 2.42, 3.62].forEach((t, i) => {
    at(ev, t, (S) => { const x = S.W / 2, y = S.H * 0.45; bang(S, '#ffd0da', i === 3 ? 0.4 : 0.22, i === 3 ? 6 : 3); burst(S, x, y, { k: 'heart', shape: 'heart', cols: C, n: i === 3 ? 34 : 24, sp: 130 + i * 18, drag: 0.5, grav: 24, life: 1.5, s: 5.5, fo: 0.6, ring: false }); rings(S, x, y, i === 3 ? 3 : 1, 130, ['#ffc2cf', '#ff7a96']); });
    at(ev, t + 0.2, (S) => { const x = S.W / 2, y = S.H * 0.45; burst(S, x, y, { k: 'heart', shape: 'heart', cols: ['#ffc2cf', '#ff7a96'], n: 16, sp: 75, drag: 0.5, grav: 20, life: 1.1, s: 4, ring: false }); rings(S, x, y, 1, 85, ['#ff7a96']); });
  });
  hits(ev, [[0.72, 0.24, 0.26, 1], [1.92, 0.78, 0.3, 1], [3.12, 0.26, 0.62, 1]], (S, x, y) => { spark(S, x, y, '#ffe1e8', 30, 0.45); burst(S, x, y, { k: 'glit', cols: ['#ffffff', '#ffc2cf'], n: 14, sp: 80, grav: 40, life: 1, s: 2.2, tw: 12, ring: false }); });
  d.loop = (S, _t, dt) => S.emit('h', 7, dt, () => fall(S, 'heart', C, 4, 55, { flip: 3, wob: 16 * S.u, wf: 2 }));
});
// Kisses (u1): a kiss on every note (0, 0.52, 1.0, 1.5, 1.98), the big one at 2.28, then 2.98, 3.46, 3.94.
def('PK-ukisses', 5, ['#3b0326', '#9d174d'], '#f472b6', 2.4, (ev, d) => {
  const C = ['#e11d74', '#f472b6', '#fbcfe8', '#f6cbb7'];
  hits(ev, [[0.02, 0.28, 0.3, 1], [0.52, 0.72, 0.24, 1], [1.0, 0.22, 0.58, 1], [1.5, 0.78, 0.52, 1], [1.98, 0.5, 0.26, 1.2], [2.28, 0.5, 0.46, 3], [2.98, 0.26, 0.38, 1.3], [3.46, 0.74, 0.36, 1.3], [3.94, 0.5, 0.58, 1.6]], (S, x, y, p) => {
    if (p === 3) bang(S, '#fbcfe8', 0.4, 6);
    burst(S, x, y, { k: 'heart', cols: C, n: p === 3 ? 34 : Math.round(10 * p), sp: p === 3 ? 230 : 95 * p, grav: 50, drag: 0.45, life: p === 3 ? 2 : 1.2, s: p === 3 ? 6 : 4.6, spin: 2, flip: 2, ring: false });
    rings(S, x, y, p === 3 ? 3 : 1, p === 3 ? 100 : 62, C);
    spark(S, x, y, '#ffd1de', p === 3 ? 60 : 28, 0.4);
  });
  d.loop = (S, _t, dt) => S.emit('g', 9, dt, () => fall(S, 'glit', ['#fbcfe8', '#f6cbb7', '#fff'], 1.6, 40, { tw: 10 }));
});
// Royal Gold (u2): a swell, coins leap at 0.82, the crown of stars at 1.2, a glitter hush, the great finish at 3.84.
def('PK-uroyal', 5, ['#0a0702', '#2d2005'], '#f5b700', 1.5, (ev, d) => {
  const coins = (S: Sys, x0: number, n: number, k: number) => { const u = S.u, R = S.R; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.2, v = (250 + R() * 150) * u * k; S.add({ k: 'coin', x: x0, y: S.H + 6 * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 380 * u, s: (7 + R() * 5) * u, c: GOLD[i % 4], life: 2.4, flip: 10, ph: R() * 6 }); } };
  at(ev, 0.82, (S) => { bang(S, '#fff1b0', 0.3, 5); coins(S, S.W / 2, 24, 1.05); rings(S, S.W / 2, S.H * 0.95, 2, 110, GOLD); });
  at(ev, 1.2, (S) => { const x = S.W / 2, y = S.H * 0.4; bang(S, '#fff1b0', 0.35, 4); burst(S, x, y, { k: 'star5', shape: 'star', cols: GOLD, n: 34, sp: 175, grav: 60, life: 2, s: 5, spin: 6 }); rings(S, x, y, 2, 95, GOLD); });
  at(ev, 3.84, (S) => { const x = S.W / 2, y = S.H * 0.45; bang(S, '#fff8dc', 0.6, 8); burst(S, x, y, { k: 'streak', cols: ['#fff', '#ffd34d'], n: 30, sp: 280, grav: 20, life: 0.9, s: 2.3, ring: false }); burst(S, x, y, { k: 'star5', cols: GOLD, n: 26, sp: 220, grav: 90, life: 1.6, s: 5.5, spin: 6, ring: false }); rings(S, x, y, 3, 100, GOLD); });
  at(ev, 3.96, (S) => { coins(S, S.W * 0.22, 11, 0.95); coins(S, S.W * 0.78, 11, 0.95); });
  d.loop = (S, t, dt) => { if (t < 0.8) S.emit('in', 34, dt, () => { const a = S.R() * TAU, r = (120 + S.R() * 50) * S.u, x = S.W / 2, y = S.H * 0.45; S.add({ k: 'glit', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r / 0.6, vy: -Math.sin(a) * r / 0.6, s: 2 * S.u, c: '#ffd34d', life: 0.6, fo: 0.8 }); }); S.emit('g', 20, dt, () => fall(S, 'glit', GOLD, 1.7, 60, { tw: 8 })); };
});
// Frozen Ice (u3): frost gathers, the ice cracks at 1.12, bursts at 1.42, splinters at 1.66, a crystal ring at 1.96, bells after.
def('PK-uice', 5, ['#020f1f', '#0c4a6e'], '#38bdf8', 1.7, (ev, d) => {
  const C = ['#ffffff', '#e0f2fe', '#bae6fd', '#38bdf8'];
  hits(ev, [[1.12, 0.5, 0.42, 1], [1.42, 0.5, 0.45, 3], [1.66, 0.26, 0.34, 1.4], [1.96, 0.74, 0.36, 1.4]], (S, x, y, p) => {
    bang(S, '#e0f2fe', p === 3 ? 0.55 : 0.2, p === 3 ? 7 : 3);
    burst(S, x, y, { k: 'gem', cols: C, n: p === 3 ? 42 : Math.round(12 * p), sp: p === 3 ? 250 : 140, grav: 120, drag: 0.38, life: 1.9, s: 5.2, spin: 6, ring: false });
    rings(S, x, y, p === 3 ? 3 : 1, p === 3 ? 95 : 70, C);
  });
  hits(ev, [[2.7, 0.3, 0.55, 1], [3.1, 0.7, 0.28, 1], [3.6, 0.5, 0.42, 1.5]], (S, x, y, p) => { burst(S, x, y, { k: 'star5', shape: 'ring', cols: ['#ffffff', '#e0f2fe'], n: Math.round(12 * p), sp: 80 * p, grav: 15, life: 1.2, s: 3.6, spin: 3, ring: false }); spark(S, x, y, '#ffffff', 26, 0.4); });
  d.loop = (S, _t, dt) => S.emit('s', 14, dt, () => fall(S, 'star5', C, 2.4, 40, { wob: 20 * S.u, wf: 1.5, vr: 1 }));
});
// Galaxy (u4): a star spiral turns in, the star is born at 1.6–1.72, a second wave at 2.1, shooting stars at 3.16 and 4.24.
const SPIRAL = ['#f0abfc', '#c084fc', '#ffffff', '#f472b6'];
def('PK-ugalaxy', 5, ['#03010b', '#2e1065'], '#c084fc', 1.95, (ev, d) => {
  at(ev, 0.78, (S) => rings(S, S.W / 2, S.H * 0.45, 1, 70, SPIRAL));
  at(ev, 1.62, (S) => { const x = S.W / 2, y = S.H * 0.45; bang(S, '#f5d0fe', 0.55, 6); burst(S, x, y, { k: 'star5', cols: SPIRAL, n: 32, sp: 205, grav: 0, drag: 0.5, life: 2, s: 4.8, spin: 4, ring: false }); burst(S, x, y, { k: 'streak', cols: ['#fff', '#cfe3ff', '#f0abfc'], n: 28, sp: 240, grav: 0, life: 1, s: 2.2, ring: false }); rings(S, x, y, 3, 90, SPIRAL); });
  at(ev, 2.1, (S) => { const x = S.W / 2, y = S.H * 0.45; bang(S, '#e9d5ff', 0.25, 3); burst(S, x, y, { k: 'star5', shape: 'ring', cols: SPIRAL, n: 24, sp: 150, grav: 0, drag: 0.5, life: 1.7, s: 4, spin: 3 }); });
  ([[3.16, 0.92, -1], [4.24, 0.08, 1]] as const).forEach(([t, x, dir]) => at(ev, t, (S) => { const u = S.u; S.setFlash(0.15, '#e9d5ff'); S.add({ k: 'star5', x: S.W * x, y: S.H * 0.12, vx: dir * S.W * 0.95, vy: S.H * 0.5, s: 7 * u, c: '#ffffff', life: 0.75, vr: 4, trail: 50, tc: '#f0abfc', fo: 0.9, fi: 0.01 }); spark(S, S.W * x, S.H * 0.12, '#ffffff', 40, 0.4); }));
  d.loop = (S, t, dt) => { S.emit('sp', t < 1.6 ? 40 : 14, dt, () => { const arm = S.R() < 0.5 ? 0 : Math.PI, r = (10 + S.R() * 120) * S.u, a = arm + r * 0.035 + t * 1.6; S.add({ k: 'glit', x: S.W / 2 + Math.cos(a) * r, y: S.H * 0.45 + Math.sin(a) * r * 0.6, s: (1.2 + S.R() * 1.6) * S.u, c: SPIRAL[(S.R() * 4) | 0], life: 0.9, tw: 9 }); }); };
});
// Masquerade (u7): the ball — magenta and gold confetti on 0, 1.06, 2.1 and the finish 3.12–3.24, small pops between.
def('PK-umasq', 5, ['#140214', '#7e1b82'], '#f0abfc', 2.2, (ev, d) => {
  const C = ['#f0abfc', '#e879f9', '#ffd34d', '#fff1b0', '#c026d3'];
  hits(ev, [[0.02, 0.5, 0.4, 2], [0.56, 0.24, 0.3, 1], [1.06, 0.72, 0.3, 2.2], [1.52, 0.3, 0.58, 1], [2.1, 0.28, 0.32, 2.2], [2.56, 0.74, 0.56, 1], [3.12, 0.3, 0.42, 2], [3.24, 0.7, 0.42, 2.6]], (S, x, y, p) => {
    if (p >= 2) bang(S, '#f5d0fe', 0.14 * p, 2.4 * p);
    burst(S, x, y, { k: p >= 2 ? 'conf' : 'star5', cols: C, n: Math.round(p >= 2 ? 11 * p : 10), sp: p >= 2 ? 95 * p : 90, drag: 0.4, grav: p >= 2 ? 110 : 30, life: p >= 2 ? 1.9 : 1, s: p >= 2 ? 5 : 3.6, spin: 6, flip: 5, ring: false });
    if (p >= 2) burst(S, x, y, { k: 'star5', cols: ['#ffd34d', '#fff1b0'], n: 9, sp: 80 * p, drag: 0.4, grav: 60, life: 1.5, s: 4.4, spin: 5, ring: false });
    rings(S, x, y, p >= 2 ? 2 : 1, p >= 2 ? 85 : 50, ['#ffd34d', '#f0abfc']);
  });
  d.loop = (S, _t, dt) => S.emit('g', 14, dt, () => fall(S, 'glit', ['#ffd34d', '#fff1b0', '#f0abfc'], 1.8, 48, { tw: 9 }));
});
// Molten Lava (u11): the rock cracks on every drum (0.02, 0.32, 0.58, 0.84, 1.14, 1.38, 1.66, 1.96), a hush draws the
// embers in from 2.3, and the volcano blows at 2.98.
def('PK-ulava', 5, ['#120200', '#7c1d06'], '#f97316', 3.25, (ev, d) => {
  const F = ['#fde047', '#f97316', '#dc2626', '#fff7ed', '#fb923c'];
  hits(ev, [[0.02, 0.3, 0.34, 1.5], [0.32, 0.72, 0.28, 1.2], [0.58, 0.5, 0.56, 1.3], [0.84, 0.22, 0.6, 1], [1.14, 0.78, 0.55, 1], [1.38, 0.35, 0.24, 1.4], [1.66, 0.66, 0.38, 1.9], [1.96, 0.5, 0.44, 1.3]], (S, x, y, p, i) => {
    bang(S, '#fed7aa', 0.13 * p, 2.6 * p);
    burst(S, x, y, { cols: [F[i % 5], F[(i + 1) % 5], '#fff7ed'], n: Math.round(13 * p), sp: 125 * p, grav: 120, life: 0.95, s: 3, ring: false });
    rings(S, x, y, 1, 62 * p, ['#fb923c']);
  });
  at(ev, 2.98, (S) => {
    const u = S.u, R = S.R, x = S.W / 2, y = S.H * 0.46;
    bang(S, '#ffedd5', 0.8, 12);
    burst(S, x, y, { k: 'streak', cols: ['#fff7ed', '#fde047', '#f97316'], n: 40, sp: 330, grav: 60, life: 1.1, s: 3, ring: false });
    burst(S, x, y, { k: 'spark', cols: F, n: 34, sp: 230, grav: 230, drag: 0.5, life: 1.7, s: 4.2, ring: false });
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.1, v = (290 + R() * 190) * u; S.add({ k: 'spark', x: x + (R() - 0.5) * 30 * u, y: S.H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 400 * u, s: (3 + R() * 3) * u, c: F[i % 5], life: 1.9, fi: 0.01 }); }
    for (let i = 0; i < 5; i++) S.add({ k: 'smoke', x: x + (R() - 0.5) * 80 * u, y, vx: (R() - 0.5) * 50 * u, vy: -40 * u, s: 34 * u, g0: 0.4, g1: 2.2, c: '#7c2d12', life: 1.8, a: 0.4 });
    rings(S, x, y, 3, 110, ['#fff7ed', '#fb923c', '#dc2626']);
  });
  d.loop = (S, t, dt) => {
    if (t > 2.25 && t < 2.9) S.emit('in', 40, dt, () => { const a = S.R() * TAU, r = (110 + S.R() * 60) * S.u, k = Math.max(0.12, 2.98 - t), x = S.W / 2, y = S.H * 0.46; S.add({ k: 'spark', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r / k, vy: -Math.sin(a) * r / k, s: 2.2 * S.u, c: F[(S.R() * 3) | 0], life: k, fo: 0.9 }); });
    S.emit('e', 14, dt, () => S.add({ k: 'spark', x: S.R() * S.W, y: S.H + 5, vy: -(70 + S.R() * 90) * S.u, s: (1.5 + S.R() * 1.4) * S.u, c: F[(S.R() * 3) | 0], life: 2.6, wob: 14 * S.u, wf: 2, ph: S.R() * 6 }));
  };
});
// Deep Ocean (u12): silver splashes on the waves of the sound (0.24 … 2.64), the whale's leap at 3.0, bubbles all along.
def('PK-udeep', 5, ['#020a22', '#123a9c'], '#60a5fa', 3.2, (ev, d) => {
  const C = ['#ffffff', '#dbeafe', '#93c5fd', '#67e8f9'];
  hits(ev, [[0.24, 0.3, 0.34, 1], [0.64, 0.7, 0.28, 1], [0.82, 0.5, 0.5, 1.3], [1.18, 0.24, 0.56, 1.4], [1.72, 0.76, 0.5, 1], [2.1, 0.36, 0.28, 1], [2.28, 0.64, 0.4, 1.4], [2.64, 0.28, 0.44, 1], [3.0, 0.5, 0.46, 3], [3.7, 0.72, 0.3, 1]], (S, x, y, p) => {
    if (p === 3) bang(S, '#dbeafe', 0.5, 7);
    burst(S, x, y, { k: 'drop', cols: C, n: p === 3 ? 34 : Math.round(10 * p), sp: p === 3 ? 240 : 115 * p, grav: 190, drag: 0.5, life: p === 3 ? 1.7 : 1, s: p === 3 ? 5.5 : 4, ring: false });
    if (p === 3) burst(S, x, y, { k: 'streak', shape: 'ring', cols: ['#ffffff', '#93c5fd'], n: 24, sp: 260, grav: 0, life: 0.8, s: 2.2, ring: false });
    rings(S, x, y, p === 3 ? 3 : 2, p === 3 ? 100 : 46 * p, C);
  });
  d.loop = (S, _t, dt) => S.emit('b', 9, dt, () => S.add({ k: 'ring', x: S.R() * S.W, y: S.H + 8, vy: -(60 + S.R() * 60) * S.u, s: (5 + S.R() * 7) * S.u, c: C[(S.R() * 4) | 0], life: 3, a: 0.55, wob: 16 * S.u, wf: 2.4, ph: S.R() * 6 }));
});
// Neon Cyber (u13): a beat track from 0.82 — neon rings on every beat, bolts on the strong ones, the last drop at 4.0.
def('PK-uneon', 5, ['#02010a', '#1a0533'], '#22d3ee', 2.15, (ev, d) => {
  const C = ['#22d3ee', '#f0abfc', '#a5f3fc'];
  hits(ev, [[0.82, 0.5, 0.5, 3], [1.1, 0.25, 0.34, 1], [1.46, 0.75, 0.34, 1], [1.66, 0.32, 0.55, 2], [1.88, 0.7, 0.58, 1], [2.1, 0.66, 0.48, 2], [2.28, 0.26, 0.28, 1], [2.48, 0.5, 0.3, 1], [2.72, 0.36, 0.56, 2], [2.96, 0.78, 0.3, 1], [3.18, 0.22, 0.5, 1], [3.38, 0.62, 0.52, 2], [3.76, 0.34, 0.3, 1], [4.0, 0.5, 0.5, 3]], (S, x, y, p, i) => {
    const c = C[i % 2];
    if (p > 1) { S.add({ k: 'bolt', x: 0, y: 0, s: p === 3 ? 1.5 : 1, pts: boltPts(S.R, x, 0, x, y, 9, 28 * S.u), c, life: 0.3, fi: 0.01, fo: 0.35 }); bang(S, c, p === 3 ? 0.4 : 0.2, p === 3 ? 6 : 3); }
    burst(S, x, y, { k: p > 1 ? 'gem' : 'glit', cols: [c, C[2], '#fff'], n: p === 3 ? 24 : p === 2 ? 11 : 7, sp: p === 3 ? 210 : 110, grav: 100, life: p > 1 ? 1.1 : 0.7, s: p > 1 ? 4 : 2.6, spin: 6, ring: false });
    rings(S, x, y, p, p === 3 ? 85 : 52, [c, C[(i + 1) % 2], C[2]]);
  });
  d.loop = (S, _t, dt) => S.emit('n', 9, dt, () => fall(S, 'glit', ['#22d3ee', '#f0abfc'], 1.8, 50, { tw: 10 }));
});
export const SCENE_BY_CODE: Record<string, Scene> = Object.fromEntries(SCENES.map((s) => [s.code, s]));
export const SCENE_CODES = SCENES.map((s) => s.code);

/* ── recording ── */
export const FPS = 15;
/** One recorded particle: frames every 1 / FPS s from `t0` (s): x, y, alpha, rot (rad), grow, flip (scaleX). */
export interface Rec {
  k: Kind; c: string; s: number; t0: number;
  /** Packed frames: [x, y, a, rot, grow, flip, vx, vy] per frame. */
  f: number[];
  fl?: number; ph?: number; pts?: [number, number][];
}
const STRIDE = 8;
export { STRIDE as REC_STRIDE };

const SHAPES = new Set<Kind>(['coin', 'petal', 'heart', 'conf', 'ribbon', 'balloon', 'star5', 'gem', 'drop', 'fly', 'rocket']);
const BIG = new Set<Kind>(['ring', 'smoke', 'cloud', 'bolt']);

function hashCode(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Runs the scene once at 30 steps a second, recording every particle (15 frames a second). */
function run(d: Scene, W: number, H: number) {
  const S = new Sys(W, H, hashCode(d.code));
  S.tint = d.tint;
  const recs = new Map<number, Rec & { life: number }>();
  S.onAdd = (p) => {
    recs.set(p.id, { k: p.k, c: p.c, s: p.s, t0: -1, f: [], fl: p.fl, ph: p.ph, pts: p.pts, life: p.life });
  };
  const ev = { i: 0 };
  const dt = 1 / 30;
  const per = 30 / FPS;
  const steps = Math.ceil(d.dur * 30);
  for (let i = 0; i < steps; i++) {
    S.step(dt, d, ev);
    if (i % per !== 0) continue;
    for (const p of S.ps) {
      const r = recs.get(p.id);
      if (!r) continue;
      if (r.t0 < 0) r.t0 = S.t;
      r.f.push(p.x, p.y, alphaOf(p), p.rot, growOf(p), p.flip ? Math.cos(p.age * p.flip + (p.ph || 0)) : 1, p.vx, p.vy);
    }
  }
  return { recs: [...recs.values()].filter((r) => r.f.length >= STRIDE * 2), flashes: S.flashes, shakes: S.shakes };
}

/** Max moving particles drawn for one scene (phones). */
const BUDGET = 240;

export interface Recorded { recs: Rec[]; flashes: { t: number; a: number; c: string }[]; shakes: { t: number; a: number }[] }
/** Simulates a scene for this size and records a budget of its particles. */
export function record(code: string, W: number, H: number): Recorded {
  const d = SCENE_BY_CODE[code];
  const all = run(d, W, H);
  const big = all.recs.filter((m) => BIG.has(m.k));
  const shapes = all.recs.filter((m) => SHAPES.has(m.k));
  const tiny = all.recs.filter((m) => !BIG.has(m.k) && !SHAPES.has(m.k));
  const pick = <T,>(arr: T[], n: number) => {
    if (arr.length <= n) return arr;
    const out: T[] = [];
    for (let i = 0; i < n; i++) out.push(arr[Math.floor((i * arr.length) / n)]);
    return out;
  };
  const bigK = pick(big, 40);
  const shapeK = pick(shapes, Math.max(60, BUDGET - bigK.length - 60));
  // Tiny sparks: keep the bigger / longer ones first, then spread over time.
  // Trail glitter is plentiful; burst sparks / streaks carry the shapes, so they come first.
  const score = (m: { k: Kind; s: number; life: number }) => m.s * Math.sqrt(m.life) * (m.k === 'glit' ? 0.55 : 1);
  const tinySorted = [...tiny].sort((a, b) => score(b) - score(a));
  const tinyN = Math.max(40, BUDGET - bigK.length - shapeK.length);
  const head = tinySorted.slice(0, Math.floor(tinyN * 0.65));
  const rest = pick(tinySorted.slice(head.length).sort((a, b) => a.t0 - b.t0), tinyN - head.length);
  const recs = [...bigK, ...shapeK, ...head, ...rest].sort((a, b) => a.t0 - b.t0).map(({ life: _l, ...r }) => r);
  return { recs, flashes: all.flashes, shakes: all.shakes };
}
