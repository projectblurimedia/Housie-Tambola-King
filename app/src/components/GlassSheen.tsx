import React, { memo, useContext, useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGrad, RadialGradient, Rect, Stop } from 'react-native-svg';
import { NavigationRouteContext } from '@react-navigation/native';
import { blurModule, noteGlass, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';
import { useHasThemeOverride, useThemeColors } from '@/theme/useThemeColors';
import { SolidSurfaceContext } from '@/theme/solidContext';
import { useSettingsStore } from '@/state/settingsStore';

let gid = 0;

/**
 * Card background = owner's pick 08 "Liquid drop" from the glass gallery
 * (https://claude.ai/artifact/LY561KLRR9y5H4Lq3juDfz), copied layer for layer from the gallery's CSS:
 *   backdrop blur 9 px + 4 % white            → expo-blur, tint default, intensity 9 (9 × 0.44 % white)
 *   radial 120 % × 70 % at 50 % −10 %: white 25 % → 3 % at 60 %   (glossy bulge on top)
 *   radial 90 % × 40 % at 50 % 115 %: white 18 % → 0 at 70 %      (light pooling at the bottom)
 *   border 1 px white 22 %
 *   inset 0 1.5 px 0 white 80 %   (bright top lip)   ·   inset 0 −2 px 3 px white 40 % (bottom lip)
 * Each card blurs only its own screen's scene (route key). Without real blur (older builds), in party
 * games (the game's own colours) and in pop-ups the same lights sit on the solid surface colour.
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
  const [id] = useState(() => `ld${gid++}`);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (!size || Math.abs(size.w - w) > 0.5 || Math.abs(size.h - h) > 0.5) setSize({ w, h });
  };
  const r = radius;
  return (
    <View
      pointerEvents="none"
      onLayout={onLayout}
      style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }, Blur ? null : { backgroundColor: colors.surface }]}
    >
      {Blur ? (
        <Blur blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={9} blurReductionFactor={1} tint="default" style={StyleSheet.absoluteFill} />
      ) : null}
      {size ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id={`${id}t`} cx="0.5" cy="-0.1" rx="1.2" ry="0.7" fx="0.5" fy="-0.1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.25} />
              <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.03} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.03} />
            </RadialGradient>
            <RadialGradient id={`${id}b`} cx="0.5" cy="1.15" rx="0.9" ry="0.4" fx="0.5" fy="1.15">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
              <Stop offset="0.7" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
            {/* Top lip: bright along the top edge, gone by the corner's end. */}
            <SvgGrad id={`${id}u`} x1="0" y1="0" x2="0" y2={String(Math.min(r, size.h / 2))} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
              <Stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0.15} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </SvgGrad>
            {/* Bottom lip: a softer glow along the bottom edge. */}
            <SvgGrad id={`${id}d`} x1="0" y1={String(size.h - Math.min(r, size.h / 2))} x2="0" y2={String(size.h)} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.12} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.4} />
            </SvgGrad>
          </Defs>
          <Rect x={0} y={0} width={size.w} height={size.h} fill={`url(#${id}t)`} />
          <Rect x={0} y={0} width={size.w} height={size.h} fill={`url(#${id}b)`} />
          <Rect x={0.5} y={0.5} width={size.w - 1} height={size.h - 1} rx={r - 0.5} ry={r - 0.5} fill="none" stroke="#FFFFFF" strokeOpacity={0.22} strokeWidth={1} />
          <Rect x={1.75} y={1.75} width={size.w - 3.5} height={size.h - 3.5} rx={Math.max(0, r - 1.75)} ry={Math.max(0, r - 1.75)} fill="none" stroke={`url(#${id}u)`} strokeWidth={1.5} />
          <Rect x={2.25} y={2.25} width={size.w - 4.5} height={size.h - 4.5} rx={Math.max(0, r - 2.25)} ry={Math.max(0, r - 2.25)} fill="none" stroke={`url(#${id}d)`} strokeWidth={2.5} />
        </Svg>
      ) : null}
    </View>
  );
});
