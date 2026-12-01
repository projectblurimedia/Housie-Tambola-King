import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

/** Star spots (x %, y %, radius): spread across the whole width, from just under the status bar to the bottom edge. */
const STARS: [number, number, number][] = [
  [4, 48, 1.5], [10, 80, 1.6], [17, 38, 1.3], [23, 64, 1.8], [29, 90, 1.3], [35, 46, 1.4], [41, 74, 1.9], [47, 36, 1.2], [53, 86, 1.5],
  [59, 56, 1.7], [65, 92, 1.3], [71, 42, 1.5], [77, 70, 1.8], [83, 88, 1.3], [89, 52, 1.6], [95, 78, 1.4], [44, 58, 1.1], [80, 34, 1.2],
];
/** A light sprinkle for small cards. */
const FEW: [number, number, number][] = [[14, 70, 1.4], [42, 84, 1.2], [70, 64, 1.5], [88, 86, 1.1], [58, 40, 1]];

/**
 * Twinkling stars for every header (owner, 2026-12-01): two groups fading in turn, on the native
 * driver. Drawn behind the header's content; it never catches touches.
 */
export function HeaderStars({
  opacity = 1,
  few = false,
  clearLeft = false,
  clearRight = false,
}: {
  opacity?: number;
  /** a light sprinkle (cards) */
  few?: boolean;
  /** no stars behind the back button (left) / header buttons (right) */
  clearLeft?: boolean;
  clearRight?: boolean;
}) {
  const spots = (few ? FEW : STARS).filter(([x]) => !(clearLeft && x < 17) && !(clearRight && x > 83));
  const v = useRef(new Animated.Value(0)).current;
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
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      {[0, 1].map((g) => (
        <Animated.View key={g} style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: g ? [1, 0.3] : [0.3, 1] }) }]}>
          <Svg width="100%" height="100%">
            {spots.filter((_, i) => i % 2 === g).map(([x, y, r], i) => (
              <Circle key={i} cx={`${x}%`} cy={`${y}%`} r={r} fill="#FFFFFF" />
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
