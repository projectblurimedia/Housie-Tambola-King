import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

/** Stars along a header's bottom strip (x %, y % of the strip, radius): spread across the whole width. */
const STRIP: [number, number, number][] = [
  [3, 40, 1.3], [9, 75, 1.6], [15, 30, 1.2], [21, 65, 1.7], [27, 35, 1.3], [33, 80, 1.5], [39, 45, 1.2], [45, 70, 1.8], [51, 30, 1.3],
  [57, 65, 1.5], [63, 40, 1.2], [69, 80, 1.7], [75, 35, 1.3], [81, 70, 1.5], [87, 40, 1.2], [93, 75, 1.6], [98, 45, 1.2],
];
/** A light sprinkle for small cards (x %, y %, radius). */
const FEW: [number, number, number][] = [[14, 70, 1.4], [42, 84, 1.2], [70, 64, 1.5], [88, 86, 1.1], [58, 40, 1]];

/**
 * Twinkling stars (owner, 2026-12-01). Headers: a thin strip along the bottom edge, under the
 * buttons and titles (never on them) and away from the status bar. few = a light sprinkle over a
 * small card (Create / Join, picture cards). Two groups fade in turn, on the native driver.
 */
export function HeaderStars({ opacity = 1, few = false, height = 16 }: { opacity?: number; few?: boolean; /** strip height (headers) */ height?: number }) {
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
  const spots = few ? FEW : STRIP;
  const box = few ? StyleSheet.absoluteFill : { position: 'absolute' as const, left: 0, right: 0, bottom: 3, height };
  return (
    <View pointerEvents="none" style={[box, { opacity }]}>
      {[0, 1].map((g) => (
        <Animated.View key={g} style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: g ? [1, 0.3] : [0.3, 1] }) }]}>
          <Svg width="100%" height="100%">
            {spots
              .filter((_, i) => i % 2 === g)
              .map(([x, y, r], i) => (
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
