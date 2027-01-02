import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Dimensions, Image, type ImageStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { playCelebrationSound, stopCelebrationSound } from '@/services/sounds';
import { FPS, REC_STRIDE, SCENE_BY_CODE, record, type Kind, type Rec, type Recorded } from './sim';
import { LITE_PHONE } from '@/utils/lite';
import { fxOf } from './sprites';
import { backSpecs, BackPiece, posterBack } from './backs';

/* ── particle drawings: unit size (s = 1) centred at 0,0 ── */
const VB: Partial<Record<Kind, number>> = { balloon: 5, rocket: 5, streak: 0, ring: 2 };
const half = (k: Kind) => (VB[k] ?? 3) / 2;
const id = (p: string, c: string) => `${p}${c.replace('#', '')}`;
const heartD = 'M0 .35C-1.1 -.35 -.45 -1.05 0 -.45C.45 -1.05 1.1 -.35 0 .35Z';
const starD = (() => {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 0.45 : 1;
    d += `${k ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
  }
  return d + 'Z';
})();
const ribbonD = (() => {
  let d = '';
  for (let k = 0; k <= 12; k++) d += `${k ? 'L' : 'M'}${(-1.6 + k * 0.27).toFixed(2)} ${(Math.sin(k * 0.9) * 0.45).toFixed(3)}`;
  return d;
})();

/** The drawing of one particle kind (in its own unit box). */
export function drawPart(k: Kind, c: string): React.ReactNode {
  switch (k) {
    case 'spark':
    case 'glit':
      return (
        <>
          <Defs>
            <RadialGradient id={id('gl', c)} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffffff" stopOpacity={1} />
              <Stop offset="0.22" stopColor={c} stopOpacity={0.9} />
              <Stop offset="0.55" stopColor={c} stopOpacity={0.28} />
              <Stop offset="1" stopColor={c} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={0} cy={0} r={1} fill={`url(#${id('gl', c)})`} />
        </>
      );
    case 'smoke':
    case 'cloud':
      return (
        <>
          <Defs>
            <RadialGradient id={id('sf', c)} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={c} stopOpacity={0.7} />
              <Stop offset="0.5" stopColor={c} stopOpacity={0.32} />
              <Stop offset="1" stopColor={c} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={0} cy={0} r={1} fill={`url(#${id('sf', c)})`} />
        </>
      );
    case 'ring':
      return <Circle cx={0} cy={0} r={0.96} stroke={c} strokeOpacity={0.7} strokeWidth={0.035} fill="none" />;
    case 'coin':
      return (
        <>
          <Defs>
            <RadialGradient id="coinG" cx="-0.3" cy="-0.3" r="1.3" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#fff6c8" />
              <Stop offset="0.45" stopColor="#ffc933" />
              <Stop offset="1" stopColor="#b37400" />
            </RadialGradient>
          </Defs>
          <Circle cx={0} cy={0} r={1} fill="url(#coinG)" />
          <Circle cx={0} cy={0} r={0.72} stroke="#fff1a8" strokeWidth={0.12} fill="none" />
          <Path d={starD} fill="#a86a00" transform="scale(0.42)" />
        </>
      );
    case 'petal':
      return (
        <>
          <Defs>
            <LinearGradient id={id('pt', c)} x1="0" y1="-1" x2="0" y2="1" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffd1de" />
              <Stop offset="1" stopColor={c} />
            </LinearGradient>
          </Defs>
          <Path d="M0 -1C.9 -.5 .7 .8 0 1C-.7 .8 -.9 -.5 0 -1Z" fill={`url(#${id('pt', c)})`} />
        </>
      );
    case 'heart':
      return (
        <>
          <Defs>
            <RadialGradient id={id('ht', c)} cx="-0.3" cy="-0.4" r="1.2" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffd6e2" />
              <Stop offset="0.45" stopColor={c} />
              <Stop offset="1" stopColor="#7a0026" />
            </RadialGradient>
          </Defs>
          <Path d={heartD} fill={`url(#${id('ht', c)})`} transform="translate(0 .35) scale(1.25)" />
        </>
      );
    case 'conf':
      return (
        <>
          <Rect x={-1} y={-0.45} width={2} height={0.9} fill={c} />
          <Rect x={-1} y={-0.45} width={2} height={0.2} fill="#ffffff" opacity={0.35} />
        </>
      );
    case 'ribbon':
      return <Path d={ribbonD} stroke={c} strokeWidth={0.35} strokeLinecap="round" fill="none" />;
    case 'balloon':
      return (
        <>
          <Defs>
            <RadialGradient id={id('bl', c)} cx="-0.35" cy="-0.45" r="1.4" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="0.25" stopColor={c} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0.55} />
            </RadialGradient>
          </Defs>
          <Path d="M0 1.2Q.3 1.8 0 2.4" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={0.06} fill="none" />
          <Ellipse cx={0} cy={0} rx={0.85} ry={1.1} fill={c} />
          <Ellipse cx={0} cy={0} rx={0.85} ry={1.1} fill={`url(#${id('bl', c)})`} />
          <Path d="M-.15 1.2L.15 1.2L0 1.05Z" fill={c} />
        </>
      );
    case 'star5':
      return <Path d={starD} fill={c} />;
    case 'gem':
      return (
        <>
          <Path d="M-1 -.3L-.5 -.8L.5 -.8L1 -.3L0 1Z" fill={c} />
          <Path d="M-.5 -.8L0 -.3L-1 -.3Z" fill="#ffffff" opacity={0.45} />
          <Path d="M-1 -.3L1 -.3" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={0.08} />
        </>
      );
    case 'drop':
      return (
        <>
          <Defs>
            <RadialGradient id={id('dr', c)} cx="-0.25" cy="-0.1" r="1" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#fffbe0" />
              <Stop offset="0.4" stopColor={c} />
              <Stop offset="1" stopColor="#a86a00" />
            </RadialGradient>
          </Defs>
          <Path d="M0 -1.3C.6 -.3 .8 .2 .8 .4A.8 .8 0 0 1 -.8 .4C-.8 .2 -.6 -.3 0 -1.3Z" fill={`url(#${id('dr', c)})`} />
        </>
      );
    case 'fly':
      return (
        <>
          {[-1, 1].map((d) => (
            <G key={d}>
              <Ellipse cx={d * 0.55} cy={-0.25} rx={0.55} ry={0.45} fill={c} transform={`rotate(${d * 28.6} ${d * 0.55} -0.25)`} />
              <Ellipse cx={d * 0.4} cy={0.35} rx={0.35} ry={0.32} fill={c} opacity={0.75} transform={`rotate(${-d * 28.6} ${d * 0.4} 0.35)`} />
              <Circle cx={d * 0.6} cy={-0.35} r={0.12} fill="#ffffff" opacity={0.6} />
            </G>
          ))}
          <Rect x={-0.07} y={-0.6} width={0.14} height={1.2} rx={0.07} fill="#2a1440" />
        </>
      );
    case 'rocket':
      return (
        <>
          <Defs>
            <RadialGradient id="rkF" cx="0" cy="1.2" r="0.8" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="0.3" stopColor="#ff8a3d" stopOpacity={0.9} />
              <Stop offset="1" stopColor="#ff8a3d" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={0} cy={1.25} rx={0.6} ry={0.95} fill="url(#rkF)" />
          <Path d="M0 -1.4Q.6 -.4 .45 .6L-.45 .6Q-.6 -.4 0 -1.4Z" fill="#f1f5f9" />
          <Path d="M-.45 .2L-.85 .9L-.4 .6ZM.45 .2L.85 .9L.4 .6Z" fill="#ef4444" />
          <Circle cx={0} cy={-0.45} r={0.2} fill="#38bdf8" />
        </>
      );
    default:
      return null;
  }
}

