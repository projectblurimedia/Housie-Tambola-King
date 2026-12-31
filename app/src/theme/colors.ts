import { THEME_PACKS, type PackId } from './themePacks';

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
  /** Theme colour for text / icons: on the dark look a deep primary is lightened so it reads. */
  primaryText?: string;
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

/** Filled in by applyAppTheme: darkColors with solid cards, for pop-ups. */
export const solidDarkColors = {} as ThemeColors;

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
export const FREE_THEMES = ['velvet', 'mystic', 'amethyst', 'cosmicRose', 'blackAmethyst'] as const;
/** Premium themes (owner's picks 2026-12-10, docs/premium/picks.txt) — shown to the admin only until the store opens. */
export const PREMIUM_THEMES = ['royalGold', 'diwaliNight', 'roseGold', 'emeraldPalace', 'sunsetMehndi', 'oceanPearl', 'sandalwood', 'sakura', 'midnightSapphire', 'rubyNight', 'lavenderDream', 'goldenHour', 'cyberPurple', 'chocolateTruffle', 'monsoon', 'indigoSilk', 'blackDiamond', 'cherryCola', 'galaxySwirl'] as const;
export type AppThemeKey = (typeof FREE_THEMES)[number] | (typeof PREMIUM_THEMES)[number] | `pk_${PackId}`;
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
  /** Premium (sold later; admin preview now). */
  premium?: boolean;
  /** Home Create Room / Join Room cards. */
  createCard: [string, string];
  joinCard: [string, string];
  /** Richer sweeps for the big Home cards (metal / wood packs). */
  createStops?: string[];
  joinStops?: string[];
  /** Primary button gradient (default: made from primary). */
  button?: string[];
  /** Text on the primary button (default white). */
  buttonInk?: string;
  /** Card gradient, card edge metal and the soft glow over cards (default: header colours, gold edge, gold glow). */
  cardStops?: [string, string, string];
  edge?: [string, string, string, string];
  glow?: string;
  /** Text on the Home Create / Join cards (default white). */
  createInk?: string;
  joinInk?: string;
  tint?: [string, string];
  /** Hand-picked dark-mode surfaces (romantic packs: softer than the mix from the header colours). */
  dark?: { bg: string; surface: string; surfaceAlt: string; border: string };
}
const BASE_THEMES: Record<(typeof FREE_THEMES)[number] | (typeof PREMIUM_THEMES)[number], AppTheme> = {
  velvet: { code: '33', hero: ['#0F0518', '#3B0764', '#701A75'], primary: '#86198F', primaryDark: '#4A044E', primaryLight: '#E879F9', page: '#FDF4FF', pageAlt: '#F5E8FB', pageBorder: '#EBD5F2', create: ['#F5B700', '#B45309'], join: ['#A21CAF', '#701A75'], ray: '#FDE68A', stars: true, goldLine: true, createCard: ['#701A75', '#A21CAF'], joinCard: ['#6D28D9', '#86198F'] },
  mystic: { code: '40', hero: ['#1E1B4B', '#581C87', '#9D174D'], primary: '#7E22CE', primaryDark: '#3B0764', primaryLight: '#C084FC', page: '#FAF5FF', pageAlt: '#F1E8FC', pageBorder: '#E5D6F7', create: ['#F5B700', '#B45309'], join: ['#BE185D', '#581C87'], ray: '#FDE68A', stars: true, createCard: ['#9D174D', '#DB2777'], joinCard: ['#3730A3', '#7E22CE'] },
  amethyst: { code: '50', hero: ['#0F0518', '#2E1065', '#6D28D9'], primary: '#6D28D9', primaryDark: '#2E1065', primaryLight: '#A78BFA', page: '#F5F3FF', pageAlt: '#ECE8FD', pageBorder: '#DDD6FE', create: ['#FDE68A', '#D97706'], join: ['#6D28D9', '#2E1065'], ray: '#FDE68A', stars: true, createCard: ['#6D28D9', '#C026D3'], joinCard: ['#312E81', '#7C3AED'] },
  cosmicRose: { code: '56', hero: ['#0F0518', '#4A044E', '#9D174D'], primary: '#BE185D', primaryDark: '#500724', primaryLight: '#F9A8D4', page: '#FFF1F2', pageAlt: '#FCE7EC', pageBorder: '#F7D3DD', create: ['#F5B700', '#B45309'], join: ['#E11D48', '#9D174D'], ray: '#FBCFE8', stars: true, aurora: ['#F43F5E', '#A855F7'], goldLine: true, createCard: ['#9D174D', '#E11D48'], joinCard: ['#6D28D9', '#BE185D'] },
  blackAmethyst: { code: '62', hero: ['#000000', '#0F0518', '#3B0764'], primary: '#6D28D9', primaryDark: '#1E0A3C', primaryLight: '#A78BFA', page: '#F5F3FF', pageAlt: '#ECE8FD', pageBorder: '#DDD6FE', create: ['#FDE68A', '#B45309'], join: ['#6D28D9', '#1E0A3C'], ray: '#FDE68A', stars: true, aurora: ['#A855F7', '#FDE68A'], goldLine: true, createCard: ['#4C1D95', '#7C3AED'], joinCard: ['#B45309', '#F5B700'] },
  royalGold: { code: 'A01', premium: true, hero: ['#000000', '#1A1408', '#3D2C06'], primary: '#A16207', primaryDark: '#422006', primaryLight: '#FACC15', page: '#FFFBEB', pageAlt: '#FEF3C7', pageBorder: '#FDE68A', create: ['#F5B700', '#B45309'], join: ['#B8860B', '#3D2C06'], ray: '#F5C542', stars: true, goldLine: true, createCard: ['#3D2C06', '#B8860B'], joinCard: ['#8A6508', '#D4A017'] },
  diwaliNight: { code: 'A02', premium: true, hero: ['#03061A', '#0B1240', '#1F2A80'], primary: '#C2410C', primaryDark: '#0B1240', primaryLight: '#FB923C', page: '#FFF7ED', pageAlt: '#FFEDD5', pageBorder: '#FED7AA', create: ['#F5B700', '#B45309'], join: ['#F97316', '#C2410C'], ray: '#FBBF24', stars: true, goldLine: true, createCard: ['#C2410C', '#F59E0B'], joinCard: ['#1F2A80', '#3B4CC0'] },
  roseGold: { code: 'A04', premium: true, hero: ['#2A0F14', '#4C1D24', '#9F5F5F'], primary: '#B76E79', primaryDark: '#4C1D24', primaryLight: '#F6CBB7', page: '#FFF5F5', pageAlt: '#FCE8E6', pageBorder: '#F5D0CC', create: ['#F5B700', '#B45309'], join: ['#C27C88', '#7F3B45'], ray: '#F6CBB7', stars: true, goldLine: true, createCard: ['#9F5F5F', '#C98590'], joinCard: ['#7F3B45', '#B76E79'] },
  emeraldPalace: { code: 'A05', premium: true, hero: ['#011C10', '#064E3B', '#065F46'], primary: '#047857', primaryDark: '#064E3B', primaryLight: '#34D399', page: '#ECFDF5', pageAlt: '#D1FAE5', pageBorder: '#A7F3D0', create: ['#F5B700', '#B45309'], join: ['#10B981', '#047857'], ray: '#FACC15', stars: true, goldLine: true, createCard: ['#15803D', '#22C55E'], joinCard: ['#14532D', '#CA8A04'] },
  sunsetMehndi: { code: 'A06', premium: true, hero: ['#450A0A', '#7F1D1D', '#C2410C'], primary: '#C2410C', primaryDark: '#7F1D1D', primaryLight: '#FDBA74', page: '#FFF7ED', pageAlt: '#FFEDD5', pageBorder: '#FED7AA', create: ['#F5B700', '#B45309'], join: ['#EA580C', '#9F1239'], ray: '#FDE68A', stars: true, goldLine: true, createCard: ['#EA580C', '#F59E0B'], joinCard: ['#9F1239', '#EA580C'] },
  oceanPearl: { code: 'A07', premium: true, hero: ['#031226', '#0C2A4D', '#1E4E79'], primary: '#0369A1', primaryDark: '#0C2A4D', primaryLight: '#7DD3FC', page: '#F0F9FF', pageAlt: '#E0F2FE', pageBorder: '#BAE6FD', create: ['#F5B700', '#B45309'], join: ['#0284C7', '#1E3A8A'], ray: '#E0F2FE', stars: true, goldLine: true, createCard: ['#0284C7', '#38BDF8'], joinCard: ['#1E3A8A', '#3B82F6'] },
  sandalwood: { code: 'A10', premium: true, hero: ['#1F1309', '#3F2A14', '#7C5A32'], primary: '#92400E', primaryDark: '#3F2A14', primaryLight: '#EAB308', page: '#FFFBEB', pageAlt: '#F5EBDA', pageBorder: '#E7D3B0', create: ['#F5B700', '#B45309'], join: ['#B45309', '#78350F'], ray: '#FDE68A', stars: true, goldLine: true, createCard: ['#A16207', '#D4A017'], joinCard: ['#78350F', '#B45309'] },
  sakura: { code: 'A12', premium: true, hero: ['#3B0A24', '#831843', '#DB2777'], primary: '#DB2777', primaryDark: '#831843', primaryLight: '#F9A8D4', page: '#FDF2F8', pageAlt: '#FCE7F3', pageBorder: '#FBCFE8', create: ['#F5B700', '#B45309'], join: ['#EC4899', '#9D174D'], ray: '#FBCFE8', stars: true, goldLine: true, createCard: ['#DB2777', '#F472B6'], joinCard: ['#9D174D', '#DB2777'] },
  midnightSapphire: { code: 'A13', premium: true, hero: ['#020617', '#172554', '#1D4ED8'], primary: '#1D4ED8', primaryDark: '#172554', primaryLight: '#93C5FD', page: '#EFF6FF', pageAlt: '#DBEAFE', pageBorder: '#BFDBFE', create: ['#F5B700', '#B45309'], join: ['#3B82F6', '#1E3A8A'], ray: '#E2E8F0', stars: true, goldLine: true, createCard: ['#1D4ED8', '#60A5FA'], joinCard: ['#1E3A8A', '#3B82F6'] },
  rubyNight: { code: 'A14', premium: true, hero: ['#0C0102', '#4C0519', '#9F1239'], primary: '#BE123C', primaryDark: '#4C0519', primaryLight: '#FDA4AF', page: '#FFF1F2', pageAlt: '#FFE4E6', pageBorder: '#FECDD3', create: ['#F5B700', '#B45309'], join: ['#E11D48', '#881337'], ray: '#FCD34D', stars: true, goldLine: true, createCard: ['#BE123C', '#FB7185'], joinCard: ['#881337', '#E11D48'] },
  lavenderDream: { code: 'A15', premium: true, hero: ['#1E1538', '#4C3A8C', '#8B7BD8'], primary: '#7C3AED', primaryDark: '#4C3A8C', primaryLight: '#C4B5FD', page: '#F5F3FF', pageAlt: '#EDE9FE', pageBorder: '#DDD6FE', create: ['#F5B700', '#B45309'], join: ['#8B5CF6', '#6D28D9'], ray: '#EDE9FE', stars: true, goldLine: true, createCard: ['#8B5CF6', '#A78BFA'], joinCard: ['#6D28D9', '#A78BFA'] },
  goldenHour: { code: 'A17', premium: true, hero: ['#2A1503', '#92400E', '#F59E0B'], primary: '#D97706', primaryDark: '#92400E', primaryLight: '#FCD34D', page: '#FFFBEB', pageAlt: '#FEF3C7', pageBorder: '#FDE68A', create: ['#F5B700', '#B45309'], join: ['#F59E0B', '#B45309'], ray: '#FEF3C7', stars: true, goldLine: true, createCard: ['#D97706', '#F59E0B'], joinCard: ['#B45309', '#EA580C'] },
  cyberPurple: { code: 'A20', premium: true, hero: ['#12002B', '#4C1D95', '#C026D3'], primary: '#A21CAF', primaryDark: '#4C1D95', primaryLight: '#F0ABFC', page: '#FDF4FF', pageAlt: '#FAE8FF', pageBorder: '#F5D0FE', create: ['#F5B700', '#B45309'], join: ['#C026D3', '#7E22CE'], ray: '#F0ABFC', stars: true, goldLine: true, createCard: ['#A21CAF', '#E879F9'], joinCard: ['#7E22CE', '#C084FC'] },
  chocolateTruffle: { code: 'A21', premium: true, hero: ['#1C0F08', '#3F2314', '#7C4A2A'], primary: '#92400E', primaryDark: '#3F2314', primaryLight: '#D6A26B', page: '#FDF8F3', pageAlt: '#F5EADF', pageBorder: '#E8D5C0', create: ['#F5B700', '#B45309'], join: ['#A0522D', '#5C2F17'], ray: '#F5D0A9', stars: true, goldLine: true, createCard: ['#92400E', '#C08050'], joinCard: ['#5C2F17', '#A0522D'] },
  monsoon: { code: 'A23', premium: true, hero: ['#0F172A', '#334155', '#0F766E'], primary: '#0F766E', primaryDark: '#1E293B', primaryLight: '#5EEAD4', page: '#F1F5F9', pageAlt: '#E2E8F0', pageBorder: '#CBD5E1', create: ['#F5B700', '#B45309'], join: ['#14B8A6', '#0F766E'], ray: '#E2E8F0', stars: true, goldLine: true, createCard: ['#0F766E', '#14B8A6'], joinCard: ['#475569', '#64748B'] },
  indigoSilk: { code: 'A25', premium: true, hero: ['#0B0B2E', '#312E81', '#4F46E5'], primary: '#4338CA', primaryDark: '#312E81', primaryLight: '#A5B4FC', page: '#EEF2FF', pageAlt: '#E0E7FF', pageBorder: '#C7D2FE', create: ['#F5B700', '#B45309'], join: ['#6366F1', '#3730A3'], ray: '#FCD34D', stars: true, goldLine: true, createCard: ['#4338CA', '#818CF8'], joinCard: ['#3730A3', '#CA8A04'] },
  blackDiamond: { code: 'A26', premium: true, hero: ['#000000', '#111111', '#262626'], primary: '#404040', primaryDark: '#171717', primaryLight: '#D4D4D4', page: '#F5F5F5', pageAlt: '#E5E5E5', pageBorder: '#D4D4D4', create: ['#F5B700', '#B45309'], join: ['#525252', '#262626'], ray: '#E0F2FE', stars: true, goldLine: true, createCard: ['#404040', '#737373'], joinCard: ['#171717', '#525252'] },
  cherryCola: { code: 'A27', premium: true, hero: ['#2B050C', '#7F1D1D', '#BE123C'], primary: '#BE123C', primaryDark: '#7F1D1D', primaryLight: '#FDA4AF', page: '#FFF1F2', pageAlt: '#FFE4E6', pageBorder: '#FECDD3', create: ['#F5B700', '#B45309'], join: ['#E11D48', '#7F1D1D'], ray: '#FECDD3', stars: true, goldLine: true, createCard: ['#E11D48', '#FB7185'], joinCard: ['#7F1D1D', '#DC2626'] },
  galaxySwirl: { code: 'A29', premium: true, hero: ['#0B0326', '#3B0764', '#1D4ED8'], primary: '#7C3AED', primaryDark: '#3B0764', primaryLight: '#A78BFA', page: '#F5F3FF', pageAlt: '#EDE9FE', pageBorder: '#DDD6FE', create: ['#F5B700', '#B45309'], join: ['#7C3AED', '#4C1D95'], ray: '#FDE68A', stars: true, goldLine: true, createCard: ['#7C3AED', '#3B82F6'], joinCard: ['#4C1D95', '#DB2777'] },
};
/** Theme packs (owner, 2026-12-11): each pack's app theme, made from its palette. */
const PACK_THEMES = Object.fromEntries(
  THEME_PACKS.map((p) => [
    `pk_${p.id}`,
    {
      code: p.code,
      premium: true,
      hero: p.hero,
      ...p.app,
      create: [p.acc, p.hero[1]],
      // Accent tiles / badges / presets: the pack's own hand-tuned card pair (its deep hero pair was too
      // dark on the Create Room page, e.g. Moonlight).
      join: p.cards.accent ?? p.cards.create,
      ray: p.acc2,
      stars: true,
      goldLine: true,
      createCard: p.cards.create,
      joinCard: p.cards.join,
      createStops: p.cards.createStops,
      joinStops: p.cards.joinStops,
      button: p.cards.button,
      buttonInk: p.cards.buttonInk,
      cardStops: p.cards.cardStops,
      edge: p.cards.edge,
      glow: p.cards.glow,
      createInk: p.cards.createInk,
      tint: p.cards.tint,
      joinInk: p.cards.joinInk,
    } satisfies AppTheme,
  ]),
) as Record<`pk_${PackId}`, AppTheme>;
export const PACK_THEME_KEYS = Object.keys(PACK_THEMES) as `pk_${PackId}`[];
export const APP_THEMES: Record<AppThemeKey, AppTheme> = { ...BASE_THEMES, ...PACK_THEMES };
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
  // On the dark cards a deep primary (red, wine, navy …) disappeared as icon / text colour (owner,
  // 2026-12-20): text / icons use primaryText (tinted light); filled shapes keep the primary.
  const lum = (h: string) => {
    const n = parseInt(h.slice(1, 7), 16);
    const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  };
  lightColors.primaryText = t.primary;
  darkColors.primaryText = lum(t.primary) < 0.3 ? mixHex(t.primaryLight, '#FFFFFF', 0.45) : t.primary;
  lightColors.background = t.page;
  lightColors.surfaceAlt = t.pageAlt;
  lightColors.border = t.pageBorder;
  // Dark mode follows the theme too (it stayed one fixed purple-black for every theme): the page,
  // cards and lines are the theme's own deep colours, dark enough for white text.
  // From the theme's DEEP colour only (owner, 2026-12-11: mixing in a bright one, e.g. Butterfly
  // Garden's pink, made the tiles and cards a muddy pink-brown).
  darkColors.background = t.dark?.bg ?? mixHex('#04030A', t.hero[1], 0.28);
  const surface = t.dark?.surface ?? mixHex('#0A0812', t.hero[1], 0.4);
  const surfaceAlt = t.dark?.surfaceAlt ?? mixHex('#110D1C', t.hero[1], 0.5);
  // Frosted-glass cards (owner, 2026-12-19, like the gallery's frosted glass): a light, see-through
  // pane of the theme colour over the portal scene (not dark), with a bright white edge.
  darkColors.surface = mixHex(mixHex(t.hero[1], t.primaryLight, 0.1), '#000000', 0.32) + 'F7';
  darkColors.surfaceAlt = mixHex(mixHex(t.hero[1], t.primaryLight, 0.12), '#000000', 0.42) + 'FA';
  darkColors.border = '#FFFFFF3D';
  // Pop-ups (inside a Modal) keep solid cards: the earlier opaque deep colours.
  Object.assign(solidDarkColors, darkColors, { surface, surfaceAlt, border: mixHex(surface, '#FFFFFF', 0.24) });
  darkColors.textMuted = mixHex('#A8A3B8', t.primaryLight, 0.25);
}

