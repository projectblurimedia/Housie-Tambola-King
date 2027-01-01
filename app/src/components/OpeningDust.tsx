import React, { memo, useMemo } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import * as Device from 'expo-device';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

/**
 * Opening scene (owner's pick 2027-01-01, "1A Gold dust — burst to you"): swirling gold dust flies
 * together into the logo, the logo lights up with a flash and a shock ring, and 3D Housie balls
 * burst out of it towards the player, spinning as they fly past; then a lens flare and twinkles.
 *
 * Built so it never stutters, on any phone: every picture (logo, dust, the 12 spin frames of each
 * ball) is drawn ahead of time (assets/opening, made by the scratchpad open2/sheets.cjs), and the
 * phone only moves / scales / fades them and steps the spin frames — all from the one opening
 * timeline on the native driver, so nothing runs on the JS thread while it plays (Home loads
 * meanwhile). Phones with little memory or an old chip get fewer balls and dust rings.
 */

const LOCK = require('../../assets/opening/lock.webp');
const DUST_LOGO = require('../../assets/opening/dustlogo.webp');
const DUST = [require('../../assets/opening/dust0.webp'), require('../../assets/opening/dust1.webp'), require('../../assets/opening/dust2.webp')];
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
/** The logo picture's shape (1080 × 601). */
const LOCK_RATIO = 601 / 1080;
const FRAMES = 12;

/** Timings (ms from the start of the opening). */
export const OPEN_MS = {
  dustIn: 100,
  gather: 1600,
  reveal: 1750,
  burst: 1600,
  flare: 2550,
  /** the whole opening, including the zoom into the app */
  total: 3800,
  exitFrom: 3350,
};

/** A lighter opening for phones with little memory or an old chip. */
function isLitePhone(): boolean {
  try {
    const mem = Device.totalMemory ?? 0;
    const year = Device.deviceYearClass ?? 2020;
    return (mem > 0 && mem < 3.2e9) || year < 2018;
  } catch {
    return false;
  }
}

// mulberry32: the same burst on every phone
function rnd(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const easeOut = (q: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, q)), 3);

const Glow = memo(function Glow({ size, color, id }: { size: number; color: string; id: string }) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={0.95} />
          <Stop offset="0.4" stopColor={color} stopOpacity={0.4} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
});

const Sparkle = memo(function Sparkle({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-1 -1 2 2">
      <Path d="M0 -1 Q0.16 -0.16 1 0 Q0.16 0.16 0 1 Q-0.16 0.16 -1 0 Q-0.16 -0.16 0 -1Z" fill="#FFFFFF" />
    </Svg>
  );
});