/** Streak: a glowing line pointing right, unit length 7, head at the right end. */
function drawStreak(c: string) {
  return (
    <>
      <Defs>
        <LinearGradient id={id('sk', c)} x1="0" y1="0" x2="7" y2="0" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c} stopOpacity={0} />
          <Stop offset="0.75" stopColor={c} stopOpacity={0.95} />
          <Stop offset="1" stopColor="#ffffff" />
        </LinearGradient>
        <RadialGradient id={id('gl', c)} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#ffffff" />
          <Stop offset="0.25" stopColor={c} stopOpacity={0.85} />
          <Stop offset="1" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={-0.25} width={7} height={0.5} rx={0.25} fill={`url(#${id('sk', c)})`} />
      <Circle cx={6.8} cy={0} r={1} fill={`url(#${id('gl', c)})`} transform="translate(6.8 0) scale(1 1) translate(-6.8 0)" />
    </>
  );
}

/* ── frames → animated tracks ── */
type Track = { times: number[]; x: number[]; y: number[]; a: number[]; rot: number[]; sc: number[]; sx: number[]; box: [number, number] };
const SPARK_BOOST = 1.35;

/** Turns a recorded particle into per-frame view transforms (box top-left x / y, rotation in degrees, scale, scaleX). */
function toTrack(r: Rec, sx0: number, sy0: number, dur: number): Track {
  const n = r.f.length / REC_STRIDE;
  const T: Track = { times: [], x: [], y: [], a: [], rot: [], sc: [], sx: [], box: [0, 0] };
  const m = Math.min(sx0, sy0);
  const s = r.s * m;
  let prevRot = 0;
  for (let j = 0; j < n; j++) {
    const o = j * REC_STRIDE;
    const px = r.f[o] * sx0;
    const py = r.f[o + 1] * sy0;
    const a = r.f[o + 2];
    const rot = r.f[o + 3];
    const grow = r.f[o + 4];
    const flip = r.f[o + 5];
    T.times.push((r.t0 + j / FPS) / dur);
    T.a.push(a);
    if (r.k === 'streak') {
      const vx = r.f[o + 6] * sx0;
      const vy = r.f[o + 7] * sy0;
      const sp = Math.hypot(vx, vy) + 1e-3;
      let ang = (Math.atan2(vy, vx) * 180) / Math.PI;
      if (j) while (ang - prevRot > 180) ang -= 360;
      if (j) while (ang - prevRot < -180) ang += 360;
      prevRot = ang;
      const Lb = s * 7;
      const L = Math.min(Lb, sp * 0.09);
      const cx = px - (vx / sp) * (L / 2);
      const cy = py - (vy / sp) * (L / 2);
      T.box = [Lb, s * 2];
      T.x.push(cx - Lb / 2);
      T.y.push(cy - s);
      T.rot.push(ang);
      T.sc.push(1);
      T.sx.push(Math.max(0.05, L / Lb));
    } else {
      const boost = r.k === 'spark' || r.k === 'glit' ? SPARK_BOOST : 1;
      const box = 2 * half(r.k) * s * boost;
      T.box = [box, box];
      T.x.push(px - box / 2);
      T.y.push(py - box / 2);
      T.rot.push((rot * 180) / Math.PI);
      T.sc.push(grow);
      T.sx.push(flip);
    }
  }
  return T;
}

