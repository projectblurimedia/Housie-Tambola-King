import React, { memo, useMemo, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { LITE_PHONE } from '@/utils/lite';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { currentAppTheme } from '@/theme/colors';

/**
 * Opening scene (owner's pick 2027-01-02, "8 Neon sign — random blast"): a dark wall with turning light rays, the logo
 * flickers on like a neon sign with a pink + cyan glow, then a power surge (flash, two shock rings,
 * sparks) and the 3D Housie balls BLAST out of the logo in every direction at random speeds and
 * sizes, falling and bouncing off the floor and the sides with neon light trails.
 *
 * Built so it can never stutter or break, on any phone:
 * - every picture (logo, its neon glow, the 12 spin frames of each ball, the spark dots) is drawn
 *   ahead of time (assets/opening, made by the scratchpad open2/sheets.cjs + neon.cjs);
 * - every ball's whole flight (gravity + bounces) is worked out ONCE when the screen is measured,
 *   then handed to the native driver as plain keyframes of the one opening timeline — while it
 *   plays, the JS thread does nothing (Home loads meanwhile) and nothing is drawn again;
 * - the flicker is a fixed on / off pattern (no random numbers at play time), so it looks the same
 *   on every phone;
 * - phones with little memory or an old chip get 12 balls, fewer sparks and no trails.
 */

const LOCK = require('../../assets/opening/lock.webp');
const NEON_GLOW = require('../../assets/opening/neonglow.webp');
const SPARK_P = require('../../assets/opening/spark_p.webp');
const SPARK_C = require('../../assets/opening/spark_c.webp');
const BALLS = [
  require('../../assets/opening/ball0.webp'),
  require('../../assets/opening/ball1.webp'),
  require('../../assets/opening/ball2.webp'),
  require('../../assets/opening/ball3.webp'),
  require('../../assets/opening/ball4.webp'),
  require('../../assets/opening/ball5.webp'),
  require('../../assets/opening/ball6.webp'),
  require('../../assets/opening/ball7.webp'),
  require('../../assets/opening/ball8.webp'),
];
/** A shine running left to right across the letters of the name (11 ready-made stills, each only the light
 *  on the letters; cross-faded on the opening timeline — owner, 2027-01-02, in place of the thin light line). */
const SHINE = [
  require('../../assets/opening/shine1.webp'),
  require('../../assets/opening/shine2.webp'),
  require('../../assets/opening/shine3.webp'),
  require('../../assets/opening/shine4.webp'),
  require('../../assets/opening/shine5.webp'),
  require('../../assets/opening/shine6.webp'),
  require('../../assets/opening/shine7.webp'),
  require('../../assets/opening/shine8.webp'),
  require('../../assets/opening/shine9.webp'),
  require('../../assets/opening/shine10.webp'),
  require('../../assets/opening/shine11.webp'),
];
const SHINE_MS = 900;
/** The logo picture's shape (1080 × 601). */
const LOCK_RATIO = 601 / 1080;
/** The glow picture is the logo with 200 px of glow room round it (1480 × 1001). */
const GLOW_W = 1480 / 1080;
const GLOW_RATIO = 1001 / 1480;
const FRAMES = 12;

/** Timings (ms from the start of the opening). */
export const OPEN_MS = {
  flickerFrom: 300,
  flickerTo: 1500,
  surge: 1600,
  flare: 2300,
  /** the whole opening, including the zoom into the app */
  total: 3800,
  exitFrom: 3350,
};

// mulberry32: the same blast on every phone
function rnd(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The neon flicker: on / off per 1/12 s (fixed, so every phone flickers the same way). */
const FLICK = [0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1];
const EPS = 0.5; // ms between the two keyframes of a jump

const Glow = memo(function Glow({ size, color, id, peak = 0.95 }: { size: number; color: string; id: string; peak?: number }) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={peak} />
          <Stop offset="0.45" stopColor={color} stopOpacity={peak * 0.4} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
});

/** The light rays from before (same as Wordmark Rays: 18 wedges, 10 %). */
const LightRays = memo(function LightRays({ size, color }: { size: number; color: string }) {
  const c = size / 2;
  const count = 18;
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = a + Math.PI / count;
    d += `M${c} ${c} L${c + Math.cos(a) * size} ${c + Math.sin(a) * size} L${c + Math.cos(b) * size} ${c + Math.sin(b) * size} Z`;
  }
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <G opacity={0.1}>
        <Path d={d} fill={color} />
      </G>
    </Svg>
  );
});

/** The dark wall (drawn once, never moves). */
const Wall = memo(function Wall() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(6,2,16,0.55)' }]} />;
});

type Flight = { ts: number[]; xs: number[]; ys: number[] };

