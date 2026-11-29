import React, { useEffect, useRef, useState } from 'react';
import Svg, { Polygon } from 'react-native-svg';

/**
 * A real 3D die: a cube turned in 3D and drawn every frame (faces shaded by the light, pips
 * projected onto their face). It tumbles while rolling and lands with the number on TOP.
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
/** Turns (x, y, z) that bring face n to the top (−y on screen). */
const TOP: Record<number, V3> = {
  5: [0, 0, 0],
  2: [Math.PI, 0, 0],
  1: [Math.PI / 2, 0, 0],
  6: [-Math.PI / 2, 0, 0],
  3: [0, 0, -Math.PI / 2],
  4: [0, 0, Math.PI / 2],
};
const rx = (a: number, [x, y, z]: V3): V3 => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const ry = (b: number, [x, y, z]: V3): V3 => [x * Math.cos(b) + z * Math.sin(b), y, -x * Math.sin(b) + z * Math.cos(b)];
const rz = (c: number, [x, y, z]: V3): V3 => [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c), z];
/** The viewer looks a little from above and from the right, so the top and two sides show. */
const TILT_X = -0.5;
const TILT_Y = 0.6;
const turn = ([a, b, c]: V3, v: V3) => ry(TILT_Y, rx(TILT_X, rz(c, ry(b, rx(a, v)))));
const LIGHT: V3 = (() => {
  const l: V3 = [-0.45, -0.65, 0.62];
  const m = Math.hypot(...l);
  return [l[0] / m, l[1] / m, l[2] / m];
})();
const f1 = (n: number) => n.toFixed(1);

function DieDrawing({ angles, size }: { angles: V3; size: number }) {
  const s = size * 0.3;
  const half = size / 2;
  const P = (v: V3) => `${f1(half + v[0] * s)},${f1(half + v[1] * s)}`;
  const at = (f: (typeof FACES)[number], su: number, sv: number): V3 => [f.c[0] + f.u[0] * su + f.v[0] * sv, f.c[1] + f.u[1] * su + f.v[1] * sv, f.c[2] + f.u[2] * su + f.v[2] * sv];
  const faces = FACES.map((f) => ({ f, N: turn(angles, f.c) }))
    .filter((x) => x.N[2] > 0.01)
    .sort((x, y) => x.N[2] - y.N[2]);
  return (
    <Svg width={size} height={size}>
      {faces.map(({ f, N }) => {
        const pts = [at(f, -1, -1), at(f, 1, -1), at(f, 1, 1), at(f, -1, 1)].map((v) => P(turn(angles, v))).join(' ');
        const lit = 0.62 + 0.38 * Math.max(0, N[0] * LIGHT[0] + N[1] * LIGHT[1] + N[2] * LIGHT[2]);
        const fill = `rgb(${Math.round(255 * lit)},${Math.round(250 * lit)},${Math.round(240 * lit)})`;
        const U = turn(angles, f.u);
        const V = turn(angles, f.v);
        return (
          <React.Fragment key={f.n}>
            <Polygon points={pts} fill={fill} stroke={fill} strokeWidth={s * 0.35} strokeLinejoin="round" />
            <Polygon points={pts} fill="none" stroke="rgba(120,100,70,0.35)" strokeWidth={0.8} strokeLinejoin="round" />
            {PIPS[f.n].map(([pu, pv], k) => {
              const c = turn(angles, at(f, pu, pv));
              const r = (f.n === 1 ? 0.3 : 0.19) * s;
              const ring: string[] = [];
              for (let i = 0; i < 12; i++) {
                const t = (i / 12) * Math.PI * 2;
                ring.push(`${f1(half + c[0] * s + (U[0] * Math.cos(t) + V[0] * Math.sin(t)) * r)},${f1(half + c[1] * s + (U[1] * Math.cos(t) + V[1] * Math.sin(t)) * r)}`);
              }
              return <Polygon key={k} points={ring.join(' ')} fill={f.n === 1 ? '#DC2626' : '#1F2937'} />;
            })}
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

/**
 * The die in play: shows `value` on top at rest; `rolling` = tumbling while waiting for the
 * server; a new `rollKey` = a real roll that slows down and lands on `value` (onLanded after).
 */
export function Die3D({ value, rollKey, rolling, size, onLanded }: { value: number; rollKey?: number; rolling: boolean; size: number; onLanded?: () => void }) {
  const [angles, setAngles] = useState<V3>(TOP[value] ?? TOP[1]);
  const cur = useRef<V3>(TOP[value] ?? TOP[1]);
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
      set([a + dt * 9, b + dt * 6, c + dt * 3]);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [rolling]);

  // The roll: from where it is, a few more turns, slowing down onto the number on top.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      set(TOP[value] ?? TOP[1]);
      return;
    }
    if (!rollKey) return;
    cancelAnimationFrame(raf.current);
    const target = TOP[value] ?? TOP[1];
    const from = cur.current;
    // Whole turns are added so it ends exactly on the target, wherever it started.
    const wind = (start: number, end: number, extra: number) => end + Math.PI * 2 * (Math.round((start - end) / (Math.PI * 2)) + extra);
    const start: V3 = [wind(from[0], target[0], 2), wind(from[1], target[1], 1), wind(from[2], target[2], 1)];
    const t0 = Date.now();
    const DURATION = 950;
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / DURATION);
      const e = 1 - Math.pow(1 - p, 3);
      set([start[0] + (target[0] - start[0]) * e, start[1] + (target[1] - start[1]) * e, start[2] + (target[2] - start[2]) * e]);
      if (p < 1) raf.current = requestAnimationFrame(step);
      else onLanded?.();
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  return <DieDrawing angles={angles} size={size} />;
}

/** A still die showing `top` (for buttons / previews). */
export function StillDie({ top, size }: { top: number; size: number }) {
  return <DieDrawing angles={TOP[top] ?? TOP[1]} size={size} />;
}
