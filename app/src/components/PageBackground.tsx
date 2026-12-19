import React, { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useSettingsStore } from '@/state/settingsStore';

/**
 * The page behind every screen = owner's pick 24 "Horizon glow" from the calm backgrounds gallery
 * (https://claude.ai/artifact/YA6SvCNnSJ96JNB2txsjtV, 2026-12-19): no pictures — a deep diagonal
 * gradient in the app theme's colours, a soft glow of the theme light colour rising from below the
 * bottom edge like a horizon, and a light vignette.
 */
export const PageBackground = memo(function PageBackground() {
  const appTheme = useSettingsStore((s) => s.appTheme);
  const { width: W, height: H } = useWindowDimensions();
  const t = currentAppTheme();
  void appTheme;
  const a = mixHex(t.hero[0], '#000000', 0.25);
  const b = mixHex(t.hero[1], '#000000', 0.35);
  const c = mixHex(t.hero[2], '#000000', 0.45);
  // Gallery numbers were drawn on a 300 × 600 page: scale them to this screen.
  const sx = W / 300;
  const sy = H / 600;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: a }]}>
      <Svg width={W} height={H}>
        <Defs>
          <LinearGradient id="pbBase" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={b} />
            <Stop offset="0.55" stopColor={a} />
            <Stop offset="1" stopColor={mixHex(c, a, 0.6)} />
          </LinearGradient>
          <RadialGradient id="pbGlow" cx={150 * sx} cy={700 * sy} r={420 * Math.max(sx, sy)} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={t.primaryLight} stopOpacity={0.38} />
            <Stop offset="1" stopColor={t.primaryLight} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="pbVig" cx="0.5" cy="0.45" r="0.75">
            <Stop offset="0.55" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.45} />
          </RadialGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#pbBase)" />
        <Rect width={W} height={H} fill="url(#pbGlow)" />
        <Rect width={W} height={H} fill="url(#pbVig)" />
      </Svg>
    </View>
  );
});
