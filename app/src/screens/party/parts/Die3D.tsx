import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { THEME_PACKS } from '@/theme/themePacks';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

/**
 * The die (owner, 2026-11-29: picked die 7 "Ludo Flat" + animation A "Classic tumble" from the
 * dice gallery). Drawn in code: every side is a flat drawing (rounded square + pips); the 3D tumble
 * turns those sides natively (see sampleTumble), so it stays smooth while the game is busy. It lands
 * flat with the number facing the player. Every Snakes board design has its own die skin (flowers
 * on the flower board, gold diamonds on Royal Folk, glowing pips in the Deep Sea…); design 0
 * (Folk Bright) is the plain die 7.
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
  // Premium boards (same index as BOARD_DESIGNS): the board brings its own die (owner, 2026-12-10).
  /* 9 Royal Palace */ { face: ['#FFFFFF', '#F1EFEA'], edge: '#D6D3D1', border: '#D4AF37', pip: 'diamond', pipColor: '#B45309' },
  /* 10 Jungle Safari */ { face: ['#DCFCE7', '#BBF7D0'], edge: '#86EFAC', border: '#166534', pip: 'dot', pipColor: '#14532D', oneColor: '#DC2626', shine: true },
  /* 11 Space Galaxy */ { face: ['#312E81', '#1E1B4B'], edge: '#170F3D', border: '#A855F7', pip: 'sparkle', pipColor: '#FDE68A' },
  /* 12 Candy Land */ { face: ['#FFF0F6', '#FBCFE8'], edge: '#F9A8D4', pip: 'dot', pipColor: '#DB2777', pipColors: ['#DB2777', '#7C3AED', '#0EA5E9', '#16A34A', '#F59E0B', '#EF4444'], shine: true },
  /* 13 Deep Ocean */ { face: ['#E0F2FE', '#7DD3FC'], edge: '#38BDF8', pip: 'drop', pipColor: '#0369A1', oneColor: '#0C4A6E' },
  /* 14 Neon Night */ { face: ['#16162B', '#0B0B1A'], edge: '#05050C', border: '#22D3EE', pip: 'glow', pipColor: '#F472B6' },
  /* 15 Cherry Blossom */ { face: ['#FFF7FA', '#FCE4EC'], edge: '#F8BBD0', border: '#F472B6', pip: 'flower', pipColor: '#EC4899', oneColor: '#BE185D', centre: '#FDE047' },
  /* 16 Desert Oasis */ { face: ['#FFF7ED', '#FED7AA'], edge: '#FDBA74', border: '#9A3412', pip: 'dot', pipColor: '#7C2D12', oneColor: '#0D9488', shine: true },
  /* 17 Ice Kingdom */ { face: ['#FFFFFF', '#E0F2FE'], edge: '#BAE6FD', border: '#38BDF8', pip: 'diamond', pipColor: '#0284C7' },
  /* 18 Lava World */ { face: ['#292524', '#1C1917'], edge: '#0C0A09', border: '#F97316', pip: 'glow', pipColor: '#F97316' },
  /* 19 Rainbow Kingdom */ { face: ['#FFFFFF', '#F5F3FF'], edge: '#DDD6FE', pip: 'dot', pipColor: '#7C3AED', pipColors: ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#3B82F6', '#A855F7'], shine: true },
  // Theme packs (20 + i): the pack's own die.
  ...THEME_PACKS.map((p): DieSkin => ({ ...p.die })),
];
export const skinFor = (design?: number) => DIE_SKINS[Math.max(0, Math.min(DIE_SKINS.length - 1, design ?? 0))];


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


