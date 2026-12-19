import React, { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { blurModule, noteGlass, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useSettingsStore } from '@/state/settingsStore';

const GLASS_REAL_BLUR = false;

/**
 * Premium smoked glass on a card (owner, 2026-12-19): the page scene behind, really blurred where the
 * build can (expo-blur, Android 12+), under a deep theme-coloured glass fill that is lighter at the top
 * (light falling on it); a soft white sheen over the top half, a bright highlight along the top edge
 * and a fine inner rim. The fill is strong enough that text never fights the picture behind.
 * Put it first inside the card; give it the card's corner radius.
 */
export const GlassSheen = memo(function GlassSheen({ radius = 16 }: { radius?: number }) {
  useSettingsStore((s) => s.appTheme);
  const target = useBlurTarget((s) => (s.stack.length ? s.stack[s.stack.length - 1].ref : undefined));
  // Real per-card blur (expo-blur) flickered on press and did not show on phones: the page scene
  // itself is softly blurred instead (theme/portalScene), so the glass reads as frosted.
  const Blur = GLASS_REAL_BLUR && REAL_BLUR && target ? blurModule()?.BlurView : undefined;
  useEffect(() => noteGlass(!!Blur), [Blur]);
  const t = currentAppTheme();
  const top = mixHex(mixHex(t.hero[1], t.primaryLight, 0.18), '#FFFFFF', 0.1);
  const bottom = mixHex(t.hero[1], '#000000', 0.35);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      {Blur ? (
        <Blur blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={40} blurReductionFactor={0.3} tint="dark" style={StyleSheet.absoluteFill} />
      ) : null}
      <LinearGradient colors={[top + (Blur ? 'B3' : 'C7'), bottom + (Blur ? 'CC' : 'E0')]} start={{ x: 0, y: 0 }} end={{ x: 0.3, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={['#FFFFFF38', '#FFFFFF0F', '#FFFFFF00']}
        locations={[0, 0.45, 0.75]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['#FFFFFF00', '#FFFFFFD9', '#FFFFFF00']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, left: radius * 0.5, right: radius * 0.5, height: 1.2 }}
      />
      <View style={[StyleSheet.absoluteFill, { margin: 1.5, borderRadius: Math.max(0, radius - 1.5), borderWidth: 1, borderColor: '#FFFFFF14' }]} />
    </View>
  );
});
