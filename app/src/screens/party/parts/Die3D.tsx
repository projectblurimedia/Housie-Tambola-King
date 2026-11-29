import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

/**
 * The die (owner, 2026-11-29: picked die 7 "Ludo Flat" + animation A "Classic tumble" from the
 * dice gallery). Drawn in code: every side is a flat drawing (rounded square + pips); the 3D tumble
 * turns those sides natively (see QuarterTurn), so it stays smooth while the game is busy. It lands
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
const SideArt = React.memo(function SideArt({ n, skin, size }: { n: number; skin: DieSkin; size: number }) {
  const gid = useRef(`dieside${++dieSeq}`).current;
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

// ---------------------------------------------------------------- the tumble as quarter turns
/**
 * The roll is a run of quarter turns (forward, back, left, right), like a die tumbling over its
 * edges. During one quarter turn only two sides show: the one leaving and the one coming in, each
 * a flat drawing turned in 3D with translate + rotate. All of it runs on the native animation
 * driver (one Animated value), so the game's own work can never freeze the die mid-roll.
 */
type Dir = 'fwd' | 'back' | 'right' | 'left';
type Orient = { F: number; B: number; T: number; D: number; L: number; R: number };
const turnCube = (o: Orient, d: Dir): Orient => {
  switch (d) {
    case 'fwd': // top comes to the front
      return { ...o, F: o.T, T: o.B, B: o.D, D: o.F };
    case 'back': // bottom comes to the front
      return { ...o, F: o.D, D: o.B, B: o.T, T: o.F };
    case 'right': // left comes to the front
      return { ...o, F: o.L, L: o.B, B: o.R, R: o.F };
    default: // right comes to the front
      return { ...o, F: o.R, R: o.B, B: o.L, L: o.F };
  }
};
const UNDO: Record<Dir, Dir> = { fwd: 'back', back: 'fwd', right: 'left', left: 'right' };
type Step = { dir: Dir; leave: number; enter: number };

/** Quarter turns that end with `value` facing the player (worked out backwards from the end). */
function planRoll(value: number, count: number): Step[] {
  const v = Math.min(6, Math.max(1, value || 1));
  const others = [1, 2, 3, 4, 5, 6].filter((x) => x !== v && x !== 7 - v);
  const top = others[Math.floor(Math.random() * others.length)];
  const side = others.filter((x) => x !== top && x !== 7 - top)[Math.random() < 0.5 ? 0 : 1];
  const dirs: Dir[] = [];
  const all: Dir[] = ['fwd', 'back', 'right', 'left'];
  for (let i = 0; i < count; i++) {
    const prev = dirs[i - 1];
    // Never undo the last turn, and switch axis now and then so it tumbles, not just flips.
    const pool = all.filter((d) => d !== (prev ? UNDO[prev] : undefined) && (i % 3 !== 2 || !prev || (d === 'fwd' || d === 'back') !== (prev === 'fwd' || prev === 'back')));
    dirs.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  let o: Orient = { F: v, B: 7 - v, T: top, D: 7 - top, L: side, R: 7 - side };
  const orients: Orient[] = [o];
  for (let i = count - 1; i >= 0; i--) {
    o = turnCube(o, UNDO[dirs[i]]);
    orients.unshift(o);
  }
  return dirs.map((dir, i) => ({ dir, leave: orients[i].F, enter: orients[i + 1].F }));
}

const SAMPLES = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => k / 8);
const PERSPECTIVE = 520;

/** The two sides of quarter turn `i` (t from i to i + 1), positioned and turned natively. */
function QuarterTurn({ step, i, t, side, half, skin }: { step: Step; i: number; t: Animated.Value; side: number; half: number; skin: DieSkin }) {
  const input = SAMPLES.map((k) => i + k);
  const vis = t.interpolate({ inputRange: [i - 0.001, i, i + 1, i + 1.001], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  const sin = SAMPLES.map((k) => Math.sin((k * Math.PI) / 2));
  const cos = SAMPLES.map((k) => Math.cos((k * Math.PI) / 2));
  const deg = (a: number[]) => t.interpolate({ inputRange: input, outputRange: a.map((x) => `${x}deg`), extrapolate: 'clamp' });
  const px = (a: number[]) => t.interpolate({ inputRange: input, outputRange: a, extrapolate: 'clamp' });
  const vertical = step.dir === 'fwd' || step.dir === 'back';
  // Leaving side: turns away (0 → ±90°) and slides out by half·sin. Entering side: ∓90 → 0 and slides in from half·cos.
  const sgn = step.dir === 'fwd' || step.dir === 'left' ? -1 : 1;
  const leaveRot = deg(SAMPLES.map((k) => sgn * 90 * k));
  const enterRot = deg(SAMPLES.map((k) => -sgn * 90 * (1 - k)));
  const away = step.dir === 'fwd' || step.dir === 'right' ? 1 : -1;
  const leaveMove = px(sin.map((s) => away * half * s));
  const enterMove = px(cos.map((c) => -away * half * c));
  const leaveShade = t.interpolate({ inputRange: [i, i + 1], outputRange: [0, 0.5], extrapolate: 'clamp' });
  const enterShade = t.interpolate({ inputRange: [i, i + 1], outputRange: [0.5, 0], extrapolate: 'clamp' });
  const face = (n: number, rot: Animated.AnimatedInterpolation<string>, move: Animated.AnimatedInterpolation<number>, shade: Animated.AnimatedInterpolation<number>) => (
    <Animated.View
      style={{
        position: 'absolute',
        width: side,
        height: side,
        opacity: vis,
        backfaceVisibility: 'hidden',
        transform: vertical ? [{ perspective: PERSPECTIVE }, { translateY: move }, { rotateX: rot }] : [{ perspective: PERSPECTIVE }, { translateX: move }, { rotateY: rot }],
      }}
    >
      <SideArt n={n} skin={skin} size={side} />
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: side * 0.17, backgroundColor: '#000', opacity: shade }} />
    </Animated.View>
  );
  return (
    <>
      {face(step.leave, leaveRot, leaveMove, leaveShade)}
      {face(step.enter, enterRot, enterMove, enterShade)}
    </>
  );
}

