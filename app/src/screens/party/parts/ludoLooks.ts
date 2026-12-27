import { pawnSet } from './BoardBits';
import { THEME_PACKS, rgba } from '@/theme/themePacks';
import { ULTRA_ART } from '@/theme/ultraAssets';
/**
 * Royal Pachisi board looks (the old Ashta Chamma looks, owner 2026-12-16). 0 = the free board;
 * 1–10 = the premium boards C01–C10; 11–24 = theme packs. Purely visual: squares, safe squares
 * (stars), the centre, the frame and the four token colours.
 */
/** Classic token colours for sides 0–3 (red, green, yellow, blue). */
export const LUDO_COLORS = pawnSet(['#E11D48', '#10B981', '#F59E0B', '#2563EB']);

export type LudoLook = {
  key: string;
  /** Page behind the squares and the frame fill. */
  bg: string;
  /** Frame border. */
  border: string;
  /** Plain squares (top-left → bottom-right gradient). */
  sq: [string, string];
  /** Safe squares. */
  safe: [string, string];
  /** Home (centre) glow. */
  home: [string, string];
  /** Cross lines. */
  x: string;
  /** Flower petals in the centre: stroke + fill. */
  petal: string;
  petalFill: string;
  /** Extra decoration: gold inlay lines, corner dots or kolam dots. */
  deco: 'none' | 'inlay' | 'dots' | 'kolam';
  decoColor: string;
  /** Small swatch colours for the picker. */
  swatch: [string, string];
  /** The four pawn colours that match this board (sides 0–3); none = the usual red / green / yellow / blue. */
  pawns?: [string, string, string, string];
  /** Ultra pack (0–7): the board is the approved picture (theme/ultraAssets). */
  ultra?: number;
};

