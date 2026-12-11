/**
 * Snakes & Ladders board designs (the owner's 9 picks, 2026-11-28). The host picks one when
 * creating (options.theme 0–8) and whether the squares show pictures (options.icons). The design
 * is only the look — the snakes and ladders positions come from the board layout (level + 1 of 5).
 */

import { THEME_PACKS } from '@/theme/themePacks';

export type SnakeStyle = 'bands' | 'dots' | 'python' | 'cute' | 'neon';
export type LadderStyle = 'rope' | 'rainbow' | 'gold' | 'candy' | 'white';

export type SnakePaint = { body: string; line: string; head: string; mark?: string; belly?: string; bands?: string[] };

export type BoardDesign = {
  key: string;
  /** Frame around the board. */
  frame: string;
  edge: string;
  /** Squares: one colour list (mixed so neighbours differ), or sea rows checkered with a light colour. */
  tiles: { mode: 'mixed'; pal: string[] } | { mode: 'rows'; rows: string[]; light: string };
  grout: string;
  gap?: number;
  rx?: number;
  bevel?: boolean;
  waves?: string;
  bubbles?: string;
  /** Number colour, and the little badge behind it. */
  numC: string;
  badge: string;
  badgeLine?: string;
  top: string;
  topIcon: string;
  icons: string[];
  snake: SnakeStyle;
  ladder: LadderStyle;
  /** Pawn colours that match the board (premium designs); else the usual token colours. */
  pawns?: string[];
};

const FOLK = ['🐘', '🦚', '🐅', '🐄', '🌺', '🛕', '🐒', '🦜', '🐟', '🐢', '🌸', '🌴', '🪔', '🐎', '🦌', '🐇', '🦋', '🐦', '🌻', '🦢', '🐊', '🐐', '🐓', '🌳', '🌞', '🐪', '🦅', '🐃', '🌿', '🐸'];
const FLOWERS = ['🌺', '🌸', '🌻', '🌼', '🪷', '🌷', '💐', '🍀', '🌹', '🦋', '🐝', '🌿', '🏵️', '🥀', '🍁', '🌱', '🐞', '🍄', '🌾', '🪻'];
const KIDS = ['🍎', '🍌', '🍇', '🍉', '🎈', '⭐', '🌈', '🧸', '🚂', '🎁', '🍭', '⚽', '🍓', '🍒', '🪁', '🎨', '🚲', '🏀', '🍦', '🧁', '🐶', '🐱', '🐰', '🦄'];
const FEST = ['🪔', '🎆', '🎇', '🪁', '🎉', '🍬', '🌙', '⭐', '🪅', '🎊', '🌼', '🥭', '🎶', '🥁', '🪷', '🍯', '🌺', '✨', '🎀', '🕯️'];
const SEA = ['🐠', '🐟', '🐡', '🐙', '🦑', '🦀', '🦞', '🦐', '🐚', '🐬', '🐳', '🐋', '🦈', '🪼', '🪸', '🐢', '🦭', '🐧', '⚓', '🌊', '⛵', '🚤', '🛳️', '🚢', '⛴️', '🏝️', '🏖️', '🌴', '🦩', '🦢', '🦆', '🎣', '🧜‍♀️', '🔱', '🗺️', '🧭', '💎', '🪙', '🦦', '🐸', '🌅', '☀️', '⛱️', '🥥', '🍹', '🌺', '🪝', '🛟', '🐊', '🦜'];
const FOLKPAL = ['#FFF176', '#F8BBD0', '#C5E1A5', '#B3E5FC', '#E1BEE7', '#FFCC80', '#FFFDE7'];
const SEAROWS = ['#7DD3FC', '#67E8F9', '#5EEAD4', '#7DD3FC', '#93C5FD', '#67E8F9', '#5EEAD4', '#93C5FD', '#7DD3FC', '#67E8F9'];

