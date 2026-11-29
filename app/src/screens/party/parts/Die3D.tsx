import React, { useEffect, useRef, useState } from 'react';
import Svg, { Defs, Ellipse, LinearGradient, Polygon, Stop } from 'react-native-svg';

/**
 * A realistic 3D die (owner, 2026-11-29): an ivory cube with rounded, bevelled edges, faces shaded
 * by a light from the front-top-left (with a gloss on the brightest), pips sunk into the face (dark
 * with a light rim), drawn in perspective every frame while it tumbles. It lands with the number
 * facing the player, tipped just enough to still look like a die.
 */
type V3 = [number, number, number];
const FACES: { n: number; c: V3; u: V3; v: V3 }[] = [
  { n: 1, c: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: 6, c: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  { n: 2, c: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: 5, c: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: 3, c: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: 4, c: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
];
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-0.5, -0.5], [0.5, 0.5]],
  3: [[-0.5, -0.5], [0, 0], [0.5, 0.5]],
  4: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
  5: [[-0.5, -0.5], [0.5, -0.5], [0, 0], [-0.5, 0.5], [0.5, 0.5]],
  6: [[-0.5, -0.55], [-0.5, 0], [-0.5, 0.55], [0.5, -0.55], [0.5, 0], [0.5, 0.55]],
};
/** Turns that bring face n to the front (facing the player). */
const FRONT: Record<number, V3> = {
  1: [0, 0, 0],
  6: [0, Math.PI, 0],
  2: [-Math.PI / 2, 0, 0],
  5: [Math.PI / 2, 0, 0],
  3: [0, -Math.PI / 2, 0],
  4: [0, Math.PI / 2, 0],
};
const rx = (a: number, [x, y, z]: V3): V3 => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const ry = (b: number, [x, y, z]: V3): V3 => [x * Math.cos(b) + z * Math.sin(b), y, -x * Math.sin(b) + z * Math.cos(b)];
const rz = (c: number, [x, y, z]: V3): V3 => [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c), z];
/** A slight tip so the top and a side show beside the number face. */
const TX = -0.32;
const TY = 0.38;
const turn = ([a, b, c]: V3, v: V3) => ry(TY, rx(TX, rz(c, ry(b, rx(a, v)))));
const LIGHT: V3 = (() => {
  const l: V3 = [-0.35, -0.45, 0.82];
  const m = Math.hypot(...l);
  return [l[0] / m, l[1] / m, l[2] / m];
})();
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const f1 = (n: number) => n.toFixed(1);
let dieSeq = 0;

