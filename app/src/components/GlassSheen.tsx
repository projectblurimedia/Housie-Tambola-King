import React, { memo, useContext, useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGrad, RadialGradient, Rect, Stop } from 'react-native-svg';
import { NavigationRouteContext } from '@react-navigation/native';
import { blurModule, noteGlass, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';
import { useHasThemeOverride, useThemeColors } from '@/theme/useThemeColors';
import { SolidSurfaceContext } from '@/theme/solidContext';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useSettingsStore } from '@/state/settingsStore';

let gid = 0;

/**
 * Card background = owner's pick 06 "Liquid glass · dark", made more premium (glass gallery,
 * 2026-12-19): the page scene really blurred behind (expo-blur, 1.2.4+, Android 12+), a deep body that
 * is clear at the top-left and smoky at the bottom-right with a faint theme glow, a soft specular light
 * in the top-left corner, a shadow pooling inside the bottom edge, and a thick rolled rim of light —
 * bright on the top-left, fading round the sides, catching again on the bottom-right — with a fine inner
 * rim inside it. Each card blurs only its own screen's scene (route key).
 * Without real blur (older builds), in party games (the game's own colours) and in pop-ups the body is
 * solid but keeps the same rim and lights. Put it first inside the card; give it the card's corner radius.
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
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [id] = useState(() => `lg${gid++}`);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (!size || Math.abs(size.w - w) > 0.5 || Math.abs(size.h - h) > 0.5) setSize({ w, h });
  };

  const base = party ? colors.surface.slice(0, 7) : mixHex(currentAppTheme().hero[1], currentAppTheme().hero[0], 0.35);
  const glow = party ? colors.primaryLight : currentAppTheme().primaryLight;
  // Body: with blur a clear top-left and smoky bottom-right; without blur the same look, but solid.
  const body: [string, string, string] = Blur
    ? ['#FFFFFF1A', mixHex(base, '#000000', 0.2) + '59', mixHex(base, '#000000', 0.45) + '8C']
    : [mixHex(base, '#FFFFFF', 0.1) + 'F5', mixHex(base, '#000000', 0.1) + 'F7', mixHex(base, '#000000', 0.35) + 'FA'];
  const r = radius;
  return (
    <View pointerEvents="none" onLayout={onLayout} style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }]}>
      {Blur ? (
        <Blur blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={20} blurReductionFactor={1.4} tint="dark" style={StyleSheet.absoluteFill} />
      ) : null}
      <LinearGradient colors={body} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.85, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* Shadow pooling inside the bottom edge (thick glass). */}
      <LinearGradient colors={['#00000000', '#00000047']} start={{ x: 0, y: 0.55 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      {size ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id={`${id}s`} cx="0.12" cy="0" rx="0.75" ry="0.9" fx="0.12" fy="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
              <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0.05} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`${id}g`} cx="0.9" cy="1.05" rx="0.6" ry="0.8">
              <Stop offset="0" stopColor={glow} stopOpacity={0.18} />
              <Stop offset="1" stopColor={glow} stopOpacity={0} />
            </RadialGradient>
            {/* The rolled rim: bright top-left, fading round the sides, catching again bottom-right. */}
            <SvgGrad id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
              <Stop offset="0.28" stopColor="#FFFFFF" stopOpacity={0.28} />
              <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.45} />
            </SvgGrad>
          </Defs>
          <Rect x={0} y={0} width={size.w} height={size.h} fill={`url(#${id}s)`} />
          <Rect x={0} y={0} width={size.w} height={size.h} fill={`url(#${id}g)`} />
          <Rect x={0.9} y={0.9} width={size.w - 1.8} height={size.h - 1.8} rx={r - 0.9} ry={r - 0.9} fill="none" stroke={`url(#${id}r)`} strokeWidth={1.8} />
          <Rect x={2.6} y={2.6} width={size.w - 5.2} height={size.h - 5.2} rx={Math.max(0, r - 2.6)} ry={Math.max(0, r - 2.6)} fill="none" stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={1} />
        </Svg>
      ) : null}
    </View>
  );
});
