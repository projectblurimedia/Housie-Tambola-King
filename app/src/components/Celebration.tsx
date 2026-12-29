import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import TIMELINE from '@/data/celebrationTimeline.json';
import { SCENE_BY_CODE } from './celebrations/sim';
import { ScenePlayer, ScenePoster, sceneMs, scenePoster, warmScene } from './celebrations/ScenePlayer';
import { THEME_PACKS, packFrameCode } from '@/theme/themePacks';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { playCelebrationSound, stopCelebrationSound } from '@/services/sounds';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient as SvgLinear, Path, RadialGradient as SvgRadial, Rect, Stop } from 'react-native-svg';

/**
 * Premium winner celebrations. The owner's final list (docs/premium/picks-round2.md) is played by the
 * scene player (components/celebrations); Rose Petals (W03) is the one kept from the first set and
 * still runs on the engine below. Older drawn particles
 * (no emojis) played over the winner card when I win. One shared clock (native driver); every
 * particle follows its own key frames over part of it.
 */
const OLD_KINDS = {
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
type OldKind = keyof typeof OLD_KINDS;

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

const FIRE = ['#F43F5E', '#FACC15', '#22D3EE', '#A855F7', '#22C55E', '#F97316', '#FFFFFF'];
const GOLD = ['#FDE68A', '#F5B700', '#FFF3B0', '#FBBF24'];

/* ── extra drawings for the moving scenes ── */
const fx = {
  /** A glowing spark streak pointing right (rotated to its flight direction). */
  streak: (c: string, s: number) =>
    S(s, <><Defs><SvgLinear id="sk" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c} stopOpacity={0} /><Stop offset="0.7" stopColor={c} stopOpacity={0.95} /><Stop offset="1" stopColor="#FFFFFF" /></SvgLinear></Defs><Rect x={0} y={22} width={50} height={6} rx={3} fill="url(#sk)" /></>),
  /** Soft round light. */
  glow: (c: string, s: number) =>
    S(s, <><Defs><SvgRadial id="gl" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={c} stopOpacity={0.95} /><Stop offset="0.3" stopColor={c} stopOpacity={0.5} /><Stop offset="1" stopColor={c} stopOpacity={0} /></SvgRadial></Defs><Circle cx={25} cy={25} r={25} fill="url(#gl)" /></>),
  ring: (c: string, s: number) => S(s, <Circle cx={25} cy={25} r={22} stroke={c} strokeWidth={2.2} fill="none" />),
  puff: (c: string, s: number) => S(s, <><Circle cx={25} cy={28} r={15} fill={c} opacity={0.55} /><Circle cx={16} cy={23} r={11} fill={c} opacity={0.5} /><Circle cx={34} cy={22} r={12} fill={c} opacity={0.5} /></>),
  rays: (c: string, s: number) => {
    let d = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const b = a + 0.12;
      d += `M25 25L${(25 + 25 * Math.cos(a)).toFixed(1)} ${(25 + 25 * Math.sin(a)).toFixed(1)}L${(25 + 25 * Math.cos(b)).toFixed(1)} ${(25 + 25 * Math.sin(b)).toFixed(1)}Z`;
    }
    return S(s, <><Defs><SvgRadial id="ry" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={c} stopOpacity={0.9} /><Stop offset="1" stopColor={c} stopOpacity={0} /></SvgRadial></Defs><Path d={d} fill="url(#ry)" /></>);
  },
  cannon: (s: number) =>
    S(s, <><Rect x={17} y={5} width={16} height={32} rx={5} fill="#334155" stroke="#94A3B8" strokeWidth={1.2} /><Rect x={15} y={3} width={20} height={7} rx={3} fill="#F5B700" stroke="#7A4A00" strokeWidth={1} /><Rect x={20} y={12} width={3} height={22} rx={1.5} fill="#FFFFFF" opacity={0.25} /><Circle cx={25} cy={40} r={8} fill="#7C2D12" stroke="#F5B700" strokeWidth={2} /><Circle cx={25} cy={40} r={2.5} fill="#F5B700" /></>),
  peacock: (s: number) =>
    S(s, <><Ellipse cx={25} cy={45} rx={12} ry={6} fill="#0E7490" /><Path d="M21 46C19 36 18 28 22 19 24 14 28 14 29 19 30 27 28 37 30 46Z" fill="#1D4ED8" /><Path d="M23 40C22 33 22 27 24 21" stroke="#60A5FA" strokeWidth={1.4} fill="none" opacity={0.7} /><Circle cx={26} cy={14} r={5} fill="#1E40AF" /><Circle cx={27.6} cy={13} r={1.3} fill="#FFFFFF" /><Path d="M30.5 13.5l5 1.5-5 1.5z" fill="#F59E0B" /><Path d="M24 9l-2-6M26 9V2.5M28 9l2-6" stroke="#1E40AF" strokeWidth={0.9} /><Circle cx={22} cy={3} r={1.4} fill="#22D3EE" /><Circle cx={26} cy={2.5} r={1.4} fill="#22D3EE" /><Circle cx={30} cy={3} r={1.4} fill="#22D3EE" /></>),
  /** A tall lightning bolt (stretched from the sky to the ground). */
  boltTall: (w: number, h: number) => (
    <Svg width={w} height={h} viewBox="0 0 40 100" preserveAspectRatio="none">
      <Path d="M25 0L11 38 21 40 9 72 19 73 7 100 31 62 21 60 33 30 23 28 35 0Z" fill="none" stroke="#A5F3FC" strokeWidth={7} opacity={0.35} strokeLinejoin="round" />
      <Path d="M25 0L11 38 21 40 9 72 19 73 7 100 31 62 21 60 33 30 23 28 35 0Z" fill="#FEF9C3" stroke="#FFFFFF" strokeWidth={1.4} strokeLinejoin="round" />
    </Svg>
  ),
};

/**
 * Plays one celebration over the whole screen (on top of the winner card), once per playKey —
 * the very same animation and timed sound as the Store preview, without the background.
 */
function OldCelebration({ kind, playKey }: { kind: OldKind; playKey: string | number }) {
  const { width, height } = Dimensions.get('window');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <OldMovingPoster key={String(playKey)} kind={kind} width={width} height={height} bare once />
    </View>
  );
}

