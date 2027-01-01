import React, { memo, useMemo } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop, Circle } from 'react-native-svg';
import { Logo105 } from '@/components/LogoTitle';
import { BINGO_RYE as B } from '@/components/openingBingoData';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/**
 * Opening scene title (owner's pick 2027-01-01, option 9 with "Rye · wide"): the logo, then
 * B I N G O under KING — each letter zooms from a dot to big and springs into place, one after
 * another — a light shine runs across BINGO, and when O lands a blast of coins and number balls
 * flies out over the screen. Everything runs on the native driver from the one opening timeline.
 */

// logo drawing units
const VB_X = -180.1;
const VB_Y = -45.9;
const VB_W = 357.8;
const VB_H = 155.2;
const PAD = 3;

/** Timings (ms from the start of the opening). */
export const OPEN_T = {
  lettersAt: 650,
  stagger: 160,
  letter: 450,
  get oLands() {
    return this.lettersAt + 4 * this.stagger + this.letter * 0.62;
  },
};

const GOLD = ['#FFF8D6', '#FFE27A', '#F5B700', '#B8780A'];
const BALL_COLS = ['#E11D48', '#F59E0B', '#10B981', '#2563EB', '#A21CAF', '#F97316', '#0EA5E9', '#DB2777'];

function box(l: (typeof B.L)[number]) {
  const x1 = l.cx + l.x1 * B.SX - B.OW - PAD;
  const x2 = l.cx + l.x2 * B.SX + B.DEP * 0.25 * B.SX + B.OW + PAD;
  const y1 = B.BY + l.y1 - B.OW - PAD;
  const y2 = B.BY + l.y2 + B.DEP * 1.05 + B.OW + PAD;
  return { x1, y1, w: x2 - x1, h: y2 - y1 };
}

/** One letter: KING-style dark 3D shadow, thick dark outline, gold face, light top edge. */
const Letter = memo(function Letter({ l, u, id }: { l: (typeof B.L)[number]; u: number; id: string }) {
  const b = box(l);
  const layers = [];
  for (let d = B.DEP; d >= 1; d--) {
    layers.push(
      <Path key={d} d={l.d} x={d * 0.25} y={d * 1.05} fill="#140700" stroke="#140700" strokeWidth={B.OW} strokeLinejoin="round" />,
    );
  }
  return (
    <Svg width={b.w * u} height={b.h * u} viewBox={`${b.x1} ${b.y1} ${b.w} ${b.h}`}>
      <Defs>
        <SvgGradient id={id} x1="0" y1={-B.ASC} x2="0" y2={0} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={GOLD[0]} />
          <Stop offset="0.35" stopColor={GOLD[1]} />
          <Stop offset="0.7" stopColor={GOLD[2]} />
          <Stop offset="1" stopColor={GOLD[3]} />
        </SvgGradient>
      </Defs>
      <G transform={`translate(${l.cx} ${B.BY}) scale(${B.SX} 1)`}>
        {layers}
        <Path d={l.d} fill="none" stroke="#2A1400" strokeWidth={B.OW} strokeLinejoin="round" />
        <Path d={l.d} fill={`url(#${id})`} stroke="#7A4500" strokeWidth={B.OW * 0.18} />
        <Path d={l.d} y={-0.7} fill="none" stroke="#FFF8D6" strokeOpacity={0.6} strokeWidth={B.OW * 0.1} />
      </G>
    </Svg>
  );
});

/** The word's bounding box (units). */
const WORD = (() => {
  const bs = B.L.map(box);
  const x1 = Math.min(...bs.map((b) => b.x1));
  const y1 = Math.min(...bs.map((b) => b.y1));
  const x2 = Math.max(...bs.map((b) => b.x1 + b.w));
  const y2 = Math.max(...bs.map((b) => b.y1 + b.h));
  return { x1, y1, w: x2 - x1, h: y2 - y1 };
})();

const SHINE_STEPS = 9;

