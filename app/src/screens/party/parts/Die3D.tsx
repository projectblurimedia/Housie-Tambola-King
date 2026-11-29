import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

/**
 * The die (owner, 2026-11-29: picked die 7 "Ludo Flat" + animation A "Classic tumble" from the
 * dice gallery). A real cube drawn in code every frame: each visible side is an ordinary flat
 * drawing (rounded square + pips) mapped onto the cube with one SVG matrix, so the sides stay
 * crisp at any angle. It lands flat with the number facing the player. Every Snakes board design
 * has its own die skin (flowers on the flower board, gold diamonds on Royal Folk, glowing pips in
 * the Deep Sea…); design 0 (Folk Bright) is the plain die 7.
 */

// ---------------------------------------------------------------- skins
export type PipShape = 'dot' | 'flower' | 'diamond' | 'sparkle' | 'drop' | 'glow';
export type DieSkin = {
  face: [string, string]; // gradient top-left → bottom-right ('flat' when equal)
  edge: string; // the rounded edges / corners between the sides
  border?: string; // a thin line inside each side
  pip: PipShape;
  pipColor: string;
  oneColor?: string; // the single pip of 1
  pipColors?: string[]; // one colour per pip (kids)
  centre?: string; // flower centre
  shine?: boolean; // small highlight on round pips
};
export const DIE_SKINS: DieSkin[] = [
  /* 0 Folk Bright = die 7 */ { face: ['#FAFAFA', '#FAFAFA'], edge: '#E2E2E2', pip: 'dot', pipColor: '#111111', oneColor: '#E11D2E' },
  /* 1 Flower Garden */ { face: ['#FFF7FA', '#FCE4EC'], edge: '#F8BBD0', border: '#F48FB1', pip: 'flower', pipColor: '#EC4899', oneColor: '#BE185D', centre: '#FDE047' },
  /* 2 Royal Folk */ { face: ['#9B1B30', '#5E0B1C'], edge: '#4A0815', border: '#E9B949', pip: 'diamond', pipColor: '#F5D06F' },
  /* 3 Kids */ { face: ['#FFF6B0', '#FFD43B'], edge: '#E8B800', pip: 'dot', pipColor: '#EF4444', pipColors: ['#EF4444', '#3B82F6', '#10B981', '#8B5CF6', '#F97316', '#EC4899'], shine: true },
  /* 4 Festival */ { face: ['#6D28D9', '#3B0764'], edge: '#2E0650', border: '#FDBA74', pip: 'sparkle', pipColor: '#FCD34D', oneColor: '#FDBA74' },
  /* 5 Folk Sea */ { face: ['#FFFDF5', '#F3E9D2'], edge: '#D8C9A3', border: '#0C4A6E', pip: 'dot', pipColor: '#0C4A6E', oneColor: '#C2410C', shine: true },
  /* 6 Ocean */ { face: ['#E0F7FF', '#A5E4F7'], edge: '#7CCFE8', pip: 'drop', pipColor: '#0E7490', oneColor: '#0369A1' },
  /* 7 Deep Sea */ { face: ['#0C4A6E', '#082F49'], edge: '#06263B', border: '#22D3EE', pip: 'glow', pipColor: '#22D3EE' },
  /* 8 Waves */ { face: ['#EFF6FF', '#DBEAFE'], edge: '#BFDBFE', border: '#1D4ED8', pip: 'dot', pipColor: '#1D4ED8', oneColor: '#1E3A8A', shine: true },
];
export const skinFor = (design?: number) => DIE_SKINS[Math.max(0, Math.min(DIE_SKINS.length - 1, design ?? 0))];

// ---------------------------------------------------------------- geometry (CSS 3D conventions: y down, z toward the player)
type V3 = [number, number, number];
type M3 = number[]; // 3×3 row-major
const mul = (A: M3, B: M3): M3 => {
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return C;
};
const ap = (A: M3, [x, y, z]: V3): V3 => [A[0] * x + A[1] * y + A[2] * z, A[3] * x + A[4] * y + A[5] * z, A[6] * x + A[7] * y + A[8] * z];
const deg = Math.PI / 180;
const Rx = (a: number): M3 => [1, 0, 0, 0, Math.cos(a * deg), -Math.sin(a * deg), 0, Math.sin(a * deg), Math.cos(a * deg)];
const Ry = (a: number): M3 => [Math.cos(a * deg), 0, Math.sin(a * deg), 0, 1, 0, -Math.sin(a * deg), 0, Math.cos(a * deg)];
const Rz = (a: number): M3 => [Math.cos(a * deg), -Math.sin(a * deg), 0, Math.sin(a * deg), Math.cos(a * deg), 0, 0, 0, 1];
/** Where each side sits on the cube (front = 1, back = 6, right = 3, left = 4, top = 2, bottom = 5). */
const SIDE: Record<number, M3> = { 1: Rx(0), 6: Ry(180), 3: Ry(90), 4: Ry(-90), 2: Rx(90), 5: Rx(-90) };
/** Cube turns that bring each number to the front. */
const FRONT: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const LIGHT: V3 = (() => {
  const l: V3 = [-0.35, -0.5, 0.79];
  const m = Math.hypot(...l);
  return [l[0] / m, l[1] / m, l[2] / m];
})();