/** One ball's whole flight, worked out once: gravity, floor and side bounces; keyframes ~20 a second plus every bounce. */
function flight(width: number, height: number, cy: number, r: () => number, R: number, start: number, dur: number): Flight {
  const a = -Math.PI * (0.05 + 0.9 * r()) + (r() < 0.25 ? Math.PI : 0);
  const v = width * (0.9 + r() * 1.6);
  let x = width / 2 + (r() - 0.5) * width * 0.5;
  let y = cy + (r() - 0.5) * height * 0.08;
  let vx = Math.cos(a) * v;
  let vy = Math.sin(a) * v * 1.1 - height * 0.25 * r();
  const g = height * 1.6;
  const floor = height * 0.93;
  const dt = 1 / 60;
  const steps = Math.ceil((dur / 1000) * 60);
  const ts: number[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  const push = (s: number) => {
    ts.push(start + s * dt * 1000);
    xs.push(x - R);
    ys.push(y - R);
  };
  push(0);
  for (let s = 1; s <= steps; s++) {
    vy += g * dt;
    x += vx * dt;
    y += vy * dt;
    let bounced = false;
    if (y > floor - R) {
      y = floor - R;
      vy = -vy * 0.55;
      vx *= 0.85;
      bounced = true;
    }
    if (x < R) {
      x = R;
      vx = -vx * 0.7;
      bounced = true;
    }
    if (x > width - R) {
      x = width - R;
      vx = -vx * 0.7;
      bounced = true;
    }
    if (bounced || s % 3 === 0 || s === steps) push(s);
  }
  return { ts, xs, ys };
}

export function OpeningNeon({ tl, at, width, height, onLoaded }: { /** the logo, its glow and the balls are decoded */ onLoaded?: () => void; tl: Animated.Value; at: (ms: number) => number; width: number; height: number }) {
  const lite = LITE_PHONE;
  const shine = lite ? SHINE.filter((_, k) => k % 2 === 0) : SHINE;
  const T = OPEN_MS;
  const lw = Math.min(width * 0.9, 430);
  const lh = lw * LOCK_RATIO;
  const gw = lw * GLOW_W;
  const gh = gw * GLOW_RATIO;
  const cx = width / 2;
  const cy = height * 0.45;
  const clamp = 'clamp' as const;
  const loaded = useRef(0);
  const need = 2 + (lite ? 12 : 24);
  const one = () => {
    if (++loaded.current === need) onLoaded?.();
  };

  const v = useMemo(() => {
    // the flicker as on / off jumps on the native driver
    const flick = (scale: number) => {
      const inR: number[] = [0, T.flickerFrom - EPS];
      const outR: number[] = [0, 0];
      const step = 1000 / 12;
      for (let k = Math.floor(T.flickerFrom / step); k * step < T.flickerTo; k++) {
        const s = Math.max(T.flickerFrom, k * step);
        const e = Math.min(T.flickerTo, (k + 1) * step);
        const val = FLICK[k % 16] * (0.6 + (0.4 * ((k * 73) % 10)) / 10) * scale;
        inR.push(s, e - EPS);
        outR.push(val, val);
      }
      inR.push(T.flickerTo, T.total);
      outR.push(scale, scale);
      return tl.interpolate({ inputRange: inR.map(at), outputRange: outR, extrapolate: clamp });
    };
    const s0 = T.surge;
    return {
      logoO: flick(1),
      glowO: flick(0.9),
      pinkO: flick(0.35),
      cyanO: flick(0.25),
      // the light rays turn at the same speed as before (one turn in 14 s)
      raysR: tl.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(T.total / 14000) * 360}deg`] }),
      logoS: tl.interpolate({ inputRange: [at(s0), at(s0 + 150), at(s0 + 300)], outputRange: [1, 1.12, 1], extrapolate: clamp }),
      flashO: tl.interpolate({ inputRange: [at(s0 - 140), at(s0), at(s0 + 140)], outputRange: [0, 0.85, 0], extrapolate: clamp }),
      ringPO: tl.interpolate({ inputRange: [at(s0 - 1), at(s0), at(s0 + 500)], outputRange: [0, 0.8, 0], extrapolate: clamp }),
      ringPS: tl.interpolate({ inputRange: [at(s0), at(s0 + 500)], outputRange: [0.13, 1], extrapolate: clamp }),
      ringCS: tl.interpolate({ inputRange: [at(s0), at(s0 + 500)], outputRange: [0.09, 1], extrapolate: clamp }),
      shineO: shine.map((_, k) => {
        const step = SHINE_MS / (shine.length - 1);
        const c = T.flare + k * step;
        return tl.interpolate({ inputRange: [at(c - step), at(c), at(c + step)], outputRange: [0, 1, 0], extrapolate: clamp });
      }),
    };
  }, [tl, at, width, T.flickerFrom, T.flickerTo, T.surge, T.total, T.flare]);

  // sparks flying out with the surge
  const sparks = useMemo(() => {
    const r = rnd(12);
    const n = lite ? 20 : 40;
    const S = 12;
    return Array.from({ length: n }, (_, i) => {
      const a = r() * Math.PI * 2;
      const sp = width * (0.4 + r() * 0.8);
      const ts: number[] = [];
      const xs: number[] = [];
      const ys: number[] = [];
      for (let k = 0; k <= 8; k++) {
        const e = k / 8;
        const d = (sp * (1 - Math.exp(-e * 3))) / 3;
        ts.push(at(T.surge + e * 1000));
        xs.push(cx + Math.cos(a) * d - S / 2);
        ys.push(cy + Math.sin(a) * d * 0.8 + e * e * height * 0.1 - S / 2);
      }
      return {
        i,
        src: i % 2 ? SPARK_P : SPARK_C,
        S,
        tx: tl.interpolate({ inputRange: ts, outputRange: xs, extrapolate: clamp }),
        ty: tl.interpolate({ inputRange: ts, outputRange: ys, extrapolate: clamp }),
        o: tl.interpolate({ inputRange: [at(T.surge - 1), at(T.surge), at(T.surge + 1000)], outputRange: [0, 1, 0], extrapolate: clamp }),
      };
    });
  }, [tl, at, lite, width, height, cx, cy, T.surge]);

  // the balls: each one's flight worked out once, then played by the native driver
  const R0 = Math.round(width * 0.05);
  const BS = R0 * 2;
  const balls = useMemo(() => {
    const r = rnd(31);
    const count = lite ? 12 : 24;
    const list = Array.from({ length: count }, (_, i) => {
      const k = 0.72 + r() * 0.55;
      const delay = r() * 140;
      const start = T.surge + delay;
      const dur = T.total - start;
      const dir = r() < 0.5 ? -1 : 1;
      const phase = Math.floor(r() * FRAMES);
      const f = flight(width, height, cy, r, R0 * k, start, dur);
      const xs = f.xs.map((x) => x + R0 * k - R0); // keep the scaled ball centred on its path
      const ys = f.ys.map((y) => y + R0 * k - R0);
      const tsA = f.ts.map(at);
      // spin: step through the 12 frames (jumps, no blending), ~17 frames a second
      const fps = 17;
      const fIn: number[] = [at(start)];
      const fOut: number[] = [-phase * BS];
      const nFrames = Math.floor((dur / 1000) * fps);
      for (let s = 1; s <= nFrames; s++) {
        const tt = start + (s * 1000) / fps;
        const fr = (((phase + s * dir) % FRAMES) + FRAMES) % FRAMES;
        fIn.push(at(tt - EPS), at(tt));
        fOut.push(fOut[fOut.length - 1], -fr * BS);
      }
      const trails = lite
        ? []
        : [1, 2].map((j) => {
            const lag = j * 35;
            const ins = f.ts.map((t0) => Math.min(T.total, t0 + lag)).map(at);
            // keep the keyframes strictly rising after the clamp at the end
            for (let q = 1; q < ins.length; q++) if (ins[q] <= ins[q - 1]) ins[q] = ins[q - 1] + 1e-7;
            const TS = BS * k * (1.2 - j * 0.15) * 1.4;
            // centred on the ball: its centre is f.xs + R0·k
            const shift = R0 * k - TS / 2;
            return {
              j,
              TS,
              src: j % 2 ? SPARK_P : SPARK_C,
              tx: tl.interpolate({ inputRange: ins, outputRange: f.xs.map((x) => x + shift), extrapolate: clamp }),
              ty: tl.interpolate({ inputRange: ins, outputRange: f.ys.map((y) => y + shift), extrapolate: clamp }),
              o: tl.interpolate({ inputRange: [at(start + lag - 1), at(start + lag)], outputRange: [0, j === 1 ? 0.5 : 0.3], extrapolate: clamp }),
            };
          });
      return {
        i,
        k,
        sheet: BALLS[i % BALLS.length],
        tx: tl.interpolate({ inputRange: tsA, outputRange: xs, extrapolate: clamp }),
        ty: tl.interpolate({ inputRange: tsA, outputRange: ys, extrapolate: clamp }),
        sc: tl.interpolate({ inputRange: [at(start), at(start + 120)], outputRange: [0.4 * k, k], extrapolate: clamp }),
        o: tl.interpolate({ inputRange: [at(start - 1), at(start)], outputRange: [0, 1], extrapolate: clamp }),
        fx: tl.interpolate({ inputRange: fIn, outputRange: fOut, extrapolate: clamp }),
        trails,
      };
    });
    // small (far) balls behind the big (near) ones
    return list.sort((p, q) => p.k - q.k);
  }, [tl, at, lite, width, height, cy, R0, BS, T.surge, T.total]);

  // The rays always reach past the farthest corner, whatever the phone's shape, while they turn (they were a fixed
  // 1000 square: too small for tall screens). Drawn small and enlarged, so they never make a huge texture.
  const RD = 320;
  const reach = Math.hypot(width / 2, Math.max(cy, height - cy)) + 24;
  const raysScale = (reach * 2) / RD;
  const RP = width * 0.92;
  const RC = width * 0.66;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Wall />

      {/* the light rays as before (18 soft beams in the theme's ray colour, drawn once, only turning) */}
      <Animated.View renderToHardwareTextureAndroid style={{ position: 'absolute', left: cx - RD / 2, top: cy - RD / 2, width: RD, height: RD, transform: [{ rotate: v.raysR }, { scale: raysScale }] }}>
        <LightRays size={RD} color={currentAppTheme().ray} />
      </Animated.View>

      {/* pink + cyan neon glow round the logo, flickering with it */}
      <Animated.View style={{ position: 'absolute', left: cx - 80, top: cy - 80, opacity: v.pinkO, transform: [{ scale: (width * 1.2) / 160 }] }}>
        <Glow size={160} color="#EC4899" id="onPink" />
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: cx - 80, top: cy - 80, opacity: v.cyanO, transform: [{ scale: (width * 0.8) / 160 }] }}>
        <Glow size={160} color="#22D3EE" id="onCyan" />
      </Animated.View>

      {/* shock rings of the power surge */}
      <Animated.View
        style={{ position: 'absolute', left: cx - RP, top: cy - RP, width: RP * 2, height: RP * 2, borderRadius: RP, borderWidth: 3, borderColor: '#F472B6', opacity: v.ringPO, transform: [{ scale: v.ringPS }] }}
      />
      <Animated.View
        style={{ position: 'absolute', left: cx - RC, top: cy - RC, width: RC * 2, height: RC * 2, borderRadius: RC, borderWidth: 3, borderColor: '#22D3EE', opacity: v.ringPO, transform: [{ scale: v.ringCS }] }}
      />

      {sparks.map((s) => (
        <Animated.View key={s.i} style={{ position: 'absolute', left: 0, top: 0, opacity: s.o, transform: [{ translateX: s.tx }, { translateY: s.ty }] }}>
          <Image source={s.src} style={{ width: s.S, height: s.S }} fadeDuration={0} />
        </Animated.View>
      ))}

      {/* the logo with its neon glow; it pops with the surge */}
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: cy - gh / 2, opacity: v.glowO, transform: [{ scale: v.logoS }] }}>
        <Image source={NEON_GLOW} onLoad={one} style={{ width: gw, height: gh }} fadeDuration={0} />
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: cy - lh / 2, opacity: v.logoO, transform: [{ scale: v.logoS }] }}>
        <Image source={LOCK} onLoad={one} style={{ width: lw, height: lh }} fadeDuration={0} />
      </Animated.View>

      {/* light trails, then the balls */}
      {balls.map((b) =>
        b.trails.map((tr) => (
          <Animated.View key={`t${b.i}-${tr.j}`} style={{ position: 'absolute', left: 0, top: 0, opacity: tr.o, transform: [{ translateX: tr.tx }, { translateY: tr.ty }] }}>
            <Image source={tr.src} style={{ width: tr.TS, height: tr.TS }} fadeDuration={0} />
          </Animated.View>
        )),
      )}
      {balls.map((b) => (
        <Animated.View
          key={b.i}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: BS,
            height: BS,
            overflow: 'hidden',
            opacity: b.o,
            transform: [{ translateX: b.tx }, { translateY: b.ty }, { scale: b.sc }],
          }}
        >
          <Animated.View style={{ width: BS * FRAMES, height: BS, transform: [{ translateX: b.fx }] }}>
            <Image source={b.sheet} onLoad={one} style={{ width: BS * FRAMES, height: BS }} fadeDuration={0} />
          </Animated.View>
        </Animated.View>
      ))}

      {/* flash of the power surge */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFF6DC', opacity: v.flashO }]} />

      {/* the shine running across the name, left to right */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: cy - lh / 2, height: lh, transform: [{ scale: v.logoS }] }}>
        <View style={{ width: lw, height: lh }}>
        {shine.map((src, k) => (
          <Animated.Image key={k} source={src} fadeDuration={0} style={{ position: 'absolute', left: 0, top: 0, width: lw, height: lh, opacity: v.shineO[k] }} />
        ))}
        </View>
      </Animated.View>
    </View>
  );
}

/** The opening's pictures, so they can be decoded before it starts. */
export const OPENING_IMAGES = [LOCK, NEON_GLOW, SPARK_P, SPARK_C, ...BALLS, ...SHINE];
