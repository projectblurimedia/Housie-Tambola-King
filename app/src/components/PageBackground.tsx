import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSettingsStore } from '@/state/settingsStore';
import { APP_THEMES, DEFAULT_APP_THEME, mixHex, type AppTheme } from '@/theme/colors';
import { motif } from '@/theme/packArt';
import { THEME_PACKS } from '@/theme/themePacks';

/**
 * The page behind every screen (owner, 2026-12-18, pick F "rays + doodles"): a bright game-style
 * wallpaper in the theme's colours — a radial glow (light at the top → the theme colour → its deep
 * shade), light rays from the top like a board-game lobby, and a WhatsApp-style doodle pattern of
 * game symbols (balls, dice, crowns, stars, tickets, pawns, cards, trophies; a theme pack adds its
 * own symbol). Cards stay in the theme's deep colour with a light edge, so they stand out clearly.
 * One SVG, built once per theme and screen size.
 */
const DOODLES: Record<string, (c: string) => string> = {
  ball: (c) => `<circle r="11" fill="none" stroke="${c}" stroke-width="1.6"/><circle r="6.5" fill="none" stroke="${c}" stroke-width="1.2"/><text y="3" text-anchor="middle" font-size="8" font-weight="700" fill="${c}" font-family="sans-serif">7</text>`,
  die: (c) => `<rect x="-9" y="-9" width="18" height="18" rx="4" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="-4" cy="-4" r="1.6" fill="${c}"/><circle r="1.6" fill="${c}"/><circle cx="4" cy="4" r="1.6" fill="${c}"/>`,
  crown: (c) => `<path d="M-11 5L-13-7L-5-1L0-10L5-1L13-7L11 5Z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
  star: (c) => `<path d="M0-10L2.9-3.1L10-3.1L4.3 1.6L6.2 9L0 4.8L-6.2 9L-4.3 1.6L-10-3.1L-2.9-3.1Z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
  heart: (c) => `<path d="M0 8C-9 2-10-4-6.5-7C-4-9-1.5-7.5 0-5C1.5-7.5 4-9 6.5-7C10-4 9 2 0 8Z" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  ticket: (c) => `<rect x="-14" y="-9" width="28" height="18" rx="3" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M-14-3H14M-14 3H14M-5-9V9M5-9V9" stroke="${c}" stroke-width=".9"/>`,
  pawn: (c) => `<circle cy="-6" r="4" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M-3-2C-3 2-6 5-7 8H7C6 5 3 2 3-2" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  card: (c) => `<rect x="-7" y="-10" width="14" height="20" rx="2.5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M0-4L3 0L0 4L-3 0Z" fill="${c}"/>`,
  spark: (c) => `<path d="M0-8C.8-2.4 2.4-.8 8 0C2.4.8.8 2.4 0 8C-.8 2.4-2.4.8-8 0C-2.4-.8-.8-2.4 0-8Z" fill="${c}"/>`,
  trophy: (c) => `<path d="M-7-9H7V-3C7 2 3 4 0 4C-3 4-7 2-7-3Z M-7-6H-10C-10-1-8 0-6 0 M7-6H10C10-1 8 0 6 0 M0 4V8 M-5 9H5" fill="none" stroke="${c}" stroke-width="1.4"/>`,
};
const KEYS = Object.keys(DOODLES);

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function wallpaperXml(key: string, t: AppTheme, w: number, h: number): string {
  const pack = THEME_PACKS.find((p) => `pk_${p.id}` === key) ?? null;
  const R = rng(7);
  const step = 58;
  let doodles = '';
  let i = 0;
  for (let y = 10; y < h + 30; y += step) {
    for (let x = (Math.floor(y / step) % 2) * (step / 2); x < w + 30; x += step) {
      const px = (x + R() * 12 - 6).toFixed(1);
      const py = (y + R() * 12 - 6).toFixed(1);
      const rot = Math.round(R() * 60 - 30);
      const sc = (0.8 + R() * 0.4).toFixed(2);
      const n = i++;
      // A theme pack's own symbol takes every third spot.
      if (pack && n % 3 === 0) doodles += `<g transform="translate(${px} ${py}) rotate(${rot})">${motif(pack.mot, 0, 0, 20 * Number(sc), '#FFFFFF', '#FFFFFF', 1)}</g>`;
      else doodles += `<g transform="translate(${px} ${py}) rotate(${rot}) scale(${sc})">${DOODLES[KEYS[(n * 7 + Math.floor(R() * 3)) % KEYS.length]]('#FFFFFF')}</g>`;
    }
  }
  const cx = w / 2;
  const cy = 90;
  let rays = '';
  const N = 18;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    const b = ((k + 0.5) / N) * Math.PI * 2;
    const L = 2 * Math.max(w, h);
    rays += `<path d="M${cx} ${cy}L${(cx + L * Math.cos(a)).toFixed(0)} ${(cy + L * Math.sin(a)).toFixed(0)}L${(cx + L * Math.cos(b)).toFixed(0)} ${(cy + L * Math.sin(b)).toFixed(0)}Z"/>`;
  }
  const top = mixHex(t.primaryLight, '#FFFFFF', 0.2);
  const deep = mixHex(t.primaryDark, '#000000', 0.15);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
<radialGradient id="bg" cx=".5" cy=".12" r="1.05"><stop offset="0" stop-color="${top}"/><stop offset=".5" stop-color="${t.primary}"/><stop offset="1" stop-color="${deep}"/></radialGradient>
</defs><rect width="100%" height="100%" fill="url(#bg)"/><g fill="#FFFFFF" opacity=".06">${rays}</g><g opacity=".1">${doodles}</g></svg>`;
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