// ---------------------------------------------------------------- the die in play
const STEPS = 7;
const ROLL_MS = 1300;
/** While waiting for the server: endless forward tumble over four sides. */
const SPIN_RING: Step[] = [1, 3, 6, 4].map((n, i, a) => ({ dir: 'fwd' as Dir, leave: n, enter: a[(i + 1) % 4] }));

/**
 * The die in play (owner, 2026-11-29: die 7 + animation A from the dice gallery), in a
 * `size` × `size` box with its shadow. `rolling` = tumbling in the air while the server answers;
 * a new `rollKey` = the classic tumble — quarter turns slowing down, two bounces — landing flat on
 * `value` facing the player. Each board design has its own skin (`design`).
 */
export function Die3D({ value, rollKey, rolling, size, design, onLanded }: { value: number; rollKey?: number; rolling: boolean; size: number; design?: number; onLanded?: () => void }) {
  const skin = skinFor(design);
  const side = Math.round(size * 0.58);
  const half = side / 2;
  const t = useRef(new Animated.Value(0)).current;
  const spinT = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const [plan, setPlan] = useState<Step[] | null>(null);
  const [planKey, setPlanKey] = useState(0);
  const first = useRef(true);
  const landedRef = useRef(onLanded);
  landedRef.current = onLanded;

  // Waiting: tumble in the air.
  useEffect(() => {
    if (!rolling || plan) return;
    spinT.setValue(0);
    Animated.timing(lift, { toValue: side * 0.35, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.timing(spinT, { toValue: 4, duration: 560, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [rolling, plan, spinT, lift, side]);

  useEffect(() => {
    if (!rolling && !plan) Animated.timing(lift, { toValue: 0, duration: 160, useNativeDriver: true }).start();
  }, [rolling, plan, lift]);

  // The result: plan the quarter turns that end on the number…
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!rollKey) return;
    t.setValue(0);
    setPlan(planRoll(value, STEPS));
    setPlanKey((k) => k + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  // …then play them (after they are drawn), with two bounces on the pad.
  useEffect(() => {
    if (!plan) return;
    const anim = Animated.parallel([
      Animated.timing(t, { toValue: STEPS, duration: ROLL_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(lift, { toValue: side * 0.55, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: side * 0.3, duration: 190, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: 0, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: side * 0.1, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: 0, duration: 110, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    anim.start(({ finished }) => {
      if (!finished) return;
      setPlan(null);
      landedRef.current?.();
    });
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);

  const up = lift.interpolate({ inputRange: [0, side * 0.6], outputRange: [1, 0.55], extrapolate: 'clamp' });
  const centre = { position: 'absolute' as const, left: (size - side) / 2, top: (size - side) / 2, width: side, height: side };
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
          opacity: up.interpolate({ inputRange: [0.55, 1], outputRange: [0.12, 0.28] }),
          transform: [{ scaleX: up }],
        }}
      />
      <Animated.View style={[centre, { transform: [{ translateY: Animated.multiply(lift, -1) }] }]}>
        {plan ? (
          plan.map((step, i) => <QuarterTurn key={`${planKey}-${i}`} step={step} i={i} t={t} side={side} half={half} skin={skin} />)
        ) : rolling ? (
          SPIN_RING.map((step, i) => <QuarterTurn key={`spin-${i}`} step={step} i={i} t={spinT} side={side} half={half} skin={skin} />)
        ) : (
          <SideArt n={Math.min(6, Math.max(1, value || 1))} skin={skin} size={side} />
        )}
      </Animated.View>
    </View>
  );
}

/** A still die showing `top` facing the player (previews). */
export function StillDie({ top, size, design }: { top: number; size: number; design?: number }) {
  return <SideArt n={top} skin={skinFor(design)} size={size} />;
}
