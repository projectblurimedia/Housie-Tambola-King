// Pictures of the real game boards (free + ultra looks), taken from the game screens by the scratchpad
// boards/shots.cjs, so the Store, Looks pickers and previews show exactly what the game shows.
/* eslint-disable @typescript-eslint/no-require-imports */
import React from 'react';
import { Image, View } from 'react-native';

type Shot = { src: number; w: number; h: number };
const SHOTS: Record<'biz' | 'draw', Record<number, Shot>> = {
  biz: {
    0: { src: require('../../assets/boards/biz_0.webp'), w: 398, h: 398 },
    31: { src: require('../../assets/boards/biz_31.webp'), w: 398, h: 398 },
    32: { src: require('../../assets/boards/biz_32.webp'), w: 398, h: 398 },
    33: { src: require('../../assets/boards/biz_33.webp'), w: 398, h: 398 },
    34: { src: require('../../assets/boards/biz_34.webp'), w: 398, h: 398 },
    35: { src: require('../../assets/boards/biz_35.webp'), w: 398, h: 398 },
    36: { src: require('../../assets/boards/biz_36.webp'), w: 398, h: 398 },
    37: { src: require('../../assets/boards/biz_37.webp'), w: 398, h: 398 },
    38: { src: require('../../assets/boards/biz_38.webp'), w: 398, h: 398 },
    39: { src: require('../../assets/boards/biz_39.webp'), w: 398, h: 398 },
    40: { src: require('../../assets/boards/biz_40.webp'), w: 398, h: 398 },
    41: { src: require('../../assets/boards/biz_41.webp'), w: 398, h: 398 },
    42: { src: require('../../assets/boards/biz_42.webp'), w: 398, h: 398 },
    43: { src: require('../../assets/boards/biz_43.webp'), w: 398, h: 398 },
    44: { src: require('../../assets/boards/biz_44.webp'), w: 398, h: 398 },
    45: { src: require('../../assets/boards/biz_45.webp'), w: 398, h: 398 },
  },
  draw: {
    0: { src: require('../../assets/boards/draw_0.webp'), w: 396, h: 390 },
    25: { src: require('../../assets/boards/draw_25.webp'), w: 396, h: 390 },
    26: { src: require('../../assets/boards/draw_26.webp'), w: 396, h: 390 },
    27: { src: require('../../assets/boards/draw_27.webp'), w: 396, h: 390 },
    28: { src: require('../../assets/boards/draw_28.webp'), w: 396, h: 390 },
    29: { src: require('../../assets/boards/draw_29.webp'), w: 396, h: 390 },
    30: { src: require('../../assets/boards/draw_30.webp'), w: 396, h: 390 },
    31: { src: require('../../assets/boards/draw_31.webp'), w: 396, h: 390 },
    32: { src: require('../../assets/boards/draw_32.webp'), w: 396, h: 390 },
    33: { src: require('../../assets/boards/draw_33.webp'), w: 396, h: 390 },
    34: { src: require('../../assets/boards/draw_34.webp'), w: 396, h: 390 },
    35: { src: require('../../assets/boards/draw_35.webp'), w: 396, h: 390 },
    36: { src: require('../../assets/boards/draw_36.webp'), w: 396, h: 390 },
    37: { src: require('../../assets/boards/draw_37.webp'), w: 396, h: 390 },
    38: { src: require('../../assets/boards/draw_38.webp'), w: 396, h: 390 },
    39: { src: require('../../assets/boards/draw_39.webp'), w: 396, h: 390 },
  },
};

export const hasBoardShot = (kind: string, look: number) => (kind === 'biz' || kind === 'draw') && !!SHOTS[kind][look];

/** The board picture fitted inside a size × size box (or a box of the given width / height). */
export const BoardShot = React.memo(function BoardShot({ kind, look, size, w, h }: { kind: 'biz' | 'draw'; look: number; size?: number; w?: number; h?: number }) {
  const s = SHOTS[kind][look];
  if (!s) return null;
  const bw = w ?? size ?? 100;
  const bh = h ?? size ?? 100;
  const k = Math.min(bw / s.w, bh / s.h);
  return (
    <View style={{ width: bw, height: bh, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={s.src} resizeMethod="scale" fadeDuration={0} style={{ width: Math.round(s.w * k), height: Math.round(s.h * k), borderRadius: 6 }} />
    </View>
  );
});