/** One still of the shine band at step k, drawn only inside the letters. */
const ShineStep = memo(function ShineStep({ k, u }: { k: number; u: number }) {
  const bx = WORD.x1 - 60 + ((WORD.w + 120) * k) / (SHINE_STEPS - 1);
  return (
    <Svg width={WORD.w * u} height={WORD.h * u} viewBox={`${WORD.x1} ${WORD.y1} ${WORD.w} ${WORD.h}`}>
      <Defs>
        <ClipPath id={`bsc${k}`}>
          {B.L.map((l) => (
            <Path key={l.c} d={l.d} transform={`translate(${l.cx} ${B.BY}) scale(${B.SX} 1)`} />
          ))}
        </ClipPath>
        <SvgGradient id={`bsg${k}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.9} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </SvgGradient>
      </Defs>
      <G clipPath={`url(#bsc${k})`}>
        <Rect x={bx - 22} y={WORD.y1} width={44} height={WORD.h} fill={`url(#bsg${k})`} transform={`skewX(-18)`} />
      </G>
    </Svg>
  );
});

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

type Piece = { a: number; v: number; s: number; n: number; c: string; coin: boolean; del: number; spin: number };
const PIECES: Piece[] = (() => {
  const r = rnd(20270101);
  return Array.from({ length: 34 }, (_, k) => ({
    a: r() * Math.PI * 2,
    v: 0.55 + r() * 0.6,
    s: 0.75 + r() * 0.5,
    n: 1 + Math.floor(r() * 90),
    c: BALL_COLS[k % BALL_COLS.length],
    coin: k % 2 === 1,
    del: r() * 0.12,
    spin: (r() - 0.5) * 2,
  }));
})();

const BLAST_MS = 1000;

export function OpeningBingo({
  tl,
  at,
  logoHeight,
  screenH,
}: {
  tl: Animated.Value;
  at: (ms: number) => number;
  logoHeight: number;
  screenH: number;
}) {
  const u = logoHeight / VB_H;
  const blockH = (Math.max(VB_Y + VB_H, WORD.y1 + WORD.h) - VB_Y) * u;
  const blockW = VB_W * u;
  const oCx = (B.L[4].cx - VB_X) * u;
  const oCy = (B.BY - B.ASC * 0.5 - VB_Y) * u;
  const tO = OPEN_T.oLands;
  const R = Math.round(blockW * 0.06);

  const letters = useMemo(
    () =>
      B.L.map((l, k) => {
        const s0 = OPEN_T.lettersAt + k * OPEN_T.stagger;
        const L = OPEN_T.letter;
        // a dot → big → springs back and settles
        const scale = tl.interpolate({
          inputRange: [at(s0), at(s0 + L * 0.42), at(s0 + L * 0.62), at(s0 + L * 0.8), at(s0 + L)],
          outputRange: [0.02, 1.2, 0.93, 1.03, 1],
          extrapolate: 'clamp',
        });
        const opacity = tl.interpolate({ inputRange: [at(s0), at(s0 + 90)], outputRange: [0, 1], extrapolate: 'clamp' });
        return { l, b: box(l), scale, opacity };
      }),
    [tl, at],
  );

  const shine = useMemo(() => {
    const dur = 520;
    const step = dur / (SHINE_STEPS - 1);
    return Array.from({ length: SHINE_STEPS }, (_, k) => {
      const c = tO + k * step;
      return tl.interpolate({
        inputRange: [at(c - step), at(c), at(c + step)],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp',
      });
    });
  }, [tl, at, tO]);

  const blast = useMemo(
    () =>
      PIECES.map((p) => {
        const D = screenH * 0.62 * p.v;
        const t0 = tO + p.del * BLAST_MS;
        const steps = [0, 0.12, 0.3, 0.5, 0.75, 1];
        const ease = (q: number) => 1 - Math.pow(1 - q, 3);
        const input = steps.map((q) => at(t0 + q * BLAST_MS));
        return {
          p,
          tx: tl.interpolate({ inputRange: input, outputRange: steps.map((q) => Math.cos(p.a) * D * ease(q)), extrapolate: 'clamp' }),
          ty: tl.interpolate({
            inputRange: input,
            outputRange: steps.map((q) => Math.sin(p.a) * D * ease(q) + q * q * screenH * 0.08),
            extrapolate: 'clamp',
          }),
          o: tl.interpolate({
            inputRange: [at(t0 - 1), at(t0), at(t0 + BLAST_MS * 0.72), at(t0 + BLAST_MS)],
            outputRange: [0, 1, 1, 0],
            extrapolate: 'clamp',
          }),
          sc: tl.interpolate({ inputRange: [at(t0), at(t0 + 140)], outputRange: [0.3, p.s], extrapolate: 'clamp' }),
          rot: tl.interpolate({ inputRange: [at(t0), at(t0 + BLAST_MS)], outputRange: ['0deg', `${p.spin * 360}deg`], extrapolate: 'clamp' }),
        };
      }),
    [tl, at, tO, screenH],
  );

  const flashO = tl.interpolate({ inputRange: [at(tO - 1), at(tO), at(tO + 320)], outputRange: [0, 0.95, 0], extrapolate: 'clamp' });
  const flashS = tl.interpolate({ inputRange: [at(tO), at(tO + 320)], outputRange: [0.4, 2.4], extrapolate: 'clamp' });
  const FL = blockW * 0.5;

  return (
    <View style={{ width: blockW, height: blockH }}>
      <Logo105 height={logoHeight} />
      {letters.map(({ l, b, scale, opacity }, k) => (
        <Animated.View
          key={l.c}
          style={{
            position: 'absolute',
            left: (b.x1 - VB_X) * u,
            top: (b.y1 - VB_Y) * u,
            opacity,
            transform: [{ scale }],
          }}
        >
          <Letter l={l} u={u} id={`bg${k}`} />
        </Animated.View>
      ))}
      {shine.map((o, k) => (
        <Animated.View
          key={k}
          pointerEvents="none"
          style={{ position: 'absolute', left: (WORD.x1 - VB_X) * u, top: (WORD.y1 - VB_Y) * u, opacity: o }}
        >
          <ShineStep k={k} u={u} />
        </Animated.View>
      ))}
      {/* the blast comes out of the O */}
      <View pointerEvents="none" style={{ position: 'absolute', left: oCx, top: oCy, width: 0, height: 0 }}>
        <Animated.View
          style={{
            position: 'absolute',
            left: -FL,
            top: -FL,
            width: FL * 2,
            height: FL * 2,
            opacity: flashO,
            transform: [{ scale: flashS }],
          }}
        >
          <Svg width={FL * 2} height={FL * 2}>
            <Defs>
              <RadialGradient id="bflash" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFF8D6" stopOpacity={0.95} />
                <Stop offset="0.35" stopColor="#FFD666" stopOpacity={0.5} />
                <Stop offset="1" stopColor="#FFD666" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={FL} cy={FL} r={FL} fill="url(#bflash)" />
          </Svg>
        </Animated.View>
        {blast.map(({ p, tx, ty, o, sc, rot }, k) => (
          <Animated.View
            key={k}
            style={{
              position: 'absolute',
              left: -R,
              top: -R,
              opacity: o,
              transform: [{ translateX: tx }, { translateY: ty }, { rotate: rot }, { scale: sc }],
            }}
          >
            {p.coin ? <Coin r={R} n={p.n} /> : <Ball r={R} n={p.n} c={p.c} />}
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

/** Light number ball (plain views: 30+ of them fly at once on a busy start-up). */
const Ball = memo(function Ball({ r, n, c }: { r: number; n: number; c: string }) {
  return (
    <View style={[styles.ball, { width: r * 2, height: r * 2, borderRadius: r, backgroundColor: c }]}>
      <View style={[styles.ballShine, { width: r * 0.9, height: r * 0.5, borderRadius: r, top: r * 0.18, left: r * 0.3 }]} />
      <View style={[styles.ballFace, { width: r * 1.08, height: r * 1.08, borderRadius: r, borderWidth: Math.max(1, r * 0.07) }]}>
        <Text maxFontSizeMultiplier={FIXED_SHAPE_SCALE} allowFontScaling={false} style={[styles.ballNum, { fontSize: r * 0.56 }]}>
          {n}
        </Text>
      </View>
    </View>
  );
});

const Coin = memo(function Coin({ r, n }: { r: number; n: number }) {
  return (
    <View style={[styles.coin, { width: r * 2, height: r * 2, borderRadius: r, borderWidth: Math.max(1.5, r * 0.12) }]}>
      <View style={[styles.coinRing, { width: r * 1.45, height: r * 1.45, borderRadius: r, borderWidth: Math.max(1, r * 0.08) }]}>
        <Text maxFontSizeMultiplier={FIXED_SHAPE_SCALE} allowFontScaling={false} style={[styles.coinNum, { fontSize: r * 0.62 }]}>
          {n}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  ball: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(0,0,0,0.35)' },
  ballShine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.35)' },
  ballFace: { backgroundColor: '#FFFFFF', borderColor: '#F5B700', alignItems: 'center', justifyContent: 'center' },
  ballNum: { color: '#1B1038', fontFamily: 'Poppins_700Bold', includeFontPadding: false },
  coin: { backgroundColor: '#F5B700', borderColor: '#FFE27A', alignItems: 'center', justifyContent: 'center' },
  coinRing: { borderColor: '#B8780A', alignItems: 'center', justifyContent: 'center', backgroundColor: '#E9A800' },
  coinNum: { color: '#7A4A00', fontFamily: 'Poppins_800ExtraBold', includeFontPadding: false },
});
