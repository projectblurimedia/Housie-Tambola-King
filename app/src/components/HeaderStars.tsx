import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

/** Fixed star spots (x %, y %, radius). */
const STARS: [number, number, number][] = [
  [6, 24, 1.6], [16, 68, 1.2], [27, 18, 2], [38, 76, 1.2], [49, 30, 1.5], [60, 70, 1.6], [71, 20, 1.8], [82, 60, 1.3], [93, 28, 1.6], [12, 44, 1.1], [66, 46, 1.1], [88, 82, 1.2], [33, 48, 1], [55, 12, 1.2],
];

/**
 * Twinkling stars for every header (owner, 2026-12-01): two groups fading in turn, on the native
 * driver. Drawn behind the header's content; it never catches touches.
 */
export function HeaderStars({ opacity = 1 }: { opacity?: number }) {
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
            {STARS.filter((_, i) => i % 2 === g).map(([x, y, r], i) => (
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
