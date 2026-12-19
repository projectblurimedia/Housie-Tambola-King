import React, { memo, useContext, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationRouteContext } from '@react-navigation/native';
import { blurModule, noteGlass, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';
import { useHasThemeOverride, useThemeColors } from '@/theme/useThemeColors';
import { SolidSurfaceContext } from '@/theme/solidContext';
import { useSettingsStore } from '@/state/settingsStore';

/**
 * Card background = owner's pick 01 "Frosted clear" (glass gallery, 2026-12-19): the page scene behind
 * really blurred (expo-blur, 1.2.4+, Android 12+), the blur's own white veil (default tint: 27 × 0.44 ≈ 12 %, radius 27 / 1.5 = 18) and a soft white edge (the
 * card's own border). Each card blurs only its own screen's scene (route key) — following the newest
 * screen made every card flash dark while the next screen faded in.
 * Without real blur (older builds), in party games (the game's own colours) and in pop-ups the card
 * is the theme surface colour instead. Put it first inside the card; give it the card's corner radius.
 */
export const GlassSheen = memo(function GlassSheen({ radius = 16 }: { radius?: number }) {
  useSettingsStore((s) => s.appTheme);
  const { colors } = useThemeColors();
  const party = useHasThemeOverride();
  const solid = useContext(SolidSurfaceContext);
  const routeKey = useContext(NavigationRouteContext)?.key ?? 'root';
  const target = useBlurTarget((s) => s.byKey[routeKey]);
  const Blur = !party && !solid && REAL_BLUR && target ? blurModule()?.BlurView : undefined;
  useEffect(() => noteGlass(!!Blur), [Blur]);
  if (!Blur) {
    return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: colors.surface }]} />;
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <Blur blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={27} blurReductionFactor={1.5} tint="default" style={StyleSheet.absoluteFill} />
    </View>
  );
});
