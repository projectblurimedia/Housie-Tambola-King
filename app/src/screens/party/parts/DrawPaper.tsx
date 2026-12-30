import React, { memo } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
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
 * the pack symbol as a faint pattern. All under the drawing,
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
      {a.brush ? (
        <Image source={a.brush} resizeMode="cover" resizeMethod="scale" fadeDuration={0} style={StyleSheet.absoluteFill} />
      ) : (
        <LinearGradient colors={ultraPaperStops(look.ultra)} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      )}
      {marks.map((m, i) => (
        <Image
          key={i}
          source={a.strike}
          resizeMethod="scale"
          fadeDuration={0}
          style={{ position: 'absolute', left: m.x, top: m.y, width: sz, height: sz, opacity: dark ? 0.08 : 0.09, transform: [{ rotate: `${m.r}deg` }] }}
        />
      ))}
    </View>
  );
});

/** How wide the frame round the paper is (rim + band + inner rim). */
export function drawFrameT(look: DrawLook): number {
  // the free board is a plain whiteboard: a thin grey border only (owner, 2026-12-30)
  if (look.key === 'plain') return 3;
  return look.ultra != null ? 16 : 12;
}

type G = [string, string, ...string[]];

/** A small metal diamond (between the symbols, on the free board as the mark itself). */
function Diamond({ x, y, s, rim }: { x: number; y: number; s: number; rim: readonly string[] }) {
  return (
    <LinearGradient
      colors={[rim[0], rim[1], rim[2]] as G}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: s * 0.15, transform: [{ rotate: '45deg' }] }}
    />
  );
}

/** A round jewelled medallion: soft halo, metal ring, the band colour inside, the symbol (or a gem). */
function Medallion({ x, y, d, rim, band, sym }: { x: number; y: number; d: number; rim: readonly string[]; band: readonly string[]; sym: ImageSourcePropType | null }) {
  return (
    <View style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, zIndex: 3 }}>
      <View style={{ position: 'absolute', left: -4, top: -4, width: d + 8, height: d + 8, borderRadius: (d + 8) / 2, backgroundColor: rim[1], opacity: 0.28 }} />
      <LinearGradient colors={[rim[0], rim[1], rim[2], rim[3]] as G} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: d / 2, padding: 2, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 3, elevation: 5 }}>
        <LinearGradient colors={band as G} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: d / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 0.8, borderColor: rim[0] + '88' }}>
          {sym ? <Image source={sym} resizeMethod="scale" fadeDuration={0} style={{ width: d * 0.64, height: d * 0.64 }} /> : <Diamond x={(d - 4) / 2} y={(d - 4) / 2} s={d * 0.34} rim={rim} />}
        </LinearGradient>
      </LinearGradient>
    </View>
  );
}

/**
 * The frame round the board (owner, 2026-12-29: "more attractive, with symbols, not too wide"): a
 * polished rim, a glossy band in the pack colours with two engraved lines, the pack symbol all the
 * way round with small metal diamonds between, a jewelled medallion in each corner and a cartouche
 * in the middle of the top and bottom edges, then a fine metal rim the paper sits in. Ordinary
 * papers: the same in gold with diamonds. Drawn once (memo); nothing covers the paper.
 */
