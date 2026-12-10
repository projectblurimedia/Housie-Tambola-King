import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient as SvgLinear, Path, RadialGradient as SvgRadial, Rect, Stop } from 'react-native-svg';

/**
 * Premium winner celebrations (owner's picks W01–W16, docs/premium/picks.txt): drawn particles
 * (no emojis) played over the winner card when I win. One shared clock (native driver); every
 * particle follows its own key frames over part of it.
 */
export const CELEBRATIONS = {
  fireworks: 'W01',
  coinRain: 'W02',
  rosePetals: 'W03',
  diyaLights: 'W04',
  confettiCannon: 'W05',
  lightning: 'W06',
  crownDrop: 'W07',
  peacockDance: 'W08',
  balloonParty: 'W09',
  starShower: 'W10',
  treasureChest: 'W11',
  loveHearts: 'W12',
  rocketLaunch: 'W13',
  holiColours: 'W14',
  goldenRain: 'W15',
  butterflies: 'W16',
} as const;
export type CelebrationKey = keyof typeof CELEBRATIONS;
export const CELEBRATION_KEYS = Object.keys(CELEBRATIONS) as CelebrationKey[];
export const isCelebration = (k: string | null | undefined): k is CelebrationKey => !!k && k in CELEBRATIONS;
export const CELEBRATION_MS = 5200;

