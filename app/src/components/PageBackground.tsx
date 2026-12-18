import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSettingsStore } from '@/state/settingsStore';
import { APP_THEMES, DEFAULT_APP_THEME, mixHex, type AppTheme } from '@/theme/colors';
import { WALL_ICONS, WALL_SETS } from '@/theme/wallIcons';

/**
 * The page behind every screen (owner's pick, 2026-12-18: design 27). A diagonal gradient in the
 * theme's colours with soft party lights (bokeh), confetti, a light vignette and the theme's own
 * symbols — several of them per theme (WALL_SETS: hearts / letters / rings for Hearts Valentine,
 * crowns / gems / coins for Royal Gold …; balls / dice / crowns / tickets for the normal themes) —
 * scattered at random with mixed sizes and angles (no rows, never the same symbol twice in a row).
 * The lights are radial gradients (cheap); only the symbol layer is softly blurred. The page is kept dark so cards stand out.
 * One SVG, built once per theme and screen size.
 */

// mulberry32: a proper scatter (the old LCG lined circles up in columns).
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

function seedOf(hex: string) {
  return parseInt(hex.replace('#', ''), 16) || 7;
}

function wallpaperXml(key: string, t: AppTheme, w: number, h: number): string {
  const setKey = key.startsWith('pk_') ? key.slice(3) : 'default';
  const icons = (WALL_SETS[setKey] ?? WALL_SETS.default).map((k) => WALL_ICONS[k]).filter(Boolean);

  const light = t.primaryLight;
  const soft = mixHex(t.primaryLight, '#FFFFFF', 0.3);
  // Kept dark so the cards (theme deep colour) stand out clearly (owner, 2026-12-18).
  const mid = mixHex(mixHex(t.hero[2], t.hero[1], 0.35), '#000000', 0.45);
  const deep = mixHex(mixHex(t.hero[0], t.hero[1], 0.3), '#000000', 0.55);

  // Soft party lights.
  const lightCols = [light, soft, '#FFFFFF', mixHex(light, '#FFFFFF', 0.4)];
  const B = rng(5);
  let bokeh = '';
  const nB = Math.round((w * h) / 7500);
  for (let i = 0; i < nB; i++) {
    const r = 14 + B() * 44;
    bokeh += `<circle cx="${(B() * w).toFixed(0)}" cy="${(B() * h).toFixed(0)}" r="${r.toFixed(0)}" fill="url(#k${i % 4})" opacity="${(0.12 + B() * 0.2).toFixed(2)}"/>`;
  }

  // The theme's symbols, scattered at random with a minimum gap.
  const S = rng(seedOf(t.primary));
  const pts: [number, number][] = [];
  const gap = 40;
  const want = Math.round((w * h) / 2600);
  for (let tries = 0; pts.length < want && tries < want * 60; tries++) {
    const x = S() * (w + 20) - 10;
    const y = S() * (h + 20) - 10;
    if (pts.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < gap * gap)) continue;
    pts.push([x, y]);
  }
  let symbols = '';
  let last = -1;
  for (const [x, y] of pts) {
    let k = Math.floor(S() * icons.length);
    if (k === last && icons.length > 1) k = (k + 1) % icons.length;
    last = k;
    symbols += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(S() * 70 - 35)}) scale(${(0.65 + S() * 0.6).toFixed(2)})" opacity="${(0.6 + S() * 0.4).toFixed(2)}">${icons[k]}</g>`;
  }

  // Confetti.
  const Q = rng(8);
  const cc = ['#FDE68A', '#F472B6', '#60A5FA', '#4ADE80', '#FFFFFF', light];
  let confetti = '';
  const nC = Math.round((w * h) / 2600);
  for (let k = 0; k < nC; k++) {
    const x = (Q() * w).toFixed(0);
    const y = (Q() * h).toFixed(0);
    const c = cc[k % cc.length];
    confetti += Q() < 0.5
      ? `<rect x="${x}" y="${y}" width="7" height="3" rx="1" fill="${c}" transform="rotate(${Math.round(Q() * 180)} ${x} ${y})"/>`
      : `<circle cx="${x}" cy="${y}" r="2.2" fill="${c}"/>`;
  }

  const lightGrads = lightCols
    .map((c, i) => `<radialGradient id="k${i}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset=".55" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
<radialGradient id="v" cx=".5" cy=".35" r=".85"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<filter id="h" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="1.3"/></filter>
${lightGrads}</defs><rect width="100%" height="100%" fill="url(#g)"/>${bokeh}<g filter="url(#h)" opacity=".22">${symbols}</g><g opacity=".4">${confetti}</g><rect width="100%" height="100%" fill="url(#v)"/></svg>`;
}

export const PageBackground = memo(function PageBackground() {
  const appTheme = useSettingsStore((s) => s.appTheme);
  const { width, height } = useWindowDimensions();
  const xml = useMemo(() => {
    const key = String(appTheme ?? DEFAULT_APP_THEME);
    const t = APP_THEMES[appTheme ?? DEFAULT_APP_THEME] ?? APP_THEMES[DEFAULT_APP_THEME];
    return wallpaperXml(key, t, Math.round(width), Math.round(height + 80));
  }, [appTheme, width, height]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <SvgXml xml={xml} width={width} height={height + 80} />
    </View>
  );
});