export const DrawFrame = memo(function DrawFrame({ look, side, rim, band }: { look: DrawLook; side: number; rim: readonly string[]; band: readonly string[] }) {
  const T = drawFrameT(look);
  if (look.key === 'plain') return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 8, backgroundColor: '#CBD5E1' }]} />;
  const full = side + 2 * T;
  const sym = look.ultra != null ? ULTRA_ART[look.ultra].strike : null;
  const mid = T / 2;
  const sz = sym ? 11 : 4.5;
  const cd = T + 14; // corner medallion
  const cartW = Math.min(64, full * 0.2);
  const cartH = T + 6;
  const from = cd / 2 + 8;
  const span = full - 2 * from;
  const n = Math.max(4, Math.round(span / 26) & ~1); // even: the middle mark sits under the cartouche
  const marks: { x: number; y: number; r: number; d: boolean }[] = [];
  for (let i = 0; i <= n * 2; i++) {
    const p = from + (span * i) / (n * 2);
    const dia = i % 2 === 1; // symbol, diamond, symbol …
    const nearMid = Math.abs(p - full / 2) < cartW / 2 + 6;
    if (!nearMid) marks.push({ x: p, y: mid, r: 0, d: dia }, { x: p, y: full - mid, r: 180, d: dia });
    marks.push({ x: mid, y: p, r: -90, d: dia }, { x: full - mid, y: p, r: 90, d: dia });
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 14 }]}>
      {/* polished outer rim */}
      <LinearGradient colors={[rim[0], rim[1], rim[2], rim[3], rim[1]] as G} locations={[0, 0.3, 0.55, 0.8, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 14 }]} />
      {/* the band, lit from the top */}
      <LinearGradient colors={band as G} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 2, top: 2, right: 2, bottom: 2, borderRadius: 12 }} />
      <LinearGradient colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.28)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 2, top: 2, right: 2, bottom: 2, borderRadius: 12 }} />
      {/* two engraved lines along the band */}
      <View style={{ position: 'absolute', left: 4, top: 4, right: 4, bottom: 4, borderRadius: 10, borderWidth: 0.8, borderColor: rim[0], opacity: 0.45 }} />
      <View style={{ position: 'absolute', left: T - 4, top: T - 4, width: side + 8, height: side + 8, borderRadius: 6, borderWidth: 0.8, borderColor: rim[0], opacity: 0.45 }} />
      {marks.map((m, i) =>
        m.d ? (
          <Diamond key={i} x={m.x} y={m.y} s={sym ? 3.6 : 3} rim={rim} />
        ) : sym ? (
          <Image key={i} source={sym} resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: m.x - sz / 2, top: m.y - sz / 2, width: sz, height: sz, transform: [{ rotate: `${m.r}deg` }] }} />
        ) : (
          <Diamond key={i} x={m.x} y={m.y} s={sz} rim={rim} />
        ),
      )}
      {/* the metal rim the paper sits in */}
      <LinearGradient colors={[rim[2], rim[1], rim[0], rim[1]] as G} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: T - 2, top: T - 2, width: side + 4, height: side + 4, borderRadius: 5 }} />
      {/* cartouches in the middle of the top and bottom edges */}
      {[mid, full - mid].map((cy, i) => (
        <View key={'k' + i} style={{ position: 'absolute', left: full / 2 - cartW / 2, top: cy - cartH / 2, width: cartW, height: cartH, zIndex: 2 }}>
          <LinearGradient colors={[rim[0], rim[1], rim[2], rim[3]] as G} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: cartH / 2, padding: 1.5, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 3, elevation: 4 }}>
            <LinearGradient colors={band as G} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: cartH / 2, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 }}>
              <View style={{ width: 3.5, height: 3.5, borderRadius: 1, backgroundColor: rim[0], transform: [{ rotate: '45deg' }] }} />
              {sym ? <Image source={sym} resizeMethod="scale" fadeDuration={0} style={{ width: cartH * 0.72, height: cartH * 0.72 }} /> : <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: rim[0], transform: [{ rotate: '45deg' }] }} />}
              <View style={{ width: 3.5, height: 3.5, borderRadius: 1, backgroundColor: rim[0], transform: [{ rotate: '45deg' }] }} />
            </LinearGradient>
          </LinearGradient>
        </View>
      ))}
      {[
        [mid + 1, mid + 1],
        [full - mid - 1, mid + 1],
        [mid + 1, full - mid - 1],
        [full - mid - 1, full - mid - 1],
      ].map(([x, y], i) => (
        <Medallion key={'c' + i} x={x} y={y} d={cd} rim={rim} band={band} sym={sym} />
      ))}
    </View>
  );
});