/* ── drawn shapes (50 × 50) ── */
const S = (size: number, children: React.ReactNode) => (
  <Svg width={size} height={size} viewBox="0 0 50 50">
    {children}
  </Svg>
);
const star5 = (cx: number, cy: number, r: number) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }
  return d + 'Z';
};
const SPARKLE = 'M25 3C27 18 32 23 47 25 32 27 27 32 25 47 23 32 18 27 3 25 18 23 23 18 25 3z';
const HEART = 'M25 44S5 31 5 17a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 14-20 27-20 27z';
const shape = {
  dot: (c: string, s: number) => S(s, <><Circle cx={25} cy={25} r={14} fill={c} /><Circle cx={25} cy={25} r={22} fill={c} opacity={0.25} /></>),
  sparkle: (c: string, s: number) => S(s, <Path d={SPARKLE} fill={c} />),
  coin: (_c: string, s: number) =>
    S(s, <><Circle cx={25} cy={25} r={21} fill="#B45309" /><Circle cx={25} cy={24} r={20} fill="#F5B700" /><Circle cx={25} cy={24} r={15} fill="none" stroke="#FFF3B0" strokeWidth={2} /><Path d="M16 30l2-11 5 5 2-7 2 7 5-5 2 11z" fill="#B45309" /><Ellipse cx={17} cy={15} rx={5} ry={3} fill="#fff" opacity={0.55} /></>),
  petal: (c: string, s: number) => S(s, <><Path d="M25 4C38 14 40 34 25 46 10 34 12 14 25 4z" fill={c} /><Path d="M25 8C24 20 24 34 25 44" stroke="#fff" strokeWidth={1.2} opacity={0.35} /></>),
  diya: (_c: string, s: number) =>
    S(s, <><Path d="M4 30c5 13 37 13 42 0z" fill="#B45309" /><Path d="M4 30h42" stroke="#FDE68A" strokeWidth={2} /><Path d="M25 4c5 8 8 12 8 18a8 8 0 0 1-16 0c0-6 3-10 8-18z" fill="#F97316" /><Path d="M25 13c2 4 4 6 4 9a4 4 0 0 1-8 0c0-3 2-5 4-9z" fill="#FFF3B0" /></>),
  confetti: (c: string, s: number) => S(s, <Rect x={12} y={19} width={26} height={12} rx={2} fill={c} />),
  streamer: (c: string, s: number) => S(s, <Path d="M8 25c6-10 10 10 17 0s11 10 17 0" stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" />),
  bolt: (_c: string, s: number) => S(s, <Path d="M30 2L10 28h12l-6 20 24-30H28l6-16z" fill="#FDE047" stroke="#FFFFFF" strokeWidth={1.5} strokeLinejoin="round" />),
  crown: (_c: string, s: number) =>
    S(s, <><Path d="M6 38L3 12l12 10L25 4l10 18 12-10-3 26z" fill="#F5B700" stroke="#7A4A00" strokeWidth={1.4} strokeLinejoin="round" /><Rect x={6} y={36} width={38} height={7} rx={2} fill="#D97706" stroke="#7A4A00" strokeWidth={1} /><Circle cx={15} cy={39.5} r={2.2} fill="#E11D48" /><Circle cx={25} cy={39.5} r={2.2} fill="#2563EB" /><Circle cx={35} cy={39.5} r={2.2} fill="#10B981" /><Path d="M9 33L7 16l6 5" stroke="#fff" strokeWidth={1.2} fill="none" opacity={0.6} /></>),
  feather: (_c: string, s: number) =>
    S(s, <><Line x1={25} y1={48} x2={25} y2={10} stroke="#A16207" strokeWidth={1.5} /><Ellipse cx={25} cy={18} rx={10} ry={15} fill="#0E7490" /><Ellipse cx={25} cy={15} rx={7} ry={9} fill="#16A34A" /><Ellipse cx={25} cy={14} rx={4.5} ry={6} fill="#FACC15" /><Ellipse cx={25} cy={14} rx={2.6} ry={3.6} fill="#1D4ED8" /></>),
  balloon: (c: string, s: number) => S(s, <><Ellipse cx={25} cy={19} rx={13} ry={16} fill={c} /><Path d="M23 35l2 3 2-3z" fill={c} /><Path d="M25 38c-3 4 3 6 0 11" stroke="#FFFFFF" strokeWidth={1} fill="none" opacity={0.7} /><Ellipse cx={19} cy={12} rx={3.5} ry={5} fill="#fff" opacity={0.45} /></>),
  shootingStar: (c: string, s: number) =>
    S(s, <><Line x1={4} y1={4} x2={34} y2={34} stroke={c} strokeWidth={3} strokeLinecap="round" opacity={0.45} /><Line x1={16} y1={16} x2={34} y2={34} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.8} /><Path d={star5(38, 38, 10)} fill={c} /></>),
  gem: (c: string, s: number) =>
    S(s, <><Path d="M8 18l8-11h18l8 11-17 26z" fill={c} stroke="#fff" strokeWidth={1.2} strokeLinejoin="round" /><Path d="M8 18h34M16 7l9 37 9-37" stroke="#fff" strokeWidth={0.9} fill="none" opacity={0.7} /><Path d="M17 9l-4 6h8z" fill="#fff" opacity={0.6} /></>),
  chest: (_c: string, s: number) =>
    S(s, <><Rect x={4} y={22} width={42} height={24} rx={3} fill="#92400E" stroke="#451A03" strokeWidth={1.4} /><Path d="M4 22c0-14 42-14 42 0z" fill="#B45309" stroke="#451A03" strokeWidth={1.4} /><Rect x={4} y={22} width={42} height={4} fill="#F5B700" /><Rect x={21} y={20} width={8} height={11} rx={1.5} fill="#F5B700" stroke="#7A4A00" /><Rect x={12} y={8} width={4} height={38} fill="#F5B700" opacity={0.8} /><Rect x={34} y={8} width={4} height={38} fill="#F5B700" opacity={0.8} /></>),
  heart: (c: string, s: number) => S(s, <><Path d={HEART} fill={c} /><Ellipse cx={15} cy={15} rx={4} ry={5.5} fill="#fff" opacity={0.45} transform="rotate(-25 15 15)" /></>),
  rocket: (_c: string, s: number) =>
    S(s, <><Path d="M25 2c8 8 10 18 8 30H17c-2-12 0-22 8-30z" fill="#F8FAFC" stroke="#475569" strokeWidth={1.2} /><Circle cx={25} cy={16} r={4} fill="#38BDF8" stroke="#475569" /><Path d="M17 26l-7 10h8zM33 26l7 10h-8z" fill="#DC2626" /><Path d="M19 32c2 8 4 12 6 16 2-4 4-8 6-16z" fill="#F97316" /><Path d="M22 32c1 5 2 8 3 10 1-2 2-5 3-10z" fill="#FDE047" /></>),
  cloud: (c: string, s: number) => S(s, <><Circle cx={25} cy={25} r={24} fill={c} opacity={0.18} /><Circle cx={25} cy={25} r={17} fill={c} opacity={0.3} /><Circle cx={25} cy={25} r={10} fill={c} opacity={0.45} /></>),
  butterfly: (c: string, s: number) =>
    S(s, <><Path d="M25 25C18 6 3 6 5 19s16 9 20 6zM25 25C32 6 47 6 45 19s-16 9-20 6zM25 26c-7 2-17 7-13 15s11-5 13-13zM25 26c7 2 17 7 13 15s-11-5-13-13z" fill={c} stroke="#3B0764" strokeWidth={1} /><Circle cx={13} cy={15} r={3} fill="#fff" opacity={0.65} /><Circle cx={37} cy={15} r={3} fill="#fff" opacity={0.65} /><Rect x={23.6} y={12} width={2.8} height={26} rx={1.4} fill="#3B0764" /></>),
  flash: () => <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }]} />,
};

