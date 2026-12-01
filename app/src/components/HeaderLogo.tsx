import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop, parse, SvgAst } from 'react-native-svg';
import { Rays } from '@/components/Wordmark';
import { LOGO_105_RATIO, LOGO_105_SVG } from '@/components/logo105';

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

/**
 * Soft gold light rays that slowly turn behind a header (owner's pick 105-C), with a warm glow in
 * the middle and darker edges so text on top stays easy to read. Runs on the native driver.
 */
export function TurningRays({ size = 760, color = '#FDE68A' }: { size?: number; color?: string }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.centre}>
        <Animated.View style={{ width: size, height: size, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
          <Rays size={size} color={color} opacity={0.16} count={18} />
        </Animated.View>
      </View>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="hdrGlow" cx="50%" cy="58%" r="70%">
            <Stop offset="0" stopColor={color} stopOpacity={0.18} />
            <Stop offset="0.45" stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.35} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#hdrGlow)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
