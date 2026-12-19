import React, { memo, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { parse, SvgAst } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/theme';
import { currentAppTheme } from '@/theme/colors';
import { portalSceneXml } from '@/theme/portalScene';
import { useSettingsStore } from '@/state/settingsStore';
import { blurModule, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';

/** Parsed scenes per theme + size: every screen shows the same picture, parsed once. */
const cache = new Map<string, ReturnType<typeof parse>>();
let nextId = 1;

/**
 * The page behind every screen (owner's pick, 2026-12-19): the "portal + fleur-de-lis crown" scene in
 * the app theme's colours — nebula sky, two beams from the header buttons onto a glowing ring with a
 * gold crown and Housie balls at the bottom (theme/portalScene). With real blur (state/blurTarget) the
 * scene is the blur source for the glass cards above it.
 */
export const PageBackground = memo(function PageBackground() {
  const { colors } = useThemeColors();
  const appTheme = useSettingsStore((s) => s.appTheme);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const beamY = insets.top + 40;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ref = useRef<any>(null);
  const push = useBlurTarget((s) => s.push);
  const pop = useBlurTarget((s) => s.pop);
  useEffect(() => {
    if (!REAL_BLUR) return;
    const id = nextId++;
    push(id, ref);
    return () => pop(id);
  }, [push, pop]);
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
  const mod = REAL_BLUR ? blurModule() : null;
  const Target = mod?.BlurTargetView;
  const Blur = mod?.BlurView;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
      {Target ? (
        <Target ref={ref} style={StyleSheet.absoluteFill}>
          {scene}
        </Target>
      ) : (
        scene
      )}
      {/* Softened (owner: the picture stood out too much): a light blur where the build can, and a dim veil. */}
      {Target && Blur ? <Blur blurTarget={ref} blurMethod="dimezisBlurViewSdk31Plus" intensity={14} blurReductionFactor={0.5} tint="dark" style={StyleSheet.absoluteFill} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#00000033' }]} />
    </View>
  );
});
