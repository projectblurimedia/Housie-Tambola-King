import { THEME_PACKS } from '@/theme/themePacks';
import { PACK_RUSH_FROM } from '@/theme/themePacks';
import { ULTRA_ART } from '@/theme/ultraAssets';

/**
 * Colour Rush card decks (owner, 2026-12-16). 0 = the free Royal deck; 9–19 = the premium decks
 * (the old Snakes design store items N01–N12, same numbers so purchases carry over); 20–33 = theme
 * packs. The deck is the host's (options.look), so everyone at the table plays with it.
 */
export type RushDeck = {
  key: string;
  /** Card back gradient + ring, the emblem in its middle. */
  back: [string, string];
  edge: string;
  emblem: string;
  /** Card frame (outer rim) and the centre gem on the faces. */
  rim: string;
  gem: string;
  /** Red, yellow, green, blue. */
  suits: [string, string, string, string];
  /** The table's felt under the piles. */
  felt: [string, string];
  /** Table colours round the felt: the wood ring (3 stops) and the metal bands (4 stops); default mahogany + gold. */
  wood?: [string, string, string];
  band?: [string, string, string, string];
  /** ultra pack u: the approved table + card back pictures (theme/ultraAssets) */
  ultra?: number;
};

const CLASSIC: RushDeck['suits'] = ['#E5383B', '#F5B301', '#1FA34A', '#1F6FEB'];
const NEON: RushDeck['suits'] = ['#FF3D71', '#FFD43B', '#2EE59D', '#38BDF8'];
const CANDY: RushDeck['suits'] = ['#F43F5E', '#FBBF24', '#22C55E', '#38BDF8'];
const DEEP: RushDeck['suits'] = ['#C81E3A', '#E0A100', '#0F8A4B', '#1D4FD8'];

const BASE: Record<number, RushDeck> = {
  0: { key: 'royal', back: ['#4F46E5', '#312E81'], edge: '#FFFFFF', emblem: '⚡', rim: '#FFFFFF', gem: '#FFFDF5', suits: ['#E11D48', '#F5B700', '#16A34A', '#2563EB'], felt: ['#0E5B3A', '#062A1C'] },
  9: { key: 'royalPalace', back: ['#8A4B12', '#3B1A06'], edge: '#FDE68A', emblem: '👑', rim: '#FFF7E0', gem: '#FFFBEB', suits: DEEP, felt: ['#5B2C0A', '#2A1203'] },
  10: { key: 'jungleSafari', back: ['#166534', '#052E16'], edge: '#A3E635', emblem: '🦁', rim: '#F7FEE7', gem: '#FEFCE8', suits: DEEP, felt: ['#14532D', '#052E16'] },
  11: { key: 'spaceGalaxy', back: ['#4C1D95', '#0B0326'], edge: '#C084FC', emblem: '🪐', rim: '#1E1B4B', gem: '#EDE9FE', suits: NEON, felt: ['#1E1B4B', '#07031A'] },
  12: { key: 'candyLand', back: ['#EC4899', '#9D174D'], edge: '#FFFFFF', emblem: '🍭', rim: '#FFF1F7', gem: '#FFFFFF', suits: CANDY, felt: ['#BE185D', '#500724'] },
  13: { key: 'deepOcean', back: ['#0284C7', '#082F49'], edge: '#67E8F9', emblem: '🐬', rim: '#F0F9FF', gem: '#F0FDFF', suits: CLASSIC, felt: ['#075985', '#082F49'] },
  14: { key: 'neonNight', back: ['#1E1B4B', '#020617'], edge: '#22D3EE', emblem: '🎮', rim: '#0B0B1A', gem: '#0F172A', suits: NEON, felt: ['#111127', '#020617'] },
  15: { key: 'cherryBlossom', back: ['#DB2777', '#831843'], edge: '#FBCFE8', emblem: '🌸', rim: '#FFF1F2', gem: '#FFFFFF', suits: CANDY, felt: ['#9D174D', '#4A0420'] },
  16: { key: 'desertOasis', back: ['#C2410C', '#431407'], edge: '#FBBF24', emblem: '🐪', rim: '#FFF7ED', gem: '#FFFBEB', suits: DEEP, felt: ['#7C2D12', '#2A0E04'] },
  17: { key: 'iceKingdom', back: ['#0EA5E9', '#0C4A6E'], edge: '#E0F2FE', emblem: '❄️', rim: '#F0F9FF', gem: '#FFFFFF', suits: ['#E11D48', '#EAB308', '#0D9488', '#2563EB'], felt: ['#0C4A6E', '#082036'] },
  18: { key: 'lavaWorld', back: ['#B91C1C', '#1C1917'], edge: '#F97316', emblem: '🌋', rim: '#1C1917', gem: '#292524', suits: NEON, felt: ['#292524', '#0C0A09'] },
  19: { key: 'rainbowKingdom', back: ['#8B5CF6', '#4C1D95'], edge: '#FDE68A', emblem: '🌈', rim: '#FFFFFF', gem: '#FFFFFF', suits: CANDY, felt: ['#5B21B6', '#2E1065'] },
};

/** Packs whose Colour Rush table has its own felt / wood / metal (owner, 2026-12-30: Copper Steel). */
const PACK_TABLES: Partial<Record<string, Pick<RushDeck, 'felt' | 'wood' | 'band'>>> = {
  usteel: { felt: ['#B8693E', '#3A1A0A'], wood: ['#6E3519', '#4A2210', '#1A0A03'], band: ['#FFE2C6', '#D98B54', '#8F4F28', '#F6B27A'] },
  udeep: { felt: ['#1D4ED8', '#071338'], wood: ['#1E3A8A', '#0F1F5C', '#050C26'], band: ['#FFFFFF', '#CBD5E1', '#64748B', '#E2E8F0'] },
  ustorm: { felt: ['#CA8A04', '#2A1F02'], wood: ['#2E2A1E', '#1C190F', '#0A0904'], band: ['#FEF9C3', '#FACC15', '#A16207', '#FDE047'] },
};

THEME_PACKS.forEach((p, i) => {
  BASE[PACK_RUSH_FROM + i] = {
    key: `pk_${p.id}`,
    back: [p.hero[1], p.hero[0]],
    edge: p.metal[1],
    emblem: p.snakes.topIcon,
    rim: p.dark ? p.hero[0] : '#FFFFFF',
    gem: p.dark ? p.hero[1] : p.paper[0],
    suits: p.dark ? NEON : CLASSIC,
    felt: [p.hero[2], p.hero[0]],
    ...PACK_TABLES[p.id],
  };
  if (p.ultra != null) {
    const u = ULTRA_ART[p.ultra];
    BASE[PACK_RUSH_FROM + i] = { ...BASE[PACK_RUSH_FROM + i], ultra: p.ultra, suits: u.rushSuits, rim: u.rushRim, edge: u.rushRim, gem: '#FFFFFF' };
  }
});

export const RUSH_DECKS: Readonly<Record<number, RushDeck>> = BASE;
/** Every deck number in order (free first). */
export const RUSH_DECK_IDS = Object.keys(BASE)
  .map(Number)
  .sort((a, b) => a - b);
export const PREMIUM_RUSH_FROM = 9;
export const rushDeck = (i: number | undefined | null): RushDeck => BASE[Math.floor(Number(i) || 0)] ?? BASE[0];
