import React, { memo, useMemo } from 'react';
import { Animated } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GX_IGNITE, KISSES, KISS_BIG, PINK, SCENE_BY_CODE, TR, seeded, boltPts } from './sim';

/**
 * The drawn scenery of the celebrations (the gallery's d.back): each piece is a still drawing whose
 * position / turn / size / opacity follow functions of time (seconds), sampled onto the shared clock.
 */
type F = (t: number) => number;
export interface BSpec {
  /** Box size (px) and the drawing's viewBox [x, y, w, h]. */
  w: number;
  h: number;
  vb: [number, number, number, number];
  el: React.ReactNode;
  /** Centre of the box (px). */
  cx: F;
  cy: F;
  op?: F;
  /** Degrees. */
  rot?: F;
  sc?: F;
  sx?: F;
  /** Time window (s) the functions are sampled in; outside it the piece holds (or hides when hide). */
  from?: number;
  to?: number;
  hide?: boolean;
  /** Samples per second (default 24). */
  rate?: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const backE = (u: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(u);
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};
const TAU = Math.PI * 2;

/* ── drawings ── */
const glowEl = (c: string, idp: string, peak = 0.9) => (
  <>
    <Defs>
      <RadialGradient id={idp} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor={c} stopOpacity={peak} />
        <Stop offset="0.35" stopColor={c} stopOpacity={peak * 0.45} />
        <Stop offset="1" stopColor={c} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={0} cy={0} r={1} fill={`url(#${idp})`} />
  </>
);
const UNIT: [number, number, number, number] = [-1, -1, 2, 2];
/** A soft round light of radius r at (x, y). */
const glow = (c: string, r: number, x: F, y: F, op: F, sc: F = () => 1, from = 0, to = 6, hide = true): BSpec => ({ w: r * 2, h: r * 2, vb: UNIT, el: glowEl(c, `bg${c.slice(1)}`), cx: x, cy: y, op, sc, from, to, hide });

const heartD = (s: number) => `M0 ${s * 0.35}C${-s * 1.1} ${-s * 0.35} ${-s * 0.45} ${-s * 1.05} 0 ${-s * 0.45}C${s * 0.45} ${-s * 1.05} ${s * 1.1} ${-s * 0.35} 0 ${s * 0.35}Z`;
const petalD = 'M0 -1C.9 -.5 .7 .8 0 1C-.7 .8 -.9 -.5 0 -1Z';

function roseDrawing() {
  const out: React.ReactNode[] = [];
  for (let L = 3; L >= 0; L--)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 360 + L * 28.6;
      const r = 8 + L * 9;
      const s = 10 + L * 6;
      out.push(<Path key={`${L}${k}`} d={petalD} fill={PINK[L % 4]} stroke="#7a0026" strokeOpacity={0.25} strokeWidth={0.04} transform={`rotate(${a}) translate(0 ${-r}) scale(${s})`} />);
    }
  out.push(<Circle key="c" cx={0} cy={0} r={6} fill="#e11d48" />);
  return <G>{out}</G>;
}

function crownEl() {
  const s = 1;
  return (
    <>
      <Defs>
        <LinearGradient id="crG" x1="0" y1={-s} x2="0" y2={s} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#fff3b0" />
          <Stop offset="0.5" stopColor="#f5b700" />
          <Stop offset="1" stopColor="#9a6400" />
        </LinearGradient>
      </Defs>
      <Path d="M-1 .6L-1.05 -.5L-.5 0L0 -.9L.5 0L1.05 -.5L1 .6Z" fill="url(#crG)" stroke="#7a4a00" strokeWidth={0.04} />
      <Rect x={-1} y={0.45} width={2} height={0.25} fill="#7a4a00" />
      <Circle cx={-0.55} cy={0.2} r={0.13} fill="#ff3b6b" />
      <Circle cx={0} cy={0.2} r={0.13} fill="#3bf0ff" />
      <Circle cx={0.55} cy={0.2} r={0.13} fill="#4dff88" />
      <Circle cx={-1.05} cy={-0.5} r={0.09} fill="#fff3b0" />
      <Circle cx={0} cy={-0.9} r={0.1} fill="#fff3b0" />
      <Circle cx={1.05} cy={-0.5} r={0.09} fill="#fff3b0" />
    </>
  );
}

/** A glossy ruby heart set in gold (unit: heart half-width ≈ 1). */
function rubyHeart() {
  return (
    <>
      <Defs>
        <LinearGradient id="rhGold" x1="-1" y1="-1" x2="1" y2="1" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#fff3c4" />
          <Stop offset="0.35" stopColor="#f5b700" />
          <Stop offset="0.65" stopColor="#8a5a00" />
          <Stop offset="1" stopColor="#ffe08a" />
        </LinearGradient>
        <RadialGradient id="rhRuby" cx="-0.3" cy="-0.45" r="1.3" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#ff9ab4" />
          <Stop offset="0.3" stopColor="#ff1f5a" />
          <Stop offset="0.75" stopColor="#a3002d" />
          <Stop offset="1" stopColor="#4a0014" />
        </RadialGradient>
      </Defs>
      <Path d={heartD(1.12)} fill="url(#rhGold)" transform="translate(0 0.38)" />
      <Path d={heartD(1)} fill="url(#rhRuby)" transform="translate(0 0.36)" />
      <Path d={heartD(0.62)} fill="none" stroke="#ffffff" strokeOpacity={0.16} strokeWidth={0.05} transform="translate(0 0.24)" />
      <Ellipse cx={-0.38} cy={-0.36} rx={0.22} ry={0.13} fill="#ffffff" opacity={0.55} transform="rotate(-35 -0.38 -0.36)" />
      <Circle cx={0.3} cy={-0.3} r={0.05} fill="#ffffff" opacity={0.8} />
    </>
  );
}