// ---------------------------------------------------------------- one side, drawn once
let dieSeq = 0;
/** A premium pack's die: each side is its approved face picture (the face fills 1 / box of the picture). */
export type DieFaces = { faces: number[]; box: number };
/** The free die: ivory faces with a bevelled edge and sunk pips (owner, 2027-01-02: the flat one looked like paper). */
const FREE_FACES: DieFaces = {
  faces: [
    require('../../../../assets/boards/die_free1.webp'),
    require('../../../../assets/boards/die_free2.webp'),
    require('../../../../assets/boards/die_free3.webp'),
    require('../../../../assets/boards/die_free4.webp'),
    require('../../../../assets/boards/die_free5.webp'),
    require('../../../../assets/boards/die_free6.webp'),
  ],
  box: 1,
};
const SideArt = React.memo(function SideArt({ n, skin, size, pics }: { n: number; skin: DieSkin; size: number; pics?: DieFaces }) {
  const gid = useRef(`dieside${++dieSeq}`).current;
  if (pics) {
    const big = size * pics.box;
    return (
      <View style={{ width: size, height: size, borderRadius: size * 0.2, overflow: 'hidden' }}>
        <Image source={pics.faces[Math.min(6, Math.max(1, n)) - 1]} resizeMode="contain" resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: (size - big) / 2, top: (size - big) / 2 - (pics.box > 1 ? size * 0.02 : 0), width: big, height: big }} />
      </View>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="-50 -50 100 100">
      <Defs>
        <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={skin.face[0]} />
          <Stop offset="1" stopColor={skin.face[1]} />
        </LinearGradient>
      </Defs>
      <Side n={n} skin={skin} gid={gid} />
    </Svg>
  );
});

// ---------------------------------------------------------------- the free tumble (same maths as the dice gallery)
/**
 * The gallery's animation A, exactly: the cube turns on all three axes at once, slowing down, with
 * two bounces. Android can't place a flat view in depth, so before each roll the whole tumble is
 * worked out here — for every side and ~120 moments: where its centre is, how it is turned
 * (rotateX/Y/Z), whether it faces the player, and how much light it gets — and handed to the native
 * animation driver as interpolations of one value. Nothing runs on the JS thread while it rolls,
 * so it never stops mid-roll.
 */
type M3 = number[];
const mul = (A: M3, B: M3): M3 => {
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return C;
};
const RAD = Math.PI / 180;
const Rx = (a: number): M3 => [1, 0, 0, 0, Math.cos(a * RAD), -Math.sin(a * RAD), 0, Math.sin(a * RAD), Math.cos(a * RAD)];
const Ry = (a: number): M3 => [Math.cos(a * RAD), 0, Math.sin(a * RAD), 0, 1, 0, -Math.sin(a * RAD), 0, Math.cos(a * RAD)];
const Rz = (a: number): M3 => [Math.cos(a * RAD), -Math.sin(a * RAD), 0, Math.sin(a * RAD), Math.cos(a * RAD), 0, 0, 0, 1];
/** Where each side sits on the cube (CSS: front 1, back 6, right 3, left 4, top 2, bottom 5). */
const SIDE_ROT: Record<number, M3> = { 1: Rx(0), 6: Ry(180), 3: Ry(90), 4: Ry(-90), 2: Rx(90), 5: Rx(-90) };
/** Cube turns that bring each number to the front. */
const FRONT: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const LIGHT = (() => {
  const l = [-0.35, -0.5, 0.79];
  const m = Math.hypot(l[0], l[1], l[2]);
  return [l[0] / m, l[1] / m, l[2] / m];
})();

type Track = { x: number[]; y: number[]; ax: number[]; ay: number[]; az: number[]; vis: number[]; shade: number[] };
type Tumble = { input: number[]; sides: Record<number, Track>; lift: number[] };
type Pose = { rx: number; ry: number; rz: number; lift: number };

