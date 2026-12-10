import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { playCelebrationSound, stopCelebrationSound } from '@/services/sounds';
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
        return { left: rnd(10, W - 20), top: -20, size, delay: rnd(0.05, 0.5), life: rnd(0.4, 0.5), x: [0, rnd(-20, 20)], y: [0, H * 0.5, H * 0.9], op: [0, 1, 1, 0], el: shape.sparkle(pick(GOLD), size) };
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
      return fall(30, shape.heart, ['#E11D48', '#F43F5E', '#EC4899', '#F472B6', '#BE123C'], 22, 46, [0.5, 0.6], 40, 60);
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
    playCelebrationSound(kind);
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


/* ── Poster: a still scene of each celebration (Store / picker tiles) and its moving preview ── */
type Mk = (c: string, s: number) => React.ReactNode;
/** burst = pieces fly out of the middle; rain = they pour from the top; rise = they float up from the bottom. */
type Motion = 'burst' | 'rain' | 'rise';
type Scene = { bg: string[]; glow: string; motion: Motion; parts: [Mk, readonly string[]][] };
const PINKS = ['#FB7185', '#F9A8D4', '#E11D48', '#FDA4AF'];
const BALLOONS = ['#F43F5E', '#38BDF8', '#FACC15', '#A855F7', '#22C55E'];
const GEMS = ['#38BDF8', '#F43F5E', '#22C55E', '#A855F7'];
const HOLI = ['#EC4899', '#FDE047', '#22C55E', '#38BDF8', '#F97316'];
const WINGS = ['#F472B6', '#A855F7', '#38BDF8', '#FACC15', '#FB923C'];
const ICE = ['#FDE047', '#FFFFFF', '#A5F3FC'];
const SCENES: Record<CelebrationKey, Scene> = {
  fireworks: { bg: ['#0B1240', '#1E1B4B'], glow: '#F43F5E', motion: 'burst', parts: [[shape.sparkle, FIRE], [shape.dot, FIRE]] },
  coinRain: { bg: ['#1A1408', '#3D2C06'], glow: '#F5B700', motion: 'rain', parts: [[shape.coin, GOLD], [shape.sparkle, GOLD]] },
  rosePetals: { bg: ['#3B0A1E', '#701A3A'], glow: '#FB7185', motion: 'rain', parts: [[shape.petal, PINKS]] },
  diyaLights: { bg: ['#1A0A02', '#451A03'], glow: '#F97316', motion: 'rise', parts: [[shape.diya, ['#F97316']], [shape.sparkle, GOLD]] },
  confettiCannon: { bg: ['#1E1B4B', '#312E81'], glow: '#22D3EE', motion: 'burst', parts: [[shape.confetti, FIRE], [shape.streamer, FIRE]] },
  lightning: { bg: ['#05050C', '#1E1B4B'], glow: '#FDE047', motion: 'burst', parts: [[shape.bolt, ICE], [shape.sparkle, ICE]] },
  crownDrop: { bg: ['#3D2C06', '#0B0906'], glow: '#F5B700', motion: 'rain', parts: [[shape.crown, GOLD], [shape.sparkle, GOLD]] },
  peacockDance: { bg: ['#0E7490', '#022C22'], glow: '#22D3EE', motion: 'burst', parts: [[shape.feather, ['#0E7490']], [shape.sparkle, ['#A5F3FC', '#FDE68A', '#86EFAC']]] },
  balloonParty: { bg: ['#1E1B4B', '#7E22CE'], glow: '#F472B6', motion: 'rise', parts: [[shape.balloon, BALLOONS]] },
  starShower: { bg: ['#020617', '#1E3A8A'], glow: '#FDE68A', motion: 'rain', parts: [[shape.shootingStar, ['#FDE68A', '#A5F3FC', '#FFFFFF']], [shape.sparkle, ['#FDE68A', '#FFFFFF']]] },
  treasureChest: { bg: ['#78350F', '#1C0F02'], glow: '#FBBF24', motion: 'burst', parts: [[shape.gem, GEMS], [shape.coin, GOLD]] },
  loveHearts: { bg: ['#4C0519', '#BE123C'], glow: '#FB7185', motion: 'rise', parts: [[shape.heart, PINKS]] },
  rocketLaunch: { bg: ['#020617', '#312E81'], glow: '#F97316', motion: 'rise', parts: [[shape.rocket, ['']], [shape.sparkle, FIRE]] },
  holiColours: { bg: ['#BE185D', '#7E22CE', '#2563EB'], glow: '#FDE047', motion: 'burst', parts: [[shape.cloud, HOLI], [shape.dot, HOLI]] },
  goldenRain: { bg: ['#1A1408', '#78350F'], glow: '#F5B700', motion: 'rain', parts: [[shape.sparkle, GOLD], [shape.dot, GOLD]] },
  butterflies: { bg: ['#064E3B', '#0F766E'], glow: '#A7F3D0', motion: 'rise', parts: [[shape.butterfly, WINGS]] },
};
const frac = (v: number) => v - Math.floor(v);
/** A steady pseudo-random 0–1 for piece i (seed picks the stream), the same on every phone. */
const rnd01 = (i: number, seed: number) => frac(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453);
const pieceOf = (sc: Scene, i: number, size: number) => {
  const [make, cols] = sc.parts[i % sc.parts.length];
  return make(cols[Math.floor(i / sc.parts.length) % cols.length], size);
};