const ROYAL = ['👑', '💎', '🏰', '🐘', '🦚', '🗝️', '⚜️', '🏺', '🪔', '🐎', '🦢', '🌹', '🛕', '🪷', '🐅', '🎺'];
const JUNGLE = ['🐅', '🐘', '🦒', '🦓', '🐒', '🦜', '🌴', '🌿', '🦁', '🐊', '🦏', '🐆', '🦛', '🍌', '🌺', '🦋', '🐸', '🦥'];
const SPACE = ['🚀', '🪐', '🌙', '⭐', '☄️', '🛸', '👽', '🌌', '🛰️', '🌠', '🌍', '🔭', '👨‍🚀', '🌞', '🌑', '✨'];
const CANDY = ['🍭', '🍬', '🧁', '🍩', '🍪', '🍫', '🍦', '🎂', '🍰', '🍓', '🍒', '🍡', '🍮', '🥧', '🍯', '🎈'];
const NEON = ['⚡', '🎮', '🕹️', '💿', '🎧', '🔮', '💎', '🌟', '🎵', '👾', '🛸', '🔥', '🎯', '🎲', '💫', '🪩'];
const DESERT = ['🐪', '🌵', '🏜️', '🌴', '☀️', '🦂', '🏺', '🕌', '🦎', '🐫', '💧', '🌞', '🧞', '🪔', '🏕️', '🦅'];
const ICE = ['❄️', '⛄', '🐧', '🐻‍❄️', '🏔️', '🧊', '🦭', '☃️', '🌨️', '🎿', '🦌', '⛸️', '🦊', '🐋', '🌟', '🏂'];
const LAVA = ['🌋', '🔥', '🐉', '💎', '☄️', '🦖', '⚡', '🪨', '🦂', '🌑', '🔱', '🦇', '⛏️', '🧨', '🌶️', '🐲'];

/** Index of the first premium design (owner's picks N01–N12, admin preview until the store opens). */
export const PREMIUM_DESIGN_FROM = 9;