/** A small drawn icon for each celebration (picker tiles). */
function CelebrationIcon({ kind, size }: { kind: OldKind; size: number }) {
  const icon: Record<OldKind, React.ReactNode> = {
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
const SCENES: Record<OldKind, Scene> = {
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
export function posterLayout(kind: OldKind, width: number, height: number) {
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
export function PosterBack({ kind, width, height }: { kind: OldKind; width: number; height: number }) {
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
const OldPoster = memo(function OldPoster({ kind, width, height, svgRef }: { kind: OldKind; width: number; height: number; svgRef?: React.Ref<Svg> }) {
  const L = useMemo(() => posterLayout(kind, width, height), [kind, width, height]);
  return (
    <Svg ref={svgRef} width={width} height={height}>
      <PosterBack kind={kind} width={width} height={height} />
      {L.pieces.map(inline)}
    </Svg>
  );
});

/* ── Moving scenes: every celebration its own animation, its events on a shared timeline ── */

/** Event times (fractions of the loop) shared with the sound script (scripts/make-celebration-sounds.cjs). */
const TL = TIMELINE;
/** How long one play of a celebration lasts (its sound is exactly as long). */
const oldMs = (k: OldKind) => TL[k].dur;

/** A looping piece: at clock t it is at u = (t + o) mod 1, sampled from fn(u). */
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
/**
 * A piece that lives only inside [s, s + len] of the clock (sampled densely there): fn(0) before and fn(1)
 * after — or 0 outside when hide is set (opacity: the piece is not there before / after its moment).
 */
function windowTrack(t: Animated.Value, s: number, len: number, fn: (u: number) => number, n: number, hide = false) {
  const st = Math.max(0, s);
  const e = Math.min(0.995, st + len);
  const inR: number[] = [0];
  const outR: number[] = [hide ? 0 : fn(0)];
  if (st > 0) {
    inR.push(st);
    outR.push(hide ? 0 : fn(0));
  }
  for (let k = hide ? 0 : 1; k <= n; k++) {
    inR.push(st + ((e - st) * k) / n + (hide && k === 0 ? 1e-4 : 0));
    outR.push(fn(k / n));
  }
  inR.push(Math.min(1, e + 1e-4));
  outR.push(hide ? 0 : fn(1));
  if (inR[inR.length - 1] < 1) {
    inR.push(1);
    outR.push(hide ? 0 : fn(1));
  }
  return t.interpolate({ inputRange: inR, outputRange: outR, extrapolate: 'clamp' });
}

type Fn = (u: number) => number;
/** One moving piece. at = [start, length] of the clock (u = 0 → 1 inside it), else it loops with offset o. */
type Spec = { el: React.ReactNode; size: number; hsz?: number; at?: [number, number]; o?: number; x: Fn; y: Fn; op: Fn; rot?: Fn; sc?: Fn; sx?: Fn; n?: number };
type Blast = { at: number; dur: number; x: number; y: number; r: number; color: string };
type Plan = { specs: Spec[]; blasts: Blast[]; flashes: number[]; shakes: number[] };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
const easeIn = (u: number) => u * u;
/** 0 → 1 → 1 → 0 with quick fades at both ends. */
const fadeEnds = (u: number, a = 0.05, b = 0.08) => (u < a ? u / a : u > 1 - b ? Math.max(0, (1 - u) / b) : 1);
/** A pop: 0 → over-shoot → 1. */
const popIn = (u: number, end = 0.18) => (u >= end ? 1 : u < end * 0.6 ? (u / (end * 0.6)) * 1.25 : 1.25 - ((u - end * 0.6) / (end * 0.4)) * 0.25);
/** Local time of a bump [s, s + len] in global time g (outside: −1). */
const lt = (g: number, s: number, len: number) => (g < s || g > s + len ? -1 : (g - s) / len);

function plan(kind: OldKind, w: number, h: number): Plan {
  const m = Math.min(w, h);
  const specs: Spec[] = [];
  const blasts: Blast[] = [];
  const flashes: number[] = [];
  const shakes: number[] = [];
  const R = rnd01;
  const add = (s: Spec) => specs.push(s);

  /** A soft light flaring at a point (synced with a sound hit). */
  const flare = (cx: number, cy: number, at: number, len: number, c: string, d: number, peak = 0.85) =>
    add({ el: fx.glow(c, d), size: d, at: [at, len], n: 10, x: () => cx - d / 2, y: () => cy - d / 2, op: (u) => (u < 0.12 ? (u / 0.12) * peak : peak * (1 - (u - 0.12) / 0.88)), sc: (u) => 0.6 + 0.5 * easeOut(u) });
  /** A ring racing out of a point. */
  const ringOut = (cx: number, cy: number, at: number, len: number, c: string, r: number) =>
    add({ el: fx.ring(c, r * 2), size: r * 2, at: [at, len], n: 12, x: () => cx - r, y: () => cy - r, sc: (u) => 0.08 + 0.92 * easeOut(u), op: (u) => (u < 0.05 ? u / 0.05 : 1 - u) * 0.9 });
  /** Glowing streaks flying out of a point (fireworks, impacts). */
  const streaks = (cx: number, cy: number, at: number, len: number, n: number, cols: readonly string[], reach: number, seed: number, from = 0, to = Math.PI * 2, grav = 0.05) => {
    for (let j = 0; j < n; j++) {
      const a = from + ((j + 0.5) / n) * (to - from) + (R(seed + j, 1) - 0.5) * 0.25;
      const L = m * (0.09 + R(seed + j, 2) * 0.05);
      const rr = reach * (0.8 + R(seed + j, 3) * 0.35);
      add({
        el: fx.streak(cols[j % cols.length], L),
        size: L,
        at: [at, len],
        n: 22,
        x: (u) => cx - L / 2 + Math.cos(a) * rr * easeOut(u),
        y: (u) => cy - L / 2 + Math.sin(a) * rr * easeOut(u) + h * grav * u * u,
        rot: () => (a * 180) / Math.PI,
        sx: (u) => 1.25 - u,
        op: (u) => (u < 0.04 ? u / 0.04 : u < 0.6 ? 1 : (1 - u) / 0.4),
      });
    }
  };
  /** Pieces sprayed out of a point, then falling with gravity. */
  const spray = (cx: number, cy: number, at: number, len: number, n: number, make: (i: number, s: number) => React.ReactNode, sMin: number, sMax: number, reach: number, seed: number, grav = 0.25, spin = 540) => {
    for (let j = 0; j < n; j++) {
      const a = ((j + R(seed + j, 4)) / n) * Math.PI * 2;
      const size = m * (sMin + R(seed + j, 5) * (sMax - sMin));
      const rr = reach * (0.45 + R(seed + j, 6) * 0.65);
      add({
        el: make(j, size),
        size,
        at: [at, len],
        n: 22,
        x: (u) => cx - size / 2 + Math.cos(a) * rr * easeOut(u),
        y: (u) => cy - size / 2 + Math.sin(a) * rr * easeOut(u) + h * grav * u * u,
        rot: (u) => (R(seed + j, 7) - 0.5) * spin * u,
        sc: (u) => popIn(u, 0.12),
        op: (u) => (u < 0.65 ? 1 : (1 - u) / 0.35),
      });
    }
  };
  /** A twinkle that pops up at a point. */
  const twinkle = (cx: number, cy: number, at: number, len: number, c: string, d: number) => {
    add({ el: shape.sparkle(c, d), size: d, at: [at, len], n: 16, x: () => cx - d / 2, y: () => cy - d / 2, sc: (u) => (u < 0.3 ? easeOut(u / 0.3) * 1.3 : 1.3 * (1 - (u - 0.3) / 0.7)), rot: (u) => u * 160, op: (u) => (u < 0.85 ? 1 : (1 - u) / 0.15) });
  };
  /** Things falling top to bottom the whole time (never upwards). */
  const rain = (n: number, make: (i: number, s: number) => React.ReactNode, sMin: number, sMax: number, seed: number, extra: (i: number, base: Spec) => Partial<Spec> = () => ({})) => {
    for (let i = 0; i < n; i++) {
      const k = seed + i;
      const size = m * (sMin + R(k, 1) * (sMax - sMin));
      const o = (i + R(k, 2) * 0.8) / n;
      const x0 = R(k, 3) * (w + size) - size;
      const ph = R(k, 4) * Math.PI * 2;
      const top = -size * 1.4;
      const bottom = h + size * 0.4;
      const base: Spec = {
        el: make(i, size),
        size,
        o,
        n: 36,
        x: (u) => x0 + Math.sin(u * Math.PI * 3 + ph) * m * 0.03,
        y: (u) => top + (bottom - top) * u,
        op: (u) => fadeEnds(u) * (0.55 + R(k, 1) * 0.45),
        rot: (u) => (R(k, 5) - 0.5) * 300 * u,
      };
      specs.push({ ...base, ...extra(i, base) });
    }
  };

  switch (kind) {
    case 'fireworks': {
      // Shells whistle up from the ground and burst: streaks, a second-colour core, a ring, a flash of light,
      // then glitter drifting down (a willow). The last one is the big finale.
      TL.fireworks.bursts.forEach((b, i) => {
        const cx = b.x * w;
        const cy = b.y * h;
        const big = i === TL.fireworks.bursts.length - 1;
        const c1 = FIRE[b.c % FIRE.length];
        const c2 = FIRE[(b.c + 3) % FIRE.length];
        const reach = m * (big ? 0.46 : 0.3);
        const rise = 0.08;
        const ss = m * 0.06;
        for (let k = 0; k < 3; k++) {
          const lag = k * 0.12;
          const d = ss * (1 - k * 0.25);
          add({ el: fx.glow(k ? c1 : '#FFF3B0', d), size: d, at: [b.t - rise, rise], n: 14, x: () => cx - d / 2, y: (u) => h + d - (h + d - cy) * easeOut(clamp01(u - lag)) - d / 2, op: (u) => (u >= 0.98 ? 0 : (1 - k * 0.3) * Math.min(1, u * 8)) });
        }
        flare(cx, cy, b.t, 0.14, c1, reach * 2.6, big ? 0.9 : 0.7);
        streaks(cx, cy, b.t, big ? 0.3 : 0.24, big ? 22 : 14, [c1, c1, c2], reach, i * 100);
        const core = big ? 10 : 6;
        for (let j = 0; j < core; j++) {
          const a = (j / core) * Math.PI * 2 + 0.3;
          const d = m * 0.05;
          add({ el: shape.dot(c2, d), size: d, at: [b.t, 0.2], n: 16, x: (u) => cx - d / 2 + Math.cos(a) * reach * 0.5 * easeOut(u), y: (u) => cy - d / 2 + Math.sin(a) * reach * 0.5 * easeOut(u), op: (u) => 1 - u });
        }
        ringOut(cx, cy, b.t, 0.12, c1, reach * 1.05);
        for (let j = 0; j < core; j++) {
          const a = R(i * 100 + j, 8) * Math.PI * 2;
          const rr = reach * (0.6 + R(i * 100 + j, 9) * 0.4);
          const d = m * 0.04;
          add({ el: shape.sparkle(j % 2 ? '#FFF3B0' : c1, d), size: d, at: [b.t + 0.1, 0.24], n: 24, x: () => cx - d / 2 + Math.cos(a) * rr, y: (u) => cy - d / 2 + Math.sin(a) * rr + h * 0.14 * u, op: (u) => (1 - u) * (0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * 7 + j))) });
        }
        if (big) shakes.push(b.t);
      });
      break;
    }
    case 'rocketLaunch': {
      // Rockets lift off with a flame and a smoke trail, then explode into a perfect ring of stars with crackles.
      const climb = TL.rocketLaunch.climb;
      TL.rocketLaunch.rockets.forEach((r, i) => {
        const cx = r.x * w;
        const cy = r.y * h;
        const bt = r.t + climb;
        const rs = m * 0.15;
        const path = (u: number) => h + rs - (h + rs - cy) * (u * u * (3 - 2 * u));
        const c1 = FIRE[r.c % FIRE.length];
        const c2 = FIRE[(r.c + 2) % FIRE.length];
        for (let k = 0; k < 5; k++) {
          const at = r.t + (climb * k) / 5;
          const py = path(k / 5) + rs * 0.5;
          const d = m * 0.1;
          add({ el: fx.puff('#CBD5E1', d), size: d, at: [at, 0.3], n: 12, x: (u) => cx - d / 2 + (R(i * 10 + k, 1) - 0.5) * m * 0.08 * u, y: (u) => py - d / 2 + m * 0.03 * u, sc: (u) => 0.4 + 1.6 * easeOut(u), op: (u) => 0.55 * (1 - u) });
        }
        const fl = rs * 0.8;
        add({ el: fx.glow('#F97316', fl), size: fl, at: [r.t, climb], n: 30, x: (u) => cx - fl / 2 + Math.sin(u * Math.PI * 3) * m * 0.01, y: (u) => path(u) + rs * 0.3 - fl / 2, op: (u) => (u > 0.97 ? 0 : 0.6 + 0.4 * Math.abs(Math.sin(u * Math.PI * 16))), sc: (u) => 0.8 + 0.3 * Math.abs(Math.sin(u * Math.PI * 12)) });
        add({ el: shape.rocket('', rs), size: rs, at: [r.t, climb], n: 30, x: (u) => cx - rs / 2 + Math.sin(u * Math.PI * 3) * m * 0.01, y: (u) => path(u) - rs / 2, sc: (u) => 1 - 0.3 * u, op: (u) => (u > 0.97 ? 0 : 1) });
        flare(cx, cy, bt, 0.14, c1, m * 0.9);
        ringOut(cx, cy, bt, 0.14, c2, m * 0.36);
        for (let j = 0; j < 16; j++) {
          const a = (j / 16) * Math.PI * 2;
          const d = m * 0.06;
          add({ el: shape.sparkle(c1, d), size: d, at: [bt, 0.3], n: 22, x: (u) => cx - d / 2 + Math.cos(a) * m * 0.3 * easeOut(u), y: (u) => cy - d / 2 + Math.sin(a) * m * 0.3 * easeOut(u) + h * 0.06 * u * u, rot: (u) => u * 200, op: (u) => (u < 0.6 ? 1 : (1 - u) / 0.4) });
        }
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * Math.PI * 2 + 0.4;
          const d = m * 0.05;
          add({ el: shape.dot(c2, d), size: d, at: [bt, 0.22], n: 16, x: (u) => cx - d / 2 + Math.cos(a) * m * 0.15 * easeOut(u), y: (u) => cy - d / 2 + Math.sin(a) * m * 0.15 * easeOut(u), op: (u) => 1 - u });
        }
        for (let j = 0; j < 8; j++) {
          const a = R(i * 30 + j, 2) * Math.PI * 2;
          const rr = m * (0.08 + R(i * 30 + j, 3) * 0.24);
          twinkle(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, bt + 0.08 + R(i * 30 + j, 4) * 0.12, 0.07, '#FFFFFF', m * 0.05);
        }
      });
      break;
    }
    case 'coinRain': {
      // Coins spin down, clink on the floor with a little bounce and a sparkle — every clink is in the sound.
      const fall = TL.coinRain.fall;
      TL.coinRain.coins.forEach((c, i) => {
        const size = m * (0.11 + R(i, 1) * 0.06);
        const x = c.x * (w - size);
        const floor = h - size * (0.95 + R(i, 2) * 0.9);
        const len = fall + 0.18;
        const F = fall / len;
        add({
          el: shape.coin('', size),
          size,
          at: [c.t - fall, len],
          n: 40,
          x: () => x,
          y: (u) => (u < F ? -size + (floor + size) * easeIn(u / F) : floor - Math.abs(Math.sin(clamp01((u - F) / (1 - F) / 0.6) * Math.PI * 2)) * size * 0.45 * (1 - clamp01((u - F) / (1 - F)))),
          sx: (u) => (u < F ? Math.cos((u / F) * Math.PI * 5 + i) : 1),
          op: (u) => (u < 0.04 ? u / 0.04 : u > 0.8 ? (1 - u) / 0.2 : 1),
        });
        flare(x + size / 2, floor + size * 0.6, c.t, 0.08, '#FDE68A', size * 1.6, 0.7);
        for (let j = 0; j < 3; j++) {
          const a = -Math.PI / 2 + (j - 1) * 0.8;
          const d = m * 0.04;
          add({ el: shape.sparkle('#FFF3B0', d), size: d, at: [c.t, 0.1], n: 10, x: (u) => x + size / 2 - d / 2 + Math.cos(a) * m * 0.08 * easeOut(u), y: (u) => floor + size * 0.5 - d / 2 + Math.sin(a) * m * 0.08 * easeOut(u), op: (u) => 1 - u });
        }
      });
      rain(12, (i, s) => shape.sparkle(GOLD[i % GOLD.length], s), 0.03, 0.06, 900);
      break;
    }
    case 'rosePetals': {
      // Petals flutter down; two gusts of wind sweep them sideways in a swirl; chimes glint in the air.
      const T = TL.rosePetals;
      const gust = (g: number) =>
        T.gusts.reduce((s, q) => {
          const v = lt(g, q.t, T.gust);
          return v < 0 ? s : s + q.dir * Math.sin(v * Math.PI);
        }, 0);
      for (let i = 0; i < 30; i++) {
        const size = m * (0.08 + R(i, 1) * 0.07);
        const o = (i + R(i, 2) * 0.8) / 30;
        const x0 = R(i, 3) * (w + size) - size;
        const ph = R(i, 4) * 6;
        const gx = (u: number) => gust(frac(u - o));
        add({
          el: shape.petal(PINKS[i % PINKS.length], size),
          size,
          o,
          n: 48,
          x: (u) => x0 + Math.sin(u * Math.PI * 2 + ph) * m * 0.12 + gx(u) * m * 0.42,
          y: (u) => -size * 1.4 + (h + size * 1.8) * u,
          rot: (u) => Math.sin(u * Math.PI * 2.5 + ph) * 70 + gx(u) * 160,
          sx: (u) => 0.55 + 0.45 * Math.abs(Math.cos(u * Math.PI * 5 + ph)),
          op: (u) => fadeEnds(u) * (0.7 + R(i, 1) * 0.3),
        });
      }
      T.gusts.forEach((q) => flare(w / 2, h / 2, q.t, T.gust, '#FDA4AF', Math.max(w, h) * 1.2, 0.3));
      T.chimes.forEach((c, i) => {
        flare(c.x * w, c.y * h, c.t, 0.12, '#FFE4E6', m * 0.3, 0.8);
        twinkle(c.x * w, c.y * h, c.t, 0.14, i % 2 ? '#FFFFFF' : '#FBCFE8', m * 0.12);
      });
      break;
    }
    case 'diyaLights': {
      // The bottom row of diyas lights up one by one (a chime each), then the hanging diyas — each with
      // a warm flare, flickering flame glow and sparks; gold sparkles fall over everything.
      const T = TL.diyaLights;
      const k = T.row.length;
      T.row.forEach((s, i) => {
        const size = Math.min(m * 0.2, (w / k) * 0.95);
        const x = ((i + 0.5) / k) * w - size / 2;
        const y = h - size - 4;
        const len = 0.97 - s;
        const g = size * 1.5;
        add({ el: fx.glow('#FDBA74', g), size: g, at: [s, len], n: 50, x: () => x + size / 2 - g / 2, y: () => y + size * 0.2 - g / 2, op: (u) => (u > 0.95 ? (1 - u) / 0.05 : 0.55 + 0.3 * Math.sin(u * len * Math.PI * 30 + i * 2)), sc: (u) => popIn(u, 0.06) });
        add({ el: shape.diya('', size), size, at: [s, len], n: 50, x: () => x, y: () => y, sc: (u) => popIn(u, 0.08) * (1 + Math.sin(u * len * Math.PI * 22 + i) * 0.03), op: (u) => (u > 0.95 ? (1 - u) / 0.05 : 1) });
        flare(x + size / 2, y + size * 0.2, s, 0.08, '#FEF3C7', size * 2.2);
        spray(x + size / 2, y + size * 0.2, s, 0.16, 4, (j, d) => shape.sparkle(GOLD[j % GOLD.length], d), 0.03, 0.05, m * 0.12, 300 + i * 10, 0.05);
      });
      const hk = T.hang.length;
      T.hang.forEach((s0, i) => {
        const dsz = Math.min(m * 0.15, (w / hk) * 0.8);
        const len = h * (0.22 + (i % 2) * 0.12);
        const box = len * 2;
        const cx = ((i + 0.5) / hk) * w;
        const ph = R(i, 12) * 6;
        const span = 0.97 - s0;
        add({
          el: (
            <View style={{ width: box, height: box, alignItems: 'center' }}>
              <View style={{ position: 'absolute', top: len, width: 1.5, height: len - dsz * 0.55, backgroundColor: '#FCD34D', opacity: 0.8 }} />
              <View style={{ position: 'absolute', top: box - dsz * 1.6, left: len - dsz * 0.8 }}>{fx.glow('#FDBA74', dsz * 1.6)}</View>
              <View style={{ position: 'absolute', top: box - dsz }}>{shape.diya('', dsz)}</View>
            </View>
          ),
          size: box,
          at: [s0, span],
          n: 50,
          x: () => cx - len,
          y: () => -len,
          rot: (u) => Math.sin(u * span * Math.PI * 8 + ph) * 9,
          op: (u) => (u < 0.06 ? u / 0.06 : u > 0.95 ? (1 - u) / 0.05 : 1),
        });
        flare(cx, len - dsz * 0.4, s0, 0.08, '#FEF3C7', dsz * 2.4);
      });
      rain(22, (i, s) => (i % 3 ? shape.sparkle : shape.dot)(GOLD[i % GOLD.length], s), 0.03, 0.07, 500);
      break;
    }
    case 'confettiCannon': {
      // Two cannons in the bottom corners fire two volleys (boom + muzzle flash + smoke); confetti flies up
      // to the top in arcs across the whole card and flutters down.
      const cs = m * 0.26;
      const T = TL.confettiCannon;
      const recoil = (g: number) =>
        T.volleys.reduce((s, v) => {
          const q = lt(g, v, 0.08);
          return q < 0 ? s : s + Math.sin(q * Math.PI) * (1 - q);
        }, 0);
      [0, 1].forEach((side) => {
        const left = side === 0;
        const bx = left ? -cs * 0.1 : w - cs * 0.9;
        add({ el: fx.cannon(cs), size: cs, o: 0, n: 80, x: (u) => bx + (left ? -1 : 1) * recoil(u) * cs * 0.12, y: (u) => h - cs * 0.95 + recoil(u) * cs * 0.12, rot: () => (left ? 35 : -35), op: () => 1 });
        const mx = left ? cs * 0.55 : w - cs * 0.55;
        const my = h - cs * 0.85;
        T.volleys.forEach((v, vi) => {
          flare(mx, my, v, 0.1, '#FDE68A', cs * 2.2);
          for (let k = 0; k < 3; k++) {
            const d = cs * 0.8;
            add({ el: fx.puff('#E2E8F0', d), size: d, at: [v + k * 0.01, 0.32], n: 12, x: (u) => mx - d / 2 + (left ? 1 : -1) * m * 0.12 * u * (k + 1) * 0.5, y: (u) => my - d / 2 - m * 0.1 * u * (k + 1) * 0.5, sc: (u) => 0.4 + 1.4 * easeOut(u), op: (u) => 0.6 * (1 - u) });
          }
          for (let i = 0; i < 18; i++) {
            const key = side * 1000 + vi * 100 + i;
            const size = m * (0.05 + R(key, 1) * 0.06);
            const d0 = R(key, 2) * 0.04;
            const reachX = (0.12 + R(key, 3) * 1.0) * w * (left ? 1 : -1);
            const apex = (0.55 + R(key, 4) * 0.4) * h;
            const p = 0.3 + R(key, 6) * 0.1;
            const up = (l: number) => (l < p ? 1 - Math.pow(1 - l / p, 2) : 1 - Math.pow((l - p) / (1 - p), 2) * 1.2);
            add({
              el: (i % 4 === 3 ? shape.streamer : i % 5 === 4 ? shape.sparkle : shape.confetti)(FIRE[(i + vi) % FIRE.length], size),
              size,
              at: [v + d0, 0.5],
              n: 40,
              x: (u) => mx - size / 2 + reachX * easeOut(u) + Math.sin(u * Math.PI * 4 + i) * m * 0.03 * u,
              y: (u) => my - size / 2 - apex * up(u),
              op: (u) => (u > 0.9 ? (1 - u) / 0.1 : 1),
              rot: (u) => (R(key, 5) - 0.5) * 1080 * u,
              sx: (u) => 0.3 + 0.7 * Math.abs(Math.cos(u * Math.PI * 7 + i)),
            });
          }
        });
      });
      break;
    }
    case 'lightning': {
      // A storm: rain streaks fall; bolts strike the ground (flash, crack, glowing impact, sparks, ring).
      for (let i = 0; i < 22; i++) {
        const L = m * (0.08 + R(i, 1) * 0.06);
        const o = (i + R(i, 2)) / 22;
        const x0 = R(i, 3) * (w + h * 0.2);
        add({ el: fx.streak('#93C5FD', L), size: L, o, n: 6, x: (u) => x0 - u * h * 0.18, y: (u) => -L + (h + L * 2) * u, rot: () => 100, op: () => 0.45 });
      }
      TL.lightning.strikes.forEach((s, i) => {
        const bw = m * 0.3;
        const bh = h * 0.72;
        const gx = s.x * w;
        flashes.push(s.t);
        shakes.push(s.t);
        add({ el: fx.boltTall(bw, bh), size: bw, hsz: bh, at: [s.t, 0.12], n: 24, x: () => gx - bw / 2, y: () => 0, op: (u) => (u < 0.2 ? 1 : u < 0.35 ? 0.15 : u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4) });
        flare(gx, bh, s.t, 0.18, '#E0F2FE', m * 0.7);
        ringOut(gx, bh, s.t, 0.14, '#BAE6FD', m * 0.3);
        streaks(gx, bh, s.t, 0.2, 8, ['#FDE047', '#FFFFFF', '#A5F3FC'], m * 0.2, 500 + i * 20, -Math.PI, 0, 0.08);
      });
      break;
    }
    case 'crownDrop': {
      // Crowns fall and land with a clang (sparkles, ring, gold light), bouncing; then the king's crown drops
      // to the centre with turning rays and a gold blast.
      const T = TL.crownDrop;
      T.crowns.forEach((c, i) => {
        const size = m * 0.17;
        const x = c.x * w - size / 2;
        const floor = h - size - 6 - R(i, 1) * size * 0.4;
        const s0 = c.t - T.fall;
        const len = 0.95 - s0;
        const F = T.fall / len;
        const bl = 0.12 / len;
        add({
          el: shape.crown('', size),
          size,
          at: [s0, len],
          n: 60,
          x: () => x,
          y: (u) => (u < F ? -size + (floor + size) * easeIn(u / F) : floor - Math.abs(Math.sin(clamp01((u - F) / bl) * Math.PI * 2)) * size * 0.5 * (1 - clamp01((u - F) / bl))),
          rot: (u) => (u < F ? Math.sin((u / F) * Math.PI * 2) * 18 : 0),
          op: (u) => (u < 0.02 ? u / 0.02 : u > 0.96 ? (1 - u) / 0.04 : 1),
        });
        flare(x + size / 2, floor + size * 0.7, c.t, 0.12, '#FDE68A', size * 2.4);
        ringOut(x + size / 2, floor + size * 0.7, c.t, 0.12, '#FDE68A', size * 1.1);
        spray(x + size / 2, floor + size * 0.6, c.t, 0.2, 7, (j, d) => shape.sparkle(GOLD[j % GOLD.length], d), 0.03, 0.05, m * 0.16, 200 + i * 10, 0.08);
      });
      const ks = m * 0.4;
      const kx = w / 2 - ks / 2;
      const ky = h * 0.42 - ks / 2;
      const s0 = T.king - 0.1;
      const span = 0.97 - s0;
      const F = 0.1 / span;
      const rs = m * 1.2;
      add({ el: fx.rays('#FDE68A', rs), size: rs, at: [T.king, 0.96 - T.king], n: 20, x: () => w / 2 - rs / 2, y: () => h * 0.42 - rs / 2, rot: (u) => u * 90, op: (u) => (u < 0.1 ? u / 0.1 : u > 0.85 ? (1 - u) / 0.15 : 1) * 0.7 });
      add({ el: shape.crown('', ks), size: ks, at: [s0, span], n: 50, x: () => kx, y: (u) => (u < F ? -ks + (ky + ks) * easeIn(u / F) : ky), sc: (u) => (u < F ? 1 : 1 + Math.sin(clamp01((u - F) / 0.1) * Math.PI) * 0.12), op: (u) => (u > 0.95 ? (1 - u) / 0.05 : 1) });
      blasts.push({ at: T.king, dur: 0.24, x: w / 2, y: h * 0.42, r: m * 0.9, color: '#F5B700' });
      shakes.push(T.king);
      rain(14, (i, s) => shape.sparkle(GOLD[i % GOLD.length], s), 0.03, 0.06, 700);
      break;
    }
    case 'peacockDance': {
      // The peacock fans its tail open (whoosh), shakes it on every drum beat with the eyes glowing, then closes it.
      const T = TL.peacockDance;
      const n = 13;
      const size = m * 0.5;
      const L = Math.min(h * 0.5, m * 1.0);
      const px = w / 2;
      const py = h + size * 0.02;
      const open = (u: number) => (u < T.open[0] ? 0 : u < T.open[0] + T.open[1] ? easeOut((u - T.open[0]) / T.open[1]) : u < T.close[0] ? 1 : Math.max(0, 1 - easeIn((u - T.close[0]) / T.close[1])));
      const shake = (u: number) =>
        T.beats.reduce((s, b) => {
          const q = lt(u, b, 0.05);
          return q < 0 ? s : s + Math.sin(q * Math.PI * 3) * (1 - q);
        }, 0);
      const glowOn = (u: number) =>
        T.beats.reduce((s, b) => {
          const q = lt(u, b, 0.06);
          return q < 0 ? s : Math.max(s, 1 - q);
        }, 0);
      for (let i = 0; i < n; i++) {
        const a = ((-80 + (160 * i) / (n - 1)) * Math.PI) / 180;
        const ang = (u: number) => a * open(u) + shake(u) * 0.06 * (i % 2 ? 1 : -1);
        add({ el: shape.feather('', size), size, o: 0, n: 90, x: (u) => px + Math.sin(ang(u)) * L - size / 2, y: (u) => py - Math.cos(ang(u)) * L - size / 2, rot: (u) => (ang(u) * 180) / Math.PI, op: (u) => fadeEnds(u, 0.02, 0.03) });
        const g = size * 0.5;
        const Lt = L + size * 0.2;
        add({ el: fx.glow(i % 2 ? '#22D3EE' : '#FDE68A', g), size: g, o: 0, n: 90, x: (u) => px + Math.sin(ang(u)) * Lt - g / 2, y: (u) => py - Math.cos(ang(u)) * Lt - g / 2, op: (u) => open(u) * (0.15 + 0.85 * glowOn(u)) });
      }
      const bs = m * 0.36;
      add({ el: fx.peacock(bs), size: bs, o: 0, n: 30, x: () => px - bs / 2, y: (u) => h - bs * 0.98 - shake(u) * bs * 0.02, op: (u) => fadeEnds(u, 0.02, 0.03) });
      T.beats.forEach((b, i) => {
        if (i % 2 === 0) flare(px, h - L * 0.6, b, 0.1, '#22D3EE', m * 1.2, 0.35);
      });
      rain(14, (i, s) => shape.sparkle(['#A5F3FC', '#FDE68A', '#86EFAC'][i % 3], s), 0.03, 0.06, 600);
      break;
    }
    case 'balloonParty': {
      // Balloons are let go and float away; five of them pop at the top in a burst of confetti.
      for (let i = 0; i < 14; i++) {
        const size = m * (0.13 + R(i, 1) * 0.1);
        const x0 = R(i, 2) * (w - size);
        const ph = R(i, 3) * 6;
        add({ el: shape.balloon(BALLOONS[i % BALLOONS.length], size), size, o: (i + R(i, 4) * 0.8) / 14, n: 30, x: (u) => x0 + Math.sin(u * Math.PI * 2 + ph) * m * 0.05, y: (u) => h + size * 0.3 - (h + size * 1.6) * u, rot: (u) => Math.sin(u * Math.PI * 2 + ph) * 10, op: (u) => fadeEnds(u) });
      }
      const T = TL.balloonParty;
      T.pops.forEach((p, i) => {
        const size = m * 0.2;
        const cx = p.x * w;
        const cy = p.y * h;
        const len = T.rise + 0.03;
        const F = T.rise / len;
        const col = BALLOONS[(i + 2) % BALLOONS.length];
        add({ el: shape.balloon(col, size), size, at: [p.t - T.rise, len], n: 30, x: (u) => cx - size / 2 + Math.sin(u * Math.PI * 2) * m * 0.03, y: (u) => h + size - (h + size - cy) * easeOut(Math.min(1, u / F)) - size / 2, sc: (u) => (u < F ? 1 : 1 + ((u - F) / (1 - F)) * 0.5), op: (u) => (u < F ? 1 : 1 - (u - F) / (1 - F)) });
        flare(cx, cy, p.t, 0.1, '#FFFFFF', m * 0.5);
        ringOut(cx, cy, p.t, 0.1, col, m * 0.2);
        spray(cx, cy, p.t, 0.4, 10, (j, d) => (j % 3 ? shape.confetti : shape.streamer)(FIRE[j % FIRE.length], d), 0.04, 0.06, m * 0.3, 300 + i * 20, 0.35, 900);
      });
      break;
    }
    case 'starShower': {
      // A night sky: stars twinkle (each twinkle a chime), shooting stars streak down leaving star dust.
      for (let i = 0; i < 16; i++) {
        const d = m * (0.025 + R(i, 7) * 0.03);
        const x = R(i, 8) * (w - d);
        const y = R(i, 9) * (h - d);
        add({ el: shape.sparkle('#FFFFFF', d), size: d, o: R(i, 10), n: 20, x: () => x, y: () => y, op: (u) => 0.15 + 0.6 * Math.abs(Math.sin(u * Math.PI * 3)) });
      }
      const T = TL.starShower;
      T.meteors.forEach((me, i) => {
        const size = m * (0.2 + R(i, 1) * 0.1);
        const x0 = me.x * w;
        const D = h * 0.85;
        const px = (u: number) => x0 - size / 2 + u * D * 0.75;
        const py = (u: number) => -size + u * (D + size);
        add({ el: shape.shootingStar(['#FDE68A', '#A5F3FC', '#FFFFFF'][i % 3], size), size, at: [me.t, T.len], n: 12, x: px, y: py, op: (u) => (u < 0.08 ? u / 0.08 : u > 0.75 ? (1 - u) / 0.25 : 1) });
        for (let k = 1; k <= 3; k++) {
          const ax = px(k / 4);
          const ay = py(k / 4);
          const d = m * 0.035;
          add({ el: shape.sparkle('#FDE68A', d), size: d, at: [me.t + (T.len * k) / 4, 0.12], n: 10, x: () => ax + size * 0.75 - d / 2, y: (u) => ay + size * 0.75 - d / 2 + m * 0.04 * u, op: (u) => 1 - u });
        }
      });
      T.twinkles.forEach((tw, i) => {
        flare(tw.x * w, tw.y * h, tw.t, 0.12, '#FEF9C3', m * 0.3);
        twinkle(tw.x * w, tw.y * h, tw.t, 0.14, i % 2 ? '#FFFFFF' : '#FDE68A', m * 0.11);
      });
      break;
    }
    case 'treasureChest': {
      // The chest rattles three times, then blows open: gold rays turn behind it, a blast, and a fountain
      // of gems and coins flies out over the whole card.
      const T = TL.treasureChest;
      const cs = m * 0.42;
      const cx = w / 2;
      const cy = h * 0.6;
      const rattle = (u: number) =>
        T.rattles.reduce((s, r) => {
          const q = lt(u, r, 0.035);
          return q < 0 ? s : s + Math.sin(q * Math.PI);
        }, 0);
      const rs = m * 1.3;
      add({ el: fx.rays('#FDE68A', rs), size: rs, at: [T.open, 0.8 - T.open], n: 24, x: () => cx - rs / 2, y: () => cy - cs * 0.2 - rs / 2, rot: (u) => u * 120, op: (u) => (u < 0.08 ? u / 0.08 : u > 0.8 ? (1 - u) / 0.2 : 1) * 0.75 });
      add({
        el: shape.chest('', cs),
        size: cs,
        o: 0,
        n: 120,
        x: (u) => cx - cs / 2 + Math.sin(u * Math.PI * 160) * rattle(u) * cs * 0.04,
        y: (u) => cy - cs / 2 - rattle(u) * cs * 0.08,
        rot: (u) => Math.sin(u * Math.PI * 120) * rattle(u) * 5,
        sc: (u) => {
          const q = lt(u, T.open, 0.06);
          return q < 0 ? 1 : 1 + Math.sin(q * Math.PI) * 0.15;
        },
        op: (u) => fadeEnds(u, 0.02, 0.06),
      });
      blasts.push({ at: T.open, dur: 0.3, x: cx, y: cy - cs * 0.2, r: m * 0.9, color: SCENES.treasureChest.glow });
      flare(cx, cy - cs * 0.2, T.open, 0.4, '#FDE68A', m * 1.4, 0.8);
      shakes.push(T.open);
      for (let i = 0; i < 34; i++) {
        const size = m * (0.06 + R(i, 1) * 0.07);
        const at = T.open + R(i, 2) * 0.12;
        const vx = (R(i, 3) - 0.5) * w * 1.1;
        const apex = h * (0.3 + R(i, 4) * 0.35);
        const p = 0.35;
        const up = (l: number) => (l < p ? 1 - Math.pow(1 - l / p, 2) : 1 - Math.pow((l - p) / (1 - p), 2) * 1.6);
        add({ el: i % 3 ? shape.gem(GEMS[i % GEMS.length], size) : shape.coin('', size), size, at: [at, 0.55], n: 30, x: (u) => cx - size / 2 + vx * u, y: (u) => cy - cs * 0.3 - size / 2 - apex * up(u), rot: (u) => (R(i, 5) - 0.5) * 720 * u, sc: (u) => popIn(u, 0.1), op: (u) => (u > 0.9 ? (1 - u) / 0.1 : 1) });
      }
      rain(12, (i, s) => shape.sparkle(GOLD[i % GOLD.length], s), 0.03, 0.06, 800);
      break;
    }
    case 'loveHearts': {
      // A big heart beats (lub-dub, in the sound) and sends rings of little hearts out; hearts pop up all
      // over the card with a soft note each.
      const T = TL.loveHearts;
      const hs = m * 0.42;
      const cx = w / 2;
      const cy = h * 0.48;
      const beat = (u: number) =>
        T.beats.reduce((s, b, i) => {
          const q = lt(u, b, 0.07);
          return q < 0 ? s : s + Math.sin(q * Math.PI) * (i % 2 ? 0.1 : 0.2);
        }, 0);
      const g = hs * 2;
      add({ el: fx.glow('#FB7185', g), size: g, o: 0, n: 100, x: () => cx - g / 2, y: () => cy - g / 2, sc: (u) => 0.8 + beat(u) * 2, op: (u) => fadeEnds(u, 0.02, 0.05) * Math.min(1, 0.35 + beat(u) * 2.5) });
      add({ el: shape.heart('#E11D48', hs), size: hs, o: 0, n: 100, x: () => cx - hs / 2, y: () => cy - hs / 2, sc: (u) => 1 + beat(u), op: (u) => fadeEnds(u, 0.02, 0.05) });
      [T.beats[0], T.beats[2]].forEach((b, k) => {
        ringOut(cx, cy, b, 0.16, '#FDA4AF', m * 0.5);
        for (let j = 0; j < 10; j++) {
          const a = (j / 10) * Math.PI * 2 + k * 0.3;
          const d = m * 0.07;
          add({ el: shape.heart(PINKS[j % PINKS.length], d), size: d, at: [b, 0.36], n: 16, x: (u) => cx - d / 2 + Math.cos(a) * m * 0.48 * easeOut(u), y: (u) => cy - d / 2 + Math.sin(a) * m * 0.48 * easeOut(u), sc: (u) => popIn(u, 0.15), op: (u) => (u < 0.6 ? 1 : (1 - u) / 0.4) });
        }
      });
      T.pops.forEach((p, i) => {
        const d = m * (0.07 + R(i, 1) * 0.06);
        add({ el: shape.heart(PINKS[i % PINKS.length], d), size: d, at: [p.t, 0.26], n: 16, x: () => p.x * w - d / 2, y: (u) => p.y * h - d / 2 - u * m * 0.08, sc: (u) => popIn(u, 0.25), op: (u) => (u < 0.6 ? 1 : (1 - u) / 0.4) });
      });
      break;
    }
    case 'holiColours': {
      // Colour powder thrown at five points (a whoosh + dhol each): clouds bloom, specks spray, the card
      // tints with the colour; coloured dust keeps falling.
      TL.holiColours.throws.forEach((th, i) => {
        const col = HOLI[th.c % HOLI.length];
        const gx = th.x * w;
        const gy = th.y * h;
        flare(gx, gy, th.t, 0.2, col, Math.max(w, h) * 1.3, 0.35);
        for (let c = 0; c < 3; c++) {
          const size = m * 0.42;
          const dx = (R(i * 10 + c, 1) - 0.5) * m * 0.18;
          const dy = (R(i * 10 + c, 2) - 0.5) * m * 0.12;
          add({ el: shape.cloud(col, size), size, at: [th.t + c * 0.02, 0.45], n: 18, x: (u) => gx - size / 2 + dx * (1 + u), y: (u) => gy - size / 2 + dy * (1 + u) - m * 0.04 * u, sc: (u) => 0.25 + 2.2 * easeOut(u), op: (u) => (u < 0.08 ? u / 0.08 : 1 - (u - 0.08) / 0.92) });
        }
        spray(gx, gy, th.t, 0.36, 14, (j, d) => shape.dot(HOLI[(th.c + j) % HOLI.length], d), 0.03, 0.05, m * 0.4, 400 + i * 20, 0.2, 0);
      });
      rain(18, (i, s) => shape.dot(HOLI[i % HOLI.length], s), 0.025, 0.05, 950);
      break;
    }
    case 'goldenRain': {
      // A fine shower of twinkling gold; bright glints flash here and there with a chime each.
      rain(44, (i, s) => (i % 3 ? shape.sparkle : shape.dot)(GOLD[i % GOLD.length], s), 0.035, 0.085, 100, (i) => ({ op: (u) => fadeEnds(u) * (0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * 8 + R(i, 6) * 6))) }));
      TL.goldenRain.glints.forEach((gl, i) => {
        flare(gl.x * w, gl.y * h, gl.t, 0.12, '#FEF3C7', m * 0.4);
        twinkle(gl.x * w, gl.y * h, gl.t, 0.16, i % 2 ? '#FFFFFF' : '#FDE68A', m * 0.16);
        ringOut(gl.x * w, gl.y * h, gl.t, 0.12, '#FDE68A', m * 0.12);
      });
      break;
    }
    case 'butterflies':
    default: {
      // Butterflies flutter across the card (a harp note as each one comes in), wings flapping, leaving a
      // trail of sparkling dust.
      const T = TL.butterflies;
      T.flights.forEach((f, i) => {
        const size = m * (0.13 + R(i, 1) * 0.07);
        const ph = R(i, 3) * 6;
        const px = (u: number) => (f.dir > 0 ? -size + (w + size * 2) * u - size / 2 : w + size - (w + size * 2) * u - size / 2);
        const py = (u: number) => f.y * h + Math.sin(u * Math.PI * 3 + ph) * h * 0.08 - size / 2;
        add({ el: shape.butterfly(WINGS[i % WINGS.length], size), size, at: [f.t, T.len], n: 90, x: px, y: py, sx: (u) => 0.25 + 0.75 * Math.abs(Math.cos(u * Math.PI * 40 + ph)), rot: (u) => f.dir * 14 + Math.sin(u * Math.PI * 3 + ph) * 12, op: (u) => fadeEnds(u, 0.03, 0.05) });
        for (let k = 1; k <= 3; k++) {
          const ax = px(k / 4);
          const ay = py(k / 4);
          const d = m * 0.035;
          add({ el: shape.sparkle(WINGS[(i + k) % WINGS.length], d), size: d, at: [f.t + (T.len * k) / 4, 0.14], n: 10, x: () => ax + size / 2 - d / 2, y: (u) => ay + size / 2 - d / 2 + m * 0.05 * u, op: (u) => 1 - u });
        }
      });
      break;
    }
  }
  return { specs, blasts, flashes, shakes };
}