export type PosterPiece = { x: number; y: number; size: number; rot: number; el: React.ReactNode };
/** The still poster: the pieces spread over the whole card (a frozen burst, or a frozen shower) — no big middle icon. */
export function posterLayout(kind: CelebrationKey, width: number, height: number) {
  const sc = SCENES[kind];
  const m = Math.min(width, height);
  const pieces: PosterPiece[] = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const size = m * (0.13 + frac(i * 0.37) * 0.09);
    let x: number;
    let y: number;
    if (sc.motion === 'burst') {
      // Rings flying out of the middle.
      const a = i * 2.39996;
      const r = (0.22 + (i / n) * 0.62) * Math.max(width, height) * 0.5;
      x = width / 2 + Math.cos(a) * r * (width / m) * 0.9;
      y = height / 2 + Math.sin(a) * r * (height / m) * 0.9;
    } else {
      // A shower: columns with staggered heights.
      x = ((i % 8) + 0.5) * (width / 8) + (frac(i * 0.61) - 0.5) * width * 0.06;
      y = (Math.floor(i / 8) * 0.5 + frac(i * 0.29) * 0.42 + 0.06) * height;
    }
    pieces.push({ x: x - size / 2, y: y - size / 2, size, rot: Math.round(frac(i * 0.53) * 80 - 40), el: pieceOf(sc, i, size) });
  }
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
          <Stop offset="0" stopColor={L.glow} stopOpacity={0.45} />
          <Stop offset="0.5" stopColor={L.glow} stopOpacity={0.12} />
          <Stop offset="1" stopColor={L.glow} stopOpacity={0} />
        </SvgRadial>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill={`url(#cp_${kind})`} />
      <Path d={L.rays} fill={L.glow} opacity={0.08} />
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

/** A still poster of a celebration (one SVG): its colours, rays, glow and its pieces spread over it. */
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
 * One looping value u (0–1) for a piece that starts its own cycle at offset o, sampled from fn(u):
 * the shared clock t runs 0→1 again and again, the piece is at u = (t + o) mod 1.
 */
function track(t: Animated.Value, o: number, fn: (u: number) => number, n = 12) {
  const pts: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    let tt = u - o;
    if (tt < 0) tt += 1;
    if (k === n && o > 0) tt = Math.max(0, 1 - o - 1e-4);
    pts.push([tt, fn(u)]);
  }
  pts.push([0, fn(o)], [1, fn(o)]);
  pts.sort((a, b) => a[0] - b[0]);
  return t.interpolate({ inputRange: pts.map((p) => p[0]), outputRange: pts.map((p) => p[1]), extrapolate: 'clamp' });
}

/* ── Moving previews: each celebration has its own animation ── */

type Fn = (u: number) => number;
/** One moving piece: its drawing, size, phase offset (0 = on the shared clock) and where it is at u. */
type Spec = { el: React.ReactNode; size: number; o: number; x: Fn; y: Fn; op: Fn; rot?: Fn; sc?: Fn; sx?: Fn; n?: number };
/** A blast (flash, fireball, shockwave, sparks, smoke) at a point, from `at` for `dur` of the loop. */
type Blast = { at: number; dur: number; x: number; y: number; r: number; color: string };
type Plan = { dur: number; specs: Spec[]; blasts: Blast[]; flashes: number[]; shake?: boolean };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
/** 0 → 1 → 1 → 0 with quick fades at both ends. */
const fadeEnds = (u: number, a = 0.05, b = 0.08) => (u < a ? u / a : u > 1 - b ? (1 - u) / b : 1);
/** Local time inside a window [s, s + len] (outside: −1). */
const win = (u: number, s: number, len: number) => (u < s || u > s + len ? -1 : (u - s) / len);