export const LUDO_LOOKS: LudoLook[] = [
  { key: 'walnut', bg: '#0B1E3F', border: '#BFDBFE', sq: ['#FFFFFF', '#E0F2FE'], safe: ['#BAE6FD', '#7DD3FC'], home: ['#FFFFFF', '#BAE6FD'], x: '#64748B', petal: '#1E3A8A', petalFill: 'rgba(255,255,255,0.95)', deco: 'none', decoColor: '#334155', swatch: ['#F8FAFC', '#0F172A'] },
  { key: 'whiteMarble', bg: '#A8A29E', border: '#D4AF37', sq: ['#FFFFFF', '#F5F5F4'], safe: ['#FEF3C7', '#FDE68A'], home: ['#FDE68A', '#F59E0B'], x: '#B45309', petal: '#B45309', petalFill: 'rgba(253,230,138,0.9)', deco: 'inlay', decoColor: '#D4AF37', swatch: ['#FFFFFF', '#D6D3D1'], pawns: ['#E11D48', '#16A34A', '#2563EB', '#F59E0B'] },
  { key: 'rosewood', bg: '#1C0303', border: '#FACC15', sq: ['#9F1239', '#7F1D1D'], safe: ['#B91C1C', '#991B1B'], home: ['#FCD34D', '#B45309'], x: '#FACC15', petal: '#FACC15', petalFill: 'rgba(69,10,10,0.9)', deco: 'inlay', decoColor: '#FACC15', swatch: ['#9F1239', '#450A0A'], pawns: ['#FDE68A', '#22C55E', '#60A5FA', '#F472B6'] },
  { key: 'slate', bg: '#111827', border: '#9CA3AF', sq: ['#4B5563', '#374151'], safe: ['#4B5563', '#374151'], home: ['#6B7280', '#374151'], x: '#F9FAFB', petal: '#F9FAFB', petalFill: 'rgba(31,41,55,0.9)', deco: 'dots', decoColor: '#9CA3AF', swatch: ['#4B5563', '#111827'], pawns: ['#F87171', '#4ADE80', '#60A5FA', '#FACC15'] },
  { key: 'velvet', bg: '#1E0A3C', border: '#E5E7EB', sq: ['#7E22CE', '#581C87'], safe: ['#9333EA', '#6B21A8'], home: ['#E9D5FF', '#A855F7'], x: '#E5E7EB', petal: '#E5E7EB', petalFill: 'rgba(59,7,100,0.9)', deco: 'inlay', decoColor: '#E5E7EB', swatch: ['#7E22CE', '#3B0764'], pawns: ['#FDE68A', '#22C55E', '#38BDF8', '#FB7185'] },
  { key: 'brass', bg: '#713F12', border: '#FDE68A', sq: ['#FDE047', '#EAB308'], safe: ['#FACC15', '#CA8A04'], home: ['#FFF7CF', '#F59E0B'], x: '#713F12', petal: '#713F12', petalFill: 'rgba(253,224,71,0.9)', deco: 'dots', decoColor: '#713F12', swatch: ['#FDE047', '#A16207'], pawns: ['#B91C1C', '#15803D', '#1D4ED8', '#6B21A8'] },
  { key: 'jade', bg: '#022C22', border: '#FDE68A', sq: ['#34D399', '#10B981'], safe: ['#6EE7B7', '#34D399'], home: ['#FDE68A', '#D97706'], x: '#78350F', petal: '#FDE68A', petalFill: 'rgba(6,78,59,0.9)', deco: 'inlay', decoColor: '#FDE68A', swatch: ['#34D399', '#064E3B'], pawns: ['#E11D48', '#FDE047', '#1D4ED8', '#F8FAFC'] },
  { key: 'kolam', bg: '#7F1D1D', border: '#FFF7ED', sq: ['#DC2626', '#B91C1C'], safe: ['#EF4444', '#DC2626'], home: ['#FFF7ED', '#FDBA74'], x: '#FFF7ED', petal: '#FFF7ED', petalFill: 'rgba(153,27,27,0.9)', deco: 'kolam', decoColor: '#FFF7ED', swatch: ['#DC2626', '#7F1D1D'], pawns: ['#FDE047', '#22C55E', '#60A5FA', '#F8FAFC'] },
  { key: 'ivory', bg: '#0C0A09', border: '#FEF3C7', sq: ['#FFFBEB', '#FEF3C7'], safe: ['#FDE68A', '#FCD34D'], home: ['#FDE68A', '#B45309'], x: '#1C1917', petal: '#1C1917', petalFill: 'rgba(254,243,199,0.9)', deco: 'inlay', decoColor: '#FEF3C7', swatch: ['#FFFBEB', '#1C1917'], pawns: ['#DC2626', '#16A34A', '#2563EB', '#CA8A04'] },
  { key: 'sandstone', bg: '#78350F', border: '#FED7AA', sq: ['#FED7AA', '#FDBA74'], safe: ['#FDBA74', '#FB923C'], home: ['#FFF7ED', '#F59E0B'], x: '#7C2D12', petal: '#7C2D12', petalFill: 'rgba(254,215,170,0.9)', deco: 'dots', decoColor: '#7C2D12', swatch: ['#FED7AA', '#C2410C'], pawns: ['#BE123C', '#15803D', '#1E40AF', '#6D28D9'] },
  { key: 'neon', bg: '#05050C', border: '#22D3EE', sq: ['#16162B', '#0B0B1A'], safe: ['#1E1B4B', '#16162B'], home: ['#22D3EE', '#1E1B4B'], x: '#22D3EE', petal: '#F472B6', petalFill: 'rgba(30,27,75,0.9)', deco: 'dots', decoColor: '#F472B6', swatch: ['#1E1B4B', '#05050C'], pawns: ['#F472B6', '#A3E635', '#22D3EE', '#FACC15'] },
  // Theme packs (PACK_LUDO_FROM + i).
  ...THEME_PACKS.map((p): LudoLook => ({
    key: `pk_${p.id}`,
    bg: p.hero[0],
    border: p.metal[1],
    sq: p.dark ? [p.hero[1], p.hero[0]] : [p.paper[0], p.paper[1]],
    safe: p.dark ? [p.hero[2], p.hero[1]] : [p.metal[3], p.metal[1]],
    home: [p.metal[0], p.metal[1]],
    x: p.dark ? p.metal[1] : p.metal[2],
    petal: p.dark ? p.metal[1] : p.metal[2],
    petalFill: rgba(p.dark ? p.hero[1] : p.paper[0], 0.9),
    deco: p.chammaDeco,
    decoColor: p.dark ? p.metal[1] : p.metal[2],
    swatch: [p.dark ? p.hero[1] : p.paper[1], p.hero[0]],
    pawns: p.ultra != null ? ULTRA_ART[p.ultra].ludoPawns : [p.pawns[0], p.pawns[1], p.pawns[2], p.pawns[3]],
    ultra: p.ultra,
  })),
];

export const PREMIUM_LUDO_FROM = 1;

export function ludoLook(i: number | undefined | null): LudoLook {
  return LUDO_LOOKS[Math.max(0, Math.min(LUDO_LOOKS.length - 1, Math.floor(Number(i) || 0)))];
}

const SIDE_CACHE = new Map<string, { hex: string; dark: string }[]>();
/** Pawn colours for sides 0–3 on this board (matched to the board on premium looks). */
export function sideColors(look: LudoLook): readonly { hex: string; dark: string }[] {
  if (!look.pawns) return LUDO_COLORS;
  let c = SIDE_CACHE.get(look.key);
  if (!c) SIDE_CACHE.set(look.key, (c = pawnSet(look.pawns)));
  return c;
}