function hull(pts: [number, number][]) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [];
  const up: [number, number][] = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  for (const q of p.slice().reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

function DieDrawing({ angles, size }: { angles: V3; size: number }) {
  const id = useRef(`die3d${++dieSeq}`).current;
  const s = size * 0.27;
  const cx = size / 2;
  const cy = size / 2;
  const PERSP = 6;
  const P = (v: V3): [number, number] => {
    const k = PERSP / (PERSP - v[2]);
    return [cx + v[0] * s * k, cy + v[1] * s * k];
  };
  const ptsStr = (pts: [number, number][]) => pts.map((q) => `${f1(q[0])},${f1(q[1])}`).join(' ');
  // The rounded body (bevel colour) behind the faces.
  const corners: [number, number][] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push(P(turn(angles, [x, y, z])));
  const body = ptsStr(hull(corners));
  const faces = FACES.map((f) => ({ f, N: turn(angles, f.c) }))
    .filter((x) => x.N[2] > 0.02)
    .sort((x, y) => x.N[2] - y.N[2]);
  return (
    <Svg width={size} height={size}>
      <Defs>
        {faces.map(({ f, N }) => {
          const shade = 0.7 + 0.3 * Math.max(0, dot(N, LIGHT));
          const hi = Math.min(1, shade + 0.07);
          const at = (su: number, sv: number): V3 => [f.c[0] + f.u[0] * su + f.v[0] * sv, f.c[1] + f.u[1] * su + f.v[1] * sv, f.c[2] + f.u[2] * su + f.v[2] * sv];
          const a = P(turn(angles, at(-1, -1)));
          const b = P(turn(angles, at(1, 1)));
          return (
            <LinearGradient key={f.n} id={`${id}f${f.n}`} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}>
              <Stop offset="0" stopColor={`rgb(${Math.round(255 * hi)},${Math.round(253 * hi)},${Math.round(247 * hi)})`} />
              <Stop offset="1" stopColor={`rgb(${Math.round(236 * shade)},${Math.round(228 * shade)},${Math.round(212 * shade)})`} />
            </LinearGradient>
          );
        })}
      </Defs>
      <Polygon points={body} fill="#CFC4AE" stroke="#CFC4AE" strokeWidth={s * 0.5} strokeLinejoin="round" />
      {faces.map(({ f, N }) => {
        const at = (su: number, sv: number): V3 => [f.c[0] + f.u[0] * su + f.v[0] * sv, f.c[1] + f.u[1] * su + f.v[1] * sv, f.c[2] + f.u[2] * su + f.v[2] * sv];
        const K = 0.84;
        const pts = ptsStr([at(-K, -K), at(K, -K), at(K, K), at(-K, K)].map((v) => P(turn(angles, v))));
        const U = turn(angles, f.u);
        const V = turn(angles, f.v);
        const lit = Math.max(0, dot(N, LIGHT));
        const glossAt = P(turn(angles, at(-0.35, -0.55)));
        return (
          <React.Fragment key={f.n}>
            <Polygon points={pts} fill={`url(#${id}f${f.n})`} stroke={`url(#${id}f${f.n})`} strokeWidth={s * 0.28 * N[2]} strokeLinejoin="round" />
            {PIPS[f.n].map(([pu, pv], k) => {
              const c3 = turn(angles, at(pu, pv));
              const r = f.n === 1 ? 0.3 : 0.19;
              const ring = (rr: number, dx: number, dy: number) => {
                const o: [number, number][] = [];
                for (let i = 0; i < 14; i++) {
                  const t = (i / 14) * Math.PI * 2;
                  o.push(P([c3[0] + (U[0] * Math.cos(t) + V[0] * Math.sin(t)) * rr + dx, c3[1] + (U[1] * Math.cos(t) + V[1] * Math.sin(t)) * rr + dy, c3[2] + (U[2] * Math.cos(t) + V[2] * Math.sin(t)) * rr]));
                }
                return ptsStr(o);
              };
              return (
                <React.Fragment key={k}>
                  <Polygon points={ring(r * 1.08, 0, 0)} fill="rgba(255,255,255,0.6)" />
                  <Polygon points={ring(r, 0.015, 0.02)} fill={f.n === 1 ? '#B91C1C' : '#111827'} />
                  <Polygon points={ring(r * 0.55, -0.03, -0.04)} fill={f.n === 1 ? '#EF4444' : '#374151'} opacity={0.8} />
                </React.Fragment>
              );
            })}
            {N[2] > 0.6 ? (
              <Ellipse cx={glossAt[0]} cy={glossAt[1]} rx={s * 0.42} ry={s * 0.14} fill="#fff" opacity={0.35 * lit + 0.1} transform={`rotate(-20 ${f1(glossAt[0])} ${f1(glossAt[1])})`} />
            ) : null}
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

/**
 * The die in play: shows `value` facing the player at rest; `rolling` = tumbling while waiting for
 * the server; a new `rollKey` = a real roll that slows down, wobbles as it settles, and lands on
 * `value` facing up at the player.
 */
export function Die3D({ value, rollKey, rolling, size, onLanded }: { value: number; rollKey?: number; rolling: boolean; size: number; onLanded?: () => void }) {
  const [angles, setAngles] = useState<V3>(FRONT[value] ?? FRONT[1]);
  const cur = useRef<V3>(FRONT[value] ?? FRONT[1]);
  const raf = useRef(0);
  const first = useRef(true);
  const set = (a: V3) => {
    cur.current = a;
    setAngles(a);
  };

  // Waiting: keep tumbling.
  useEffect(() => {
    if (!rolling) return;
    let last = Date.now();
    const loop = () => {
      const now = Date.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const [a, b, c] = cur.current;
      set([a + dt * 10, b + dt * 7, c + dt * 4]);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [rolling]);

  // The roll: a few more turns, slowing down, a small wobble as it settles on the number.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      set(FRONT[value] ?? FRONT[1]);
      return;
    }
    if (!rollKey) return;
    cancelAnimationFrame(raf.current);
    const target = FRONT[value] ?? FRONT[1];
    const from = cur.current;
    const wind = (start: number, end: number, extra: number) => end + Math.PI * 2 * (Math.round((start - end) / (Math.PI * 2)) + extra);
    const start: V3 = [wind(from[0], target[0], 2), wind(from[1], target[1], 1), wind(from[2], target[2], 1)];
    const t0 = Date.now();
    const DURATION = 1050;
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / DURATION);
      const e = 1 - Math.pow(1 - p, 3);
      // A settling wobble that dies out exactly at the end.
      const wob = p > 0.6 ? 0.16 * Math.sin(((p - 0.6) / 0.4) * Math.PI * 2.5) * (1 - p) : 0;
      set([start[0] + (target[0] - start[0]) * e + wob, start[1] + (target[1] - start[1]) * e - wob * 0.6, start[2] + (target[2] - start[2]) * e]);
      if (p < 1) raf.current = requestAnimationFrame(step);
      else {
        set(target);
        onLanded?.();
      }
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  return <DieDrawing angles={angles} size={size} />;
}

/** A still die showing `top` facing the player (for buttons / previews). */
export function StillDie({ top, size }: { top: number; size: number }) {
  return <DieDrawing angles={FRONT[top] ?? FRONT[1]} size={size} />;
}