/* ── particles ── */
interface Part {
  left: number;
  top: number;
  size: number;
  /** Start and length within the shared 0–1 clock. */
  delay: number;
  life: number;
  x: number[];
  y: number[];
  rot?: number[];
  scale?: number[];
  op?: number[];
  el: React.ReactNode;
  full?: boolean;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
const FIRE = ['#F43F5E', '#FACC15', '#22D3EE', '#A855F7', '#22C55E', '#F97316', '#FFFFFF'];
const GOLD = ['#FDE68A', '#F5B700', '#FFF3B0', '#FBBF24'];

function burst(cx: number, cy: number, n: number, dist: number, delay: number, colors: readonly string[], make = shape.dot, size = 10, life = 0.42): Part[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rnd(-0.1, 0.1);
    const d = dist * rnd(0.75, 1.1);
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d;
    return {
      left: cx - size / 2,
      top: cy - size / 2,
      size,
      delay,
      life,
      x: [0, dx * 0.8, dx],
      y: [0, dy * 0.8, dy + 40],
      op: [0, 1, 1, 0],
      scale: [0.4, 1, 0.6],
      el: make(pick(colors), size),
    };
  });
}

function build(kind: CelebrationKey, W: number, H: number): Part[] {
  const fall = (n: number, make: (c: string, s: number) => React.ReactNode, colors: readonly string[], sMin: number, sMax: number, life: [number, number], sway = 30, spin = 360): Part[] =>
    Array.from({ length: n }, () => {
      const size = rnd(sMin, sMax);
      const sw = rnd(-sway, sway);
      return {
        left: rnd(0, W - size),
        top: -size - 10,
        size,
        delay: rnd(0, 0.45),
        life: rnd(life[0], life[1]),
        x: [0, sw, -sw * 0.6, sw * 0.4],
        y: [0, H * 0.35, H * 0.7, H + size + 20],
        rot: [0, rnd(-spin, spin)],
        op: [1, 1, 1, 0.9],
        el: make(pick(colors), size),
      };
    });
  const rise = (n: number, make: (c: string, s: number) => React.ReactNode, colors: readonly string[], sMin: number, sMax: number, sway = 24): Part[] =>
    Array.from({ length: n }, () => {
      const size = rnd(sMin, sMax);
      const sw = rnd(-sway, sway);
      return {
        left: rnd(0, W - size),
        top: H + 10,
        size,
        delay: rnd(0, 0.4),
        life: rnd(0.5, 0.6),
        x: [0, sw, -sw, sw * 0.5],
        y: [0, -H * 0.4, -H * 0.8, -H - size - 30],
        scale: [0.5, 1, 1, 1],
        op: [0, 1, 1, 0.8],
        el: make(pick(colors), size),
      };
    });

  switch (kind) {
    case 'fireworks':
      return [0, 1, 2, 3, 4].flatMap((i) => burst(rnd(W * 0.15, W * 0.85), rnd(H * 0.12, H * 0.45), 16, rnd(70, 110), i * 0.11, [pick(FIRE), pick(FIRE)], shape.dot, 11));
    case 'coinRain':
      return fall(26, shape.coin, ['#F5B700'], 26, 40, [0.45, 0.55], 20, 540);
    case 'rosePetals':
      return fall(30, shape.petal, ['#E11D48', '#F43F5E', '#FB7185', '#BE123C', '#F9A8D4'], 16, 26, [0.5, 0.58], 60, 300);
    case 'diyaLights': {
      const row = Array.from({ length: 7 }, (_, i) => ({
        left: (W / 7) * i + W / 14 - 22,
        top: H - 96,
        size: 44,
        delay: i * 0.05,
        life: 0.6,
        x: [0],
        y: [20, 0, 0, 0],
        scale: [0.2, 1.1, 1, 1],
        op: [0, 1, 1, 1],
        el: shape.diya('', 44),
      }));
      const sparks = Array.from({ length: 30 }, () => {
        const size = rnd(6, 11);
        return { left: rnd(10, W - 20), top: H - 100, size, delay: rnd(0.1, 0.5), life: rnd(0.35, 0.45), x: [0, rnd(-20, 20)], y: [0, -rnd(H * 0.3, H * 0.6)], op: [0, 1, 0], el: shape.sparkle(pick(GOLD), size) };
      });
      return [...row, ...sparks];
    }
    case 'confettiCannon':
      return [0, 1].flatMap((side) =>
        Array.from({ length: 30 }, () => {
          const size = rnd(12, 20);
          const dx = (side ? -1 : 1) * rnd(W * 0.25, W * 0.9);
          const up = rnd(H * 0.45, H * 0.8);
          return {
            left: side ? W - 10 : -10,
            top: H - 40,
            size,
            delay: rnd(0, 0.15),
            life: rnd(0.55, 0.7),
            x: [0, dx * 0.6, dx * 0.9, dx],
            y: [0, -up, -up * 0.8, -up * 0.2],
            rot: [0, rnd(-720, 720)],
            op: [1, 1, 1, 0],
            el: (Math.random() > 0.7 ? shape.streamer : shape.confetti)(pick(FIRE), size),
          };
        }),
      );
    case 'lightning': {
      const flashes = [0, 0.18, 0.42].map((d) => ({ left: 0, top: 0, size: 0, delay: d, life: 0.12, x: [0], y: [0], op: [0, 0.75, 0, 0.5, 0], el: shape.flash(), full: true }));
      const bolts = [0.2, 0.5, 0.8].map((fx, i) => ({ left: W * fx - 45, top: H * 0.08, size: 90, delay: i * 0.18 + 0.02, life: 0.3, x: [0], y: [0], scale: [0.6, 1.1, 1], op: [0, 1, 0.2, 1, 0], el: shape.bolt('', 90) }));
      return [...flashes, ...bolts, ...[0, 1, 2].flatMap((i) => burst(W * (0.2 + i * 0.3), H * 0.08 + 90, 10, 70, i * 0.18 + 0.1, ['#FDE047', '#FFFFFF', '#38BDF8'], shape.sparkle, 12))];
    }
    case 'crownDrop':
      return [
        { left: W / 2 - 70, top: -160, size: 140, delay: 0, life: 0.5, x: [0], y: [0, H * 0.18 + 150, H * 0.14 + 150, H * 0.18 + 150, H * 0.17 + 150, H * 0.18 + 150], rot: [-20, 8, -4, 0], op: [1, 1, 1, 1, 1, 1], el: shape.crown('', 140) },
        ...burst(W / 2, H * 0.18 + 70, 20, 130, 0.28, GOLD, shape.sparkle, 16, 0.5),
        ...fall(14, shape.sparkle, GOLD, 10, 18, [0.4, 0.5], 20, 180),
      ];
    case 'peacockDance': {
      const L = Math.min(W, H) * 0.42;
      const fan = Array.from({ length: 15 }, (_, i) => {
        const ang = -84 + (168 / 14) * i;
        return {
          left: W / 2 - L / 2,
          top: H * 0.92 - L,
          size: L,
          delay: 0.04 + Math.abs(i - 7) * 0.02,
          life: 0.75,
          x: [0],
          y: [0],
          rot: [0, ang, ang - 4, ang + 4, ang],
          scale: [0.3, 1, 1, 1, 1],
          op: [0, 1, 1, 1, 0],
          el: (
            <View style={{ width: L, height: L, alignItems: 'center' }}>
              {shape.feather('', L / 2)}
            </View>
          ),
        };
      });
      return [...fan, ...burst(W / 2, H * 0.92 - L / 2, 14, L * 0.9, 0.3, ['#22D3EE', '#FACC15', '#22C55E'], shape.sparkle, 12, 0.45)];
    }
    case 'balloonParty':
      return rise(24, shape.balloon, ['#F43F5E', '#FACC15', '#22C55E', '#3B82F6', '#A855F7', '#F97316', '#EC4899'], 40, 64);
    case 'starShower':
      return Array.from({ length: 22 }, () => {
        const size = rnd(40, 70);
        return { left: rnd(W * 0.1, W * 1.1), top: rnd(-H * 0.3, H * 0.3), size, delay: rnd(0, 0.6), life: rnd(0.22, 0.3), x: [0, -W * 0.7], y: [0, W * 0.7], op: [0, 1, 1, 0], el: shape.shootingStar(pick(['#FDE68A', '#FFFFFF', '#93C5FD', '#F0ABFC']), size), rot: [180, 180] };
      });
    case 'treasureChest':
      return [
        { left: W / 2 - 60, top: H - 170, size: 120, delay: 0, life: 0.85, x: [0], y: [30, 0, 0, 0], scale: [0.3, 1.1, 1, 1], op: [0, 1, 1, 0], el: shape.chest('', 120) },
        ...Array.from({ length: 34 }, () => {
          const size = rnd(18, 30);
          const dx = rnd(-W * 0.45, W * 0.45);
          const up = rnd(H * 0.35, H * 0.7);
          return { left: W / 2 - size / 2, top: H - 150, size, delay: rnd(0.12, 0.4), life: rnd(0.45, 0.55), x: [0, dx * 0.6, dx], y: [0, -up, -up * 0.3 + 120], rot: [0, rnd(-360, 360)], op: [0, 1, 1, 0], el: (Math.random() > 0.35 ? shape.gem : shape.coin)(pick(['#E11D48', '#10B981', '#3B82F6', '#A855F7', '#F5B700']), size) };
        }),
      ];
    case 'loveHearts':
      return rise(30, shape.heart, ['#E11D48', '#F43F5E', '#EC4899', '#F472B6', '#BE123C'], 22, 46, 40);
    case 'rocketLaunch':
      return [0.22, 0.5, 0.78].flatMap((fx, i) => {
        const tx = W * fx;
        const ty = H * rnd(0.16, 0.32);
        return [
          { left: tx - 25, top: H, size: 50, delay: i * 0.14, life: 0.22, x: [0, rnd(-10, 10)], y: [0, ty - H], op: [1, 1, 1, 0], el: shape.rocket('', 50) },
          ...burst(tx, ty, 18, rnd(80, 110), i * 0.14 + 0.21, [pick(FIRE), pick(FIRE)], shape.dot, 12, 0.4),
        ];
      });
    case 'holiColours':
      return Array.from({ length: 16 }, () => {
        const size = rnd(W * 0.35, W * 0.7);
        return { left: rnd(-size * 0.3, W - size * 0.7), top: rnd(-size * 0.2, H - size * 0.6), size, delay: rnd(0, 0.5), life: rnd(0.4, 0.5), x: [0, rnd(-30, 30)], y: [0, rnd(-30, 30)], scale: [0.2, 1, 1.2], op: [0, 0.95, 0], el: shape.cloud(pick(['#EC4899', '#FACC15', '#22C55E', '#3B82F6', '#A855F7', '#F97316']), size) };
      });
    case 'goldenRain':
      return fall(60, shape.sparkle, GOLD, 8, 18, [0.3, 0.42], 12, 90);
    case 'butterflies':
      return Array.from({ length: 16 }, () => {
        const size = rnd(34, 52);
        const ex = rnd(-W * 0.6, W * 0.6);
        const ey = -rnd(H * 0.5, H * 0.9);
        return {
          left: W / 2 - size / 2,
          top: H * 0.62,
          size,
          delay: rnd(0, 0.35),
          life: rnd(0.55, 0.65),
          x: [0, ex * 0.3 + 30, ex * 0.6 - 30, ex],
          y: [0, ey * 0.3, ey * 0.65, ey],
          // Wings flapping: the drawing squeezes and opens again and again.
          scale: [0.3, 1, 0.5, 1, 0.5, 1, 0.5, 1],
          op: [0, 1, 1, 1, 1, 1, 1, 0],
          el: shape.butterfly(pick(['#F472B6', '#A855F7', '#38BDF8', '#FACC15', '#FB923C']), size),
        };
      });
  }
}

