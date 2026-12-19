import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { parse, SvgAst } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/theme';
import { currentAppTheme } from '@/theme/colors';
import { portalSceneXml } from '@/theme/portalScene';
import { useSettingsStore } from '@/state/settingsStore';

/** Parsed scenes per theme + size: every screen shows the same picture, parsed once. */
const cache = new Map<string, ReturnType<typeof parse>>();

/**
 * The page behind every screen (owner's pick, 2026-12-19): the "portal + fleur-de-lis crown" scene in
 * the app theme's colours — nebula sky, two beams from the header buttons onto a glowing ring with a
 * gold crown and Housie balls at the bottom (theme/portalScene).
 */
export const PageBackground = memo(function PageBackground() {
  const { colors } = useThemeColors();
  const appTheme = useSettingsStore((s) => s.appTheme);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const beamY = insets.top + 40;
  const ast = useMemo(() => {
    const key = `${appTheme ?? ''}|${Math.round(width)}|${Math.round(height)}|${Math.round(beamY)}`;
    let a = cache.get(key);
    if (!a) {
      try {
        a = parse(portalSceneXml(currentAppTheme(), width, height, beamY));
      } catch {
        a = null;
      }
      if (cache.size > 12) cache.clear();
      cache.set(key, a);
    }
    return a;
  }, [appTheme, width, height, beamY]);
  const scene = ast ? <SvgAst ast={ast} override={{ width, height }} /> : null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
      {scene}
      {/* Softened: the scene is blurred in the SVG itself, under a dim veil. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#00000038' }]} />
    </View>
  );
});