// Pip spots on a side drawn in a 100 × 100 box centred on 0.
const SPOT: Record<string, [number, number]> = { tl: [-24, -24], tr: [24, -24], ml: [-24, 0], mr: [24, 0], c: [0, 0], bl: [-24, 24], br: [24, 24] };
const LAYOUT: Record<number, string[]> = { 1: ['c'], 2: ['tr', 'bl'], 3: ['tr', 'c', 'bl'], 4: ['tl', 'tr', 'bl', 'br'], 5: ['tl', 'tr', 'c', 'bl', 'br'], 6: ['tl', 'tr', 'ml', 'mr', 'bl', 'br'] };

function Pip({ skin, x, y, r, color }: { skin: DieSkin; x: number; y: number; r: number; color: string }) {
  switch (skin.pip) {
    case 'flower': {
      const petals = [0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return <Circle key={i} cx={x + Math.cos(a) * r * 0.62} cy={y + Math.sin(a) * r * 0.62} r={r * 0.5} fill={color} />;
      });
      return (
        <G>
          {petals}
          <Circle cx={x} cy={y} r={r * 0.36} fill={skin.centre ?? '#FDE047'} />
        </G>
      );
    }
    case 'diamond':
      return <Polygon points={`${x},${y - r * 1.15} ${x + r * 0.85},${y} ${x},${y + r * 1.15} ${x - r * 0.85},${y}`} fill={color} stroke="rgba(0,0,0,0.25)" strokeWidth={0.8} />;
    case 'sparkle': {
      const R = r * 1.25;
      const k = r * 0.32;
      return <Path d={`M${x} ${y - R} Q${x + k} ${y - k} ${x + R} ${y} Q${x + k} ${y + k} ${x} ${y + R} Q${x - k} ${y + k} ${x - R} ${y} Q${x - k} ${y - k} ${x} ${y - R}Z`} fill={color} />;
    }
    case 'drop':
      return <Path d={`M${x} ${y - r * 1.25} C${x + r * 0.95} ${y - r * 0.1} ${x + r * 0.95} ${y + r} ${x} ${y + r} C${x - r * 0.95} ${y + r} ${x - r * 0.95} ${y - r * 0.1} ${x} ${y - r * 1.25}Z`} fill={color} />;
    case 'glow':
      return (
        <G>
          <Circle cx={x} cy={y} r={r * 1.65} fill={color} opacity={0.22} />
          <Circle cx={x} cy={y} r={r} fill={color} />
          <Circle cx={x - r * 0.25} cy={y - r * 0.25} r={r * 0.42} fill="#E0FFFF" />
        </G>
      );
    default:
      return (
        <G>
          <Circle cx={x} cy={y} r={r} fill={color} />
          {skin.shine ? <Circle cx={x - r * 0.32} cy={y - r * 0.32} r={r * 0.3} fill="#FFFFFF" opacity={0.45} /> : null}
        </G>
      );
  }
}

function Side({ n, skin, gid }: { n: number; skin: DieSkin; gid: string }) {
  const flat = skin.face[0] === skin.face[1];
  return (
    <G>
      <Rect x={-50} y={-50} width={100} height={100} rx={17} fill={flat ? skin.face[0] : `url(#${gid})`} />
      {skin.border ? <Rect x={-44} y={-44} width={88} height={88} rx={12} fill="none" stroke={skin.border} strokeWidth={2.2} /> : <Rect x={-49.5} y={-49.5} width={99} height={99} rx={16.5} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth={1} />}
      {LAYOUT[n].map((sp, i) => {
        const [x, y] = SPOT[sp];
        const r = n === 1 ? 13 : 9.5;
        const color = skin.pipColors ? skin.pipColors[(n + i) % skin.pipColors.length] : n === 1 && skin.oneColor ? skin.oneColor : skin.pipColor;
        return <Pip key={sp} skin={skin} x={x} y={y} r={r} color={color} />;
      })}
    </G>
  );
}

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

let dieSeq = 0;
type Pose = { rx: number; ry: number; rz: number };

