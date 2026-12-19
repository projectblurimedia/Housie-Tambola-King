import React, { memo, useContext, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { blurModule, noteGlass, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useHasThemeOverride, useThemeColors } from '@/theme/useThemeColors';
import { SolidSurfaceContext } from '@/theme/solidContext';
import { useSettingsStore } from '@/state/settingsStore';

/**
 * Premium frosted glass on a card (owner, 2026-12-19). On normal screens: the page scene behind,
 * really blurred where the build can (expo-blur, Android 12+), under a light glass fill in the app
 * theme's colours (lighter at the top), a soft sheen and a fine inner rim — no bright line on the edge.
 * Inside a party game the glass takes that game's own colours (never the app theme / theme pack), and
 * inside a pop-up it is solid. Put it first inside the card; give it the card's corner radius.
 */
export const GlassSheen = memo(function GlassSheen({ radius = 16 }: { radius?: number }) {
  useSettingsStore((s) => s.appTheme);
  const party = useHasThemeOverride();
  const solid = useContext(SolidSurfaceContext);
  const { colors } = useThemeColors();
  const target = useBlurTarget((s) => (s.stack.length ? s.stack[s.stack.length - 1].ref : undefined));
  const Blur = !party && !solid && REAL_BLUR && target ? blurModule()?.BlurView : undefined;
  useEffect(() => noteGlass(!!Blur), [Blur]);

  let top: string;
  let bottom: string;
  if (party) {
    // The game's own palette (PARTY_THEME): its surface lit with its light colour.
    top = mixHex(mixHex(colors.surface.slice(0, 7), colors.primaryLight, 0.22), '#FFFFFF', 0.08);
    bottom = mixHex(colors.surface.slice(0, 7), '#000000', 0.25);
  } else {
    const t = currentAppTheme();
    top = mixHex(mixHex(t.hero[1], t.primaryLight, 0.22), '#FFFFFF', 0.12);
    bottom = mixHex(mixHex(t.hero[1], t.hero[2], 0.3), '#000000', 0.3);
  }
  // Over a real blur the fill stays light so the frosted scene shows through; without blur it is
  // nearly solid so text never fights the picture behind.
  const a = Blur ? ['80', 'A6'] : solid || party ? ['F2', 'F7'] : ['D1', 'E6'];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      {Blur ? (
        <Blur blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={55} blurReductionFactor={0.25} tint="dark" style={StyleSheet.absoluteFill} />
      ) : null}
      <LinearGradient colors={[top + a[0], bottom + a[1]]} start={{ x: 0, y: 0 }} end={{ x: 0.3, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={['#FFFFFF2E', '#FFFFFF0A', '#FFFFFF00']}
        locations={[0, 0.4, 0.7]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { margin: 1, borderRadius: Math.max(0, radius - 1), borderWidth: 1, borderColor: '#FFFFFF12' }]} />
    </View>
  );
});
