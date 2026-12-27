import React from 'react';
import { Image, Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { T } from '@/components/ui';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { DRAW_PANELS } from '@/theme/ultraDrawPanels';

/** The paper rows next to its top / bottom edge stay unstretched (corner ornaments, rosettes). */
const K = 56;

/** Units of panel height the panel takes for a canvas of the paper's width (square canvas). */
export function panelUnits(u: number, withTray: boolean) {
  const P = DRAW_PANELS[u];
  const top = P.paper.y + K;
  const mid = P.paper.w - 2 * K;
  const bottom = withTray ? P.H - (P.paper.y + P.paper.h - K) : P.trayOuter.y - 4 - (P.paper.y + P.paper.h - K) + (P.H - (P.trayOuter.y + P.trayOuter.h + 2));
  return { W: P.W, H: top + mid + bottom, paperW: P.paper.w };
}

/** One horizontal slice [y0, y1] of the panel picture shown dh tall (stretched only if dh differs). */
function Slice({ img, W, H, s, y0, y1, dh }: { img: number; W: number; H: number; s: number; y0: number; y1: number; dh: number }) {
  const sy = dh / ((y1 - y0) * s);
  return (
    <View style={{ width: W * s, height: dh, overflow: 'hidden' }}>
      <Image source={img} resizeMode="stretch" resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: 0, top: -y0 * s * sy, width: W * s, height: H * s * sy }} />
    </View>
  );
}

/**
 * Draw & Guess on an ultra pack: the approved panel (owner, 2026-12-23: "same as what we saved") with
 * the live round in the badge, the word in the pill, the timer arc + seconds in the ring, the canvas on
 * the paper and the tools in the tray. The paper keeps its approved width; only its middle rows stretch so
 * the canvas is square (the drawing is the same shape on every phone).
 */