export function OpeningDust({ tl, at, width, height }: { tl: Animated.Value; at: (ms: number) => number; width: number; height: number }) {
  const lite = useMemo(isLitePhone, []);
  const T = OPEN_MS;
  const lw = Math.min(width * 0.9, 430);
  const lh = lw * LOCK_RATIO;
  const cx = width / 2;
  const cy = height * 0.45;
  const clamp = 'clamp' as const;

  const v = useMemo(() => {
    const r0 = T.reveal;
    return {
      dustLogoO: tl.interpolate({ inputRange: [at(300), at(1300), at(r0 - 80), at(r0 + 250)], outputRange: [0, 0.85, 1, 0], extrapolate: clamp }),
      dustLogoS: tl.interpolate({ inputRange: [at(300), at(r0)], outputRange: [1.22, 1], extrapolate: clamp }),
      lockO: tl.interpolate({ inputRange: [at(r0 - 60), at(r0 + 220)], outputRange: [0, 1], extrapolate: clamp }),
      lockS: tl.interpolate({ inputRange: [at(r0 - 60), at(r0 + 220), at(r0 + 420), at(r0 + 600)], outputRange: [0.9, 1.06, 0.98, 1], extrapolate: clamp }),
      flashO: tl.interpolate({ inputRange: [at(r0 - 40), at(r0 + 40), at(r0 + 420)], outputRange: [0, 0.9, 0], extrapolate: clamp }),
      flashS: tl.interpolate({ inputRange: [at(r0 - 40), at(r0 + 420)], outputRange: [0.3, 2.2], extrapolate: clamp }),
      ringO: tl.interpolate({ inputRange: [at(r0), at(r0 + 60), at(r0 + 620)], outputRange: [0, 0.9, 0], extrapolate: clamp }),
      ringS: tl.interpolate({ inputRange: [at(r0), at(r0 + 620)], outputRange: [0.2, 3.2], extrapolate: clamp }),
      haloO: tl.interpolate({ inputRange: [at(r0), at(r0 + 500), at(T.total)], outputRange: [0, 0.55, 0.6], extrapolate: clamp }),
      flareX: tl.interpolate({ inputRange: [at(T.flare), at(T.flare + 800)], outputRange: [-width * 0.6, width * 0.6], extrapolate: clamp }),
      flareO: tl.interpolate({ inputRange: [at(T.flare), at(T.flare + 400), at(T.flare + 800)], outputRange: [0, 0.85, 0], extrapolate: clamp }),
    };
  }, [tl, at, width, T.reveal, T.total, T.flare]);

  // swirling dust rings that gather into the logo
  const dust = useMemo(() => {
    const n = lite ? 2 : 3;
    return Array.from({ length: n }, (_, k) => {
      const dir = k % 2 ? 1 : -1;
      return {
        k,
        o: tl.interpolate({ inputRange: [at(T.dustIn), at(T.dustIn + 350), at(T.gather - 150), at(T.reveal)], outputRange: [0, 0.95, 0.75, 0], extrapolate: clamp }),
        s: tl.interpolate({ inputRange: [at(T.dustIn), at(T.gather)], outputRange: [1.7 + k * 0.25, 0.32], extrapolate: clamp }),
        r: tl.interpolate({ inputRange: [at(T.dustIn), at(T.reveal)], outputRange: ['0deg', `${dir * (200 + k * 40)}deg`], extrapolate: clamp }),
      };
    });
  }, [tl, at, lite, T.dustIn, T.gather, T.reveal]);

  // 3D balls bursting out of the logo towards the player, then falling through the whole screen in
  // full view (they used to fly off the edges at once and fade, so nothing was seen falling)
  const R0 = Math.round(width * 0.06);
  const BS = R0 * 2;
  const balls = useMemo(() => {
    const r = rnd(91);
    const count = lite ? 12 : 24;
    const t0 = T.reveal;
    const dur = T.total - T.reveal;
    const steps = 22;
    const secs = dur / 1000;
    return Array.from({ length: count }, (_, i) => {
      // fan out sideways and up; gravity brings every ball down past the bottom edge by the end
      const side = (i % 2 ? 1 : -1) * (0.15 + r() * 0.85);
      const vx = side * width * (0.32 + r() * 0.28);
      const vy = -height * (0.32 + r() * 0.42);
      const g = (2 * (height * (0.62 + r() * 0.3) - vy * secs)) / (secs * secs);
      const grow = 0.55 + r() * 0.6;
      const phase = Math.floor(r() * FRAMES);
      const fps = 13 + r() * 8;
      const ts: number[] = [];
      const xs: number[] = [];
      const ys: number[] = [];
      const ss: number[] = [];
      for (let k = 0; k <= steps; k++) {
        const e = (k / steps) * secs;
        ts.push(at(t0 + k * (dur / steps)));
        xs.push(vx * e);
        ys.push(vy * e + 0.5 * g * e * e);
        // pops out small, comes towards the player a little as it flies
        ss.push(0.35 + Math.min(1, e / 0.35) * 0.65 + grow * easeOut(Math.min(1, e / secs)));
      }
      // spin: step through the 12 frames (jumps, no blending)
      const fIn: number[] = [at(t0)];
      const fOut: number[] = [-phase * BS];
      const nFrames = Math.floor((dur / 1000) * fps);
      for (let f = 1; f <= nFrames; f++) {
        const tt = at(t0 + (f * 1000) / fps);
        const fr = (phase + f) % FRAMES;
        fIn.push(tt - 1e-5, tt);
        fOut.push(fOut[fOut.length - 1], -fr * BS);
      }
      return {
        i,
        sheet: BALLS[i % BALLS.length],
        tx: tl.interpolate({ inputRange: ts, outputRange: xs, extrapolate: clamp }),
        ty: tl.interpolate({ inputRange: ts, outputRange: ys, extrapolate: clamp }),
        sc: tl.interpolate({ inputRange: ts, outputRange: ss, extrapolate: clamp }),
        // fully visible the whole way down (the screen itself fades into the app at the end)
        o: tl.interpolate({ inputRange: [at(t0 - 1), at(t0)], outputRange: [0, 1], extrapolate: clamp }),
        fx: tl.interpolate({ inputRange: fIn, outputRange: fOut, extrapolate: clamp }),
      };
    });
  }, [tl, at, lite, width, height, BS, T.reveal, T.total]);

  // twinkles on the letters
  const twinkles = useMemo(
    () =>
      [
        [0.27, 0.3],
        [0.72, 0.28],
        [0.6, 0.6],
        [0.33, 0.86],
        [0.78, 0.86],
      ].map(([u, w], k) => {
        const s0 = T.reveal + 300 + k * 260;
        return {
          k,
          x: cx - lw / 2 + u * lw,
          y: cy - lh / 2 + w * lh,
          o: tl.interpolate({ inputRange: [at(s0), at(s0 + 180), at(s0 + 420)], outputRange: [0, 1, 0], extrapolate: clamp }),
          s: tl.interpolate({ inputRange: [at(s0), at(s0 + 180), at(s0 + 420)], outputRange: [0.2, 1, 0.2], extrapolate: clamp }),
        };
      }),
    [tl, at, cx, cy, lw, lh, T.reveal],
  );

  const D = Math.max(width, height) * 0.95;
  const FL = lw * 0.9;
  const RG = lw * 0.36;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* soft warm halo behind the logo once it is lit */}
      <Animated.View style={{ position: 'absolute', left: cx - lw * 0.75, top: cy - lw * 0.75, opacity: v.haloO }}>
        <Glow size={lw * 1.5} color="#FFC878" id="odHalo" />
      </Animated.View>

      {dust.map((d) => (
        <Animated.View
          key={d.k}
          renderToHardwareTextureAndroid
          style={{ position: 'absolute', left: cx - D / 2, top: cy - D / 2, width: D, height: D, opacity: d.o, transform: [{ rotate: d.r }, { scale: d.s }] }}
        >
          <Image source={DUST[d.k]} style={{ width: D, height: D }} fadeDuration={0} />
        </Animated.View>
      ))}

      <Animated.View style={{ position: 'absolute', left: cx - lw / 2, top: cy - lh / 2, opacity: v.dustLogoO, transform: [{ scale: v.dustLogoS }] }}>
        <Image source={DUST_LOGO} style={{ width: lw, height: lh }} fadeDuration={0} />
      </Animated.View>

      <Animated.View style={{ position: 'absolute', left: cx - lw / 2, top: cy - lh / 2, opacity: v.lockO, transform: [{ scale: v.lockS }] }}>
        <Image source={LOCK} style={{ width: lw, height: lh }} fadeDuration={0} />
      </Animated.View>

      {/* flash and a gold shock ring as the logo lights up */}
      <Animated.View style={{ position: 'absolute', left: cx - FL / 2, top: cy - FL / 2, opacity: v.flashO, transform: [{ scale: v.flashS }] }}>
        <Glow size={FL} color="#FFF6DC" id="odFlash" />
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          left: cx - RG,
          top: cy - RG,
          width: RG * 2,
          height: RG * 2,
          borderRadius: RG,
          borderWidth: 3,
          borderColor: '#FFE27A',
          opacity: v.ringO,
          transform: [{ scale: v.ringS }],
        }}
      />

      {/* the balls */}
      <View style={{ position: 'absolute', left: cx, top: cy, width: 0, height: 0 }}>
        {balls.map((b) => (
          <Animated.View
            key={b.i}
            style={{
              position: 'absolute',
              left: -R0,
              top: -R0,
              width: BS,
              height: BS,
              overflow: 'hidden',
              opacity: b.o,
              transform: [{ translateX: b.tx }, { translateY: b.ty }, { scale: b.sc }],
            }}
          >
            <Animated.View style={{ width: BS * FRAMES, height: BS, transform: [{ translateX: b.fx }] }}>
              <Image source={b.sheet} style={{ width: BS * FRAMES, height: BS }} fadeDuration={0} />
            </Animated.View>
          </Animated.View>
        ))}
      </View>

      {twinkles.map((s) => (
        <Animated.View key={s.k} style={{ position: 'absolute', left: s.x - 9, top: s.y - 9, opacity: s.o, transform: [{ scale: s.s }] }}>
          <Sparkle size={18} />
        </Animated.View>
      ))}

      {/* lens flare sweeping across the logo */}
      <Animated.View style={{ position: 'absolute', left: cx - width * 0.5, top: cy - 60, width, height: 120, opacity: v.flareO, transform: [{ translateX: v.flareX }] }}>
        <LinearGradient
          colors={['rgba(255,236,190,0)', 'rgba(255,244,214,0.9)', 'rgba(255,236,190,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', left: 0, right: 0, top: 59, height: 2 }}
        />
        <View style={{ position: 'absolute', left: width / 2 - 50, top: 10 }}>
          <Glow size={100} color="#FFF0C8" id="odFlare" />
        </View>
      </Animated.View>
    </View>
  );
}

/** The opening's pictures, so they can be decoded before it starts. */
export const OPENING_IMAGES = [LOCK, DUST_LOGO, ...DUST, ...BALLS];
