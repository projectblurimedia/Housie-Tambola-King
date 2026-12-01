import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

/** Star spots (x %, y %, radius): most in the lower half, few up top where the status bar is. */
const STARS: [number, number, number][] = [
  [8, 30, 1.3], [44, 26, 1.2], [86, 32, 1.4],
  [6, 58, 1.6], [18, 72, 1.2], [29, 50, 2], [39, 84, 1.3], [50, 62, 1.5], [61, 78, 1.6], [70, 54, 1.8], [80, 70, 1.3], [92, 60, 1.6], [24, 90, 1.1], [56, 92, 1.2], [76, 88, 1.2], [14, 82, 1],
];
/** A light sprinkle for small cards. */
const FEW: [number, number, number][] = [[14, 70, 1.4], [42, 84, 1.2], [70, 64, 1.5], [88, 86, 1.1], [58, 40, 1]];

/**
 * Twinkling stars for every header (owner, 2026-12-01): two groups fading in turn, on the native
 * driver. Drawn behind the header's content; it never catches touches.
 */
export function HeaderStars({ opacity = 1, few = false }: { opacity?: number; /** a light sprinkle (cards) */ few?: boolean }) {
  const spots = few ? FEW : STARS;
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
