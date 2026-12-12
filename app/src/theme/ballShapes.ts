// Theme-pack ball shapes (owner, 2026-12-12): with a theme pack the opening balls and the Home
// app-icon balls take the pack's own symbol as their shape — a heart, lips, a crown, a snowflake …
// Each shape sits in a −12…12 box: `d` = the solid body (filled with the ball's gradient),
// `face` = the white number disc [cx, cy, r], `extra` = small fixed-colour details drawn on top.
import { THEME_PACKS, type PackMotif } from './themePacks';

const f1 = (n: number) => n.toFixed(2);
const starPath = (n: number, outer: number, inner: number, rot = -Math.PI / 2) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const r = i % 2 ? inner : outer;
    d += (i ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(r * Math.sin(a));
  }
  return d + 'Z';
};
const gearPath = () => {
  let d = '';
  const n = 9;
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n;
    const r = i % 2 ? 8.4 : 11;
    const a2 = a + (Math.PI / n) * 0.6;
    d += (i ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(r * Math.sin(a)) + 'L' + f1(r * Math.cos(a2)) + ' ' + f1(r * Math.sin(a2));
  }
  return d + 'Z';
};
/** Crescent: circle r 10 at (-1, 0.6) minus circle r 8.2 at (3.8, -2.4). */
const moonPath = () => {
  const [x1, y1, r1, x2, y2, r2] = [-1, 0.6, 10.4, 4, -2.6, 8.2];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(r1 * r1 - a * a);
  const mx = x1 + (a * dx) / d;
  const my = y1 + (a * dy) / d;
  const p = [mx + (h * dy) / d, my - (h * dx) / d];
  const q = [mx - (h * dy) / d, my + (h * dx) / d];
  return `M${f1(p[0])} ${f1(p[1])}A${r1} ${r1} 0 1 0 ${f1(q[0])} ${f1(q[1])}A${r2} ${r2} 0 0 1 ${f1(p[0])} ${f1(p[1])}Z`;
};

export type BallShape = {
  d: string;
  face: [number, number, number];
  extra?: string;
};

