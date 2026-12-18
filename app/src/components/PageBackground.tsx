import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSettingsStore } from '@/state/settingsStore';
import { APP_THEMES, DEFAULT_APP_THEME, mixHex, type AppTheme } from '@/theme/colors';

/**
 * The page behind every screen (owner, 2026-12-18): a plain dark gradient in the theme's colours
 * with soft blurred light balls (bokeh) and a light vignette — no symbols, no confetti. Kept dark so
 * the cards stand out. The balls are radial gradients (cheap on low-end phones, no blur filter).
 * One SVG, built once per theme and screen size.
 */

// mulberry32: an even scatter.
function rng(seed: number) {
  let a = seed >>> 0 || 7;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wallpaperXml(t: AppTheme, w: number, h: number): string {
  const light = t.primaryLight;
  const mid = mixHex(mixHex(t.hero[2], t.hero[1], 0.35), '#000000', 0.45);
  const deep = mixHex(mixHex(t.hero[0], t.hero[1], 0.3), '#000000', 0.55);

  const cols = [light, mixHex(light, '#FFFFFF', 0.3), '#FFFFFF', t.primary];
  const B = rng(5);
  let balls = '';
  const n = Math.round((w * h) / 6500);
  for (let i = 0; i < n; i++) {
    const r = 16 + B() * 48;
    balls += `<circle cx="${(B() * w).toFixed(0)}" cy="${(B() * h).toFixed(0)}" r="${r.toFixed(0)}" fill="url(#k${i % cols.length})" opacity="${(0.14 + B() * 0.24).toFixed(2)}"/>`;
  }
  const grads = cols
    .map((c, i) => `<radialGradient id="k${i}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset=".55" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
<radialGradient id="v" cx=".5" cy=".35" r=".85"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
${grads}</defs><rect width="100%" height="100%" fill="url(#g)"/>${balls}<rect width="100%" height="100%" fill="url(#v)"/></svg>`;
}

export const PageBackground = memo(function PageBackground() {
  const appTheme = useSettingsStore((s) => s.appTheme);
  const { width, height } = useWindowDimensions();
  const xml = useMemo(() => {
    const t = APP_THEMES[appTheme ?? DEFAULT_APP_THEME] ?? APP_THEMES[DEFAULT_APP_THEME];
    return wallpaperXml(t, Math.round(width), Math.round(height + 80));
  }, [appTheme, width, height]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <SvgXml xml={xml} width={width} height={height + 80} />
    </View>
  );
});
