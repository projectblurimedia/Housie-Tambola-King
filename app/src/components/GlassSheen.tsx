import React, { createContext, memo, useContext, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGrad, Rect, Stop } from 'react-native-svg';
import { useHasThemeOverride, useThemeColors } from '@/theme/useThemeColors';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useSettingsStore } from '@/state/settingsStore';

let gid = 0;

/** The card gradient (app theme, right → left as GlassSheen draws it) for pieces of one long card (Looks dropdowns). */
export function cardGradient(): [string, string, string] {
  const th = currentAppTheme();
  if (th.cardStops) return th.cardStops;
  return [mixHex(th.hero[0], '#000000', 0.25), mixHex(th.hero[1], '#000000', 0.12), mixHex(mixHex(th.hero[2], th.primaryLight, 0.12), '#000000', 0.3)];
}

/** Inside a DropSection the items are soft glass panels, not a second gradient card. */
export const InnerGlass = createContext(false);

/**
 * Card background (owner, 2026-12-19): the Home Daily bonus card's look on every card — the app theme's
 * header colours as a strong left-to-right gradient (hero 2 tinted light on the left → hero 1 → dark hero 0 on the right) with a soft gold glow over the top 60 %, framed by the
 * polished gold edge (pick 11). Inside party games the gradient is the game's own colours.
 * Put it first inside the card; give it the card's corner radius.
 */
export const GlassSheen = memo(function GlassSheen({ radius = 16 }: { radius?: number }) {
  useSettingsStore((s) => s.appTheme);
  const inner = useContext(InnerGlass);
  const { colors } = useThemeColors();
  const party = useHasThemeOverride();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [id] = useState(() => `db${gid++}`);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (!size || Math.abs(size.w - w) > 0.5 || Math.abs(size.h - h) > 0.5) setSize({ w, h });
  };
  const th = currentAppTheme(), hero = th.hero;
  // Stronger left-to-right gradient (owner, 2026-12-19): bright tint of the theme light colour on
  // the left → theme colour → dark on the right.
  const pl = party ? colors.primaryLight : currentAppTheme().primaryLight;
  const grad: [string, string, string] = party
    ? [mixHex(colors.background.slice(0, 7), '#000000', 0.15), colors.surface.slice(0, 7), mixHex(mixHex(colors.surfaceAlt.slice(0, 7), pl, 0.22), '#000000', 0.08)]
    : th.cardStops ?? [mixHex(hero[0], '#000000', 0.25), mixHex(hero[1], '#000000', 0.12), mixHex(mixHex(hero[2], pl, 0.12), '#000000', 0.3)];
  const edge = (!party && th.edge) || ['#FFF1A8', '#B87400', '#FFE27A', '#8A5A00'];
  const glowHex = (!party && th.glow) || '#FDE68A';
  const r = radius;
  if (inner)
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)' }]}
      >
        <LinearGradient colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.7 }} style={StyleSheet.absoluteFill} />
      </View>
    );
  return (
    <View pointerEvents="none" onLayout={onLayout} style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }]}>
      <LinearGradient colors={grad} start={{ x: 1, y: 0.5 }} end={{ x: 0, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[`${glowHex}2E`, `${glowHex}00`]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />
      {size ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          <Defs>
            <SvgGrad id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={edge[0]} />
              <Stop offset="0.33" stopColor={edge[1]} />
              <Stop offset="0.66" stopColor={edge[2]} />
              <Stop offset="1" stopColor={edge[3]} />
            </SvgGrad>
          </Defs>
          <Rect x={0.75} y={0.75} width={size.w - 1.5} height={size.h - 1.5} rx={r - 0.75} ry={r - 0.75} fill="none" stroke={`url(#${id}g)`} strokeWidth={1.5} />
        </Svg>
      ) : null}
    </View>
  );
});