/** A few soft lights drifting behind every scene (depth). */
function ambient(kind: OldKind, w: number, h: number): Spec[] {
  const c = SCENES[kind].glow;
  const m = Math.min(w, h);
  return Array.from({ length: 7 }, (_, i) => {
    const d = m * (0.25 + rnd01(i, 21) * 0.3);
    const x0 = rnd01(i, 22) * (w - d * 0.5) - d * 0.25;
    const y0 = rnd01(i, 23) * (h - d * 0.5) - d * 0.25;
    const ph = rnd01(i, 24) * 6;
    return { el: fx.glow(c, d), size: d, o: rnd01(i, 25), n: 16, x: (u: number) => x0 + Math.sin(u * Math.PI * 2 + ph) * m * 0.06, y: (u: number) => y0 + Math.cos(u * Math.PI * 2 + ph) * m * 0.05, op: (u: number) => 0.12 + 0.18 * Math.abs(Math.sin(u * Math.PI + ph)) };
  });
}

const Piece = memo(function Piece({ s, t }: { s: Spec; t: Animated.Value }) {
  const a = useMemo(() => {
    const tr = (fn: Fn, hide = false) => (s.at ? windowTrack(t, s.at[0], s.at[1], fn, s.n ?? 24, hide) : track(t, s.o ?? 0, fn, s.n ?? 24));
    return {
      x: tr(s.x),
      y: tr(s.y),
      op: tr(s.op, true),
      rot: s.rot ? tr(s.rot).interpolate({ inputRange: [-3600, 3600], outputRange: ['-3600deg', '3600deg'] }) : '0deg',
      sc: s.sc ? tr(s.sc) : 1,
      sx: s.sx ? tr(s.sx) : 1,
    };
  }, [s, t]);
  return (
    <Animated.View
      style={{ position: 'absolute', left: 0, top: 0, width: s.size, height: s.hsz ?? s.size, opacity: a.op, transform: [{ translateX: a.x }, { translateY: a.y }, { rotate: a.rot }, { scale: a.sc }, { scaleX: a.sx }] }}
    >
      {s.el}
    </Animated.View>
  );
});

