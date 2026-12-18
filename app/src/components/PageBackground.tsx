import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemeColors } from '@/theme';

/**
 * The page behind every screen (owner, 2026-12-18): for now just the plain dark theme background
 * (the theme's own deep colour, as in the old dark mode) — no wallpaper, lights or symbols.
 */
export const PageBackground = memo(function PageBackground() {
  const { colors } = useThemeColors();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />;
});
