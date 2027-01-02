import React, { memo } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { mixHex } from '@/theme/colors';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { ULTRA_TICKET_CELLS } from '@/theme/ultraTicketCells';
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
 * Ultra pack paper = the pack's Housie ticket paper (owner, 2026-12-30: "match the Housie ticket background"):
 * the inside of the ticket picture (its frame and top symbol cut away) stretched over the whole board.
 * All under the drawing, so the whole paper stays drawable.
 */
export const UltraPaper = memo(function UltraPaper({ look, side }: { look: DrawLook; side: number }) {
  if (look.ultra == null) return null;
  const tk = ULTRA_TICKET_CELLS[look.ultra];
  if (!tk) return null;
  // cut the paper round the ticket's own number area (each ticket has its own frame size)
  const IN_X = Math.max(0.04, (tk.cols[0] - 24) / tk.W);
  // the top cut sits just above the first row, so the ticket's top symbol never shows (2027-01-02)
  const IN_TOP = (tk.rows[0] - 4) / tk.H;
  const IN_BOT = 1 - (tk.rows[2] + 12) / tk.H;
  const w = side / (1 - 2 * IN_X);
  const h = side / (1 - IN_TOP - IN_BOT);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: ULTRA_ART[look.ultra].paperColor }]}>
      <Image
        source={tk.bg as ImageSourcePropType}
        resizeMode="stretch"
        resizeMethod="scale"
        fadeDuration={0}
        style={{ position: 'absolute', left: -w * IN_X, top: -h * IN_TOP, width: w, height: h }}
      />
    </View>
  );
});

/** How wide the frame round the paper is (Glow slate, owner 2026-12-30: a little wider than the gallery's hairline). */
export function drawFrameT(_look: DrawLook): number {
  return 5;
}
/** Outer corner radius of the board frame; the paper inside uses DRAW_R - drawFrameT. */
export const DRAW_R = 16;
const INDIGO = ['#FFFFFF', '#C7D2FE', '#4338CA', '#EEF2FF'] as const;

type G = [string, string, ...string[]];

/**
 * Glow slate (owner's pick, 2026-12-30): no heavy frame — a polished metal edge in the pack metal
 * (the free whiteboard: white → indigo), a soft halo in the pack colour round it, and rounded paper.
 * Nothing sits on the paper, so the whole board stays drawable. Drawn once (memo).
 */
export const DrawFrame = memo(function DrawFrame({ look, rim, glow }: { look: DrawLook; side: number; rim: readonly string[]; band?: readonly string[]; glow?: string }) {
  const T = drawFrameT(look);
  const plain = look.key === 'plain';
  const m = plain ? INDIGO : rim;
  const halo = plain ? '#818CF8' : glow ?? rim[1];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[12, 7, 3].map((g, i) => (
        <View key={g} style={{ position: 'absolute', left: -g, top: -g, right: -g, bottom: -g, borderRadius: DRAW_R + g, backgroundColor: halo, opacity: [0.07, 0.11, 0.18][i] }} />
      ))}
      <LinearGradient colors={[m[0], m[1], m[3], m[2], m[1]] as G} locations={[0, 0.3, 0.5, 0.75, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: DRAW_R }]} />
      <View style={{ position: 'absolute', left: 1, top: 1, right: 1, bottom: 1, borderRadius: DRAW_R - 1, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' }} />
      <View style={{ position: 'absolute', left: T - 1, top: T - 1, right: T - 1, bottom: T - 1, borderRadius: DRAW_R - T + 1, borderWidth: 1, borderColor: 'rgba(0,0,0,0.35)' }} />
    </View>
  );
});

/** The thin light line and soft top sheen over the paper's edge (touches pass through). */
export const DrawFrameEdge = memo(function DrawFrameEdge({ look }: { look: DrawLook }) {
  const T = drawFrameT(look);
  return <View pointerEvents="none" style={{ position: 'absolute', left: T, top: T, right: T, bottom: T, borderRadius: DRAW_R - T, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }} />;
});