function plan(kind: CelebrationKey, w: number, h: number): Plan {
  const m = Math.min(w, h);
  const specs: Spec[] = [];
  const blasts: Blast[] = [];
  const flashes: number[] = [];
  const R = rnd01;

  /** Things falling from the top to the bottom (never up). */
  const rain = (n: number, make: (i: number, s: number) => React.ReactNode, sMin: number, sMax: number, extra: (i: number, base: Spec) => Partial<Spec> = () => ({})) => {
    for (let i = 0; i < n; i++) {
      const size = m * (sMin + R(i, 1) * (sMax - sMin));
      const o = (i + R(i, 2) * 0.8) / n;
      const x0 = R(i, 3) * (w + size) - size;
      const ph = R(i, 4) * Math.PI * 2;
      const top = -size * 1.4;
      const bottom = h + size * 0.4;
      const base: Spec = {
        el: make(i, size),
        size,
        o,
        x: (u) => x0 + Math.sin(u * Math.PI * 3 + ph) * m * 0.03,
        y: (u) => top + (bottom - top) * u,
        op: (u) => fadeEnds(u) * (0.6 + R(i, 1) * 0.4),
        rot: (u) => (R(i, 5) - 0.5) * 300 * u,
        n: 40,
      };
      specs.push({ ...base, ...extra(i, base) });
    }
  };
  /** Firework / rocket bursts: groups of sparks flying out of points at set times (optional rocket up first). */
  const bursts = (points: [number, number, number][], per: number, colors: readonly string[], rocket: boolean) => {
    points.forEach(([gx, gy, s], g) => {
      const len = 0.42;
      if (rocket) {
        const size = m * 0.16;
        const x0 = gx - size / 2;
        specs.push({
          el: shape.rocket('', size),
          size,
          o: 0,
          n: 40,
          x: () => x0,
          y: (u) => {
            const lt = win(u, s - 0.2, 0.2);
            return lt < 0 ? h + size : h + size - (h + size - gy + size / 2) * easeOut(lt);
          },
          op: (u) => (win(u, s - 0.2, 0.2) < 0 ? 0 : 1),
        });
      }
      blasts.push({ at: s, dur: len, x: gx, y: gy, r: m * 0.55, color: colors[g % colors.length] });
      for (let j = 0; j < per; j++) {
        const i = g * 100 + j;
        const size = m * (0.05 + R(i, 1) * 0.05);
        const a = (j / per) * Math.PI * 2 + (R(i, 2) - 0.5) * 0.4;
        const reach = m * (0.3 + R(i, 3) * 0.28);
        const pos = (u: number) => easeOut(clamp01(win(u, s, len)));
        specs.push({
          el: (j % 2 ? shape.dot : shape.sparkle)(colors[(g + j) % colors.length], size),
          size,
          o: 0,
          n: 72,
          x: (u) => gx - size / 2 + Math.cos(a) * reach * pos(u),
          y: (u) => gy - size / 2 + Math.sin(a) * reach * pos(u) + h * 0.12 * Math.pow(clamp01(win(u, s, len)), 2),
          op: (u) => {
            const lt = win(u, s, len);
            return lt < 0 ? 0 : lt > 0.65 ? (1 - lt) / 0.35 : 1;
          },
        });
      }
    });
  };

  switch (kind) {
    case 'fireworks':
      bursts([[w * 0.26, h * 0.26, 0.02], [w * 0.74, h * 0.22, 0.2], [w * 0.5, h * 0.5, 0.38], [w * 0.24, h * 0.7, 0.54], [w * 0.76, h * 0.66, 0.68]], 18, FIRE, false);
      return { dur: 4400, specs, blasts, flashes };
    case 'rocketLaunch':
      bursts([[w * 0.25, h * 0.3, 0.22], [w * 0.75, h * 0.24, 0.42], [w * 0.5, h * 0.5, 0.62], [w * 0.3, h * 0.62, 0.78]], 16, FIRE, true);
      return { dur: 4800, specs, blasts, flashes };
    case 'coinRain':
      // Coins spinning (they turn edge-on and back) as they fall.
      rain(22, (_, s) => shape.coin('', s), 0.1, 0.17, (i) => ({ sx: (u) => Math.cos(u * Math.PI * 6 + R(i, 6) * 6), rot: () => 0, n: 36 }));
      rain(10, (i, s) => shape.sparkle(GOLD[i % GOLD.length], s), 0.04, 0.07);
      return { dur: 4200, specs, blasts, flashes };
    case 'rosePetals':
      // Petals flutter down slowly, swinging wide and turning.
      rain(26, (i, s) => shape.petal(PINKS[i % PINKS.length], s), 0.08, 0.14, (i, b) => ({ x: (u) => b.x(0) + Math.sin(u * Math.PI * 2 + R(i, 4) * 6) * m * 0.13, rot: (u) => Math.sin(u * Math.PI * 2.5 + R(i, 4) * 6) * 70, n: 30 }));
      return { dur: 6500, specs, blasts, flashes };
    case 'goldenRain':
      // A fine shower of twinkling gold.
      rain(42, (i, s) => (i % 3 ? shape.sparkle : shape.dot)(GOLD[i % GOLD.length], s), 0.04, 0.09, (i) => ({ op: (u) => fadeEnds(u) * (0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * 8 + R(i, 6) * 6))), n: 36 }));
      return { dur: 3800, specs, blasts, flashes };
    case 'starShower':
      // Shooting stars streak down from the top-left, twinkles stay in the sky.
      for (let i = 0; i < 9; i++) {
        const size = m * (0.16 + R(i, 1) * 0.1);
        const x0 = (R(i, 2) * 1.2 - 0.4) * w;
        specs.push({ el: shape.shootingStar(['#FDE68A', '#A5F3FC', '#FFFFFF'][i % 3], size), size, o: (i + R(i, 3) * 0.7) / 9, x: (u) => x0 + u * h * 0.85, y: (u) => -size + u * (h + size), op: (u) => fadeEnds(u, 0.06, 0.25) });
      }
      for (let i = 0; i < 14; i++) {
        const size = m * (0.04 + R(i, 7) * 0.04);
        const x = R(i, 8) * (w - size);
        const y = R(i, 9) * (h - size);
        specs.push({ el: shape.sparkle('#FFFFFF', size), size, o: R(i, 10), x: () => x, y: () => y, op: (u) => 0.2 + 0.8 * Math.abs(Math.sin(u * Math.PI * 3)), n: 24 });
      }
      return { dur: 2800, specs, blasts, flashes };
    case 'crownDrop':
      // Crowns drop and bounce on the floor with a sparkle puff; gold sparkles fall around them.
      for (let i = 0; i < 7; i++) {
        const size = m * (0.15 + R(i, 1) * 0.07);
        const x0 = 0.04 * w + R(i, 2) * (w * 0.92 - size);
        const floor = h - size - 4;
        specs.push({
          el: shape.crown('', size),
          size,
          o: (i + R(i, 3) * 0.6) / 7,
          n: 48,
          x: () => x0,
          y: (u) => {
            if (u < 0.4) return -size + (floor + size) * Math.pow(u / 0.4, 2);
            const v = Math.min(1, (u - 0.4) / 0.35);
            return floor - Math.abs(Math.sin(v * Math.PI * 2)) * h * 0.14 * (1 - v);
          },
          op: (u) => fadeEnds(u, 0.03, 0.12),
          rot: (u) => (u < 0.4 ? (R(i, 4) - 0.5) * 40 : 0),
        });
      }
      rain(16, (i, s) => shape.sparkle(GOLD[i % GOLD.length], s), 0.04, 0.08);
      return { dur: 4400, specs, blasts, flashes };
    case 'confettiCannon': {
      // Two cannons in the bottom corners shoot confetti up in arcs; it tumbles down again.
      blasts.push({ at: 0, dur: 0.35, x: 8, y: h - 8, r: m * 0.5, color: '#22D3EE' }, { at: 0, dur: 0.35, x: w - 8, y: h - 8, r: m * 0.5, color: '#F472B6' });
      for (let i = 0; i < 64; i++) {
        const left = i % 2 === 0;
        const size = m * (0.06 + R(i, 1) * 0.06);
        const d = R(i, 2) * 0.12;
        // Across the card: each piece lands somewhere between the near edge and past the far one.
        const reachX = (0.15 + R(i, 3) * 0.95) * w * (left ? 1 : -1);
        // Up to near the top before falling out of the bottom.
        const apex = (0.6 + R(i, 4) * 0.38) * h;
        const p = 0.32 + R(i, 6) * 0.1;
        const x0 = left ? 0 : w - size;
        const lt = (u: number) => clamp01((u - d) / 0.86);
        const up = (l: number) => (l < p ? 1 - Math.pow(1 - l / p, 2) : 1 - Math.pow((l - p) / (1 - p), 2) * 1.2);
        specs.push({
          el: (i % 3 ? shape.confetti : shape.streamer)(FIRE[i % FIRE.length], size),
          size,
          o: 0,
          n: 72,
          x: (u) => x0 + reachX * easeOut(lt(u)) + Math.sin(lt(u) * Math.PI * 4 + i) * m * 0.03 * lt(u),
          y: (u) => h - size - apex * up(lt(u)),
          op: (u) => (u < d ? 0 : lt(u) > 0.9 ? (1 - lt(u)) / 0.1 : 1),
          rot: (u) => (R(i, 5) - 0.5) * 1080 * lt(u),
          sx: (u) => 0.35 + 0.65 * Math.abs(Math.cos(lt(u) * Math.PI * 6 + i)),
        });
      }
      return { dur: 4200, specs, blasts, flashes };
    }
    case 'lightning': {
      // Bolts strike here and there with a white flash; sparks spit where they hit.
      const times = [0.04, 0.3, 0.52, 0.74];
      times.forEach((s, i) => {
        const size = m * (0.36 + R(i, 1) * 0.12);
        const x = R(i, 2) * (w - size);
        const y = R(i, 3) * (h * 0.45);
        flashes.push(s);
        specs.push({ el: shape.bolt('', size), size, o: 0, n: 60, x: () => x, y: () => y, op: (u) => { const lt = win(u, s, 0.14); return lt < 0 ? 0 : lt < 0.25 ? 1 : lt < 0.45 ? 0.3 : lt < 0.65 ? 1 : 1 - (lt - 0.65) / 0.35; }, sc: (u) => (win(u, s, 0.14) < 0 ? 1 : 1.08) });
        for (let j = 0; j < 6; j++) {
          const k = i * 10 + j;
          const sz = m * (0.05 + R(k, 4) * 0.04);
          const a = R(k, 5) * Math.PI * 2;
          const cx = x + size / 2;
          const cy = y + size;
          specs.push({ el: shape.sparkle(ICE[j % ICE.length], sz), size: sz, o: 0, n: 60, x: (u) => cx - sz / 2 + Math.cos(a) * m * 0.12 * clamp01(win(u, s + 0.03, 0.2)), y: (u) => cy - sz / 2 + Math.sin(a) * m * 0.08 * clamp01(win(u, s + 0.03, 0.2)), op: (u) => { const lt = win(u, s + 0.03, 0.2); return lt < 0 ? 0 : 1 - lt; } });
        }
      });
      return { dur: 3400, specs, blasts, flashes };
    }
    case 'peacockDance': {
      // Feathers fan open from the bottom like a dancing peacock, sway, close; sparkles fall.
      const n = 13;
      const size = Math.min(w, h) * 0.5;
      const L = h * 0.52;
      const px = w / 2;
      const py = h + size * 0.05;
      for (let i = 0; i < n; i++) {
        const a = ((-78 + (156 * i) / (n - 1)) * Math.PI) / 180;
        const open = (u: number) => (u < 0.3 ? easeOut(u / 0.3) : u < 0.82 ? 1 + Math.sin((u - 0.3) * Math.PI * 5) * 0.05 : Math.max(0, 1 - (u - 0.82) / 0.18));
        const ang = (u: number) => a * open(u);
        specs.push({ el: shape.feather('', size), size, o: 0, n: 40, x: (u) => px + Math.sin(ang(u)) * L - size / 2, y: (u) => py - Math.cos(ang(u)) * L - size / 2, rot: (u) => (ang(u) * 180) / Math.PI, op: (u) => fadeEnds(u, 0.04, 0.06) });
      }
      rain(14, (i, s) => shape.sparkle(['#A5F3FC', '#FDE68A', '#86EFAC'][i % 3], s), 0.04, 0.08);
      return { dur: 4800, specs, blasts, flashes };
    }
    case 'balloonParty':
      // Balloons are let go and float away (the one thing that goes up).
      for (let i = 0; i < 16; i++) {
        const size = m * (0.14 + R(i, 1) * 0.1);
        const x0 = R(i, 2) * (w - size);
        const ph = R(i, 3) * 6;
        specs.push({ el: shape.balloon(BALLOONS[i % BALLOONS.length], size), size, o: (i + R(i, 4) * 0.8) / 16, n: 24, x: (u) => x0 + Math.sin(u * Math.PI * 2 + ph) * m * 0.05, y: (u) => h + size * 0.3 - (h + size * 1.6) * u, rot: (u) => Math.sin(u * Math.PI * 2 + ph) * 10, op: (u) => fadeEnds(u) });
      }
      return { dur: 5600, specs, blasts, flashes };
    case 'loveHearts':
      // Hearts pop up all over the card with a heartbeat, then melt away.
      for (let i = 0; i < 22; i++) {
        const size = m * (0.08 + R(i, 1) * 0.12);
        const x = R(i, 2) * (w - size);
        const y = R(i, 3) * (h - size);
        specs.push({
          el: shape.heart(PINKS[i % PINKS.length], size),
          size,
          o: (i + R(i, 4) * 0.8) / 22,
          n: 30,
          x: () => x,
          y: (u) => y - u * h * 0.05,
          sc: (u) => (u < 0.08 ? (u / 0.08) * 1.3 : u < 0.14 ? 1.3 - ((u - 0.08) / 0.06) * 0.3 : u < 0.2 ? 1 + Math.sin(((u - 0.14) / 0.06) * Math.PI) * 0.15 : u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3)),
          op: (u) => (u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3)),
        });
      }
      return { dur: 3600, specs, blasts, flashes };
    case 'holiColours': {
      // Colour powder thrown from four points: big clouds bloom and drift, specks spray out.
      const pts: [number, number, number][] = [[0.3, 0.35, 0], [0.7, 0.3, 0.22], [0.4, 0.68, 0.44], [0.72, 0.65, 0.62]];
      pts.forEach(([fx, fy, s], g) => {
        const col = HOLI[g % HOLI.length];
        const gx = fx * w;
        const gy = fy * h;
        for (let c = 0; c < 2; c++) {
          const size = m * 0.4;
          specs.push({ el: shape.cloud(col, size), size, o: 0, n: 40, x: () => gx - size / 2 + (c ? m * 0.06 : -m * 0.04), y: () => gy - size / 2, sc: (u) => { const lt = win(u, s + c * 0.04, 0.5); return lt < 0 ? 0.2 : 0.3 + 2.2 * easeOut(lt); }, op: (u) => { const lt = win(u, s + c * 0.04, 0.5); return lt < 0 ? 0 : lt < 0.1 ? lt / 0.1 : 1 - (lt - 0.1) / 0.9; } });
        }
        for (let j = 0; j < 9; j++) {
          const i = g * 20 + j;
          const size = m * (0.04 + R(i, 1) * 0.04);
          const a = R(i, 2) * Math.PI * 2;
          const reach = m * (0.2 + R(i, 3) * 0.25);
          specs.push({ el: shape.dot(HOLI[(g + j) % HOLI.length], size), size, o: 0, n: 40, x: (u) => gx - size / 2 + Math.cos(a) * reach * easeOut(clamp01(win(u, s, 0.4))), y: (u) => gy - size / 2 + Math.sin(a) * reach * easeOut(clamp01(win(u, s, 0.4))), op: (u) => { const lt = win(u, s, 0.4); return lt < 0 ? 0 : 1 - lt; } });
        }
      });
      return { dur: 4600, specs, blasts, flashes };
    }
    case 'butterflies':
      // Butterflies flutter across the card on wavy paths, wings flapping.
      for (let i = 0; i < 12; i++) {
        const size = m * (0.12 + R(i, 1) * 0.08);
        const dir = i % 2 ? 1 : -1;
        const y0 = (0.08 + R(i, 2) * 0.78) * h;
        const ph = R(i, 3) * 6;
        specs.push({
          el: shape.butterfly(WINGS[i % WINGS.length], size),
          size,
          o: (i + R(i, 4) * 0.8) / 12,
          n: 72,
          x: (u) => (dir > 0 ? -size + (w + size * 2) * u : w + size - (w + size * 2) * u),
          y: (u) => y0 + Math.sin(u * Math.PI * 3 + ph) * h * 0.09,
          sx: (u) => 0.3 + 0.7 * Math.abs(Math.cos(u * Math.PI * 22 + ph)),
          rot: (u) => dir * 12 + Math.sin(u * Math.PI * 3 + ph) * 12,
          op: (u) => fadeEnds(u),
        });
      }
      return { dur: 7000, specs, blasts, flashes };
    case 'diyaLights': {
      // A row of diyas lights up one by one along the bottom, flames flickering; gold sparkles fall.
      const k = 7;
      for (let i = 0; i < k; i++) {
        const size = Math.min(m * 0.2, (w / k) * 0.95);
        const x = ((i + 0.5) / k) * w - size / 2;
        const s = 0.04 + i * 0.07;
        specs.push({
          el: shape.diya('', size),
          size,
          o: 0,
          n: 60,
          x: () => x,
          y: () => h - size - 4,
          sc: (u) => (u < s ? 0 : u < s + 0.05 ? ((u - s) / 0.05) * 1.2 : u < s + 0.1 ? 1.2 - ((u - s - 0.05) / 0.05) * 0.2 : 1 + Math.sin(u * Math.PI * 24 + i) * 0.04),
          op: (u) => (u < s ? 0 : u > 0.9 ? (1 - u) / 0.1 : 1),
        });
      }
      // Hanging diyas swing from the top on their strings, lit one by one too.
      const hk = 5;
      for (let i = 0; i < hk; i++) {
        const dsz = Math.min(m * 0.15, (w / hk) * 0.8);
        const len = h * (0.22 + (i % 2) * 0.12);
        const box = len * 2;
        const cx = ((i + 0.5) / hk) * w;
        const s0 = 0.08 + i * 0.08;
        const ph = R(i, 12) * 6;
        specs.push({
          el: (
            <View style={{ width: box, height: box, alignItems: 'center' }}>
              <View style={{ position: 'absolute', top: len, width: 1.5, height: len - dsz * 0.55, backgroundColor: '#FCD34D', opacity: 0.8 }} />
              <View style={{ position: 'absolute', top: box - dsz }}>{shape.diya('', dsz)}</View>
            </View>
          ),
          size: box,
          o: 0,
          n: 72,
          x: () => cx - len,
          y: () => -len,
          rot: (u) => Math.sin(u * Math.PI * 4 + ph) * 9,
          op: (u) => (u < s0 ? 0 : u < s0 + 0.05 ? (u - s0) / 0.05 : u > 0.92 ? (1 - u) / 0.08 : 1),
        });
      }
      rain(34, (i, s) => (i % 3 ? shape.sparkle : shape.dot)(GOLD[i % GOLD.length], s), 0.04, 0.09);
      return { dur: 4400, specs, blasts, flashes };
    }
    case 'treasureChest':
    default: {
      // The chest blows open: one big blast, gems and coins fly out over the whole card.
      blasts.push({ at: 0, dur: 1, x: w / 2, y: h / 2, r: Math.max(w, h), color: SCENES[kind].glow });
      const n = 40;
      for (let i = 0; i < n; i++) {
        const size = m * (0.07 + R(i, 1) * 0.1);
        const a = (i / n) * Math.PI * 2 + (R(i, 2) - 0.5) * 0.5;
        const reach = 0.35 + R(i, 3) * 0.75;
        const life = (u: number) => Math.min(1, u / 0.78);
        const out4 = (u: number) => 1 - Math.pow(1 - u, 4);
        specs.push({
          el: pieceOf(SCENES[kind], i, size),
          size,
          o: 0,
          n: 20,
          x: (u) => w / 2 - size / 2 + Math.cos(a) * (w / 2) * reach * 1.05 * out4(life(u)),
          y: (u) => h / 2 - size / 2 + Math.sin(a) * (h / 2) * reach * 1.05 * out4(life(u)) + h * 0.16 * Math.pow(life(u), 2),
          op: (u) => (u < 0.03 ? u / 0.03 : u < 0.5 ? 1 : u < 0.78 ? 1 - (u - 0.5) / 0.28 : 0),
          sc: (u) => (u < 0.12 ? 0.2 + (u / 0.12) * 0.95 : u < 0.78 ? 1.15 - ((u - 0.12) / 0.66) * 0.3 : 0.2),
          rot: (u) => (R(i, 4) - 0.5) * 720 * life(u),
        });
      }
      return { dur: 2800, specs, blasts, flashes, shake: true };
    }
  }
}