const Particle = memo(function Particle({ p, t }: { p: Part; t: Animated.Value }) {
  const at = (kf: number[]) => kf.map((_, i) => Math.min(1, p.delay + (p.life * i) / (kf.length - 1)));
  const run = (kf: number[] | undefined, def: number) => {
    const k = kf ?? [def];
    if (k.length === 1) return k[0];
    return t.interpolate({ inputRange: at(k), outputRange: k, extrapolate: 'clamp' });
  };
  const rot = p.rot && p.rot.length > 1 ? t.interpolate({ inputRange: at(p.rot), outputRange: p.rot.map((d) => `${d}deg`), extrapolate: 'clamp' }) : `${p.rot?.[0] ?? 0}deg`;
  // Hidden until its own start time.
  const op = t.interpolate({
    inputRange: [0, Math.max(0.0001, p.delay - 0.0001), ...at(p.op ?? [1, 1])].map((v, i, a) => (i && v <= a[i - 1] ? a[i - 1] + 0.00001 * i : v)),
    outputRange: [0, 0, ...(p.op ?? [1, 1])],
    extrapolate: 'clamp',
  });
  if (p.full) return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: op }]}>{p.el}</Animated.View>;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: p.left,
        top: p.top,
        width: p.size,
        height: p.size,
        opacity: op,
        transform: [{ translateX: run(p.x, 0) }, { translateY: run(p.y, 0) }, { rotate: rot }, { scale: run(p.scale, 1) }],
      }}
    >
      {p.el}
    </Animated.View>
  );
});