/** Only the keyframes that matter: points a straight line already passes through (within `eps`) are dropped. The
 *  native driver walks through the keyframes of every moving value on every frame, so fewer = smoother. */
function thin(times: number[], vals: number[], eps: number): [number[], number[]] {
  const n = vals.length;
  if (n < 3) return [times, vals];
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop() as [number, number];
    let worst = eps;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const line = vals[a] + ((vals[b] - vals[a]) * (times[i] - times[a])) / (times[b] - times[a] || 1);
      const off = Math.abs(vals[i] - line);
      if (off > worst) {
        worst = off;
        at = i;
      }
    }
    if (at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return [times.filter((_, i) => keep[i]), vals.filter((_, i) => keep[i])];
}
/** A moving value, or a plain number when it never changes (nothing to work out while playing). */
function channel(t: Animated.Value, times: number[], vals: number[], eps: number) {
  const first = vals[0];
  if (vals.every((v) => Math.abs(v - first) <= eps)) return first;
  const [a, b] = thin(times, vals, eps);
  return interp(t, a, b, false);
}

function interp(t: Animated.Value, times: number[], vals: number[], hide: boolean) {
  const inR: number[] = [];
  const outR: number[] = [];
  const first = times[0];
  const last = times[times.length - 1];
  if (hide && first > 0.0005) {
    inR.push(0, first - 0.0004);
    outR.push(0, 0);
  }
  let prev = -1;
  for (let i = 0; i < times.length; i++) {
    const tt = Math.min(1, times[i]);
    if (tt <= prev) continue;
    inR.push(tt);
    outR.push(vals[i]);
    prev = tt;
    if (tt >= 1) break;
  }
  if (hide && last + 0.0004 < 1) {
    inR.push(last + 0.0004, 1);
    outR.push(0, 0);
  }
  if (inR.length === 1) {
    inR.push(inR[0] + 0.0001);
    outR.push(outR[0]);
  }
  return t.interpolate({ inputRange: inR, outputRange: outR, extrapolate: 'clamp' });
}