/** Lipstick kiss (unit: ±1 wide). */
function kissEl(c: string) {
  const top = 'M-1 .02C-.8 -.22 -.45 -.5 -.2 -.42C-.1 -.38 -.04 -.3 0 -.26C.04 -.3 .1 -.38 .2 -.42C.45 -.5 .8 -.22 1 .02C.6 -.02 .25 -.05 0 .02C-.25 -.05 -.6 -.02 -1 .02Z';
  const bot = 'M-1 .06C-.6 .1 -.25 .08 0 .12C.25 .08 .6 .1 1 .06C.8 .45 .4 .62 0 .62C-.4 .62 -.8 .45 -1 .06Z';
  const lines: React.ReactNode[] = [];
  for (let i = -4; i <= 4; i++) {
    lines.push(<Line key={`t${i}`} x1={i * 0.19} y1={-0.3 + Math.abs(i) * 0.02} x2={i * 0.2} y2={-0.04} stroke="#000000" strokeOpacity={0.18} strokeWidth={0.025} />);
    lines.push(<Line key={`b${i}`} x1={i * 0.2} y1={0.14} x2={i * 0.18} y2={0.52 - Math.abs(i) * 0.04} stroke="#000000" strokeOpacity={0.18} strokeWidth={0.025} />);
  }
  return (
    <>
      <Path d={top} fill={c} />
      <Path d={bot} fill={c} />
      {lines}
      <Ellipse cx={-0.35} cy={-0.22} rx={0.16} ry={0.05} fill="#ffffff" opacity={0.35} transform="rotate(-15 -0.35 -0.22)" />
      <Ellipse cx={0.3} cy={0.32} rx={0.2} ry={0.06} fill="#ffffff" opacity={0.3} />
    </>
  );
}

/** A peacock feather pointing up from (0, 0) to (0, -len). */
function feather(len: number, key: string) {
  const eyeY = -len * 0.86;
  const e = len * 0.16;
  return (
    <G key={key}>
      <Path d={`M0 0L0 ${-len}`} stroke="#c9a227" strokeWidth={len * 0.018} />
      <Path d={`M0 ${-len * 0.25}C${len * 0.16} ${-len * 0.45} ${len * 0.2} ${-len * 0.8} 0 ${-len * 1.02}C${-len * 0.2} ${-len * 0.8} ${-len * 0.16} ${-len * 0.45} 0 ${-len * 0.25}Z`} fill="#14a078" opacity={0.75} />
      <Path d={`M0 ${-len * 0.4}C${len * 0.1} ${-len * 0.55} ${len * 0.13} ${-len * 0.78} 0 ${-len * 0.95}C${-len * 0.13} ${-len * 0.78} ${-len * 0.1} ${-len * 0.55} 0 ${-len * 0.4}Z`} fill="#0ea5a4" opacity={0.7} />
      <Ellipse cx={0} cy={eyeY} rx={e * 1.1} ry={e * 1.35} fill="#d4a514" />
      <Ellipse cx={0} cy={eyeY} rx={e * 0.85} ry={e * 1.05} fill="#22c55e" />
      <Ellipse cx={0} cy={eyeY + e * 0.08} rx={e * 0.6} ry={e * 0.72} fill="#0891b2" />
      <Ellipse cx={0} cy={eyeY + e * 0.12} rx={e * 0.36} ry={e * 0.44} fill="#1e1b8a" />
      <Circle cx={-e * 0.12} cy={eyeY - e * 0.1} r={e * 0.1} fill="#ffffff" opacity={0.7} />
    </G>
  );
}

function galaxyEl(stars: number, seed: number, arms = 2) {
  const R = seeded(seed);
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < stars; i++) {
    const arm = i % arms;
    const r = R() ** 0.7;
    const a = (arm / arms) * TAU + r * 4.2 + (R() - 0.5) * (0.55 - r * 0.25);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.55;
    const c = r < 0.25 ? '#fff3d6' : R() < 0.45 ? '#cfe3ff' : R() < 0.5 ? '#ff8fd0' : '#ffffff';
    const s = 0.004 + R() * 0.011 * (1.2 - r);
    dots.push(<Circle key={i} cx={x} cy={y} r={s} fill={c} opacity={0.5 + R() * 0.5} />);
  }
  return (
    <>
      <Defs>
        <RadialGradient id="gxCore" cx="0" cy="0" r="0.5" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#fff7e6" stopOpacity={1} />
          <Stop offset="0.25" stopColor="#ffd9a8" stopOpacity={0.7} />
          <Stop offset="0.6" stopColor="#ff8fd0" stopOpacity={0.18} />
          <Stop offset="1" stopColor="#6d28d9" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="gxHaze" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#8b5cf6" stopOpacity={0.35} />
          <Stop offset="0.6" stopColor="#3b82f6" stopOpacity={0.12} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={0} cy={0} rx={1} ry={0.6} fill="url(#gxHaze)" />
      {dots}
      <Ellipse cx={0} cy={0} rx={0.45} ry={0.3} fill="url(#gxCore)" />
    </>
  );
}