/** Samples a motion (pose at progress p) into per-side tracks. */
function sampleTumble(value: number, half: number, n: number, poseAt: (p: number) => Pose): Tumble {
  const [bx, by] = FRONT[value] ?? FRONT[1];
  const input: number[] = [];
  const lift: number[] = [];
  const sides: Record<number, Track> = {};
  for (const k of [1, 2, 3, 4, 5, 6]) sides[k] = { x: [], y: [], ax: [], ay: [], az: [], vis: [], shade: [] };
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const pose = poseAt(p);
    input.push(p);
    lift.push(pose.lift);
    const M = mul(Rx(bx + pose.rx), mul(Ry(by + pose.ry), Rz(pose.rz)));
    for (const k of [1, 2, 3, 4, 5, 6]) {
      const F = mul(M, SIDE_ROT[k]);
      const tr = sides[k];
      // Centre of the side = F · (0, 0, half); its facing = F's third column.
      tr.x.push(F[2] * half);
      tr.y.push(F[5] * half);
      const nz = F[8];
      tr.vis.push(nz > 0.04 ? 1 : 0);
      const lit = F[2] * LIGHT[0] + F[5] * LIGHT[1] + F[8] * LIGHT[2];
      tr.shade.push(Math.max(0, Math.min(1, 0.8 - lit)) * 0.5);
      // F = Rx(a)·Ry(b)·Rz(c) → b = asin(F02), a = atan2(−F12, F22), c = atan2(−F01, F00); kept continuous.
      let b = Math.asin(Math.max(-1, Math.min(1, F[2]))) / RAD;
      let a = Math.atan2(-F[5], F[8]) / RAD;
      let c = Math.atan2(-F[1], F[0]) / RAD;
      if (tr.ax.length) {
        const near = (v: number, prev: number) => v + 360 * Math.round((prev - v) / 360);
        a = near(a, tr.ax[tr.ax.length - 1]);
        b = near(b, tr.ay[tr.ay.length - 1]);
        c = near(c, tr.az[tr.az.length - 1]);
      }
      tr.ax.push(a);
      tr.ay.push(b);
      tr.az.push(c);
    }
  }
  return { input, sides, lift };
}

const easeOut3 = (p: number) => 1 - Math.pow(1 - p, 3);
/** Gallery animation A: 720° / 360° / 360° slowing to rest, three decaying bounces. */
const rollPose = (s: number, height: number) => (p: number): Pose => {
  const e = 1 - easeOut3(p);
  return { rx: 720 * e, ry: 360 * e * s, rz: 360 * e, lift: Math.abs(Math.sin(p * Math.PI * 3)) * Math.pow(1 - p, 1.6) * height };
};
/** Waiting for the server: one seamless turn on two axes, hovering. */
const spinPose = (height: number) => (p: number): Pose => ({ rx: 360 * p, ry: 360 * p, rz: 0, lift: height });

const PERSPECTIVE = 600;

function TumbleSide({ n, track, input, t, side, skin, pics }: { n: number; track: Track; input: number[]; t: Animated.Value; side: number; skin: DieSkin; pics?: DieFaces }) {
  const num = (out: number[]) => t.interpolate({ inputRange: input, outputRange: out, extrapolate: 'clamp' });
  const deg = (out: number[]) => t.interpolate({ inputRange: input, outputRange: out.map((v) => `${v}deg`), extrapolate: 'clamp' });
  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: side,
        height: side,
        opacity: num(track.vis),
        transform: [{ perspective: PERSPECTIVE }, { translateX: num(track.x) }, { translateY: num(track.y) }, { rotateX: deg(track.ax) }, { rotateY: deg(track.ay) }, { rotateZ: deg(track.az) }],
      }}
    >
      {/* a solid corner behind the rounded face, so the turning cube has no gaps between its sides */}
      {pics && pics.box === 1 ? <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: side * 0.09, backgroundColor: '#CFC9BD' }} /> : null}
      <SideArt n={n} skin={skin} size={side} pics={pics} />
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: side * 0.17, backgroundColor: '#000', opacity: num(track.shade) }} />
    </Animated.View>
  );
}

// ---------------------------------------------------------------- the die in play
/** Short enough to keep the game moving (owner: "animation is too long"). */
const ROLL_MS = 950;
const SPIN_MS = 700;
const SAMPLES = 120;

/**
 * The die in play (owner, 2026-11-29: die 7 + animation A from the dice gallery, "as it is in the
 * list"), in a `size` × `size` box with its shadow. `rolling` = turning in the air while the server
 * answers; a new `rollKey` = the gallery tumble landing flat on `value` facing the player. Each
 * board design has its own skin (`design`).
 */