export const BOARD_DESIGNS: BoardDesign[] = [
  { key: 'folkBright', frame: '#5D2E0B', edge: '#FDE047', tiles: { mode: 'mixed', pal: ['#FFD54F', '#F48FB1', '#AED581', '#81D4FA', '#CE93D8', '#FFB74D'] }, grout: '#5D4037', bevel: true, numC: '#3E2723', badge: '#FFFFFF', top: '#FFD54F', topIcon: '🛕', icons: FOLK, snake: 'bands', ladder: 'rope' },
  { key: 'flowerGarden', frame: '#9D174D', edge: '#FBCFE8', tiles: { mode: 'mixed', pal: ['#FCE4EC', '#F8BBD0', '#FFE0B2', '#E1BEE7', '#FFF9C4', '#DCEDC8'] }, grout: '#AD1457', gap: 1, rx: 4, numC: '#880E4F', badge: '#FFFFFF', top: '#FFD54F', topIcon: '🏵️', icons: FLOWERS, snake: 'dots', ladder: 'rainbow' },
  { key: 'royalFolk', frame: '#3B0A0A', edge: '#F5D06F', tiles: { mode: 'mixed', pal: FOLKPAL }, grout: '#C9A227', bevel: true, numC: '#3E2723', badge: '#FFFDE7', badgeLine: '#C9A227', top: '#FFD54F', topIcon: '👑', icons: FOLK, snake: 'python', ladder: 'gold' },
  { key: 'kidsFolk', frame: '#EC4899', edge: '#FFFFFF', tiles: { mode: 'mixed', pal: ['#FFEB3B', '#FF80AB', '#B2FF59', '#80D8FF', '#EA80FC', '#FFAB40'] }, grout: '#FFFFFF', gap: 1.4, rx: 6, numC: '#3E2723', badge: '#FFFFFF', top: '#FFD54F', topIcon: '🏆', icons: KIDS, snake: 'cute', ladder: 'candy' },
  { key: 'festivalFolk', frame: '#3B0764', edge: '#FDBA74', tiles: { mode: 'mixed', pal: ['#E1BEE7', '#FFCC80', '#F8BBD0', '#FFF59D', '#D1C4E9'] }, grout: '#4A148C', bevel: true, numC: '#4A148C', badge: '#FFFFFF', top: '#FFD54F', topIcon: '🎆', icons: FEST, snake: 'dots', ladder: 'rainbow' },
  { key: 'folkSea', frame: '#0C4A6E', edge: '#F5D06F', tiles: { mode: 'mixed', pal: FOLKPAL }, grout: '#5D4037', bevel: true, numC: '#3E2723', badge: '#FFFFFF', top: '#FFD54F', topIcon: '🛕', icons: FOLK, snake: 'bands', ladder: 'rope' },
  { key: 'ocean', frame: '#0C4A6E', edge: '#67E8F9', tiles: { mode: 'rows', rows: SEAROWS, light: '#E0F7FF' }, grout: '#0E7490', numC: '#0C4A6E', badge: '#FFFFFF', badgeLine: '#0E7490', top: '#FDE68A', topIcon: '🏝️', icons: SEA, snake: 'bands', ladder: 'rope' },
  { key: 'deepSea', frame: '#082F49', edge: '#22D3EE', tiles: { mode: 'rows', rows: ['#0C4A6E', '#075985', '#0369A1', '#0284C7', '#0EA5E9'], light: '#164E63' }, grout: '#082F49', bubbles: '#BAE6FD', numC: '#E0F2FE', badge: 'rgba(8,47,73,0.7)', badgeLine: '#22D3EE', top: '#FDE68A', topIcon: '🏝️', icons: SEA, snake: 'neon', ladder: 'white' },
  { key: 'waves', frame: '#1E40AF', edge: '#BFDBFE', tiles: { mode: 'mixed', pal: ['#EFF6FF', '#DBEAFE', '#BFDBFE', '#E0F2FE', '#CFFAFE', '#F0FDFA', '#C7D2FE'] }, grout: '#1D4ED8', waves: '#2563EB', numC: '#1E3A8A', badge: '#FFFFFF', badgeLine: '#1D4ED8', top: '#FDE68A', topIcon: '⛵', icons: SEA, snake: 'bands', ladder: 'white' },
  // Premium (N01…N12): each brings its own die (Die3D DIE_SKINS, same index).
  { key: 'royalPalace', frame: '#78350F', edge: '#FDE68A', tiles: { mode: 'mixed', pal: ['#FAFAF9', '#F1EFEA', '#E7E5E4', '#FFFBEB'] }, grout: '#D4AF37', bevel: true, numC: '#57534E', badge: '#FFFFFF', badgeLine: '#D4AF37', top: '#FDE68A', topIcon: '👑', icons: ROYAL, snake: 'python', ladder: 'gold', pawns: ['#D4AF37', '#B91C1C', '#047857', '#1D4ED8', '#7E22CE', '#F8FAFC'] },
  { key: 'jungleSafari', frame: '#14532D', edge: '#A3E635', tiles: { mode: 'mixed', pal: ['#BBF7D0', '#86EFAC', '#A7F3D0', '#D9F99D', '#DCFCE7'] }, grout: '#166534', bevel: true, numC: '#14532D', badge: '#FFFFFF', top: '#FDE047', topIcon: '🦁', icons: JUNGLE, snake: 'bands', ladder: 'rope', pawns: ['#F59E0B', '#B45309', '#DC2626', '#1E40AF', '#7C3AED', '#0F172A'] },
  { key: 'spaceGalaxy', frame: '#0B0326', edge: '#A855F7', tiles: { mode: 'mixed', pal: ['#1E1B4B', '#312E81', '#3B0764', '#1E3A8A'] }, grout: '#4C1D95', bubbles: '#E9D5FF', numC: '#E9D5FF', badge: 'rgba(30,27,75,0.75)', badgeLine: '#A855F7', top: '#FDE68A', topIcon: '🪐', icons: SPACE, snake: 'neon', ladder: 'gold', pawns: ['#F472B6', '#22D3EE', '#FDE047', '#A3E635', '#FB923C', '#F8FAFC'] },
  { key: 'candyLand', frame: '#DB2777', edge: '#FFFFFF', tiles: { mode: 'mixed', pal: ['#FBCFE8', '#FDE68A', '#BAE6FD', '#C7D2FE', '#BBF7D0'] }, grout: '#FFFFFF', gap: 1.4, rx: 6, numC: '#9D174D', badge: '#FFFFFF', top: '#FDE68A', topIcon: '🍭', icons: CANDY, snake: 'cute', ladder: 'candy', pawns: ['#EC4899', '#38BDF8', '#A855F7', '#22C55E', '#F97316', '#EF4444'] },
  { key: 'deepOcean', frame: '#082F49', edge: '#22D3EE', tiles: { mode: 'rows', rows: ['#0EA5E9', '#0284C7', '#38BDF8', '#0369A1'], light: '#7DD3FC' }, grout: '#0369A1', bubbles: '#E0F2FE', numC: '#F0F9FF', badge: 'rgba(3,105,161,0.65)', badgeLine: '#BAE6FD', top: '#FDE68A', topIcon: '🏝️', icons: SEA, snake: 'dots', ladder: 'white', pawns: ['#F97316', '#FACC15', '#F43F5E', '#A3E635', '#F8FAFC', '#C084FC'] },
  { key: 'neonNight', frame: '#020617', edge: '#22D3EE', tiles: { mode: 'mixed', pal: ['#0B0B1A', '#16162B', '#111127'] }, grout: '#22D3EE', numC: '#67E8F9', badge: 'rgba(11,11,26,0.85)', badgeLine: '#F472B6', top: '#F472B6', topIcon: '🏆', icons: NEON, snake: 'neon', ladder: 'white', pawns: ['#22D3EE', '#F472B6', '#A3E635', '#FACC15', '#A78BFA', '#FB7185'] },
  { key: 'cherryBlossom', frame: '#BE185D', edge: '#FBCFE8', tiles: { mode: 'mixed', pal: ['#FFF1F2', '#FCE7F3', '#FDF2F8', '#FFE4E6'] }, grout: '#F9A8D4', gap: 1, rx: 4, numC: '#9D174D', badge: '#FFFFFF', top: '#FDE68A', topIcon: '🌸', icons: FLOWERS, snake: 'dots', ladder: 'rainbow', pawns: ['#BE185D', '#7C3AED', '#0E7490', '#B45309', '#15803D', '#1E3A8A'] },
  { key: 'desertOasis', frame: '#9A3412', edge: '#FBBF24', tiles: { mode: 'mixed', pal: ['#FED7AA', '#FDBA74', '#FDE68A', '#FFEDD5'] }, grout: '#C2410C', bevel: true, numC: '#7C2D12', badge: '#FFFFFF', top: '#FDE047', topIcon: '🕌', icons: DESERT, snake: 'python', ladder: 'rope', pawns: ['#0F766E', '#B91C1C', '#1D4ED8', '#7E22CE', '#065F46', '#0F172A'] },
  { key: 'iceKingdom', frame: '#0C4A6E', edge: '#BAE6FD', tiles: { mode: 'mixed', pal: ['#F0F9FF', '#E0F2FE', '#DBEAFE', '#ECFEFF'] }, grout: '#7DD3FC', numC: '#075985', badge: '#FFFFFF', badgeLine: '#38BDF8', top: '#BAE6FD', topIcon: '🏰', icons: ICE, snake: 'bands', ladder: 'white', pawns: ['#1D4ED8', '#7C3AED', '#DB2777', '#0F766E', '#B91C1C', '#0F172A'] },
  { key: 'lavaWorld', frame: '#7F1D1D', edge: '#F97316', tiles: { mode: 'mixed', pal: ['#292524', '#1C1917', '#44403C'] }, grout: '#EA580C', numC: '#FDBA74', badge: 'rgba(28,25,23,0.85)', badgeLine: '#F97316', top: '#F97316', topIcon: '🌋', icons: LAVA, snake: 'neon', ladder: 'gold', pawns: ['#F97316', '#FACC15', '#EF4444', '#F8FAFC', '#FB7185', '#FDE68A'] },
  { key: 'rainbowKingdom', frame: '#7C3AED', edge: '#FDE68A', tiles: { mode: 'mixed', pal: ['#FCA5A5', '#FDBA74', '#FDE68A', '#BBF7D0', '#BAE6FD', '#C4B5FD'] }, grout: '#FFFFFF', gap: 1.2, rx: 4, numC: '#1E1B4B', badge: '#FFFFFF', top: '#FDE68A', topIcon: '🌈', icons: KIDS, snake: 'cute', ladder: 'rainbow', pawns: ['#DC2626', '#2563EB', '#16A34A', '#7C3AED', '#EA580C', '#DB2777'] },
  // Theme packs (PACK_SNAKES_FROM + i): the pack's squares, pictures, snakes, ladders, pawns and die.
  ...THEME_PACKS.map((p): BoardDesign => ({
    key: `pk_${p.id}`,
    frame: p.dark ? p.hero[0] : p.hero[1],
    edge: p.metal[1],
    tiles: { mode: 'mixed', pal: p.snakes.tiles },
    grout: p.snakes.grout,
    bevel: !p.dark,
    numC: p.snakes.numC,
    badge: p.dark ? 'rgba(0,0,0,0.55)' : '#FFFFFF',
    badgeLine: p.metal[1],
    top: p.snakes.top,
    topIcon: p.snakes.topIcon,
    icons: p.snakes.icons,
    snake: p.snakes.snake,
    ladder: p.snakes.ladder,
    pawns: p.pawns,
  })),
];

