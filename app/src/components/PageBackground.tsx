import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSettingsStore } from '@/state/settingsStore';
import { APP_THEMES, DEFAULT_APP_THEME, mixHex, type AppTheme } from '@/theme/colors';
import { motif } from '@/theme/packArt';
import { THEME_PACKS } from '@/theme/themePacks';

/**
 * The page behind every screen (owner, 2026-12-18: a game has no light / dark mode, and no light page
 * anywhere). A dark premium wallpaper in the theme's own deep colours: a diagonal gradient, a soft
 * glow from the top and one in the corner, a faint gold lattice, outlined gold symbols (a theme
 * pack's own symbol, else Housie balls 7 / 31 / 65, ticket, crown, die, sparkles) and a dark
 * vignette. One SVG, built once per theme; the symbols are a repeated <pattern> tile.
 */
const TILE = 150;
const GOLD = '#F5C542';

const ball = (x: number, y: number, r: number, n: number, c: string, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="${r}" fill="none" stroke="${c}" stroke-width="1.3"/>` +
  `<circle r="${r * 0.6}" fill="none" stroke="${c}" stroke-width=".9"/>` +
  `<text y="${(r * 0.3).toFixed(1)}" text-anchor="middle" font-size="${(r * 0.75).toFixed(1)}" font-weight="700" fill="${c}" font-family="serif">${n}</text></g>`;
const sparkle = (x: number, y: number, s: number, c: string) =>
  `<path transform="translate(${x} ${y}) scale(${s / 10})" d="M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z" fill="${c}"/>`;
const crown = (x: number, y: number, c: string, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-11 5L-13-7L-5-1L0-10L5-1L13-7L11 5Z" fill="none" stroke="${c}" stroke-width="1.3" stroke-linejoin="round"/>` +
  `<path d="M-11 8H11" stroke="${c}" stroke-width="1.3"/></g>`;
const ticket = (x: number, y: number, c: string, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-16" y="-10" width="32" height="20" rx="3" fill="none" stroke="${c}" stroke-width="1.2"/>` +
  [0, 1, 2].map((r) => [0, 1, 2, 3].map((k) => ((r + k) % 2 ? `<rect x="${-13 + k * 7}" y="${-7 + r * 5}" width="4.5" height="3.6" rx=".8" fill="${c}"/>` : '')).join('')).join('') +
  '</g>';
const die = (x: number, y: number, c: string, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="none" stroke="${c}" stroke-width="1.3"/>` +
  `<circle cx="-4" cy="-4" r="1.6" fill="${c}"/><circle r="1.6" fill="${c}"/><circle cx="4" cy="4" r="1.6" fill="${c}"/></g>`;

function wallpaperXml(key: string, t: AppTheme, w: number, h: number): string {
  const pack = THEME_PACKS.find((p) => `pk_${p.id}` === key) ?? null;
  const soft = mixHex(t.hero[2], t.primaryLight, 0.5);
  let tile: string;
  if (pack) {
    const cols = [GOLD, soft, mixHex(pack.acc, '#FFFFFF', 0.2)];
    const spots: [number, number, number, number][] = [
      [26, 28, 22, 0], [96, 20, 13, 1], [70, 74, 26, 2], [18, 112, 15, 1], [124, 104, 19, 0], [52, 132, 12, 2], [130, 52, 11, 1],
    ];
    tile = spots.map(([x, y, sz, c]) => motif(pack.mot, x, y, sz, cols[c], cols[c], 1)).join('') + sparkle(100, 140, 4, GOLD) + sparkle(44, 60, 3, soft);
  } else {
    tile =
      ball(26, 28, 12, 7, GOLD, -8) + sparkle(92, 18, 5, soft) + ticket(78, 66, GOLD, -12) + crown(22, 104, soft, 10) +
      ball(112, 104, 9, 31, soft, 12) + die(118, 40, GOLD, 18) + sparkle(52, 128, 3.5, GOLD) + ball(66, 120, 7, 65, GOLD, 0) + sparkle(140, 140, 4, soft);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
<linearGradient id="bg" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${mixHex(t.hero[1], '#000000', 0.25)}"/><stop offset=".55" stop-color="${mixHex(t.hero[1], t.hero[0], 0.6)}"/><stop offset="1" stop-color="${mixHex(t.hero[0], '#000000', 0.2)}"/></linearGradient>
<radialGradient id="ga" cx=".5" cy=".06" r=".75"><stop offset="0" stop-color="${t.hero[2]}" stop-opacity=".55"/><stop offset="1" stop-color="${t.hero[2]}" stop-opacity="0"/></radialGradient>
<radialGradient id="gb" cx=".95" cy=".85" r=".6"><stop offset="0" stop-color="${t.primary}" stop-opacity=".26"/><stop offset="1" stop-color="${t.primary}" stop-opacity="0"/></radialGradient>
<radialGradient id="vg" cx=".5" cy=".45" r=".8"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<pattern id="lt" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H28M0 0V28" stroke="${GOLD}" stroke-opacity=".045" stroke-width="1"/></pattern>
<pattern id="pt" width="${TILE}" height="${TILE}" patternUnits="userSpaceOnUse"><g opacity=".18">${tile}</g></pattern>
</defs><rect width="100%" height="100%" fill="url(#bg)"/><rect width="100%" height="100%" fill="url(#ga)"/><rect width="100%" height="100%" fill="url(#gb)"/>
<rect width="100%" height="100%" fill="url(#lt)"/><rect width="100%" height="100%" fill="url(#pt)"/><rect width="100%" height="100%" fill="url(#vg)"/></svg>`;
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