export function Die3D({ value, rollKey, rolling, size, design, pics: packPics, onStart, onLanded, lift: liftK = 0.62 }: { /** how high it bounces (× its side) */ lift?: number; value: number; rollKey?: number; rolling: boolean; size: number; design?: number; pics?: DieFaces; onStart?: () => void; onLanded?: () => void }) {
  const skin = skinFor(design);
  const pics = packPics ?? (design ? undefined : FREE_FACES);
  const side = Math.round(size * 0.58);
  const half = side / 2;
  const bounce = side * liftK;
  const t = useRef(new Animated.Value(0)).current;
  const spinT = useRef(new Animated.Value(0)).current;
  const [roll, setRoll] = useState<{ key: number; tumble: Tumble } | null>(null);
  const spin = useMemo(() => sampleTumble(1, half, 60, spinPose(side * 0.3)), [half, side]);
  const first = useRef(true);
  const landedRef = useRef(onLanded);
  landedRef.current = onLanded;
  const startRef = useRef(onStart);
  startRef.current = onStart;

  // Waiting: turn in the air.
  useEffect(() => {
    if (!rolling || roll) return;
    spinT.setValue(0);
    const loop = Animated.loop(Animated.timing(spinT, { toValue: 1, duration: SPIN_MS, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [rolling, roll, spinT]);

  // The result: work out the whole tumble ending on the number…
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!rollKey) return;
    t.setValue(0);
    const s = Math.random() < 0.5 ? -1 : 1;
    setRoll({ key: rollKey, tumble: sampleTumble(Math.min(6, Math.max(1, value || 1)), half, SAMPLES, rollPose(s, bounce)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  // …then play it once it is drawn.
  useEffect(() => {
    if (!roll) return;
    const anim = Animated.timing(t, { toValue: 1, duration: ROLL_MS, easing: Easing.linear, useNativeDriver: true });
    // The dice sound is cut to this tumble (hits at 0, ⅓, ⅔ and the end), so start them together.
    startRef.current?.();
    anim.start(({ finished }) => {
      if (!finished) return;
      setRoll(null);
      landedRef.current?.();
    });
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll?.key]);

  const active = roll ? { tumble: roll.tumble, t } : rolling ? { tumble: spin, t: spinT } : null;
  const liftOut = active ? active.t.interpolate({ inputRange: active.tumble.input, outputRange: active.tumble.lift.map((v) => -v), extrapolate: 'clamp' }) : 0;
  const shadowK = active ? active.t.interpolate({ inputRange: active.tumble.input, outputRange: active.tumble.lift.map((v) => 1 - Math.min(1, v / bounce) * 0.45), extrapolate: 'clamp' }) : 1;
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        style={{
          position: 'absolute',
          left: size / 2 - side * 0.48,
          width: side * 0.96,
          top: (size + side) / 2 - side * 0.06,
          height: side * 0.2,
          borderRadius: side,
          backgroundColor: '#000',
          opacity: 0.26,
          transform: [{ scaleX: shadowK }, { scaleY: shadowK }],
        }}
      />
      <Animated.View style={{ position: 'absolute', left: (size - side) / 2, top: (size - side) / 2, width: side, height: side, transform: [{ translateY: liftOut }] }}>
        {active ? (
          [1, 2, 3, 4, 5, 6].map((k) => <TumbleSide key={`${roll ? roll.key : 'spin'}-${k}`} n={k} track={active.tumble.sides[k]} input={active.tumble.input} t={active.t} side={side} skin={skin} pics={pics} />)
        ) : (
          <SideArt n={Math.min(6, Math.max(1, value || 1))} skin={skin} size={side} pics={pics} />
        )}
      </Animated.View>
    </View>
  );
}

/** A still die showing `top` facing the player (previews). */
export function StillDie({ top, size, design }: { top: number; size: number; design?: number }) {
  return <SideArt n={top} skin={skinFor(design)} size={size} />;
}