function chestBody() {
  return (
    <>
      <Defs>
        <LinearGradient id="chWood" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8a4b1c" />
          <Stop offset="1" stopColor="#4a2408" />
        </LinearGradient>
        <LinearGradient id="chGold" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#9a6400" />
          <Stop offset="0.5" stopColor="#ffe08a" />
          <Stop offset="1" stopColor="#9a6400" />
        </LinearGradient>
      </Defs>
      <Rect x={-1} y={-0.55} width={2} height={1.1} rx={0.06} fill="url(#chWood)" stroke="#2a1404" strokeWidth={0.03} />
      {[-0.35, 0, 0.35].map((y) => (
        <Line key={y} x1={-1} y1={y} x2={1} y2={y} stroke="#2a1404" strokeOpacity={0.35} strokeWidth={0.02} />
      ))}
      <Rect x={-1} y={-0.55} width={2} height={0.1} fill="url(#chGold)" />
      <Rect x={-0.72} y={-0.55} width={0.14} height={1.1} fill="url(#chGold)" />
      <Rect x={0.58} y={-0.55} width={0.14} height={1.1} fill="url(#chGold)" />
      <Rect x={-0.13} y={-0.5} width={0.26} height={0.3} rx={0.04} fill="url(#chGold)" stroke="#7a4a00" strokeWidth={0.02} />
      <Circle cx={0} cy={-0.36} r={0.045} fill="#2a1404" />
    </>
  );
}
function chestLid() {
  return (
    <>
      <Defs>
        <LinearGradient id="chLid" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#a35d24" />
          <Stop offset="1" stopColor="#5a2c0a" />
        </LinearGradient>
      </Defs>
      <Path d="M-1 0C-1 -.62 1 -.62 1 0Z" fill="url(#chLid)" stroke="#2a1404" strokeWidth={0.03} />
      <Path d="M-.72 0C-.72 -.48 -.58 -.5 -.58 -.5L-.58 0ZM.58 0C.58 -.48 .72 -.5 .72 -.5L.72 0Z" fill="url(#chGold)" />
      <Rect x={-1} y={-0.07} width={2} height={0.09} fill="url(#chGold)" />
    </>
  );
}

const raysEl = (n: number, len: number, half: number, c: string, alpha: number) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const b1 = a - half;
    const b2 = a + half;
    d += `M0 0L${(Math.sin(b1) * len).toFixed(1)} ${(-Math.cos(b1) * len).toFixed(1)}L${(Math.sin(b2) * len).toFixed(1)} ${(-Math.cos(b2) * len).toFixed(1)}Z`;
  }
  return <Path d={d} fill={c} opacity={alpha} />;
};

