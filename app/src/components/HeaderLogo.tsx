import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop, parse, SvgAst } from 'react-native-svg';
import { Rays } from '@/components/Wordmark';
import { LOGO_105_RATIO, LOGO_105_SVG } from '@/components/logo105';
import type { AppTheme } from '@/theme';

/** The owner's title logo (105): parsed once for the whole app. */
const LOGO_AST = parse(LOGO_105_SVG);

export function Logo105({ height = 56 }: { height?: number }) {
  const width = height * LOGO_105_RATIO;
  return (
    <View style={{ width, height }} accessibilityRole="header" accessibilityLabel="Housie Tambola King">
      <SvgAst ast={LOGO_AST} override={{ width, height }} />
    </View>
  );
}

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

/** Fixed star spots (x %, y %, size). */
const STARS: [number, number, number][] = [
  [8, 22, 2], [20, 70, 1.5], [31, 14, 2.4], [44, 82, 1.5], [56, 26, 1.8], [67, 74, 2], [78, 18, 2.2], [90, 58, 1.6], [14, 46, 1.4], [72, 44, 1.4], [38, 52, 1.2], [94, 30, 1.8],
];

/**
 * Everything behind the header, from the app theme (owner's picks): slowly turning light rays,
 * soft drifting aurora light, twinkling stars, a warm centre glow with darker edges, and an
 * optional thin gold line along the bottom. All animated on the native driver.
 */
export function HeaderFx({ theme }: { theme: AppTheme }) {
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
      {theme.stars ? (
        <>
          {[0, 1].map((g) => (
            <Animated.View key={g} style={[StyleSheet.absoluteFill, { opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: g ? [1, 0.35] : [0.35, 1] }) }]}>
              <Svg width="100%" height="100%">
                {STARS.filter((_, i) => i % 2 === g).map(([x, y, r], i) => (
                  <Circle key={i} cx={`${x}%`} cy={`${y}%`} r={r} fill="#FFFFFF" />
                ))}
              </Svg>
            </Animated.View>
          ))}
        </>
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
      {theme.goldLine ? <LinearGradient colors={['rgba(253,230,138,0)', '#FDE68A', '#F5B700', '#FDE68A', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goldLine} /> : null}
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