/** Snake colours per style — every snake on a board gets its own. */
export const SNAKE_PAINTS: Record<SnakeStyle, SnakePaint[]> = {
  bands: [
    { body: '#15803D', line: '#052E16', head: '#16A34A', bands: ['#15803D', '#FDE047'] },
    { body: '#1D4ED8', line: '#0B1F4D', head: '#2563EB', bands: ['#1D4ED8', '#F8FAFC'] },
    { body: '#DC2626', line: '#450A0A', head: '#EF4444', bands: ['#DC2626', '#FFFFFF'] },
    { body: '#0F172A', line: '#000000', head: '#1E293B', bands: ['#0F172A', '#FACC15'] },
    { body: '#7C3AED', line: '#2E1065', head: '#8B5CF6', bands: ['#7C3AED', '#EDE9FE'] },
    { body: '#EA580C', line: '#431407', head: '#F97316', bands: ['#EA580C', '#1C1917'] },
    { body: '#0F766E', line: '#042F2E', head: '#0D9488', bands: ['#0F766E', '#CCFBF1'] },
  ],
  dots: [
    { body: '#DB2777', line: '#500724', head: '#EC4899', mark: '#FDE68A' },
    { body: '#7C3AED', line: '#2E1065', head: '#8B5CF6', mark: '#FDE68A' },
    { body: '#0D9488', line: '#042F2E', head: '#14B8A6', mark: '#FFFFFF' },
    { body: '#EA580C', line: '#431407', head: '#F97316', mark: '#FFF7ED' },
    { body: '#DC2626', line: '#450A0A', head: '#EF4444', mark: '#FDE047' },
    { body: '#16A34A', line: '#052E16', head: '#22C55E', mark: '#FBCFE8' },
  ],
  python: [
    { body: '#D4A24C', line: '#3B2208', head: '#C99A44', mark: '#7A4E1C' },
    { body: '#7C8B3A', line: '#232A0C', head: '#6F7D35', mark: '#3E4A16' },
    { body: '#B4532A', line: '#2E0F04', head: '#A3461F', mark: '#5C1F0A' },
    { body: '#9CA3AF', line: '#1F2937', head: '#8B929C', mark: '#374151' },
    { body: '#E8C547', line: '#3D2E05', head: '#D9B53A', mark: '#8A6A12' },
    { body: '#6B4226', line: '#1E0F05', head: '#5C381F', mark: '#C08A5A' },
  ],
  cute: [
    { body: '#7ED957', line: '#2E5E1A', head: '#8FE36A', mark: '#C8F7A8' },
    { body: '#FF8A3D', line: '#6B2A00', head: '#FF9A55', mark: '#FFD3A8' },
    { body: '#38BDF8', line: '#0C4A6E', head: '#5BC8FA', mark: '#E0F2FE' },
    { body: '#F472B6', line: '#701A45', head: '#F78BC4', mark: '#FCE7F3' },
    { body: '#A78BFA', line: '#3F1D7A', head: '#B9A2FB', mark: '#EDE9FE' },
    { body: '#FACC15', line: '#6B4F00', head: '#FBD54A', mark: '#FEF9C3' },
  ],
  neon: [
    { body: '#22D3EE', line: '#22D3EE', head: '#22D3EE', belly: '#E0FFFF' },
    { body: '#F472B6', line: '#F472B6', head: '#F472B6', belly: '#FFE4F1' },
    { body: '#A3E635', line: '#A3E635', head: '#A3E635', belly: '#F0FFD0' },
    { body: '#A78BFA', line: '#A78BFA', head: '#A78BFA', belly: '#EDE9FE' },
    { body: '#FB923C', line: '#FB923C', head: '#FB923C', belly: '#FFEDD5' },
    { body: '#FACC15', line: '#FACC15', head: '#FACC15', belly: '#FFF7CC' },
  ],
};