/** Plays one celebration over the whole screen (on top of the winner card), once per playKey. */
export function Celebration({ kind, playKey, width: w, height: h }: { kind: CelebrationKey; playKey: string | number; /** Play inside a box (Store preview) instead of the whole screen. */ width?: number; height?: number }) {
  const win = Dimensions.get('window');
  const width = w ?? win.width;
  const height = h ?? win.height;
  const t = useRef(new Animated.Value(0)).current;
  const parts = useMemo(() => build(kind, width, height), [kind, playKey, width, height]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    t.setValue(0);
    const a = Animated.timing(t, { toValue: 1, duration: CELEBRATION_MS, easing: Easing.linear, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [kind, playKey, t]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {parts.map((p, i) => (
        <Particle key={i} p={p} t={t} />
      ))}
    </View>
  );
}

/** A small drawn icon for each celebration (picker tiles). */
export function CelebrationIcon({ kind, size }: { kind: CelebrationKey; size: number }) {
  const icon: Record<CelebrationKey, React.ReactNode> = {
    fireworks: shape.sparkle('#F43F5E', size),
    coinRain: shape.coin('', size),
    rosePetals: shape.petal('#E11D48', size),
    diyaLights: shape.diya('', size),
    confettiCannon: shape.streamer('#22D3EE', size),
    lightning: shape.bolt('', size),
    crownDrop: shape.crown('', size),
    peacockDance: shape.feather('', size),
    balloonParty: shape.balloon('#F43F5E', size),
    starShower: shape.shootingStar('#FDE68A', size),
    treasureChest: shape.chest('', size),
    loveHearts: shape.heart('#EC4899', size),
    rocketLaunch: shape.rocket('', size),
    holiColours: shape.cloud('#EC4899', size),
    goldenRain: shape.sparkle('#F5B700', size),
    butterflies: shape.butterfly('#A855F7', size),
  };
  return <>{icon[kind]}</>;
}


/* ── Poster: a still, designed scene of each celebration (Store / picker tiles) ── */
type Mk = (c: string, s: number) => React.ReactNode;
type Scene = { bg: string[]; glow: string; hero: React.ReactNode | ((s: number) => React.ReactNode); ring?: { make: Mk; colors: string[]; n: number; r: number; size: number; arc?: [number, number] }; scatter: { make: Mk; colors: string[] } };
const PINKS = ['#FB7185', '#F9A8D4', '#E11D48', '#FDA4AF'];
const BALLOONS = ['#F43F5E', '#38BDF8', '#FACC15', '#A855F7', '#22C55E'];
const GEMS = ['#38BDF8', '#F43F5E', '#22C55E', '#A855F7'];
const HOLI = ['#EC4899', '#FDE047', '#22C55E', '#38BDF8', '#F97316'];
const WINGS = ['#F472B6', '#A855F7', '#38BDF8', '#FACC15', '#FB923C'];
const SCENES: Record<CelebrationKey, Scene> = {
  fireworks: { bg: ['#0B1240', '#1E1B4B'], glow: '#F43F5E', hero: (s) => shape.sparkle('#FDE68A', s * 0.55), ring: { make: shape.dot, colors: FIRE, n: 12, r: 0.3, size: 0.09 }, scatter: { make: shape.sparkle, colors: FIRE } },
  coinRain: { bg: ['#1A1408', '#3D2C06'], glow: '#F5B700', hero: (s) => shape.coin('', s), scatter: { make: shape.coin, colors: GOLD } },
  rosePetals: { bg: ['#3B0A1E', '#701A3A'], glow: '#FB7185', hero: (s) => shape.dot('#BE123C', s * 0.5), ring: { make: shape.petal, colors: ['#E11D48', '#F43F5E'], n: 6, r: 0.13, size: 0.26 }, scatter: { make: shape.petal, colors: PINKS } },
  diyaLights: { bg: ['#1A0A02', '#451A03'], glow: '#F97316', hero: (s) => shape.diya('', s), ring: { make: shape.diya, colors: ['#F97316'], n: 5, r: 0.42, size: 0.16, arc: [200, 340] }, scatter: { make: shape.sparkle, colors: GOLD } },
  confettiCannon: { bg: ['#1E1B4B', '#312E81'], glow: '#22D3EE', hero: (s) => shape.streamer('#FACC15', s), ring: { make: shape.confetti, colors: FIRE, n: 10, r: 0.32, size: 0.18 }, scatter: { make: shape.confetti, colors: FIRE } },
  lightning: { bg: ['#05050C', '#1E1B4B'], glow: '#FDE047', hero: (s) => shape.bolt('', s), scatter: { make: shape.sparkle, colors: ['#FDE047', '#FFFFFF', '#A5F3FC'] } },
  crownDrop: { bg: ['#3D2C06', '#0B0906'], glow: '#F5B700', hero: (s) => shape.crown('', s), scatter: { make: shape.sparkle, colors: GOLD } },
  peacockDance: { bg: ['#0E7490', '#022C22'], glow: '#22D3EE', hero: (s) => shape.feather('', s * 0.9), ring: { make: shape.feather, colors: ['#0E7490'], n: 6, r: 0.24, size: 0.3, arc: [190, 350] }, scatter: { make: shape.sparkle, colors: ['#A5F3FC', '#FDE68A', '#86EFAC'] } },
  balloonParty: { bg: ['#1E1B4B', '#7E22CE'], glow: '#F472B6', hero: (s) => shape.balloon('#F43F5E', s), scatter: { make: shape.balloon, colors: BALLOONS } },
  starShower: { bg: ['#020617', '#1E3A8A'], glow: '#FDE68A', hero: (s) => shape.shootingStar('#FDE68A', s), scatter: { make: shape.shootingStar, colors: ['#FDE68A', '#A5F3FC', '#FFFFFF'] } },
  treasureChest: { bg: ['#78350F', '#1C0F02'], glow: '#FBBF24', hero: (s) => shape.chest('', s), ring: { make: shape.gem, colors: GEMS, n: 5, r: 0.34, size: 0.14, arc: [200, 340] }, scatter: { make: shape.coin, colors: GOLD } },
  loveHearts: { bg: ['#4C0519', '#BE123C'], glow: '#FB7185', hero: (s) => shape.heart('#EC4899', s), scatter: { make: shape.heart, colors: PINKS } },
  rocketLaunch: { bg: ['#020617', '#312E81'], glow: '#F97316', hero: (s) => shape.rocket('', s), scatter: { make: shape.sparkle, colors: FIRE } },
  holiColours: { bg: ['#BE185D', '#7E22CE', '#2563EB'], glow: '#FDE047', hero: (s) => shape.cloud('#FDE047', s), ring: { make: shape.cloud, colors: HOLI, n: 5, r: 0.28, size: 0.34 }, scatter: { make: shape.dot, colors: HOLI } },
  goldenRain: { bg: ['#1A1408', '#78350F'], glow: '#F5B700', hero: (s) => shape.sparkle('#F5B700', s), scatter: { make: shape.sparkle, colors: GOLD } },
  butterflies: { bg: ['#064E3B', '#0F766E'], glow: '#A7F3D0', hero: (s) => shape.butterfly('#A855F7', s), scatter: { make: shape.butterfly, colors: WINGS } },
};
// Where the small pieces sit: [x, y] of the top-left as a part of the tile, size (× the short side), turn.
const SLOTS: [number, number, number, number][] = [
  [0.06, 0.08, 0.17, -20], [0.76, 0.06, 0.15, 25], [0.03, 0.5, 0.13, 15], [0.83, 0.46, 0.15, -30], [0.16, 0.8, 0.12, 40],
  [0.7, 0.8, 0.14, -15], [0.44, 0.02, 0.1, 10], [0.27, 0.27, 0.08, -35], [0.66, 0.26, 0.09, 30], [0.47, 0.86, 0.09, 0],
];

export type PosterPiece = { x: number; y: number; size: number; rot: number; el: React.ReactNode };
/** Where every piece of a poster goes (shared by the app's poster and the admin site's picture). */
export function posterLayout(kind: CelebrationKey, width: number, height: number) {
  const sc = SCENES[kind];
  const m = Math.min(width, height);
  const pieces: PosterPiece[] = SLOTS.map(([x, y, s, r], i) => ({ x: x * width, y: y * height, size: m * s, rot: r, el: sc.scatter.make(sc.scatter.colors[i % sc.scatter.colors.length], m * s) }));
  const ring = sc.ring;
  if (ring)
    for (let i = 0; i < ring.n; i++) {
      const [a0, a1] = ring.arc ?? [0, 360 - 360 / ring.n];
      const deg = ring.n === 1 ? a0 : a0 + ((a1 - a0) * i) / (ring.n - 1);
      const a = (deg * Math.PI) / 180;
      const size = m * ring.size;
      pieces.push({ x: width / 2 + Math.cos(a) * m * ring.r - size / 2, y: height / 2 + Math.sin(a) * m * ring.r - size / 2, size, rot: deg + 90, el: ring.make(ring.colors[i % ring.colors.length], size) });
    }
  const hero = m * 0.44;
  pieces.push({ x: (width - hero) / 2, y: (height - hero) / 2, size: hero, rot: 0, el: typeof sc.hero === 'function' ? sc.hero(hero) : sc.hero });
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a0 = (i / 12) * Math.PI * 2;
    const b = a0 + 0.16;
    const R = Math.max(width, height);
    return `M${width / 2} ${height / 2}L${width / 2 + R * Math.cos(a0)} ${height / 2 + R * Math.sin(a0)}L${width / 2 + R * Math.cos(b)} ${height / 2 + R * Math.sin(b)}Z`;
  }).join('');
  return { bg: sc.bg, glow: sc.glow, rays, glowR: m * 0.5, pieces };
}