/**
 * The celebration brought to life for the Store preview — each one its own animation: fireworks
 * bursting in the sky, rockets launching and exploding, coins spinning down, petals fluttering, a
 * golden shower, shooting stars, crowns dropping and bouncing, confetti cannons, lightning strikes,
 * a peacock fanning its feathers, balloons let go, hearts popping, Holi powder clouds, butterflies
 * flying across, diyas lighting up one by one, a treasure blast. Showers only fall top to bottom.
 * Everything runs on one shared clock with the native driver (nothing on the JS thread).
 */
export function MovingPoster({ kind, width, height }: { kind: CelebrationKey; width: number; height: number }) {
  const t = useRef(new Animated.Value(0)).current;
  const p = useMemo(() => plan(kind, width, height), [kind, width, height]);
  useEffect(() => {
    t.setValue(0);
    const a = Animated.loop(Animated.timing(t, { toValue: 1, duration: p.dur, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [t, p]);
  // Its own sound, once each time the preview opens / Play again is tapped.
  useEffect(() => {
    playCelebrationSound(kind);
    return () => stopCelebrationSound();
  }, [kind]);
  const anim = useMemo(
    () =>
      p.specs.map((s) => ({
        x: track(t, s.o, s.x, s.n),
        y: track(t, s.o, s.y, s.n),
        op: track(t, s.o, s.op, s.n),
        rot: s.rot ? track(t, s.o, s.rot, s.n).interpolate({ inputRange: [-3000, 3000], outputRange: ['-3000deg', '3000deg'] }) : '0deg',
        sc: s.sc ? track(t, s.o, s.sc, s.n) : 1,
        sx: s.sx ? track(t, s.o, s.sx, s.n) : 1,
      })),
    [p, t],
  );
  const shake = p.shake
    ? [
        { translateX: t.interpolate({ inputRange: [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 1], outputRange: [0, -7, 6, -5, 4, -2, 0, 0] }) },
        { translateY: t.interpolate({ inputRange: [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 1], outputRange: [0, 5, -6, 4, -3, 2, 0, 0] }) },
      ]
    : [];
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <PosterBack kind={kind} width={width} height={height} />
      </Svg>
      {p.blasts.map((b, i) => (
        <Explosion key={`b${i}`} t={t.interpolate({ inputRange: [0, b.at, Math.min(1, b.at + b.dur), 1], outputRange: [0, 0, 1, 1] })} color={b.color} cx={b.x} cy={b.y} R={b.r} />
      ))}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: shake }]}>
        {p.specs.map((s, i) => {
          const a = anim[i];
          return (
            <Animated.View
              key={i}
              style={{ position: 'absolute', left: 0, top: 0, width: s.size, height: s.size, opacity: a.op, transform: [{ translateX: a.x }, { translateY: a.y }, { rotate: a.rot }, { scale: a.sc }, { scaleX: a.sx }] }}
            >
              {s.el}
            </Animated.View>
          );
        })}
      </Animated.View>
      {p.flashes.map((f, i) => (
        <Animated.View
          key={`f${i}`}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', opacity: t.interpolate({ inputRange: [0, f, f + 0.01, f + 0.04, f + 0.05, f + 0.09, 1], outputRange: [0, 0, 0.55, 0.05, 0.35, 0, 0], extrapolate: 'clamp' }) }]}
        />
      ))}
    </View>
  );
}