/* ── the scenery of each scene (view px) ── */
export function backSpecs(code: string, W: number, H: number): BSpec[] {
  const u = Math.min(W, H) / 300;
  const out: BSpec[] = [];
  const dur = SCENE_BY_CODE[code]?.dur ?? 6;
  switch (code) {
    case 'W03-B': {
      const o = (t: number) => Math.min(1, t / 1.6);
      out.push(glow('#ff4f7b', 90 * u, () => W / 2, () => H * 0.45, (t) => (t < 2.1 ? 0.9 : 0), (t) => Math.max(0.02, o(t)), 0, 2.15));
      out.push({ w: 80 * u, h: 80 * u, vb: [-40, -40, 80, 80], el: roseDrawing(), cx: () => W / 2, cy: () => H * 0.45, op: (t) => (t < 2.1 ? 1 : 0), sc: (t) => Math.max(0.02, o(t)), rot: (t) => (t * 0.2 * 180) / Math.PI, from: 0, to: 2.15, hide: true });
      break;
    }
    case 'W04-B': {
      // Marigold garland across the top with six hanging diyas that light one by one.
      const lit = [0.4, 0.9, 1.4, 1.9, 2.4, 2.9];
      const gy = (fx: number) => 24 * u + Math.sin(fx * Math.PI) * 38 * u;
      let d = '';
      const beads: React.ReactNode[] = [];
      for (let k = 0; k <= 30; k++) {
        const x = (k / 30) * W;
        const y = gy(k / 30);
        d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        if (k % 2 === 0) beads.push(<Circle key={k} cx={x} cy={y} r={4.5 * u} fill={k % 4 ? '#ff7a1a' : '#ffd400'} />);
      }
      out.push({ w: W, h: 80 * u, vb: [0, 0, W, 80 * u], el: <><Path d={d} stroke="#e8a628" strokeWidth={2 * u} fill="none" />{beads}</>, cx: () => W / 2, cy: (t) => 40 * u + Math.sin(t * 1.6) * 2 * u, from: 0, to: dur });
      lit.forEach((l, i) => {
        const fx = (i + 0.5) / 6;
        const len = (40 + (i % 2) * 28) * u;
        const top = gy(fx);
        const box = (len + 22 * u) * 2;
        const el = (
          <>
            <Line x1={0} y1={0} x2={0} y2={len} stroke="#e8a628" strokeWidth={1.2 * u} />
            <G transform={`translate(0 ${len + 8 * u})`}>
              <Path d={`M${-12 * u} 0C${-10 * u} ${9 * u} ${10 * u} ${9 * u} ${12 * u} 0Z`} fill="#b45309" stroke="#ffd34d" strokeWidth={1 * u} />
              <Ellipse cx={0} cy={0} rx={12 * u} ry={2.2 * u} fill="#7c2d12" />
            </G>
          </>
        );
        out.push({ w: box, h: box, vb: [-box / 2, -box / 2, box, box], el, cx: () => fx * W, cy: () => top, rot: (t) => (Math.sin(t * 2.2 + i) * 0.18 * 180) / Math.PI, from: 0, to: dur });
        // The flame: lit at its moment, flickering; drawn on its own (swings with the diya).
        const fl = (
          <>
            {glowEl('#ffb020', 'dyG', 0.7)}
            <Path d="M0 -0.62C.16 -.36 .22 -.2 .22 -.08A.22 .22 0 0 1 -.22 -.08C-.22 -.2 -.16 -.36 0 -.62Z" fill="#ff8a1a" />
            <Path d="M0 -0.42C.08 -.28 .11 -.18 .11 -.1A.11 .11 0 0 1 -.11 -.1C-.11 -.18 -.08 -.28 0 -.42Z" fill="#fff3b0" />
          </>
        );
        const fr = 22 * u;
        out.push({
          w: fr * 2,
          h: fr * 2,
          vb: UNIT,
          el: fl,
          cx: (t) => fx * W + Math.sin(-(Math.sin(t * 2.2 + i) * 0.18)) * (len + 4 * u),
          cy: (t) => top + Math.cos(Math.sin(t * 2.2 + i) * 0.18) * (len + 4 * u),
          op: (t) => (t < l ? 0 : Math.min(1, (t - l) / 0.12)),
          sc: (t) => (t < l ? 0.4 : (t - l < 0.25 ? 1.5 - (t - l) * 2 : 1) * (0.9 + 0.12 * Math.sin(t * 23 + i))),
          from: 0,
          to: dur,
        });
      });
      break;
    }
    case 'W05-A': {
      const vs = [0.3, 2.3];
      const recoil = (t: number) => vs.reduce((s, v) => (t > v && t < v + 0.25 ? Math.sin(((t - v) / 0.25) * Math.PI) * 8 * u : s), 0);
      const L = 50 * u;
      const cannon = (
        <>
          <Defs>
            <LinearGradient id="cnB" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#1f2937" />
              <Stop offset="0.45" stopColor="#64748b" />
              <Stop offset="1" stopColor="#111827" />
            </LinearGradient>
          </Defs>
          <Rect x={-0.24} y={-1} width={0.48} height={1.3} rx={0.12} fill="url(#cnB)" stroke="#f5b700" strokeWidth={0.04} />
          <Rect x={-0.3} y={-1.04} width={0.6} height={0.16} rx={0.06} fill="#f5b700" />
          <Rect x={-0.28} y={-0.25} width={0.56} height={0.1} fill="#f5b700" />
          <Circle cx={0} cy={0.4} r={0.3} fill="#7c2d12" stroke="#f5b700" strokeWidth={0.06} />
          <Circle cx={0} cy={0.4} r={0.08} fill="#f5b700" />
        </>
      );
      ([[1, 26 * u], [-1, W - 26 * u]] as const).forEach(([dir, x0]) => {
        const ang = dir * 41;
        const ax = Math.sin((ang * Math.PI) / 180);
        const ay = -Math.cos((ang * Math.PI) / 180);
        out.push({ w: L * 2, h: L * 2, vb: [-1.2, -1.2, 2.4, 2.4], el: cannon, cx: (t) => x0 + 4 * dir * u - ax * recoil(t), cy: (t) => H - 22 * u - ay * recoil(t), rot: () => ang, from: 0, to: dur, rate: 30 });
      });
      break;
    }
    case 'W05-B': {
      const y = H * 0.5;
      const fuse = (
        <>
          <Line x1={W * 0.15} y1={y} x2={W / 2 - 14 * u} y2={y} stroke="#a16207" strokeWidth={2 * u} />
          <Circle cx={W / 2} cy={y} r={16 * u} fill="#1f2937" />
          <Circle cx={W / 2 - 5 * u} cy={y - 5 * u} r={4 * u} fill="#ffffff" opacity={0.25} />
          <Rect x={W / 2 - 4 * u} y={y - 22 * u} width={8 * u} height={7 * u} fill="#ff3b6b" />
        </>
      );
      out.push({ w: W, h: H, vb: [0, 0, W, H], el: fuse, cx: () => W / 2, cy: () => H / 2, op: (t) => (t < 1.4 ? 1 : 0), from: 0, to: 1.45, hide: true });
      out.push(glow('#ffb020', 10 * u, (t) => W * 0.15 + W * 0.35 * (t / 1.4), () => y, (t) => (t < 1.4 ? 1 : 0), (t) => 1 + 0.3 * Math.sin(t * 40), 0, 1.45));
      break;
    }
    case 'W06-B': {
      const y = H * 0.48;
      const ax = W * 0.15;
      const bx = W * 0.85;
      const k = (t: number) => Math.min(1, t / 3);
      [ax, bx].forEach((x) => {
        out.push(glow('#a855f7', 30 * u, () => x, () => y, () => 1, (t) => 1 + k(t), 0, dur, false));
        out.push(glow('#e9d5ff', 10 * u, () => x, () => y, () => 1, (t) => 1 + 0.15 * Math.sin(t * 30), 0, dur, false));
      });
      // Live arcs: short-lived crackling bolts, more and wilder as the charge builds.
      const R = seeded(77);
      for (let j = 0; j < 22; j++) {
        const t0 = (j / 22) * 3.2;
        const kk = k(t0);
        const pts = boltPts(R, ax, y, bx, y, 16, (20 + kk * 40) * u).map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join('L');
        const el = (
          <>
            <Path d={`M${pts}`} stroke="#a855f7" strokeOpacity={0.3} strokeWidth={8 * u} fill="none" strokeLinejoin="round" />
            <Path d={`M${pts}`} stroke="#d8b4fe" strokeOpacity={0.75} strokeWidth={3 * u} fill="none" strokeLinejoin="round" />
            <Path d={`M${pts}`} stroke="#ffffff" strokeWidth={1.2 * u} fill="none" strokeLinejoin="round" />
          </>
        );
        const life = 0.12 + kk * 0.3;
        out.push({ w: W, h: H, vb: [0, 0, W, H], el, cx: () => W / 2, cy: () => H / 2, op: (t) => (t < t0 || t > t0 + life ? 0 : Math.sin(((t - t0) / life) * Math.PI) > 0.2 ? 1 : 0.4), from: t0, to: Math.min(3.3, t0 + life), hide: true, rate: 40 });
      }
      break;
    }
    case 'W07-A': {
      const beam = (
        <>
          <Defs>
            <LinearGradient id="bmG" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffe6a0" stopOpacity={0.4} />
              <Stop offset="1" stopColor="#ffe6a0" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`M${W / 2 - 20 * u} 0L${W / 2 + 20 * u} 0L${W / 2 + 90 * u} ${H}L${W / 2 - 90 * u} ${H}Z`} fill="url(#bmG)" />
        </>
      );
      out.push({ w: W, h: H, vb: [0, 0, W, H], el: beam, cx: () => W / 2, cy: () => H / 2, op: (t) => Math.min(1, t / 0.8), from: 0, to: 0.85 });
      const rl = Math.max(W, H) * 0.75;
      out.push({ w: rl * 2, h: rl * 2, vb: [-rl, -rl, rl * 2, rl * 2], el: raysEl(16, rl, 0.05, '#ffd65a', 0.16), cx: () => W / 2, cy: () => H * 0.5, op: (t) => (t < 2.6 ? 0 : Math.min(1, (t - 2.6) * 2)), rot: (t) => (t * 0.3 * 180) / Math.PI, from: 2.6, to: dur, hide: true });
      const cy = (t: number) => (t < 2.6 ? -50 * u + (H * 0.5 + 50 * u) * (1 - (1 - t / 2.6) ** 2) : H * 0.5);
      const sc = (t: number) => (t > 2.6 && t < 2.9 ? 1 + Math.sin(((t - 2.6) / 0.3) * Math.PI) * 0.12 : 1);
      out.push(glow('#ffd34d', 60 * u, () => W / 2, cy, () => 0.9, sc, 0, 3, false));
      out.push({ w: 80 * u, h: 80 * u, vb: [-1.2, -1.2, 2.4, 2.4], el: crownEl(), cx: () => W / 2, cy, sc, from: 0, to: 3, rate: 30 });
      break;
    }
    case 'W09-C': {
      const kk = H / 300 / u;
      const cx = (t: number) => W / 2 + Math.sin(t * 1.2) * 14 * u;
      const cy = (t: number) => H + 60 * u - t * 55 * u * kk;
      const hs: [number, number, string][] = [[-36, -70, '#ff4f7b'], [0, -92, '#e11d48'], [36, -70, '#ff7aa2'], [-20, -40, '#ffc2d4'], [22, -42, '#ff4f7b']];
      const el = (
        <>
          <Defs>
            {hs.map(([, , c], i) => (
              <RadialGradient key={i} id={`hb${i}`} cx="-6" cy="-8" r="26" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#ffd6e2" />
                <Stop offset="0.45" stopColor={c} />
                <Stop offset="1" stopColor="#7a0026" />
              </RadialGradient>
            ))}
          </Defs>
          {hs.map(([dx, dy], i) => (
            <Line key={`l${i}`} x1={dx} y1={dy + 8} x2={0} y2={30} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1} />
          ))}
          {hs.map(([dx, dy], i) => (
            <G key={i} transform={`translate(${dx} ${dy})`}>
              <Path d={heartD(20)} fill={`url(#hb${i})`} transform="translate(0 7)" />
              <Ellipse cx={-7} cy={-6} rx={4} ry={2.4} fill="#ffffff" opacity={0.45} transform="rotate(-30 -7 -6)" />
            </G>
          ))}
          <Circle cx={0} cy={30} r={3} fill="#ffd23f" />
        </>
      );
      out.push({ w: 140 * u, h: 140 * u, vb: [-70, -110, 140, 140], el, cx, cy: (t) => cy(t) - 40 * u, rot: (t) => Math.sin(t * 2) * 4, from: 0, to: dur });
      break;
    }
    case 'W16-B':
      out.push(glow('#ff7ad9', 50 * u, () => W / 2, () => H / 2, (t) => (t < 0.6 ? 1 : 0), (t) => Math.max(0.02, t / 0.6), 0, 0.62));
      break;
    case 'N-PK3': {
      const k = (t: number) => Math.max(0.02, 1 - (1 - Math.min(1, t / 1.6)) ** 3);
      out.push(glow('#1fc2a8', 170 * u, () => W / 2, () => H / 2, () => 0.5, k, 0, 1.7, false));
      const Rw = 140;
      const wheel: React.ReactNode[] = [];
      for (let r = 0; r < 2; r++) {
        const n = r ? 12 : 16;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 360 + (r ? 15 : 0);
          wheel.push(<G key={`${r}${i}`} transform={`rotate(${a})`}>{feather(r ? 70 : 125, `${r}${i}`)}</G>);
        }
      }
      out.push({ w: Rw * 2 * u, h: Rw * 2 * u, vb: [-Rw, -Rw, Rw * 2, Rw * 2], el: <>{wheel}</>, cx: () => W / 2, cy: () => H / 2, sc: k, rot: (t) => (t * 0.18 * 180) / Math.PI, from: 0, to: dur });
      // The eyes light up in a wave around the wheel.
      for (let g = 0; g < 4; g++) {
        const eyes: React.ReactNode[] = [];
        for (let i = g; i < 16; i += 4) {
          const a = ((i / 16) * TAU);
          eyes.push(<Circle key={i} cx={Math.sin(a) * 125 * 0.86} cy={-Math.cos(a) * 125 * 0.86} r={14} fill="#7df9ff" opacity={0.55} />);
        }
        for (let i = g; i < 12; i += 4) {
          const a = (i / 12) * TAU + TAU / 24;
          eyes.push(<Circle key={`i${i}`} cx={Math.sin(a) * 70 * 0.86} cy={-Math.cos(a) * 70 * 0.86} r={9} fill="#ffe680" opacity={0.55} />);
        }
        const t0 = 1.4 + g * 0.2;
        out.push({ w: Rw * 2 * u, h: Rw * 2 * u, vb: [-Rw, -Rw, Rw * 2, Rw * 2], el: <>{eyes}</>, cx: () => W / 2, cy: () => H / 2, sc: k, rot: (t) => (t * 0.18 * 180) / Math.PI, op: (t) => (t < t0 ? 0 : t < t0 + 1 ? Math.sin((t - t0) * Math.PI) : 0.12 + 0.1 * Math.sin(t * 3 + g)), from: 0, to: dur });
      }
      const ring = (
        <>
          <Defs>
            <LinearGradient id="pkGold" x1="-40" y1="-40" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#fff3c4" />
              <Stop offset="0.5" stopColor="#f5b700" />
              <Stop offset="1" stopColor="#8a5a00" />
            </LinearGradient>
            <RadialGradient id="pkDisc" cx="0" cy="0" r="24" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#fff3c4" />
              <Stop offset="0.5" stopColor="#f5b700" />
              <Stop offset="1" stopColor="#7a5200" />
            </RadialGradient>
          </Defs>
          <Circle cx={0} cy={0} r={26} stroke="url(#pkGold)" strokeWidth={3} fill="none" />
          {Array.from({ length: 12 }, (_, i) => (
            <Circle key={i} cx={Math.sin((i / 12) * TAU) * 34} cy={-Math.cos((i / 12) * TAU) * 34} r={2.4} fill="#ffd34d" />
          ))}
          <Circle cx={0} cy={0} r={20} fill="url(#pkDisc)" />
        </>
      );
      out.push({ w: 80 * u, h: 80 * u, vb: [-40, -40, 80, 80], el: ring, cx: () => W / 2, cy: () => H / 2, sc: k, rot: (t) => (-t * 0.3 * 180) / Math.PI, from: 0, to: dur });
      break;
    }
    case 'N-VL1': {
      const B = [0.5, 1.7, 2.9, 4.1];
      const beat = (t: number) => {
        let k = 0;
        B.forEach((b) => {
          const x = t - b;
          if (x > 0 && x < 0.2) k += Math.sin((x / 0.2) * Math.PI) * 0.16;
          if (x > 0.19 && x < 0.38) k += Math.sin(((x - 0.19) / 0.19) * Math.PI) * 0.09;
        });
        return k;
      };
      const ap = (t: number) => Math.min(1, t / 0.5);
      const cx = W / 2;
      const cy = H * 0.52;
      const rl = Math.max(W, H);
      out.push({ w: rl * 2, h: rl * 2, vb: [-rl, -rl, rl * 2, rl * 2], el: raysEl(20, rl, 0.04, '#ff78a0', 0.09), cx: () => cx, cy: () => cy, op: ap, rot: (t) => (t * 0.15 * 180) / Math.PI, from: 0, to: dur });
      for (let i = 0; i < 14; i++) {
        const hx = ((i * 0.618 + 0.13) % 1) * W;
        const ph = ((i * 0.377) % 1) * 300;
        out.push(glow(i % 2 ? '#ff7aa2' : '#ffd1de', 12 * u, () => hx, (t) => H + 40 * u - (((t * 18 + ph) * u) % (H + 80 * u)), () => 0.3, () => 1, 0, dur, false));
      }
      out.push(glow('#ff2d6f', 150 * u, () => cx, () => cy - 10 * u, (t) => clamp01((0.45 + beat(t) * 2.2) * ap(t)), (t) => 1 + beat(t), 0, dur, false));
      const hs = (t: number) => (0.55 + 0.45 * backE(t / 0.6)) * (1 + beat(t));
      out.push({ w: 150 * u, h: 150 * u, vb: [-1.15, -1.15, 2.3, 2.3], el: rubyHeart(), cx: () => cx, cy: () => cy, sc: (t) => Math.max(0.02, hs(t)), from: 0, to: dur, rate: 40 });
      // A sparkle glint running over the heart now and then.
      out.push({ w: 30 * u, h: 30 * u, vb: [-1, -1, 2, 2], el: <Path d="M0 -1C.1 -.2 .2 -.1 1 0C.2 .1 .1 .2 0 1C-.1 .2 -.2 .1 -1 0C-.2 -.1 -.1 -.2 0 -1Z" fill="#ffffff" />, cx: (t) => cx - 40 * u + ((((t - 1) % 2.4) + 2.4) % 2.4) / 0.9 * 80 * u, cy: () => cy - 25 * u, op: (t) => { const sw = ((((t - 1) % 2.4) + 2.4) % 2.4); return t > 1 && sw < 0.9 ? Math.sin((sw / 0.9) * Math.PI) : 0; }, rot: (t) => t * 90, from: 0, to: dur, rate: 30 });
      break;
    }
    case 'N-VL2': {
      const all = [...KISSES, [KISS_BIG, 0.5, 0.5, '#e0003c', 0] as [number, number, number, string, number]];
      all.forEach(([t0, x, y, c, r], i) => {
        const big = i === KISSES.length;
        const s = (big ? 62 : 26) * u;
        out.push(glow('#ff7aa2', s * 1.6, () => x * W, () => y * H, (t) => (t < t0 || t > t0 + 0.5 ? 0 : (1 - (t - t0) / 0.5) * 0.6), () => 1, t0, t0 + 0.5));
        out.push({
          w: s * 2.2,
          h: s * 2.2,
          vb: [-1.1, -1.1, 2.2, 2.2],
          el: kissEl(c),
          cx: () => x * W,
          cy: () => y * H,
          rot: () => (r * 180) / Math.PI,
          op: (t) => (t < t0 ? 0 : Math.min(1, (t - t0) * 6) * 0.95),
          sc: (t) => { const a = t - t0; return a < 0 ? 1.7 : a < 0.22 ? 1.7 - 0.7 * easeOut(a / 0.22) : 1; },
          sx: (t) => { const a = t - t0; return a > 0 && a < 0.3 ? 1 / (1 - 0.18 * Math.sin(Math.min(1, a / 0.3) * Math.PI)) : 1; },
          from: t0,
          to: t0 + 0.35,
          rate: 40,
        });
      });
      break;
    }
    case 'N-GX2': {
      const f = (t: number) => Math.min(1, t / GX_IGNITE);
      const gx = 150 * u;
      out.push({ w: gx * 2, h: gx * 2, vb: [-1, -1, 2, 2], el: galaxyEl(420, 9), cx: () => W / 2, cy: () => H / 2, op: (t) => 0.4 + 0.6 * f(t), sc: (t) => 2.2 - 1.2 * easeOut(f(t)), rot: (t) => ((t * 0.6 + (1 - f(t)) * 3) * 180) / Math.PI, from: 0, to: dur });
      out.push({ w: gx * 2, h: gx * 2, vb: [-1, -1, 2, 2], el: galaxyEl(160, 31, 3), cx: () => W / 2, cy: () => H / 2, op: (t) => 0.7 * (1 - f(t) * 0.6), sc: (t) => 3.2 - 2.4 * easeOut(f(t)), rot: (t) => ((t * 0.9 + (1 - f(t)) * 5) * 180) / Math.PI, from: 0, to: dur });
      out.push(glow('#ffffff', 40 * u, () => W / 2, () => H / 2, (t) => (t < GX_IGNITE ? 0 : Math.max(0, 1 - (t - GX_IGNITE) * 1.5)), (t) => 1 + Math.max(0, t - GX_IGNITE) * 4, GX_IGNITE, GX_IGNITE + 0.7));
      out.push({ w: 260 * u * 2, h: 140 * u * 2, vb: [-1, -1, 2, 2], el: <Ellipse cx={0} cy={0} rx={0.99} ry={0.98} stroke="#cfe3ff" strokeWidth={0.012} fill="none" />, cx: () => W / 2, cy: () => H / 2, op: (t) => (t < GX_IGNITE ? 0 : Math.max(0, 1 - (t - GX_IGNITE) / 1.2)), sc: (t) => Math.max(0.01, t - GX_IGNITE), from: GX_IGNITE, to: GX_IGNITE + 1.25, hide: true });
      break;
    }
    case 'N-TR1': {
      const cx = W / 2;
      const cy = H * 0.84;
      const s = 62 * u;
      const ground = (
        <>
          <Defs>
            <LinearGradient id="trGr" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#3a2a10" />
              <Stop offset="1" stopColor="#1a1206" />
            </LinearGradient>
          </Defs>
          <Ellipse cx={0} cy={0} rx={W * 0.75} ry={H * 0.2} fill="url(#trGr)" />
        </>
      );
      out.push({ w: W * 1.5, h: H * 0.4, vb: [-W * 0.75, -H * 0.2, W * 1.5, H * 0.4], el: ground, cx: () => cx, cy: () => H * 1.02, from: 0, to: 1 });
      const op = (t: number) => (t < TR.open ? 0 : Math.min(1, (t - TR.open) / 0.7));
      const rl = 400 * u;
      let rays = '';
      for (let i = 0; i < 13; i++) {
        const a = -Math.PI / 2 + (i - 6) * 0.17;
        rays += `M0 0L${(Math.cos(a - 0.05) * rl).toFixed(1)} ${(Math.sin(a - 0.05) * rl).toFixed(1)}L${(Math.cos(a + 0.05) * rl).toFixed(1)} ${(Math.sin(a + 0.05) * rl).toFixed(1)}Z`;
      }
      out.push({ w: rl * 2, h: rl * 2, vb: [-rl, -rl, rl * 2, rl * 2], el: <Path d={rays} fill="#ffd65a" opacity={0.13} />, cx: () => cx, cy: () => cy - s * 1.02, op, rot: (t) => (Math.sin(t * 0.5) * 0.05 * 180) / Math.PI, from: TR.open, to: dur, hide: true });
      const shake = (t: number) => {
        let sh = 0;
        TR.rattles.forEach((r) => {
          if (t > r && t < r + 0.28) sh = Math.sin((t - r) * 70) * 3.5 * u;
        });
        return sh;
      };
      const leak = (t: number) => {
        let lk = 0;
        TR.rattles.forEach((r, i) => {
          if (t > r && t < r + 0.28) lk = Math.max(lk, (0.35 + i * 0.25) * (1 - (t - r) / 0.28));
        });
        if (t > TR.lock && t < TR.open) lk = Math.max(lk, 0.9);
        return t >= TR.open ? Math.max(0, 1 - (t - TR.open) * 2) : lk;
      };
      out.push(glow('#ffd34d', s * 1.3, (t) => cx + shake(t), () => cy - s * 0.55, leak, () => 1, 0, TR.open + 0.6, false));
      out.push({ w: s * 2, h: s * 1.2, vb: [-1, -0.6, 2, 1.2], el: chestBody(), cx: (t) => cx + shake(t), cy: () => cy - s * 0.25, from: 0, to: TR.open, rate: 60 });
      // Lid: hinged at its back edge, opens backwards.
      out.push({ w: s * 2, h: s * 2, vb: [-1, -1, 2, 2], el: <G transform="translate(0 0)">{chestLid()}</G>, cx: (t) => cx + shake(t), cy: (t) => cy - s * 0.85 - op(t) * s * 0.35, rot: (t) => -op(t) * 14, op: () => 1, from: 0, to: TR.open + 0.75, rate: 60 });
      out.push(glow('#ffffff', 60 * u, () => cx, () => cy - s * 0.95, (t) => (t > TR.lock && t < TR.lock + 0.3 ? 1 - (t - TR.lock) / 0.3 : 0), () => 1, TR.lock, TR.lock + 0.32));
      break;
    }
    default:
      break;
  }
  return out;
}

