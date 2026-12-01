/**
 * Tambola palette: deep purple + marigold gold; the exact purples come from the chosen app theme. Brand colors stay constant;
 * only surfaces/text change between light and dark (same model as NearbyU).
 */
const brand = {
  primary: '#4338CA',
  primaryDark: '#1E1B4B',
  primaryLight: '#818CF8',
  gold: '#F5B700',
  goldDark: '#B45309',
  pink: '#EC4899',
  success: '#16A34A',
  warning: '#D97706',
  error: '#DC2626',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export interface ThemeColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  gold: string;
  goldDark: string;
  pink: string;
  success: string;
  warning: string;
  error: string;
  white: string;
  black: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  ticketBg: string;
  ticketBlank: string;
  ticketNumber: string;
  marked: string;
  overlay: string;
}

export const lightColors: ThemeColors = {
  ...brand,
  background: '#F3F5FA',
  surface: '#FFFFFF',
  surfaceAlt: '#E8ECF5',
  text: '#1B1030',
  textMuted: '#6B6380',
  border: '#DCE2EE',
  ticketBg: '#FFFDF5',
  ticketBlank: '#F3EDE0',
  ticketNumber: '#1B1030',
  marked: '#4338CA',
  overlay: 'rgba(20,8,40,0.55)',
};

export const darkColors: ThemeColors = {
  ...brand,
  background: '#0A0512',
  surface: '#160C24',
  surfaceAlt: '#22133A',
  text: '#F4EEFF',
  textMuted: '#A99BC7',
  border: '#2E1D4A',
  ticketBg: '#FFF8E6',
  ticketBlank: '#E9DFC7',
  ticketNumber: '#1B1030',
  marked: '#4338CA',
  overlay: 'rgba(0,0,0,0.65)',
};

/**
 * App themes (owner, 2026-12-01): Velvet night (33) is the default; Mystic (40), Dark amethyst (50),
 * Cosmic rose (56) and Black amethyst (62) can be picked in Profile → App theme. A theme sets the
 * header gradient, brand colours, page surfaces, the Create / Join cards and the header effects.
 */
export type AppThemeKey = 'velvet' | 'mystic' | 'amethyst' | 'cosmicRose' | 'blackAmethyst';
export interface AppTheme {
  code: string;
  hero: [string, string, string];
  primary: string;
  primaryDark: string;
  primaryLight: string;
  page: string;
  pageAlt: string;
  pageBorder: string;
  create: [string, string];
  join: [string, string];
  ray: string;
  stars: boolean;
  aurora?: [string, string];
  goldLine?: boolean;
  /** Home Create Room / Join Room cards. */
  createCard: [string, string];
  joinCard: [string, string];
}
export const APP_THEMES: Record<AppThemeKey, AppTheme> = {
  velvet: { code: '33', hero: ['#0F0518', '#3B0764', '#701A75'], primary: '#86198F', primaryDark: '#4A044E', primaryLight: '#E879F9', page: '#FDF4FF', pageAlt: '#F5E8FB', pageBorder: '#EBD5F2', create: ['#F5B700', '#B45309'], join: ['#A21CAF', '#701A75'], ray: '#FDE68A', stars: true, goldLine: true, createCard: ['#701A75', '#A21CAF'], joinCard: ['#6D28D9', '#86198F'] },
  mystic: { code: '40', hero: ['#1E1B4B', '#581C87', '#9D174D'], primary: '#7E22CE', primaryDark: '#3B0764', primaryLight: '#C084FC', page: '#FAF5FF', pageAlt: '#F1E8FC', pageBorder: '#E5D6F7', create: ['#F5B700', '#B45309'], join: ['#BE185D', '#581C87'], ray: '#FDE68A', stars: true, createCard: ['#9D174D', '#DB2777'], joinCard: ['#3730A3', '#7E22CE'] },
  amethyst: { code: '50', hero: ['#0F0518', '#2E1065', '#6D28D9'], primary: '#6D28D9', primaryDark: '#2E1065', primaryLight: '#A78BFA', page: '#F5F3FF', pageAlt: '#ECE8FD', pageBorder: '#DDD6FE', create: ['#FDE68A', '#D97706'], join: ['#6D28D9', '#2E1065'], ray: '#FDE68A', stars: true, createCard: ['#7C3AED', '#A78BFA'], joinCard: ['#4338CA', '#818CF8'] },
  cosmicRose: { code: '56', hero: ['#0F0518', '#4A044E', '#9D174D'], primary: '#BE185D', primaryDark: '#500724', primaryLight: '#F9A8D4', page: '#FFF1F2', pageAlt: '#FCE7EC', pageBorder: '#F7D3DD', create: ['#F5B700', '#B45309'], join: ['#E11D48', '#9D174D'], ray: '#FBCFE8', stars: true, aurora: ['#F43F5E', '#A855F7'], goldLine: true, createCard: ['#9D174D', '#E11D48'], joinCard: ['#6D28D9', '#BE185D'] },
  blackAmethyst: { code: '62', hero: ['#000000', '#0F0518', '#3B0764'], primary: '#6D28D9', primaryDark: '#1E0A3C', primaryLight: '#A78BFA', page: '#F5F3FF', pageAlt: '#ECE8FD', pageBorder: '#DDD6FE', create: ['#FDE68A', '#B45309'], join: ['#6D28D9', '#1E0A3C'], ray: '#FDE68A', stars: true, aurora: ['#A855F7', '#FDE68A'], goldLine: true, createCard: ['#4C1D95', '#7C3AED'], joinCard: ['#B45309', '#F5B700'] },
};
export const DEFAULT_APP_THEME: AppThemeKey = 'velvet';

/** Headers across the app — follows the chosen app theme (filled in by applyAppTheme). */
const heroStops: string[] = [...APP_THEMES.velvet.hero];
const accentStops: string[] = [...APP_THEMES.velvet.join];
const seriesStops: string[] = [APP_THEMES.velvet.hero[1], APP_THEMES.velvet.hero[2]];
/** Icons, tiles, chips and modal tops: the theme's bright colour pair. */
export const accentGradient = accentStops as unknown as readonly [string, string];
/** Series rooms and the Join card: the theme's deep pair (owner: everything in the app theme). */
export const seriesGradient = seriesStops as unknown as readonly [string, string];
export const heroGradient = heroStops as unknown as readonly [string, string, string];
let current: AppTheme = APP_THEMES.velvet;
export const currentAppTheme = () => current;

/** Switches the whole app's colours to a theme (palettes are shared objects, read on every render). */
export function applyAppTheme(key: AppThemeKey | undefined) {
  const t = APP_THEMES[key ?? DEFAULT_APP_THEME] ?? APP_THEMES[DEFAULT_APP_THEME];
  current = t;
  t.hero.forEach((c, i) => (heroStops[i] = c));
  t.join.forEach((c, i) => (accentStops[i] = c));
  seriesStops[0] = t.hero[1];
  seriesStops[1] = t.hero[2];
  for (const p of [lightColors, darkColors]) {
    p.primary = t.primary;
    p.primaryDark = t.primaryDark;
    p.primaryLight = t.primaryLight;
    p.marked = t.primary;
  }
  lightColors.background = t.page;
  lightColors.surfaceAlt = t.pageAlt;
  lightColors.border = t.pageBorder;
}
export const goldGradient = ['#FDE68A', '#F5B700', '#D97706'] as const;

applyAppTheme(DEFAULT_APP_THEME);