export type LadderLook = { rail: number; railC: string; edge?: string; rung: string | string[]; rungW: number; half?: number; gap?: number; shine?: boolean; kind?: 'rope' | 'candy' };
export const LADDER_LOOKS: Record<LadderStyle, LadderLook> = {
  rope: { kind: 'rope', rail: 3, railC: '#D7C29B', edge: '#7A6243', rung: '#A0522D', rungW: 2.6, half: 0.2, gap: 0.34 },
  rainbow: { rail: 3.4, railC: '#6D4C41', edge: '#2E1B12', rung: ['#E53935', '#FB8C00', '#FDD835', '#43A047', '#1E88E5', '#8E24AA'], rungW: 2.4 },
  gold: { rail: 3.4, railC: '#F5C518', edge: '#8A6100', rung: '#FFE27A', rungW: 2, shine: true },
  candy: { kind: 'candy', rail: 4, railC: '#E53935', edge: '#8E1B1B', rung: '#FFFFFF', rungW: 2.4, half: 0.2, gap: 0.32 },
  white: { rail: 3.2, railC: '#FFFFFF', edge: '#0C4A6E', rung: '#F0F9FF', rungW: 2, half: 0.19 },
};

const cellOfSq = (sq: number) => {
  const i = sq - 1;
  const fb = Math.floor(i / 10);
  const al = i % 10;
  return { row: 9 - fb, col: fb % 2 === 0 ? al : 9 - al };
};