/** The poster's background (gradient, light rays, glow) as SVG. */
export function PosterBack({ kind, width, height }: { kind: CelebrationKey; width: number; height: number }) {
  const L = posterLayout(kind, width, height);
  return (
    <>
      <Defs>
        <SvgLinear id={`cp_${kind}`} x1="0" y1="0" x2="1" y2="1">
          {L.bg.map((c, i) => (
            <Stop key={i} offset={i / Math.max(1, L.bg.length - 1)} stopColor={c} />
          ))}
        </SvgLinear>
        <SvgRadial id={`cg_${kind}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={L.glow} stopOpacity={0.6} />
          <Stop offset="0.5" stopColor={L.glow} stopOpacity={0.18} />
          <Stop offset="1" stopColor={L.glow} stopOpacity={0} />
        </SvgRadial>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill={`url(#cp_${kind})`} />
      <Path d={L.rays} fill={L.glow} opacity={0.1} />
      <Circle cx={width / 2} cy={height / 2} r={L.glowR} fill={`url(#cg_${kind})`} />
    </>
  );
}

/** A piece's drawing put straight into the poster's one SVG (no SVG inside SVG). */
const inline = (p: PosterPiece, key: number) => {
  const kids = React.isValidElement<{ children?: React.ReactNode }>(p.el) ? p.el.props.children : null;
  return (
    <G key={key} transform={`translate(${p.x} ${p.y}) rotate(${p.rot} ${p.size / 2} ${p.size / 2}) scale(${p.size / 50})`}>
      {kids}
    </G>
  );
};

/** A still poster of a celebration (one SVG): its colours, rays, glow, the main piece and its particles. */
export const CelebrationPoster = memo(function CelebrationPoster({ kind, width, height, svgRef }: { kind: CelebrationKey; width: number; height: number; svgRef?: React.Ref<Svg> }) {
  const L = useMemo(() => posterLayout(kind, width, height), [kind, width, height]);
  return (
    <Svg ref={svgRef} width={width} height={height}>
      <PosterBack kind={kind} width={width} height={height} />
      {L.pieces.map(inline)}
    </Svg>
  );
});

/**
 * The poster brought to life (Store preview, behind the winner card): every piece bursts out of the
 * centre, spreads to its place, then pours down turning and fades — over and over, staggered so it
 * flows. One shared clock on the native driver (nothing on the JS thread).
 */
export function MovingPoster({ kind, width, height }: { kind: CelebrationKey; width: number; height: number }) {
  const L = useMemo(() => posterLayout(kind, width, height), [kind, width, height]);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    t.setValue(0);
    const a = Animated.loop(Animated.timing(t, { toValue: 1, duration: 3600, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [t, kind]);
  const last = L.pieces.length - 1;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <PosterBack kind={kind} width={width} height={height} />
      </Svg>
      {L.pieces.map((p, i) => {
        if (i === last) {
          // The main piece pops in the middle with each burst.
          return (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                left: p.x,
                top: p.y,
                width: p.size,
                height: p.size,
                transform: [{ scale: t.interpolate({ inputRange: [0, 0.1, 0.22, 0.9, 1], outputRange: [0.7, 1.18, 1, 1, 0.7] }) }],
              }}
            >
              {p.el}
            </Animated.View>
          );
        }
        const d = (i % 6) * 0.035;
        const fromX = width / 2 - (p.x + p.size / 2);
        const fromY = height / 2 - (p.y + p.size / 2);
        const sway = (i % 2 ? 1 : -1) * (10 + (i % 3) * 8);
        const ease = Easing.out(Easing.cubic);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              opacity: t.interpolate({ inputRange: [0, d, d + 0.04, 0.78, 1], outputRange: [0, 0, 1, 1, 0] }),
              transform: [
                { translateX: t.interpolate({ inputRange: [0, d, d + 0.24, 1], outputRange: [fromX, fromX, 0, sway], easing: ease }) },
                { translateY: t.interpolate({ inputRange: [0, d, d + 0.24, 1], outputRange: [fromY, fromY, 0, height * 0.55] }) },
                { rotate: t.interpolate({ inputRange: [0, d, d + 0.24, 1], outputRange: [`${p.rot - 90}deg`, `${p.rot - 90}deg`, `${p.rot}deg`, `${p.rot + 140}deg`] }) },
                { scale: t.interpolate({ inputRange: [0, d, d + 0.24, 1], outputRange: [0.2, 0.2, 1, 0.75] }) },
              ],
            }}
          >
            {p.el}
          </Animated.View>
        );
      })}
    </View>
  );
}
