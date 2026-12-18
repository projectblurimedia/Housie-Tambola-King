import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSettingsStore } from '@/state/settingsStore';
import { APP_THEMES, DEFAULT_APP_THEME, mixHex } from '@/theme/colors';
import { motif } from '@/theme/packArt';
import { THEME_PACKS } from '@/theme/themePacks';

/**
 * The page behind every screen (owner, 2026-12-18: a game has no light / dark mode — the body is a
 * soft wallpaper of the theme's own symbols, like a board-game background). One SVG <pattern> tile
 * (a few symbols) repeated by the renderer, built once per theme, fixed behind the scrolling content.
 */
const TILE = 132;

// Housie symbols for the ordinary themes: numbered balls, sparkles, a mini ticket, a crown, a die.
function ball(x: number, y: number, r: number, n: number, c: string) {
  return (
    `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><circle r="${r * 0.62}" fill="#fff" opacity=".85"/>` +
    `<text y="${r * 0.3}" text-anchor="middle" font-size="${r * 0.78}" font-weight="700" fill="${c}" font-family="sans-serif">${n}</text></g>`
  );
}
const sparkle = (x: number, y: number, s: number, c: string) =>
  `<path transform="translate(${x} ${y}) scale(${s / 10})" d="M0-10C1 -3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z" fill="${c}"/>`;
const ticket = (x: number, y: number, c: string) =>
  `<g transform="translate(${x} ${y}) rotate(-12)"><rect x="-15" y="-9" width="30" height="18" rx="3" fill="none" stroke="${c}" stroke-width="1.6"/>` +
  [0, 1, 2].map((r) => [0, 1, 2, 3].map((k) => ((r + k) % 2 ? `<rect x="${-12 + k * 6.6}" y="${-6.5 + r * 4.6}" width="4" height="3.4" rx=".8" fill="${c}"/>` : '')).join('')).join('') +
  '</g>';
const crown = (x: number, y: number, c: string) =>
  `<path transform="translate(${x} ${y}) rotate(10)" d="M-10 5L-12-6L-5-1L0-9L5-1L12-6L10 5Z" fill="${c}"/><rect transform="translate(${x} ${y}) rotate(10)" x="-10" y="6" width="20" height="3" rx="1" fill="${c}"/>`;
const die = (x: number, y: number, c: string) =>
  `<g transform="translate(${x} ${y}) rotate(18)"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="none" stroke="${c}" stroke-width="1.6"/>` +
  '<circle cx="-4" cy="-4" r="1.7" fill="' + c + '"/><circle r="1.7" fill="' + c + '"/><circle cx="4" cy="4" r="1.7" fill="' + c + '"/></g>';

function tileXml(themeKey: string, page: string, pageAlt: string, primary: string, light: string): string {
  const pack = THEME_PACKS.find((p) => `pk_${p.id}` === themeKey) ?? null;
  const ink = mixHex(page, primary, 0.5);
  const ink2 = mixHex(page, light, 0.55);
  let s = '';
  if (pack) {
    const spots: [number, number, number, number][] = [
      [22, 24, 20, 0], [88, 18, 13, 1], [62, 66, 24, 2], [14, 96, 14, 1], [108, 92, 18, 0], [44, 118, 12, 2], [118, 52, 10, 1],
    ];
    const cols = [ink, ink2, mixHex(page, pack.metal[1], 0.6)];
    for (const [x, y, sz, c] of spots) s += motif(pack.mot, x, y, sz, cols[c], cols[c], 1);
  } else {
    s += ball(24, 26, 11, 7, ink) + sparkle(88, 20, 6, ink2) + ticket(70, 64, ink) + crown(18, 100, ink2) + ball(110, 96, 9, 31, ink2) + die(108, 44, ink) + sparkle(50, 116, 4, ink) + ball(58, 108, 7, 65, ink);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${page}"/><stop offset="1" stop-color="${pageAlt}"/></linearGradient>
<pattern id="pt" width="${TILE}" height="${TILE}" patternUnits="userSpaceOnUse"><g opacity=".38">${s}</g></pattern></defs>
<rect width="100%" height="100%" fill="url(#pg)"/><rect width="100%" height="100%" fill="url(#pt)"/></svg>`;
}

export const PageBackground = memo(function PageBackground() {
  const appTheme = useSettingsStore((s) => s.appTheme);
  const { width, height } = useWindowDimensions();
  const xml = useMemo(() => {
    const t = APP_THEMES[appTheme ?? DEFAULT_APP_THEME] ?? APP_THEMES[DEFAULT_APP_THEME];
    return tileXml(String(appTheme ?? ''), t.page, mixHex(t.page, t.pageAlt, 0.7), t.primary, t.primaryLight);
  }, [appTheme]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <SvgXml xml={xml} width={width} height={height + 80} />
    </View>
  );
});