const RecPiece = memo(function RecPiece({ r, t, sx0, sy0, dur }: { r: Rec; t: Animated.Value; sx0: number; sy0: number; dur: number }) {
  const T = useMemo(() => toTrack(r, sx0, sy0, dur), [r, sx0, sy0, dur]);
  const a = useMemo(() => {
    const rot0 = T.rot[0];
    const turns = T.rot.some((v) => Math.abs(v - rot0) > 1);
    const [rt, rv] = turns ? thin(T.times, T.rot, 2) : [[], []];
    let flap: Animated.AnimatedInterpolation<number> | number = 1;
    if (r.k === 'fly' && r.fl) {
      // Wings beat faster than the recorded frames: their own track on the same clock.
      const start = T.times[0];
      const end = T.times[T.times.length - 1];
      const pts = Math.min(160, Math.max(8, Math.round(((end - start) * dur * r.fl) / 0.8)));
      const ins: number[] = [];
      const outs: number[] = [];
      for (let k = 0; k <= pts; k++) {
        const tt = start + ((end - start) * k) / pts;
        ins.push(tt);
        outs.push(0.2 + 0.8 * Math.abs(Math.cos((tt * dur - r.t0) * r.fl + (r.ph || 0))));
      }
      flap = t.interpolate({ inputRange: ins, outputRange: outs, extrapolate: 'clamp' });
    }
    return {
      x: channel(t, T.times, T.x, 0.6),
      y: channel(t, T.times, T.y, 0.6),
      op: interp(t, ...thin(T.times, T.a, 0.03), true),
      rot: turns ? t.interpolate({ inputRange: rt.map((v) => Math.min(1, v)).map((v, i, l) => (i && v <= l[i - 1] ? l[i - 1] + 1e-6 : v)), outputRange: rv.map((v) => `${v.toFixed(1)}deg`), extrapolate: 'clamp' }) : `${rot0.toFixed(1)}deg`,
      sc: channel(t, T.times, T.sc, 0.015),
      sx: channel(t, T.times, T.sx, 0.03),
      flap,
    };
  }, [T, t, r, dur]);
  const [bw, bh] = T.box;
  const fx = fxOf(r.k, r.c);
  const move = [{ translateX: a.x }, { translateY: a.y }, ...(a.rot === '0.0deg' ? [] : [{ rotate: a.rot }]), ...(a.sc === 1 ? [] : [{ scale: a.sc }]), ...(a.sx === 1 ? [] : [{ scaleX: a.sx }])];
  // a small ready-made picture (shared by every piece of the same look): moving, fading and growing it costs the
  // phone almost nothing
  if (fx && r.k !== 'fly') {
    return <Animated.Image source={fx.src} fadeDuration={0} style={[{ position: 'absolute', left: 0, top: 0, width: bw, height: bh, opacity: a.op, transform: move } as unknown as ImageStyle, fx.tint ? { tintColor: fx.tint } : null]} />;
  }
  const el = fx ? (
    <Image source={fx.src} fadeDuration={0} style={{ width: bw, height: bh }} />
  ) :
    r.k === 'streak' ? (
      <Svg width={bw} height={bh} viewBox="0 -1 7 2" preserveAspectRatio="none">
        {drawStreak(r.c)}
      </Svg>
    ) : (
      <Svg width={bw} height={bh} viewBox={`${-half(r.k)} ${-half(r.k)} ${half(r.k) * 2} ${half(r.k) * 2}`}>
        {drawPart(r.k, r.c)}
      </Svg>
    );
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: bw, height: bh, opacity: a.op, transform: move as never }}
    >
      {r.k === 'fly' ? <Animated.View style={{ width: bw, height: bh, transform: [{ scaleX: a.flap }] }}>{el}</Animated.View> : el}
    </Animated.View>
  );
});

