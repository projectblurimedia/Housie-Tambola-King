import React, { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { mixHex } from '@/theme/colors';
import { ULTRA_ART } from '@/theme/ultraAssets';
import type { DrawLook } from './drawLooks';

/** Light or dark paper (white ink reads on a dark one). */
function isDark(hex: string): boolean {
  const n = parseInt(hex.slice(1, 7), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

/** The paper's three gradient stops (lit top-left, deeper bottom-right) in the pack's colours. */
export function ultraPaperStops(u: number): [string, string, string] {
  const a = ULTRA_ART[u];
  const p = a.paperColor;
  return isDark(p)
    ? [mixHex(p, a.rushRim, 0.2), p, mixHex(p, '#000000', 0.35)]
    : [mixHex(p, '#FFFFFF', 0.6), p, mixHex(p, a.rushRim, 0.22)];
}

/**
 * Ultra pack paper (owner, 2026-12-29: "theme related, neat"): a soft gradient in the pack's colours,
 * the pack symbol as a faint pattern and a fine matte line inside the edge. All under the drawing,
 * so the whole paper stays drawable.
 */
export const UltraPaper = memo(function UltraPaper({ look, side }: { look: DrawLook; side: number }) {
  if (look.ultra == null) return null;
  const a = ULTRA_ART[look.ultra];
  const dark = isDark(a.paperColor);
  const n = 5;
  const step = side / n;
  const sz = Math.round(side * 0.105);
  const marks: { x: number; y: number; r: number }[] = [];
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n + 1; col++) {
      const x = col * step + (row % 2 ? 0 : step / 2) - sz / 2;
      const y = row * step + step / 2 - sz / 2;
      if (x < -sz / 2 || x > side - sz / 2) continue;
      marks.push({ x, y, r: ((row * 7 + col * 3) % 5) * 7 - 14 });
    }
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={ultraPaperStops(look.ultra)} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {marks.map((m, i) => (
        <Image
          key={i}
          source={a.strike}
          resizeMethod="scale"
          fadeDuration={0}
          style={{ position: 'absolute', left: m.x, top: m.y, width: sz, height: sz, opacity: dark ? 0.08 : 0.09, transform: [{ rotate: `${m.r}deg` }] }}
        />
      ))}
      <View style={{ position: 'absolute', left: 6, top: 6, right: 6, bottom: 6, borderRadius: 5, borderWidth: 1, borderColor: a.rushRim, opacity: dark ? 0.45 : 0.55 }} />
    </View>
  );
});
