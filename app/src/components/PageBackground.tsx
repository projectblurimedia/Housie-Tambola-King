import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useSettingsStore } from '@/state/settingsStore';

/**
 * The page behind every screen = owner's pick 18 "Horizon + dust" (triangle backgrounds gallery,
 * https://claude.ai/artifact/F1iAycErV9modDt3hKFncU, 2026-12-19) with a little more dust: a deep
 * diagonal gradient in the app theme's colours, the theme light colour glowing up from below the
 * bottom edge, fine white dust in the air (brighter towards the glow) and a light vignette.
 */

/** Seeded random, so the dust never jumps between renders. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PageBackground = memo(function PageBackground() {
  const appTheme = useSettingsStore((s) => s.appTheme);
  const { width: W, height: H } = useWindowDimensions();
  const t = currentAppTheme();
  void appTheme;
  const a = mixHex(t.hero[0], '#000000', 0.25);
  const b = mixHex(t.hero[1], '#000000', 0.35);
  const c = mixHex(t.hero[2], '#000000', 0.45);
  // Gallery numbers were drawn on a 300 × 600 page: scale them to this screen.
  const sx = W / 300;
  const sy = H / 600;
  // The gallery had 140 specks on a 300 × 600 page; a little more (200 there), scaled to this screen.
  const dust = useMemo(() => {
    const r = rng(41);
    const n = Math.round(200 * ((W * H) / (300 * 600)));
    return Array.from({ length: n }, () => {
      const y = r() * H;
      return { x: r() * W, y, rad: 0.35 + r() * 0.8, o: 0.1 + 0.36 * r() * (0.35 + (0.65 * y) / H) };
    });
  }, [W, H]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: a }]}>
      <Svg width={W} height={H}>
        <Defs>
          <LinearGradient id="pbBase" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={b} />
            <Stop offset="0.55" stopColor={a} />
            <Stop offset="1" stopColor={mixHex(c, a, 0.6)} />
          </LinearGradient>
          <RadialGradient id="pbGlow" cx={150 * sx} cy={700 * sy} r={420 * Math.max(sx, sy)} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={t.primaryLight} stopOpacity={0.38} />
            <Stop offset="1" stopColor={t.primaryLight} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="pbVig" cx="0.5" cy="0.45" r="0.75">
            <Stop offset="0.55" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.45} />
          </RadialGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#pbBase)" />
        <Rect width={W} height={H} fill="url(#pbGlow)" />
        <G>
          {dust.map((d, k) => (
            <Circle key={k} cx={d.x} cy={d.y} r={d.rad} fill="#FFFFFF" opacity={d.o} />
          ))}
        </G>
        <Rect width={W} height={H} fill="url(#pbVig)" />
      </Svg>
    </View>
  );
});
