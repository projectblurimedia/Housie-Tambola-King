import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemeColors } from '@/theme/useThemeColors';
import { useSettingsStore } from '@/state/settingsStore';

/**
 * Card background (owner, 2026-12-19): the same colour as the Home Caller Mode card — the theme's own
 * surface colour (a party game's surface inside party screens, solid inside pop-ups). No blur layer:
 * the real blur re-drew on every tap and made all the cards flash darker.
 * Put it first inside the card; give it the card's corner radius.
 */
export const GlassSheen = memo(function GlassSheen({ radius = 16 }: { radius?: number }) {
  useSettingsStore((s) => s.appTheme);
  const { colors } = useThemeColors();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: colors.surface }]} />;
});