/**
 * A celebration brought to life — its own animation, with its own sound started at the same moment
 * so every burst, landing, pop and strike is heard as it is seen (both come from celebrationTimeline.json).
 * Loops in the Store preview (sound again each loop); once (then fades) over the winner card (bare =
 * no background). Everything moves on one clock with the native driver.
 */
function OldMovingPoster({ kind, width, height, bare, once }: { kind: OldKind; width: number; height: number; bare?: boolean; once?: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  const dur = oldMs(kind);
  const p = useMemo(() => plan(kind, width, height), [kind, width, height]);
  const amb = useMemo(() => (bare ? [] : ambient(kind, width, height)), [bare, kind, width, height]);
  useEffect(() => {
    let alive = true;
    let a: Animated.CompositeAnimation | null = null;
    const run = () => {
      if (!alive) return;
      t.setValue(0);
      playCelebrationSound(kind);
      a = Animated.timing(t, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true });
      a.start(({ finished }) => {
        if (finished && !once) run();
      });
    };
    run();
    return () => {
      alive = false;
      a?.stop();
      stopCelebrationSound();
    };
  }, [kind, t, dur, once]);
  const shake = useMemo(() => {
    if (!p.shakes.length) return [];
    const ks = [0, -7, 6, -5, 3, -1, 0];
    const xs: number[] = [0];
    const vx: number[] = [0];
    for (const s of [...p.shakes].sort((a, b) => a - b)) {
      ks.forEach((v, i) => {
        const at = Math.min(0.999, s + i * 0.008);
        if (at > xs[xs.length - 1]) {
          xs.push(at);
          vx.push(v);
        }
      });
    }
    xs.push(1);
    vx.push(0);
    return [{ translateX: t.interpolate({ inputRange: xs, outputRange: vx }) }, { translateY: t.interpolate({ inputRange: xs, outputRange: vx.map((v) => -v * 0.7) }) }];
  }, [p, t]);
  const endFade = once ? t.interpolate({ inputRange: [0, 0.92, 1], outputRange: [1, 1, 0] }) : 1;
  return (
    <Animated.View pointerEvents="none" style={{ width, height, overflow: 'hidden', opacity: endFade }}>
      {bare ? null : (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <PosterBack kind={kind} width={width} height={height} />
        </Svg>
      )}
      {amb.map((s, i) => (
        <Piece key={`a${i}`} s={s} t={t} />
      ))}
      {p.blasts.map((b, i) => (
        <Explosion key={`b${i}`} t={t.interpolate({ inputRange: [0, b.at, Math.min(1, b.at + b.dur), 1], outputRange: [0, 0, 1, 1] })} color={b.color} cx={b.x} cy={b.y} R={b.r} />
      ))}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: shake }]}>
        {p.specs.map((s, i) => (
          <Piece key={i} s={s} t={t} />
        ))}
      </Animated.View>
      {p.flashes.map((f, i) => (
        <Animated.View
          key={`f${i}`}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', opacity: t.interpolate({ inputRange: [0, f, f + 0.01, f + 0.03, f + 0.04, f + 0.07, 1], outputRange: [0, 0, bare ? 0.35 : 0.6, 0.05, bare ? 0.2 : 0.4, 0, 0], extrapolate: 'clamp' }) }]}
        />
      ))}
    </Animated.View>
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

