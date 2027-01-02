/**
 * Party games' display rules (the server decides everything; these only draw it).
 * Kept in step with supabase/migrations/20261205000001_party_games.sql.
 */

/**
 * Find the Spy: what my card says. The server deals "w:English|Telugu" to everyone but the spy,
 * who gets "spy" (a blank card). null = no card this round.
 */
export function spyCard(role: string | null | undefined, lang: string): { spy: boolean; word: string } | null {
  if (!role) return null;
  if (role === 'spy') return { spy: true, word: '' };
  if (!role.startsWith('w:')) return null;
  return { spy: false, word: spyWord(role.slice(2), lang) };
}

/** "English|Telugu" in the app's language (English when there is no Telugu). */
export function spyWord(pair: string | null | undefined, lang: string): string {
  if (!pair) return '';
  const [en, te] = pair.split('|');
  return lang.startsWith('te') && te ? te : en;
}

/** Show card colours, by the server's colour number 0..9. Each has an icon too (colour-blind safe). */
export const SHOW_COLORS = [
  { key: 'red', hex: '#EF4444', dark: '#B91C1C', icon: 'heart' },
  { key: 'blue', hex: '#3B82F6', dark: '#1D4ED8', icon: 'water' },
  { key: 'green', hex: '#22C55E', dark: '#15803D', icon: 'leaf' },
  { key: 'yellow', hex: '#EAB308', dark: '#A16207', icon: 'sunny' },
  { key: 'purple', hex: '#A855F7', dark: '#7E22CE', icon: 'diamond' },
  { key: 'orange', hex: '#F97316', dark: '#C2410C', icon: 'flame' },
  { key: 'pink', hex: '#EC4899', dark: '#BE185D', icon: 'flower' },
  { key: 'teal', hex: '#14B8A6', dark: '#0F766E', icon: 'snow' },
  { key: 'brown', hex: '#A16207', dark: '#713F12', icon: 'cafe' },
  { key: 'black', hex: '#374151', dark: '#111827', icon: 'moon' },
] as const;

export const showColor = (n: number) => SHOW_COLORS[((n % SHOW_COLORS.length) + SHOW_COLORS.length) % SHOW_COLORS.length];

/** How a pot is shared by place (same as the server's _party_payout): 2 players = all to the winner, 3 = 65 / 35, 4+ = 50 / 30 / 20. */
export function potShares(pot: number, players: number): number[] {
  const pct = players >= 4 ? [50, 30, 20] : players === 3 ? [65, 35] : [100];
  let given = 0;
  return pct.map((p, i) => {
    const v = i === pct.length - 1 ? pot - given : Math.floor((pot * p) / 100);
    given += v;
    return v;
  });
}

/** A full set of one colour (`need` cards: 4, or 5 in a 5-card game) — a SHOW. */
export function isShowHand(hand: readonly number[] | null | undefined, need = 4): boolean {
  return !!hand && hand.length >= need && hand.every((c) => c === hand[0]);
}

/**
 * Seats evenly round a circle with me at the bottom, then going clockwise in seat order (so the
 * player I pass to sits on my left). Returns x / y offsets from the centre for each seat index.
 */
export function circleSeats<T extends { seat: number }>(players: readonly T[], meSeat: number, radius: number) {
  const ordered = [...players].sort((a, b) => a.seat - b.seat);
  const n = ordered.length;
  const myIndex = Math.max(0, ordered.findIndex((p) => p.seat === meSeat));
  return ordered.map((p, i) => {
    const step = (i - myIndex + n) % n;
    // Bottom is +90°; clockwise on screen = increasing angle.
    const angle = Math.PI / 2 + (step * 2 * Math.PI) / n;
    return { player: p, x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}

/** The next active seat after mine (who my card goes to). */
export function nextSeatPlayer<T extends { seat: number }>(players: readonly T[], meSeat: number): T | undefined {
  const ordered = [...players].sort((a, b) => a.seat - b.seat);
  const i = ordered.findIndex((p) => p.seat === meSeat);
  return i < 0 || ordered.length < 2 ? undefined : ordered[(i + 1) % ordered.length];
}

/** Show's built-in card categories (names are translated: party.items.<key>, "A|B|C…"). */
export const SHOW_CATEGORIES = {
  colors: ['', '', '', '', '', '', '', '', '', ''],
  symbols: ['⭐', '❤️', '💎', '🍀', '🌙', '☀️', '⚡', '🔥', '🎵', '👑'],
} as const;
export type ShowCategoryKey = keyof typeof SHOW_CATEGORIES;
export const SHOW_CATEGORY_KEYS = Object.keys(SHOW_CATEGORIES) as ShowCategoryKey[];
