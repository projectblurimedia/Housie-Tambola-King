import React from 'react';
import { Image, View } from 'react-native';
import { ULTRA_ART } from '@/theme/ultraAssets';

/**
 * Units of each pack's frame picture kept at each edge: the frame AND its inner corner ornaments
 * (gold curls, snowflakes, the fine inner line) — a fixed 34 cut those off on some packs (owner, 2026-12-23).
 */
export const DRAW_FRAME_S = [62, 40, 38, 64, 36, 36, 38, 30, 30, 30, 30, 30, 30, 30, 30];
const PXU = 2;

/**
 * The approved Draw & Guess paper frame round the canvas (owner, 2026-12-23): the frame picture cut
 * in nine — corners drawn as they are, the edges repeated along their length (never squashed) — so
 * it fits the square canvas of any phone. The middle is the canvas itself.
 */
export function DrawFrame({ u, inner, t }: { u: number; inner: number; t: number }) {
  const art = ULTRA_ART[u];
  const S = DRAW_FRAME_S[u] ?? 34;
  const [w, h] = art.dframeSize;
  const iw = w * PXU;
  const ih = h * PXU;
  const out = inner + 2 * t;
  const k = t / S; // screen px per frame unit across the frame
  /** One piece: source rect (units) → target rect (px). */
  const piece = (key: string, sx: number, sy: number, sw: number, sh: number, tx: number, ty: number, tw: number, th: number) => {
    const fx = tw / sw;
    const fy = th / sh;
    return (
      <View key={key} pointerEvents="none" style={{ position: 'absolute', left: tx, top: ty, width: tw + 0.5, height: th + 0.5, overflow: 'hidden' }}>
        <Image resizeMethod="scale" fadeDuration={0} source={art.dframe} resizeMode="stretch" style={{ position: 'absolute', left: -sx * fx, top: -sy * fy, width: (iw / PXU) * fx, height: (ih / PXU) * fy }} />
      </View>
    );
  };
  const parts: React.ReactNode[] = [];
  // corners
  parts.push(piece('tl', 0, 0, S, S, 0, 0, t, t));
  parts.push(piece('tr', w - S, 0, S, S, out - t, 0, t, t));
  parts.push(piece('bl', 0, h - S, S, S, 0, out - t, t, t));
  parts.push(piece('br', w - S, h - S, S, S, out - t, out - t, t, t));
  // edges, repeated so the pattern keeps its own size
  const runH = w - 2 * S;
  const nH = Math.max(1, Math.round(inner / (runH * k)));
  for (let i = 0; i < nH; i++) {
    const tw = inner / nH;
    parts.push(piece('t' + i, S, 0, runH, S, t + i * tw, 0, tw, t));
    parts.push(piece('b' + i, S, h - S, runH, S, t + i * tw, out - t, tw, t));
  }
  const runV = h - 2 * S;
  const nV = Math.max(1, Math.round(inner / (runV * k)));
  for (let i = 0; i < nV; i++) {
    const th = inner / nV;
    parts.push(piece('l' + i, 0, S, S, runV, 0, t + i * th, t, th));
    parts.push(piece('r' + i, w - S, S, S, runV, out - t, t + i * th, t, th));
  }
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: out, height: out }}>{parts}</View>;
}