/* ── public API: the owner's final list ── */
/** Every celebration in the final list, grouped like the gallery (store / picker order). Rose Petals = the first set's W03. */
export const CELEBRATION_KEYS = ['W01-A', 'W01-C', 'W02-B', 'W03-B', 'rosePetals', 'W04-B', 'W05-A', 'W05-B', 'W06-B', 'W06-C', 'W07-A', 'N-PK3', 'W09-B', 'W09-C', 'N-GX2', 'W10-C', 'N-TR1', 'N-VL1', 'N-VL2', 'N-VL3', 'W13-A', 'W14-A', 'W14-B', 'W14-C', 'W15-A', 'W16-A', 'W16-B', 'PK-hearts', 'PK-kisses', 'PK-royal', 'PK-ice', 'PK-galaxy', 'PK-wood', 'PK-obsidian', 'PK-steel', 'PK-blackrose', 'PK-diwali', 'PK-moon', 'PK-butterfly', 'PK-phoenix', 'PK-neon', 'PK-uhearts', 'PK-ukisses', 'PK-uroyal', 'PK-uice', 'PK-ugalaxy', 'PK-udiamond', 'PK-usteel', 'PK-umasq', 'PK-usakura', 'PK-urosegold', 'PK-unoir', 'PK-ulava', 'PK-udeep', 'PK-uneon', 'PK-ustorm'] as const;
export type CelebrationKey = (typeof CELEBRATION_KEYS)[number];
const KEYSET = new Set<string>(CELEBRATION_KEYS);
export const isCelebration = (k: string | null | undefined): k is CelebrationKey => !!k && KEYSET.has(k);
const isScene = (k: CelebrationKey) => k in SCENE_BY_CODE;
/** A celebration drawn from the scene recordings (its sound can be started on its own). */
export const isCelebrationScene = (k: CelebrationKey) => isScene(k);