/** One frame of the cube: sides facing the player, each mapped with its own matrix, shaded by the light. */
export function Cube({ value, pose, size, skin }: { value: number; pose: Pose; size: number; skin: DieSkin }) {
  const gid = useRef(`die${++dieSeq}`).current;
  const [bx, by] = FRONT[value] ?? FRONT[1];
  const M = mul(Rx(bx + pose.rx), mul(Ry(by + pose.ry), Rz(pose.rz)));
  const k = (size * 0.58) / 100; // side length on screen
  const c = size / 2;
  // Rounded body behind the sides (shows at the cut corners): hull of the slightly-inset corners.
  const corners: [number, number][] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const p = ap(M, [x * 41, y * 41, z * 41]);
    corners.push([c + p[0] * k, c + p[1] * k]);
  }
  const body = hull(corners)
    .map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`)
    .join(' ');
  const sides = [1, 2, 3, 4, 5, 6]
    .map((n) => {
      const S = mul(M, SIDE[n]);
      const nrm = ap(S, [0, 0, 1]);
      return { n, S, z: nrm[2], lit: nrm[0] * LIGHT[0] + nrm[1] * LIGHT[1] + nrm[2] * LIGHT[2] };
    })
    .filter((s) => s.z > 0.015)
    .sort((a, b) => a.z - b.z);
  return (
    <Svg width={size} height={size}>
      <Defs>
        <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={skin.face[0]} />
          <Stop offset="1" stopColor={skin.face[1]} />
        </LinearGradient>
      </Defs>
      <Polygon points={body} fill={skin.edge} stroke={skin.edge} strokeWidth={size * 0.02} strokeLinejoin="round" />
      {sides.map(({ n, S, lit }) => {
        const o = ap(S, [0, 0, 50]);
        const m = [S[0] * k, S[3] * k, S[1] * k, S[4] * k, c + o[0] * k, c + o[1] * k].map((v) => +v.toFixed(4));
        const shade = Math.max(0, Math.min(1, 0.8 - lit)) * 0.5;
        return (
          <G key={n} transform={`matrix(${m.join(' ')})`}>
            <Side n={n} skin={skin} gid={gid} />
            {shade > 0.01 ? <Rect x={-50} y={-50} width={100} height={100} rx={17} fill="#000" opacity={shade} /> : null}
          </G>
        );
      })}
    </Svg>
  );
}

// ---------------------------------------------------------------- animation A: classic tumble
const ROLL_MS = 1300;
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const REST: Pose = { rx: 0, ry: 0, rz: 0 };

/**
 * The die in play, in a `size` × `size` box (the cube, its shadow, and room to bounce).
 * `rolling` = spinning in the air while the server answers; a new `rollKey` = the classic tumble:
 * spins on every side, bounces twice and lands flat on `value`.
 */
export function Die3D({ value, rollKey, rolling, size, design, onLanded }: { value: number; rollKey?: number; rolling: boolean; size: number; design?: number; onLanded?: () => void }) {
  const skin = skinFor(design);
  const [pose, setPose] = useState<Pose>(REST);
  const [lift, setLift] = useState(0); // px above the pad
  const raf = useRef(0);
  const first = useRef(true);
  const spin = useRef<Pose>(REST);

  useEffect(() => {
    if (!rolling) return;
    let last = Date.now();
    const loop = () => {
      const now = Date.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = spin.current;
      spin.current = { rx: s.rx + dt * 620, ry: s.ry + dt * 410, rz: s.rz + dt * 230 };
      setPose(spin.current);
      setLift(size * 0.12);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [rolling, size]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!rollKey) return;
    cancelAnimationFrame(raf.current);
    const s = Math.random() < 0.5 ? -1 : 1;
    const t0 = Date.now();
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / ROLL_MS);
      const e = 1 - easeOut(p);
      // Whole turns only, so it always ends exactly flat on the number.
      setPose(p >= 1 ? REST : { rx: 720 * e, ry: 360 * e * s, rz: 360 * e });
      setLift(p >= 1 ? 0 : Math.abs(Math.sin(p * Math.PI * 3)) * Math.pow(1 - p, 1.6) * size * 0.42);
      if (p < 1) raf.current = requestAnimationFrame(step);
      else {
        spin.current = REST;
        onLanded?.();
      }
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  const up = Math.min(1, lift / (size * 0.42));
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          left: size * 0.22,
          right: size * 0.22,
          top: size * 0.76,
          height: size * 0.1,
          borderRadius: size,
          backgroundColor: '#000',
          opacity: 0.28 - up * 0.16,
          transform: [{ scaleX: 1 - up * 0.4 }],
        }}
      />
      <View style={{ transform: [{ translateY: -lift }] }}>
        <Cube value={value} pose={pose} size={size} skin={skin} />
      </View>
    </View>
  );
}

/** A still die showing `top` facing the player (previews). */
export function StillDie({ top, size, design }: { top: number; size: number; design?: number }) {
  return <Cube value={top} pose={REST} size={size} skin={skinFor(design)} />;
}