/** a → b by t (0–1), as #RRGGBB. */
export function mixHex(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const goldGradient = ['#FDE68A', '#F5B700', '#D97706'] as const;
/** Polished gold for gold buttons (owner, 2026-12-11: the flat gold read as yellow). */
export const goldMetal = ['#FFF1B8', '#E9B637', '#B7801A', '#E8C25A', '#9A6408'] as const;
/** Action buttons (owner, 2026-12-31: no gold buttons — the theme's Create Room colours with a frame in the theme's colours). */
export const actionStops = (): string[] => current.createStops ?? [...current.createCard];
export const actionInk = (): string => current.createInk ?? '#FFFFFF';
export const actionEdge = (): string[] => current.edge ?? [mixHex(current.primaryLight, '#FFFFFF', 0.4), current.createCard[1], current.primaryLight, current.createCard[0]];
/** The primary button's gradient in the current theme. */
export const primaryButtonStops = (): string[] =>
  current.button ?? [mixHex(current.primary, current.primaryLight, 0.35), current.primary, mixHex(current.primary, current.primaryDark, 0.45)];

applyAppTheme(DEFAULT_APP_THEME);

/**
 * Icon-circle colours from the app theme (owner, 2026-12-12: settings icons must follow the theme):
 * card pairs, accent, header and primary shades — read at render time, so a theme change recolours them.
 */
export function themeTints(): [string, string][] {
  const th = currentAppTheme();
  return [
    th.tint ?? [th.createCard[0], th.createCard[1]],
    [th.joinCard[0], th.joinCard[1]],
    [accentStops[0], accentStops[1]],
    [th.primaryLight, th.primary],
    [th.hero[1], th.hero[2]],
    [th.primary, th.primaryDark],
  ];
}