/** Plays a celebration over the whole screen (on top of the winner card), once per playKey. */
export function Celebration({ kind, playKey, silent, onEnd }: { kind: CelebrationKey; playKey: string | number; silent?: boolean; /** the scene has played to its end */ onEnd?: () => void }) {
  const { width, height } = Dimensions.get('window');
  if (!isScene(kind)) return <OldCelebration kind={kind as OldKind} playKey={playKey} />;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <ScenePlayer key={String(playKey)} code={kind} width={width} height={height} bare once silent={silent} onEnd={onEnd} />
    </View>
  );
}
/** How long one play lasts (ms). */
export const celebrationMs = (k: CelebrationKey) => (isScene(k) ? sceneMs(k) : oldMs(k as OldKind));
/** The still poster of a celebration (one SVG). */
export function CelebrationPoster({ kind, width, height, svgRef }: { kind: CelebrationKey; width: number; height: number; svgRef?: React.Ref<Svg> }) {
  return isScene(kind) ? <ScenePoster code={kind} width={width} height={height} svgRef={svgRef} /> : <OldPoster kind={kind as OldKind} width={width} height={height} svgRef={svgRef} />;
}
/** The moving preview (loops with its sound; once + bare over a winner card). */
export function MovingPoster({ kind, width, height, bare, once }: { kind: CelebrationKey; width: number; height: number; bare?: boolean; once?: boolean }) {
  return isScene(kind) ? <ScenePlayer code={kind} width={width} height={height} bare={bare} once={once} /> : <OldMovingPoster kind={kind as OldKind} width={width} height={height} bare={bare} once={once} />;
}
/** The poster as SVG children (admin catalog script). */
export function celebrationPosterChildren(kind: CelebrationKey, width: number, height: number) {
  if (isScene(kind)) return scenePoster(kind, width, height);
  const L = posterLayout(kind as OldKind, width, height);
  return (
    <>
      <PosterBack kind={kind as OldKind} width={width} height={height} />
      {L.pieces.map(inline)}
    </>
  );
}

/** A winner wearing a theme-pack ring shows that pack's celebration on every phone (owner, 2026-12-20). */
export function celebrationOfAvatar(avatarKey: string | null | undefined): CelebrationKey | null {
  const frame = splitAvatarKey(avatarKey).frame;
  if (!frame) return null;
  const i = THEME_PACKS.findIndex((_, k) => packFrameCode(k) === frame);
  const k = i >= 0 ? `PK-${THEME_PACKS[i].id}` : null;
  return isCelebration(k) ? k : null;
}

/** Work celebrations out ahead, one at a time in quiet moments. */
const warmed = new Set<string>();
export function warmCelebrations(keys: (string | null | undefined)[]) {
  const todo = keys.filter((k): k is string => !!k && !warmed.has(k) && k in SCENE_BY_CODE);
  todo.forEach((k, i) => {
    warmed.add(k);
    setTimeout(() => {
      try {
        warmScene(k);
      } catch {
        warmed.delete(k);
      }
    }, 1200 + i * 900);
  });
}