export const BALL_SHAPES: Record<PackMotif, BallShape> = {
  heart: {
    d: 'M0 10.6C-11.4 3.2-13.2-5.4-7.6-9.6C-4-12-0.8-10.2 0-6.8C0.8-10.2 4-12 7.6-9.6C13.2-5.4 11.4 3.2 0 10.6Z',
    face: [0, -1.4, 5.2],
  },
  lips: {
    d: 'M-12 0.2C-9.2-4.6-6.2-7.4-3-6.4C-1.6-6-0.6-5.2 0-4.4C0.6-5.2 1.6-6 3-6.4C6.2-7.4 9.2-4.6 12 0.2C8.6 6 4.4 8.4 0 8.4C-4.4 8.4-8.6 6-12 0.2Z',
    face: [0, 0.8, 4.4],
  },
  crown: {
    d: 'M-11.4 8L-12.4-6.2L-5.6 0L0-11L5.6 0L12.4-6.2L11.4 8Z',
    face: [0, 2, 4.6],
    extra: '<circle cx="0" cy="-11" r="1.7" fill="#FFF7CF"/><circle cx="-12.4" cy="-6.2" r="1.4" fill="#FFF7CF"/><circle cx="12.4" cy="-6.2" r="1.4" fill="#FFF7CF"/>',
  },
  snow: {
    d: starPath(6, 11.4, 6.2),
    face: [0, 0, 5.2],
    extra: '<g stroke="#FFFFFF" stroke-width=".7" opacity=".6">' + [0, 60, 120].map((r) => `<path d="M0-11V11" transform="rotate(${r})"/>`).join('') + '</g>',
  },
  star: { d: starPath(5, 12, 5.6), face: [0, 0.6, 4.6] },
  leaf: {
    d: 'M0-11.6C8.4-7.2 9.6 3.4 0 11.6C-9.6 3.4-8.4-7.2 0-11.6Z',
    face: [0, 0, 4.8],
    extra: '<path d="M0 5V11" stroke="#FFFFFF" stroke-width=".7" opacity=".55"/>',
  },
  cut: {
    d: 'M-11.4-3.6L-6.4-10.2H6.4L11.4-3.6L0 11.4Z',
    face: [0, -2.2, 4.4],
    extra: '<path d="M-11.4-3.6H11.4M-6.4-10.2L-3.2-3.6M6.4-10.2L3.2-3.6M-3.2-3.6L0 11.4L3.2-3.6" fill="none" stroke="#FFFFFF" stroke-width=".6" opacity=".55"/>',
  },
  gear: { d: gearPath(), face: [0, 0, 5.6] },
  rose: {
    d: 'M-7.6-1.6C-8.8-7.6-4.4-11.4 0-11.2C4.4-11.4 8.8-7.6 7.6-1.6C9.4 4.8 4.8 9 0 9C-4.8 9-9.4 4.8-7.6-1.6Z',
    face: [0, -0.6, 4.6],
    extra:
      '<path d="M-0.8 7.4C-5.2 11.4-10.8 10.4-11.8 6C-7.8 4.4-3.8 5-0.8 7.4Z" fill="#15803D" stroke="#052E16" stroke-width=".6"/>' +
      '<path d="M0.8 7.4C5.2 11.4 10.8 10.4 11.8 6C7.8 4.4 3.8 5 0.8 7.4Z" fill="#166534" stroke="#052E16" stroke-width=".6"/>',
  },
  diya: {
    d: 'M-11.6-0.6C-10.6 9.6 10.6 9.6 11.6-0.6C4.4 2.2-4.4 2.2-11.6-0.6Z',
    face: [0, 4, 3.4],
    extra:
      '<path d="M0-11.6C3.8-7.4 4-3.2 0-0.4C-4-3.2-3.8-7.4 0-11.6Z" fill="#FBBF24" stroke="#EA580C" stroke-width=".6"/><path d="M0-6.4C1.5-4.6 1.5-2.8 0-1.6C-1.5-2.8-1.5-4.6 0-6.4Z" fill="#FFF7CF"/>',
  },
  moon: {
    d: moonPath(),
    face: [-6, 3.8, 3.4],
    extra: '<path d="M7.6-10.6L8.4-8.4L10.6-7.6L8.4-6.8L7.6-4.6L6.8-6.8L4.6-7.6L6.8-8.4Z" fill="#FFF7CF"/>',
  },
  butterfly: {
    d: 'M0-2.4C-3-9.8-11.4-11.8-11.8-5C-12-0.6-6.2 1.2-1.4 0.2C-6.8 2.4-9.6 8-6.2 10.4C-2.8 12-0.4 6.4 0 2.2C0.4 6.4 2.8 12 6.2 10.4C9.6 8 6.8 2.4 1.4 0.2C6.2 1.2 12-0.6 11.8-5C11.4-11.8 3-9.8 0-2.4Z',
    face: [0, 0.6, 3.6],
  },
  flame: {
    d: 'M0 11.8C-8.2 11.8-10.6 3.8-7.2-2.6C-6 1.2-3.8 1.4-3.6-1.2C-3.6-6.2 0-8.6 1.2-12C2.4-7.2 8.4-3.6 8.4 3.6C8.4 8.4 4.8 11.8 0 11.8Z',
    face: [0, 3.8, 4.6],
  },
  bolt: {
    d: 'M3.6-12L-9 2.4H-1.6L-4.4 12L9.2-3.4H2.2L5.8-12Z',
    face: [-0.2, -0.4, 3.2],
  },
};

/** The applied pack's motif, or null for an ordinary theme (round balls). */
export function packMotifFor(appTheme: string): PackMotif | null {
  return THEME_PACKS.find((p) => `pk_${p.id}` === appTheme)?.mot ?? null;
}
