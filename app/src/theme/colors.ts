/**
 * Tambola palette: midnight navy + marigold gold (owner, 2026-12-01; was royal violet). Brand colors stay constant;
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
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#DCE2EE',
  ticketBg: '#FFFDF5',
  ticketBlank: '#F3EDE0',
  ticketNumber: '#1B1030',
  marked: '#4338CA',
  overlay: 'rgba(20,8,40,0.55)',
};

export const darkColors: ThemeColors = {
  ...brand,
  background: '#070B16',
  surface: '#111827',
  surfaceAlt: '#1E2433',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  border: '#2A3346',
  ticketBg: '#FFF8E6',
  ticketBlank: '#E9DFC7',
  ticketNumber: '#1B1030',
  marked: '#4338CA',
  overlay: 'rgba(0,0,0,0.65)',
};

/** Headers across the app: midnight (owner's pick 105-C, 2026-12-01; was purple). */
export const heroGradient = ['#030712', '#111827', '#1E1B4B'] as const;
export const goldGradient = ['#FDE68A', '#F5B700', '#D97706'] as const;
