import React, { createContext, useContext } from 'react';
import { useSettingsStore } from '@/state/settingsStore';
import { applyAppTheme, darkColors, solidDarkColors, ThemeColors } from './colors';
import { SolidSurfaceContext } from './solidContext';

/** A screen-wide palette that replaces light / dark (e.g. a party game's own colours). */
const OverrideContext = createContext<ThemeColors | null>(null);

/** colors = null keeps the normal light / dark palette (same tree, so nothing remounts). */
export function ThemeOverride({ colors, children }: { colors: ThemeColors | null; children: React.ReactNode }) {
  return React.createElement(OverrideContext.Provider, { value: colors }, children);
}

export function useThemeColors(): { colors: ThemeColors; isDark: boolean } {
  const override = useContext(OverrideContext);
  const solid = useContext(SolidSurfaceContext);
  // The app theme lives in shared palettes; reading it here re-renders every screen when it changes.
  const appTheme = useSettingsStore((s) => s.appTheme);
  applyAppTheme(appTheme);
  if (override) return { colors: override, isDark: true };
  // A game has no light / dark mode (owner, 2026-12-18): one dark premium look in the theme's own
  // deep colours, with the theme wallpaper behind every page — never a light page.
  return { colors: solid ? solidDarkColors : darkColors, isDark: true };
}

/** True inside a screen that brings its own palette (party games), which draws its own background. */
export function useHasThemeOverride(): boolean {
  return useContext(OverrideContext) !== null;
}
