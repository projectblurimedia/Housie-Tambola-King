import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

/** A box (px) where no star may sit: a button, a title, an icon. */
export type StarRect = { x1: number; y1: number; x2: number; y2: number };

/** Candidate star spots (x, y as 0–1 of the free area, radius), scattered evenly over the whole area. */
const FIELD: [number, number, number][] = [
  [0.03, 0.2, 1.3], [0.09, 0.62, 1.6], [0.14, 0.9, 1.2], [0.2, 0.35, 1.5], [0.25, 0.75, 1.2], [0.31, 0.12, 1.4], [0.36, 0.52, 1.7], [0.41, 0.88, 1.3],
  [0.46, 0.28, 1.2], [0.51, 0.66, 1.6], [0.56, 0.08, 1.3], [0.61, 0.45, 1.4], [0.66, 0.82, 1.7], [0.71, 0.22, 1.2], [0.76, 0.58, 1.5], [0.81, 0.92, 1.3],
  [0.86, 0.32, 1.6], [0.91, 0.7, 1.2], [0.96, 0.15, 1.4], [0.98, 0.5, 1.3], [0.06, 0.42, 1.1], [0.17, 0.12, 1.2], [0.28, 0.55, 1.1], [0.44, 0.48, 1.1],
  [0.53, 0.94, 1.2], [0.63, 0.25, 1.1], [0.73, 0.72, 1.1], [0.88, 0.05, 1.1], [0.33, 0.95, 1.1], [0.94, 0.88, 1.2],
];
/** A light sprinkle for small cards (x %, y %, radius). */
const FEW: [number, number, number][] = [[14, 70, 1.4], [42, 84, 1.2], [70, 64, 1.5], [88, 86, 1.1], [58, 40, 1]];

/**
 * Twinkling stars (owner, 2026-12-01). Headers: spread over the whole header below the status bar
 * (`top`), skipping every box in `avoid` (buttons, titles, icons — never drawn on them).
 * few = a light sprinkle over a small card. Two groups fade in turn, on the native driver.
 */
export function HeaderStars({
  opacity = 1,
  few = false,
  top = 0,
  avoid,
}: {
  opacity?: number;
  few?: boolean;
  /** keep this many px at the top clear (the status bar) */
  top?: number;
  /** boxes to keep clear, from the header's width and height */
  avoid?: (w: number, h: number) => StarRect[];
}) {
  const v = useRef(new Animated.Value(0)).current;
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) setSize({ w: width, h: height });
  };
  const spots = useMemo(() => {
    if (few) return FEW.map(([x, y, r]) => ({ x: `${x}%`, y: `${y}%`, r }));
    const { w, h } = size;
    if (!w || !h) return [];
    const y0 = top + 6;
    const span = Math.max(0, h - 4 - y0);
    const rects = avoid ? avoid(w, h) : [];
    const pad = 6;
    return FIELD.map(([fx, fy, r]) => ({ px: fx * w, py: y0 + fy * span, r }))
      .filter(({ px, py }) => !rects.some((b) => px > b.x1 - pad && px < b.x2 + pad && py > b.y1 - pad && py < b.y2 + pad))
      .map(({ px, py, r }) => ({ x: px, y: py, r }));
  }, [few, size, top, avoid]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]} onLayout={onLayout}>
      {[0, 1].map((g) => (
        <Animated.View key={g} style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: g ? [1, 0.3] : [0.3, 1] }) }]}>
          <Svg width="100%" height="100%">
            {spots
              .filter((_, i) => i % 2 === g)
              .map((s, i) => (
                <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" />
              ))}
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

/** The thin gold line along the bottom of every header (owner, 2026-12-01). */
export function GoldLine() {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['rgba(253,230,138,0)', '#FDE68A', '#F5B700', '#FDE68A', 'rgba(253,230,138,0)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ position: 'absolute', left: '10%', right: '10%', bottom: 0, height: 2, borderRadius: 1 }}
    />
  );
}

/**
 * The usual header: back button on the left, a centred title, buttons on the right.
 * `titleChars` sizes the title box (about 11 px per character at the header title size).
 */
export const centredHeaderAvoid =
  (top: number, titleChars: number, rightW = 108) =>
  (w: number, h: number): StarRect[] => {
    const tw = Math.min(w - 2 * 92, titleChars * 11 + 12);
    return [
      { x1: 0, y1: top, x2: 66, y2: h },
      { x1: w - rightW, y1: top, x2: w, y2: h },
      { x1: (w - tw) / 2, y1: top, x2: (w + tw) / 2, y2: h - 10 },
    ];
  };