/** A bolt (lightning) drawn where it struck, flickering out. */
const BoltPiece = memo(function BoltPiece({ r, t, sx0, sy0, dur }: { r: Rec; t: Animated.Value; sx0: number; sy0: number; dur: number }) {
  const T = useMemo(() => toTrack(r, sx0, sy0, dur), [r, sx0, sy0, dur]);
  const op = useMemo(() => interp(t, T.times, T.a, true), [T, t]);
  // only as big as the bolt itself (it used to be a picture of the whole screen)
  const px = (r.pts ?? []).map(([x]) => x * sx0);
  const py = (r.pts ?? []).map(([, y]) => y * sy0);
  const x0 = Math.min(...px) - 8;
  const y0 = Math.min(...py) - 8;
  const bw = Math.max(1, Math.max(...px) + 8 - x0);
  const bh = Math.max(1, Math.max(...py) + 8 - y0);
  const pts = px.map((x, i) => `${(x - x0).toFixed(1)},${(py[i] - y0).toFixed(1)}`).join(' ');
  if (!px.length) return null;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x0, top: y0, width: bw, height: bh, opacity: op }}>
      <Svg width={bw} height={bh}>
        <Path d={`M${pts.replace(/ /g, 'L')}`} stroke={r.c} strokeOpacity={0.25} strokeWidth={10} fill="none" strokeLinejoin="round" />
        <Path d={`M${pts.replace(/ /g, 'L')}`} stroke={r.c} strokeOpacity={0.6} strokeWidth={4} fill="none" strokeLinejoin="round" />
        <Path d={`M${pts.replace(/ /g, 'L')}`} stroke="#ffffff" strokeWidth={1.6} fill="none" strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
});

/** The design size the scene is simulated at (keeps the gallery's proportions), and the scale to the view. */
function designSize(w: number, h: number) {
  const W = 300;
  const H = Math.round((300 * h) / w);
  return { W, H, sx: w / W, sy: h / H };
}

const memoRec = new Map<string, Recorded>();
function recorded(code: string, W: number, H: number) {
  const key = `${code}:${W}x${H}`;
  let r = memoRec.get(key);
  if (!r) {
    r = record(code, W, H);
    if (memoRec.size > 24) memoRec.delete(memoRec.keys().next().value as string);
    memoRec.set(key, r);
  }
  return r;
}

/** Work a scene out ahead (a little while after it is chosen / a winner might wear it), so the winner card does not stall. */
export function warmScene(code: string) {
  if (!SCENE_BY_CODE[code]) return;
  const { width, height } = Dimensions.get('window');
  const ds = designSize(width, height);
  recorded(code, ds.W, ds.H);
}

/** The same for a small box (a player's name card). */
export function warmSceneAt(code: string, w: number, h: number) {
  if (!SCENE_BY_CODE[code] || w <= 0 || h <= 0) return;
  const ds = designSize(w, h);
  recorded(code, ds.W, ds.H);
}

/** Scene background (gradient + soft vignette glow) — gallery look. */
export function SceneBg({ code, width, height }: { code: string; width: number; height: number }) {
  const d = SCENE_BY_CODE[code];
  return (
    <>
      <Defs>
        <LinearGradient id={`sb_${code}`} x1="0" y1="0" x2={width * 0.4} y2={height} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={d.bg[0]} />
          <Stop offset="1" stopColor={d.bg[1]} />
        </LinearGradient>
        <RadialGradient id={`sv_${code}`} cx={width / 2} cy={height * 0.45} r={Math.max(width, height) * 0.7} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={d.glow} stopOpacity={0.16} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.35} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill={`url(#sb_${code})`} />
      <Rect x={0} y={0} width={width} height={height} fill={`url(#sv_${code})`} />
    </>
  );
}

/** How long one play of a scene lasts (ms). */
export const sceneMs = (code: string) => Math.round(SCENE_BY_CODE[code].dur * 1000);

/**
 * Plays a scene: the drawn scenery (backs), every recorded particle, flashes and shakes — all on one
 * native-driver clock — with the scene's own sound started at the same moment. Loops (Store preview)
 * or plays once and fades (bare = over the winner card, no background).
 */
