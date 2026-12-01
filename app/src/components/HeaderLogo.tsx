import { HeaderStars } from '@/components/HeaderStars';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Rays } from '@/components/Wordmark';
import type { AppTheme } from '@/theme';

export { Logo105 } from '@/components/LogoTitle';

const useLoop = (ms: number, reverse = false) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = reverse
      ? Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]))
      : Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, ms, reverse]);
  return v;
};

/** Star spots (x %, y %, size): spread across the whole width, middle to bottom edge; none up top (status bar). */
const STARS: [number, number, number][] = [
  [4, 46, 1.6], [12, 78, 1.8], [20, 56, 1.4], [27, 92, 1.6], [34, 70, 2], [41, 48, 1.4], [48, 88, 1.6], [55, 62, 1.8], [62, 94, 1.4], [69, 50, 1.6], [76, 80, 2], [83, 58, 1.4], [90, 90, 1.6], [96, 66, 1.8],
  [8, 36, 1.2], [58, 38, 1.2], [88, 40, 1.2],
];

/**
 * Everything behind the header, from the app theme (owner's picks): slowly turning light rays,
 * soft drifting aurora light, twinkling stars, a warm centre glow with darker edges, and an
 * optional thin gold line along the bottom. All animated on the native driver.
 */
export function HeaderFx({ theme, top = 0 }: { theme: AppTheme; /** status bar height */ top?: number }) {
  const spin = useLoop(24000);
  const twinkle = useLoop(1600, true);
  const drift = useLoop(9000, true);
  const size = 760;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {theme.aurora ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { opacity: 0.85, transform: [{ translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-14, 14] }) }, { scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] },
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id="au1" cx="25%" cy="35%" r="45%">
                <Stop offset="0" stopColor={theme.aurora[0]} stopOpacity={0.55} />
                <Stop offset="1" stopColor={theme.aurora[0]} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="au2" cx="75%" cy="65%" r="45%">
                <Stop offset="0" stopColor={theme.aurora[1]} stopOpacity={0.5} />
                <Stop offset="1" stopColor={theme.aurora[1]} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#au1)" />
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#au2)" />
          </Svg>
        </Animated.View>
      ) : null}
      <View style={styles.centre}>
        <Animated.View style={{ width: size, height: size, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
          <Rays size={size} color={theme.ray} opacity={0.16} count={18} />
        </Animated.View>
      </View>
      {/* The same spread stars as every header. */}
      {theme.stars ? (
        <HeaderStars
          top={top}
          avoid={(w, h) => [
            { x1: 0, y1: top, x2: 70, y2: h },
            { x1: w - 74, y1: top, x2: w, y2: h },
            { x1: (w - 170) / 2, y1: top, x2: (w + 170) / 2, y2: h - 4 },
          ]}
        />
      ) : null}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          {/* A soft even glow from the middle; light edges only, so the top is not darker than the rest. */}
          <RadialGradient id="hdrGlow" cx="50%" cy="50%" r="75%">
            <Stop offset="0" stopColor={theme.ray} stopOpacity={0.12} />
            <Stop offset="0.5" stopColor={theme.ray} stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.1} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#hdrGlow)" />
      </Svg>
      {/* The gold line in every theme (owner, 2026-12-01). */}
      {theme ? <LinearGradient colors={['rgba(253,230,138,0)', '#FDE68A', '#F5B700', '#FDE68A', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goldLine} /> : null}
    </View>
  );
}

/** Kept for other headers: just the turning rays. */
export function TurningRays({ size = 760, color = '#FDE68A' }: { size?: number; color?: string }) {
  const spin = useLoop(24000);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.centre}>
        <Animated.View style={{ width: size, height: size, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
          <Rays size={size} color={color} opacity={0.16} count={18} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  goldLine: { position: 'absolute', left: '10%', right: '10%', bottom: 0, height: 2, borderRadius: 1 },
});