/**
 * A bomb-style blast: white-hot flash, a fireball in the scene's colour, shockwave rings racing out,
 * sparks streaking away and smoke puffs drifting and fading. t runs 0 → 1 over the blast.
 */
function Explosion({ t, color, cx, cy, R }: { t: Animated.AnimatedInterpolation<number>; color: string; cx: number; cy: number; R: number }) {
  const disc = (size: number, extra: object) => ({ position: 'absolute' as const, left: cx - size / 2, top: cy - size / 2, width: size, height: size, borderRadius: size / 2, ...extra });
  const sparks = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ a: (i / 18) * 360 + rnd01(i, 7) * 14, len: 0.25 + rnd01(i, 8) * 0.3 })), []);
  const smoke = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2 + rnd01(i, 9), d: 0.18 + rnd01(i, 10) * 0.16, s: 0.22 + rnd01(i, 11) * 0.14 })), []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {smoke.map((p, i) => {
        const size = R * p.s;
        return (
          <Animated.View
            key={`s${i}`}
            style={[
              disc(size, { backgroundColor: 'rgba(30,20,40,0.55)' }),
              {
                opacity: t.interpolate({ inputRange: [0, 0.05, 0.25, 0.7, 1], outputRange: [0, 0.75, 0.5, 0, 0] }),
                transform: [
                  { translateX: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, Math.cos(p.a) * R * p.d, Math.cos(p.a) * R * p.d] }) },
                  { translateY: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, Math.sin(p.a) * R * p.d - R * 0.06, Math.sin(p.a) * R * p.d - R * 0.06] }) },
                  { scale: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.2, 1.3, 1.3] }) },
                ],
              },
            ]}
          />
        );
      })}
      <Animated.View style={[disc(R * 0.5, { backgroundColor: color }), { opacity: t.interpolate({ inputRange: [0, 0.03, 0.2, 1], outputRange: [0, 0.85, 0, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.15, 1.25, 1.25] }) }] }]} />
      <Animated.View style={[disc(R * 0.5, { borderWidth: 5, borderColor: '#FFFFFF' }), { opacity: t.interpolate({ inputRange: [0, 0.02, 0.3, 1], outputRange: [0, 0.9, 0, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.1, 2.6, 2.6] }) }] }]} />
      <Animated.View style={[disc(R * 0.5, { borderWidth: 3, borderColor: color }), { opacity: t.interpolate({ inputRange: [0, 0.06, 0.4, 1], outputRange: [0, 0.8, 0, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 0.06, 0.4, 1], outputRange: [0.1, 0.3, 2.2, 2.2] }) }] }]} />
      {sparks.map((p, i) => (
        <Animated.View
          key={`k${i}`}
          style={{
            position: 'absolute',
            left: cx - R * 0.06,
            top: cy - 1.5,
            width: R * 0.12,
            height: 3,
            borderRadius: 2,
            backgroundColor: i % 3 ? '#FFF7CC' : color,
            opacity: t.interpolate({ inputRange: [0, 0.02, 0.22, 0.32, 1], outputRange: [0, 1, 1, 0, 0] }),
            transform: [
              { rotate: `${p.a}deg` },
              { translateX: t.interpolate({ inputRange: [0, 0.32, 1], outputRange: [0, R * p.len, R * p.len], easing: Easing.out(Easing.quad) }) },
              { scaleX: t.interpolate({ inputRange: [0, 0.08, 0.32, 1], outputRange: [0.3, 1.4, 0.4, 0.4] }) },
            ],
          }}
        />
      ))}
      <Animated.View style={[disc(R * 0.32, { backgroundColor: '#FFFFFF' }), { opacity: t.interpolate({ inputRange: [0, 0.015, 0.1, 1], outputRange: [0, 1, 0, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0.3, 1.4, 1.4] }) }] }]} />
    </View>
  );
}