export function ScenePlayer({ code, width, height, bare, once, silent, lite, onEnd }: { code: string; width: number; height: number; bare?: boolean; once?: boolean; silent?: boolean; /** a small box: half the pieces */ lite?: boolean; /** once: called when the play has really finished */ onEnd?: () => void }) {
  const t = useRef(new Animated.Value(0)).current;
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const d = SCENE_BY_CODE[code];
  const dur = d.dur;
  const ds = designSize(width, height);
  const rec = useMemo(() => {
    const full = recorded(code, ds.W, ds.H);
    // fewer pieces in a small box and on weak phones (bolts and big rings always stay)
    const every = (lite ? 2 : 1) * (LITE_PHONE ? 2 : 1);
    return every > 1 ? { ...full, recs: full.recs.filter((r, i) => r.k === 'bolt' || r.k === 'ring' || i % every === 0) } : full;
  }, [code, ds.W, ds.H, lite]);
  const backs = useMemo(() => backSpecs(code, width, height), [code, width, height]);
  // Only the pieces of the first moment are built before the start (building all of them first made the
  // winner card wait a second or more); the rest join the running clock a little before their own time.
  // pieces are built a few at a time, well ahead of their moment (owner, 2027-01-01: a big burst — e.g. Pure
  // Black's hit — used to build 100+ pieces in one go and the scene stuck for a moment)
  const countBy = (sec: number) => {
    let n = 0;
    while (n < rec.recs.length && rec.recs[n].t0 <= sec) n++;
    return n;
  };
  const [upToN, setUpToN] = useState(() => Math.min(countBy(0.7), 70));
  // pieces that have faded out leave the screen (they used to keep moving, unseen, until the end)
  const ends = useMemo(() => rec.recs.map((r) => r.t0 + r.f.length / REC_STRIDE / FPS + 0.25), [rec]);
  const [gone, setGone] = useState(0);
  useEffect(() => {
    let alive = true;
    let token = 0;
    let a: Animated.CompositeAnimation | null = null;
    let feed: ReturnType<typeof setInterval> | null = null;
    const runOnce = () => {
      if (!alive) return;
      t.setValue(0);
      const st = Date.now();
      setGone(0);
      let tick = 0;
      if (feed) clearInterval(feed);
      feed = setInterval(() => {
        const el = (Date.now() - st) / 1000;
        const want = countBy(el + 2.2); // everything due in the next 2.2 s
        const must = countBy(el + 0.15); // never late
        setUpToN((n) => (n >= want ? n : Math.max(must, Math.min(want, n + 14))));
        if (++tick % 7 === 0) setGone(el);
        if (el >= dur && feed) clearInterval(feed);
      }, 90);
      // sound and the scene's clock start in the same frame, so every bang / pop lands on its sound
      if (!silent) token = playCelebrationSound(code);
      a = Animated.timing(t, { toValue: 1, duration: dur * 1000, easing: Easing.linear, useNativeDriver: true });
      a.start(({ finished }) => {
        if (finished && !once) runOnce();
        else if (finished && once && alive) endRef.current?.();
      });
    };
    // start once the scene has been drawn on screen (its first frame), not while it is still being built
    const raf = requestAnimationFrame(runOnce);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (feed) clearInterval(feed);
      a?.stop();
      // only my own sound: the winner card's may already be playing
      if (!silent && token) stopCelebrationSound(token);
    };
  }, [code, t, dur, once, silent]); // eslint-disable-line react-hooks/exhaustive-deps
  const shake = useMemo(() => {
    if (!rec.shakes.length) return [];
    const xs: number[] = [0];
    const vx: number[] = [0];
    const vy: number[] = [0];
    let k = 0;
    for (const s of [...rec.shakes].sort((p, q) => p.t - q.t)) {
      for (let i = 0; i < 9; i++) {
        const tt = Math.min(0.999, (s.t + i * 0.035) / dur);
        if (tt <= xs[xs.length - 1]) continue;
        const amp = s.a * Math.min(ds.sx, ds.sy) * Math.exp(-10 * i * 0.035) * (i === 8 ? 0 : 1);
        xs.push(tt);
        vx.push(amp * (((k * 0.618) % 1) - 0.5));
        vy.push(amp * (((k * 0.414 + 0.3) % 1) - 0.5));
        k++;
      }
    }
    xs.push(1);
    vx.push(0);
    vy.push(0);
    return [{ translateX: t.interpolate({ inputRange: xs, outputRange: vx }) }, { translateY: t.interpolate({ inputRange: xs, outputRange: vy }) }];
  }, [rec, t, dur, ds.sx, ds.sy]);
  const endFade = once ? t.interpolate({ inputRange: [0, 0.93, 1], outputRange: [1, 1, 0] }) : 1;
  return (
    <Animated.View pointerEvents="none" style={{ width, height, overflow: 'hidden', opacity: endFade }}>
      {bare ? null : (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <SceneBg code={code} width={width} height={height} />
        </Svg>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: shake }]}>
        {backs.map((s, i) => (
          <BackPiece key={`k${i}`} s={s} t={t} dur={dur} />
        ))}
        {rec.recs.map((r, i) =>
          i >= upToN || ends[i] < gone ? null : r.k === 'bolt' ? <BoltPiece key={i} r={r} t={t} sx0={ds.sx} sy0={ds.sy} dur={dur} /> : <RecPiece key={i} r={r} t={t} sx0={ds.sx} sy0={ds.sy} dur={dur} />,
        )}
      </Animated.View>
      {rec.flashes.map((f, i) => {
        const s = f.t / dur;
        const pk = Math.min(0.85, f.a) * (bare ? 0.55 : 1);
        const pts = [0, 0.04, 0.1, 0.2, 0.35, 0.6];
        const ins = [0, Math.max(0, s - 0.001), ...pts.map((p) => Math.min(1, s + p / dur))];
        const outs = [0, 0, ...pts.map((p) => pk * Math.exp(-9 * p) * (p >= 0.6 ? 0 : 1))];
        const iR: number[] = [];
        const oR: number[] = [];
        ins.forEach((v, j) => {
          if (!iR.length || v > iR[iR.length - 1]) {
            iR.push(v);
            oR.push(outs[j]);
          }
        });
        if (iR[iR.length - 1] < 1) {
          iR.push(1);
          oR.push(0);
        }
        return <Animated.View key={`f${i}`} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: f.c, opacity: t.interpolate({ inputRange: iR, outputRange: oR, extrapolate: 'clamp' }) }]} />;
      })}
    </Animated.View>
  );
}