/** The square colour (mixed lists vary so neighbours differ; sea rows alternate with the light colour). */
export function designTile(d: BoardDesign, sq: number): string {
  if (sq === 100) return d.top;
  const { row, col } = cellOfSq(sq);
  if (d.tiles.mode === 'mixed') return d.tiles.pal[(row * 3 + col * 5 + Math.floor(sq / 7)) % d.tiles.pal.length];
  return (row + col) % 2 ? d.tiles.rows[(9 - row) % d.tiles.rows.length] : d.tiles.light;
}

const iconCache = new Map<string, string[]>();
/** One picture per square, chosen so no square repeats a picture within two squares of it. */
export function designIcons(d: BoardDesign): string[] {
  const hit = iconCache.get(d.key);
  if (hit) return hit;
  const list = d.icons;
  const grid: Record<string, string> = {};
  const out: string[] = [];
  let k = 0;
  for (let sq = 1; sq <= 99; sq++) {
    const { row, col } = cellOfSq(sq);
    const near = new Set<string>();
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const v = grid[`${row + dr},${col + dc}`];
      if (v) near.add(v);
    }
    let pick = list[k % list.length];
    for (let tries = 0; near.has(pick) && tries < list.length; tries++) {
      k++;
      pick = list[k % list.length];
    }
    k += 7;
    grid[`${row},${col}`] = pick;
    out.push(pick);
  }
  out.push(d.topIcon);
  iconCache.set(d.key, out);
  return out;
}