/* ── animated piece ── */
function sampleTrack(t: Animated.Value, s: BSpec, fn: F, dur: number, hide: boolean) {
  const from = Math.max(0, s.from ?? 0);
  const to = Math.min(dur, s.to ?? dur);
  const rate = s.rate ?? 24;
  const n = Math.max(2, Math.min(220, Math.ceil((to - from) * rate)));
  const ins: number[] = [];
  const outs: number[] = [];
  if (from > 0.001) {
    ins.push(0, Math.max(0, from / dur - 0.0002));
    const v = hide ? 0 : fn(from);
    outs.push(v, v);
  }
  for (let k = 0; k <= n; k++) {
    const tt = from + ((to - from) * k) / n;
    const x = Math.min(1, tt / dur);
    if (ins.length && x <= ins[ins.length - 1]) continue;
    ins.push(x);
    outs.push(fn(Math.min(tt, to - 1e-4)));
  }
  if (ins[ins.length - 1] < 1) {
    const v = hide ? 0 : fn(to - 1e-4);
    ins.push(Math.min(1, ins[ins.length - 1] + 0.0002), 1);
    outs.push(v, v);
  }
  return t.interpolate({ inputRange: ins, outputRange: outs, extrapolate: 'clamp' });
}

export const BackPiece = memo(function BackPiece({ s, t, dur }: { s: BSpec; t: Animated.Value; dur: number }) {
  const a = useMemo(() => {
    const one = () => 1;
    return {
      x: sampleTrack(t, s, (tt) => s.cx(tt) - s.w / 2, dur, false),
      y: sampleTrack(t, s, (tt) => s.cy(tt) - s.h / 2, dur, false),
      op: sampleTrack(t, s, s.op ?? one, dur, !!s.hide),
      rot: s.rot ? sampleTrack(t, s, s.rot, dur, false).interpolate({ inputRange: [-36000, 36000], outputRange: ['-36000deg', '36000deg'] }) : '0deg',
      sc: s.sc ? sampleTrack(t, s, s.sc, dur, false) : 1,
      sx: s.sx ? sampleTrack(t, s, s.sx, dur, false) : 1,
    };
  }, [s, t, dur]);
  return (
    <Animated.View pointerEvents="none" renderToHardwareTextureAndroid shouldRasterizeIOS style={{ position: 'absolute', left: 0, top: 0, width: s.w, height: s.h, opacity: a.op, transform: [{ translateX: a.x }, { translateY: a.y }, { rotate: a.rot }, { scale: a.sc }, { scaleX: a.sx }] }}>
      <Svg width={s.w} height={s.h} viewBox={s.vb.join(' ')}>
        {s.el}
      </Svg>
    </Animated.View>
  );
});

/** The scenery at one moment, as SVG children (still posters). */
export function posterBack(code: string, W: number, H: number, time: number) {
  return backSpecs(code, W, H).map((s, i) => {
    const inWin = time >= (s.from ?? 0) && time <= (s.to ?? 1e9);
    const tt = Math.max(s.from ?? 0, Math.min(time, (s.to ?? 1e9) - 1e-4));
    const op = !inWin && s.hide ? 0 : (s.op ?? (() => 1))(tt);
    if (op <= 0.01) return null;
    const sc = (s.sc ?? (() => 1))(tt);
    const sx = (s.sx ?? (() => 1))(tt);
    const rot = (s.rot ?? (() => 0))(tt);
    const [vx, vy, vw, vh] = s.vb;
    return (
      <G key={`bk${i}`} opacity={op} transform={`translate(${s.cx(tt)} ${s.cy(tt)}) rotate(${rot}) scale(${sc * sx} ${sc}) translate(${-s.w / 2} ${-s.h / 2}) scale(${s.w / vw} ${s.h / vh}) translate(${-vx} ${-vy})`}>
        {s.el}
      </G>
    );
  });
}