/* ── still poster (one SVG): the scene at its best moment ── */
function frameAt(r: Rec, time: number) {
  const j = Math.round((time - r.t0) * FPS);
  const n = r.f.length / REC_STRIDE;
  if (j < 0 || j >= n) return null;
  return j * REC_STRIDE;
}

/** The poster as SVG children (for an Svg of width × height). */
export function scenePoster(code: string, width: number, height: number, at?: number) {
  const d = SCENE_BY_CODE[code];
  const ds = designSize(width, height);
  const rec = recorded(code, ds.W, ds.H);
  const tp = at ?? d.poster;
  const m = Math.min(ds.sx, ds.sy);
  const parts: React.ReactNode[] = [];
  rec.recs.forEach((r, i) => {
    const o = frameAt(r, tp);
    if (o == null) return;
    const a = r.f[o + 2];
    if (a < 0.03) return;
    const px = r.f[o] * ds.sx;
    const py = r.f[o + 1] * ds.sy;
    const s = r.s * m;
    if (r.k === 'bolt') {
      const pts = (r.pts ?? []).map(([x, y]) => `${(x * ds.sx).toFixed(1)} ${(y * ds.sy).toFixed(1)}`).join('L');
      parts.push(<Path key={i} d={`M${pts}`} stroke="#ffffff" strokeWidth={1.6} fill="none" opacity={a} />);
      return;
    }
    if (r.k === 'streak') {
      const vx = r.f[o + 6] * ds.sx;
      const vy = r.f[o + 7] * ds.sy;
      const sp = Math.hypot(vx, vy) + 1e-3;
      const L = Math.min(s * 7, sp * 0.09);
      const ang = (Math.atan2(vy, vx) * 180) / Math.PI;
      parts.push(
        <G key={i} opacity={a} transform={`translate(${px} ${py}) rotate(${ang}) translate(${-L} 0) scale(${L / 7} ${s})`}>
          {drawStreak(r.c)}
        </G>,
      );
      return;
    }
    const boost = r.k === 'spark' || r.k === 'glit' ? SPARK_BOOST : 1;
    const sc = s * boost * r.f[o + 4];
    parts.push(
      <G key={i} opacity={a} transform={`translate(${px} ${py}) rotate(${(r.f[o + 3] * 180) / Math.PI}) scale(${sc * r.f[o + 5]} ${sc})`}>
        {drawPart(r.k, r.c)}
      </G>,
    );
  });
  return (
    <>
      <SceneBg code={code} width={width} height={height} />
      {posterBack(code, width, height, tp)}
      {parts}
    </>
  );
}

export const ScenePoster = memo(function ScenePoster({ code, width, height, svgRef }: { code: string; width: number; height: number; svgRef?: React.Ref<Svg> }) {
  const kids = useMemo(() => scenePoster(code, width, height), [code, width, height]);
  return (
    <Svg ref={svgRef} width={width} height={height}>
      {kids}
    </Svg>
  );
});

