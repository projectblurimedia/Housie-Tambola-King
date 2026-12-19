import React, { memo, useContext, useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGrad, Rect, Stop } from 'react-native-svg';
import { NavigationRouteContext } from '@react-navigation/native';
import { blurModule, noteGlass, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';
import { useHasThemeOverride, useThemeColors } from '@/theme/useThemeColors';
import { SolidSurfaceContext } from '@/theme/solidContext';
import { useSettingsStore } from '@/state/settingsStore';

let gid = 0;

/**
 * Card background = owner's pick 11 "Gold rim glass" from the glass gallery
 * (https://claude.ai/artifact/LY561KLRR9y5H4Lq3juDfz), copied from the gallery's CSS:
 *   backdrop blur 20 px + #0A0610 at 63 %   → expo-blur at its strongest (radius 25: intensity 20 / 0.8; dark tint ≈ 14 %) + #0A0610 at 58 %
 *   1.5 px polished gold border at 135°: #FFF1A8 → #B87400 → #FFE27A → #8A5A00 (SVG stroke)
 * Each card blurs only its own screen's scene (route key). Without real blur (older builds), in party
 * games (the game's own colours) and in pop-ups the gold rim sits on the solid surface colour.
 * Put it first inside the card; give it the card's corner radius.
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
  const [id] = useState(() => `gr${gid++}`);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (!size || Math.abs(size.w - w) > 0.5 || Math.abs(size.h - h) > 0.5) setSize({ w, h });
  };
  const r = radius;
  return (
    <View
      pointerEvents="none"
      onLayout={onLayout}
      style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden', backgroundColor: Blur ? undefined : colors.surface }]}
    >
      {Blur ? (
        <>
          <Blur blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={20} blurReductionFactor={0.8} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0A061094' }]} />
        </>
      ) : null}
      {size ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          <Defs>
            <SvgGrad id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFF1A8" />
              <Stop offset="0.33" stopColor="#B87400" />
              <Stop offset="0.66" stopColor="#FFE27A" />
              <Stop offset="1" stopColor="#8A5A00" />
            </SvgGrad>
          </Defs>
          <Rect x={0.75} y={0.75} width={size.w - 1.5} height={size.h - 1.5} rx={r - 0.75} ry={r - 0.75} fill="none" stroke={`url(#${id}g)`} strokeWidth={1.5} />
        </Svg>
      ) : null}
    </View>
  );
});