export function UltraDrawPanel({
  u,
  side,
  withTray,
  round,
  word,
  seconds,
  maxSeconds,
  clockOn,
  onPillPress,
  canvas,
  tray,
  symbol,
}: {
  u: number;
  side: number;
  withTray: boolean;
  round: string;
  word: React.ReactNode;
  seconds: number;
  maxSeconds: number;
  clockOn: boolean;
  onPillPress?: () => void;
  canvas: React.ReactNode;
  tray?: React.ReactNode;
  /** Shown in the round badge and the timer ring instead of text (the round and timer live in the top bar). */
  symbol?: any;
}) {
  const P = DRAW_PANELS[u];
  const s = side / P.paper.w;
  const W = P.W * s;
  const { paper, timer, pill, text } = P;
  const aTop = (paper.y + K) * s;
  const mid = side - 2 * K * s;
  const cY0 = paper.y + paper.h - K;
  // y (approved units) under the paper → on screen
  const below = (y: number) => y * s + side - paper.h * s;
  const font = text.serif ? 'serif' : undefined;
  const R = timer.r * s;
  const sw = Math.max(2, timer.sw * s);
  const frac = Math.max(0, Math.min(1, seconds / Math.max(1, maxSeconds)));
  const bx = (P.W - timer.cx) * s;
  const by = timer.cy * s;
  const tx = timer.cx * s;
  return (
    <View style={{ width: W, alignSelf: 'center' }}>
      <Slice img={P.img} W={P.W} H={P.H} s={s} y0={0} y1={paper.y + K} dh={aTop} />
      <Slice img={P.img} W={P.W} H={P.H} s={s} y0={paper.y + K} y1={paper.y + paper.h - K} dh={mid} />
      {withTray ? (
        <Slice img={P.img} W={P.W} H={P.H} s={s} y0={cY0} y1={P.H} dh={(P.H - cY0) * s} />
      ) : (
        <>
          <Slice img={P.img} W={P.W} H={P.H} s={s} y0={cY0} y1={P.trayOuter.y - 4} dh={(P.trayOuter.y - 4 - cY0) * s} />
          <Slice img={P.img} W={P.W} H={P.H} s={s} y0={P.trayOuter.y + P.trayOuter.h + 2} y1={P.H} dh={(P.H - (P.trayOuter.y + P.trayOuter.h + 2)) * s} />
        </>
      )}

      {/* round badge */}
      <View pointerEvents="none" style={{ position: 'absolute', left: bx - R * 1.3, top: by - R * 1.3, width: R * 2.6, height: R * 2.6, alignItems: 'center', justifyContent: 'center' }}>
        <T
          style={{ color: text.round, fontFamily: font, fontWeight: '800', fontSize: text.roundFs * s * 1.05, lineHeight: text.roundFs * s * 1.3, textAlign: 'center', ...(text.roundStroke ? { textShadowColor: text.roundStroke, textShadowRadius: 2 } : null) }}
          maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
        >
          {round}
        </T>
        {text.label ? (
          <T style={{ color: text.label, fontWeight: '800', fontSize: Math.max(6, 5.5 * s * 1.15), lineHeight: Math.max(8, 7 * s * 1.15), letterSpacing: 0.6 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            ROUND
          </T>
        ) : null}
      </View>

      {/* the word pill (guessers tap it to type) */}
      <Pressable
        disabled={!onPillPress}
        onPress={onPillPress}
        style={{ position: 'absolute', left: pill.x * s, top: pill.y * s, width: pill.w * s, height: pill.h * s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: pill.h * s * 0.35 }}
      >
        {word}
      </Pressable>

      {/* timer: the arc in the approved ring + the seconds */}
      <View pointerEvents="none" style={{ position: 'absolute', left: tx - R - sw, top: by - R - sw, width: 2 * (R + sw), height: 2 * (R + sw), alignItems: 'center', justifyContent: 'center' }}>
        {clockOn ? (
          <>
            <Svg width={2 * (R + sw)} height={2 * (R + sw)} style={{ position: 'absolute' }}>
              <Circle
                cx={R + sw}
                cy={R + sw}
                r={R}
                fill="none"
                stroke={seconds <= 10 ? '#EF4444' : text.timer}
                strokeWidth={sw}
                strokeLinecap="round"
                strokeDasharray={[2 * Math.PI * R * frac, 999]}
                transform={`rotate(-90 ${R + sw} ${R + sw})`}
              />
            </Svg>
            <T
              style={{ color: seconds <= 10 ? '#FCA5A5' : text.timer, fontFamily: font, fontWeight: '800', fontSize: text.timerFs * s * 1.05, lineHeight: text.timerFs * s * 1.3, transform: [{ translateX: (text.numDx ?? 0) * R }] }}
              maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
            >
              {seconds}
            </T>
          </>
        ) : null}
      </View>

      {symbol ? (
        <>
          <Image source={symbol} resizeMode="contain" resizeMethod="scale" pointerEvents="none" style={{ position: 'absolute', left: bx - R * 0.62, top: by - R * 0.62, width: R * 1.24, height: R * 1.24 }} />
          <Image source={symbol} resizeMode="contain" resizeMethod="scale" pointerEvents="none" style={{ position: 'absolute', left: tx - R * 0.62, top: by - R * 0.62, width: R * 1.24, height: R * 1.24 }} />
        </>
      ) : null}

      {/* the canvas on the paper */}
      <View style={{ position: 'absolute', left: paper.x * s, top: paper.y * s, width: side, height: side }}>{canvas}</View>

      {/* the tools in the tray */}
      {withTray && tray ? (
        <View style={{ position: 'absolute', left: P.tray.x * s, top: below(P.tray.y), width: P.tray.w * s, height: P.tray.h * s, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: P.tray.h * s * 0.3 }}>
          {tray}
        </View>
      ) : null}
    </View>
  );
}

/** The word's letter style for this pack (approved font, size and colour). */
export function panelWordStyle(u: number, side: number, chars: number) {
  const P = DRAW_PANELS[u];
  const s = side / P.paper.w;
  const avail = P.pill.w * s - P.pill.h * s * 0.7;
  const fs = Math.min(P.text.wordFs * s * 1.1, P.pill.h * s * 0.62, (avail / Math.max(1, chars)) * 1.15);
  return {
    color: P.text.word,
    fontFamily: P.text.serif ? 'serif' : undefined,
    fontWeight: '800' as const,
    fontSize: fs,
    lineHeight: fs * 1.25,
    ...(P.text.wordStroke ? { textShadowColor: P.text.wordStroke, textShadowRadius: 2 } : null),
  };
}
