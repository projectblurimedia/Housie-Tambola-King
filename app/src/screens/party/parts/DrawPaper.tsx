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

/** How wide the frame round the paper is (rim + band + inner rim). */
export function drawFrameT(look: DrawLook): number {
  return look.ultra != null ? 13 : 9;
}

/**
 * The frame round the board (owner, 2026-12-29: "attractive, with symbols, not too wide"): a polished
 * rim, a dark band in the pack colours carrying the pack symbol all the way round (gold studs on
 * ordinary papers), a jewelled medallion in each corner and a fine inner rim. Drawn once (memo);
 * the paper sits inside it, so nothing covers the drawing.
 */
export const DrawFrame = memo(function DrawFrame({ look, side, rim, band }: { look: DrawLook; side: number; rim: readonly string[]; band: readonly string[] }) {
  const T = drawFrameT(look);
  const full = side + 2 * T;
  const sym = look.ultra != null ? ULTRA_ART[look.ultra].strike : null;
  const mid = T / 2;
  const sz = sym ? 9.5 : 3.2;
  const corner = T + 7;
  // marks along each edge, between the corner medallions
  const span = full - 2 * corner;
  const n = Math.max(2, Math.round(span / (sym ? 21 : 16)));
  const marks: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const p = corner + (span * i) / n;
    marks.push({ x: p, y: mid, r: 0 }, { x: p, y: full - mid, r: 180 }, { x: mid, y: p, r: -90 }, { x: full - mid, y: p, r: 90 });
  }
  const cs = T + 9; // corner medallion
  const corners = [
    [mid, mid],
    [full - mid, mid],
    [mid, full - mid],
    [full - mid, full - mid],
  ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 12 }]}>
      <LinearGradient colors={rim as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 12 }]} />
      <LinearGradient colors={band as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 1.5, top: 1.5, right: 1.5, bottom: 1.5, borderRadius: 10.5 }} />
      {/* a fine light line in the middle of the band */}
      <View style={{ position: 'absolute', left: 3.5, top: 3.5, right: 3.5, bottom: 3.5, borderRadius: 9, borderWidth: 0.6, borderColor: rim[0], opacity: 0.35 }} />
      {marks.map((m, i) =>
        sym ? (
          <Image key={i} source={sym} resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: m.x - sz / 2, top: m.y - sz / 2, width: sz, height: sz, opacity: 0.95, transform: [{ rotate: `${m.r}deg` }] }} />
        ) : (
          <View key={i} style={{ position: 'absolute', left: m.x - sz / 2, top: m.y - sz / 2, width: sz, height: sz, borderRadius: sz / 2, backgroundColor: rim[0], opacity: 0.9 }} />
        ),
      )}
      {/* the inner rim the paper sits in */}
      <LinearGradient colors={rim as [string, string, ...string[]]} start={{ x: 1, y: 1 }} end={{ x: 0, y: 0 }} style={{ position: 'absolute', left: T - 1.5, top: T - 1.5, width: side + 3, height: side + 3, borderRadius: 4.5 }} />
      {corners.map(([x, y], i) => (
        <View key={'c' + i} style={{ position: 'absolute', left: x - cs / 2, top: y - cs / 2, width: cs, height: cs, borderRadius: cs / 2, overflow: 'hidden', zIndex: 2, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 3, elevation: 4 }}>
          <LinearGradient colors={rim as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 1.5 }}>
            <LinearGradient colors={band as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: cs / 2, alignItems: 'center', justifyContent: 'center' }}>
              {sym ? (
                <Image source={sym} resizeMethod="scale" fadeDuration={0} style={{ width: cs * 0.62, height: cs * 0.62 }} />
              ) : (
                <View style={{ width: cs * 0.38, height: cs * 0.38, borderRadius: cs * 0.19, backgroundColor: rim[0], transform: [{ rotate: '45deg' }] }} />
              )}
            </LinearGradient>
          </LinearGradient>
        </View>
      ))}
    </View>
  );
});
