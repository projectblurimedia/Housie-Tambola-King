import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * A card edge with a shiny light running round it (owner, 2026-12-11: Profile → Store card). A big
 * gradient square turns behind the card (native driver, nothing on the JS thread); the card itself
 * covers all but the `width` px edge, so only a gold glint sweeps round the border.
 */
export function ShinyBorder({ children, radius = 18, width = 2, base = '#B87400', style }: { children: React.ReactNode; radius?: number; width?: number; base?: string; style?: StyleProp<ViewStyle> }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 3200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View style={[{ borderRadius: radius, padding: width, overflow: 'hidden', backgroundColor: base }, style]}>
      <Animated.View pointerEvents="none" style={[styles.spinner, { transform: [{ rotate }] }]}>
        <LinearGradient
          colors={['rgba(255,241,168,0)', 'rgba(255,241,168,0)', '#FFF1A8', '#FFFFFF', '#F5B700', 'rgba(245,183,0,0)', 'rgba(245,183,0,0)']}
          locations={[0, 0.38, 0.46, 0.5, 0.54, 0.62, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View style={{ borderRadius: radius - width, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

const S = 900;
const styles = StyleSheet.create({
  spinner: { position: 'absolute', width: S, height: S, left: '50%', top: '50%', marginLeft: -S / 2, marginTop: -S / 2 },
});
