import { THEME_PACKS } from '@/theme/themePacks';
import { ULTRA_ART } from '@/theme/ultraAssets';
/**
 * Draw & Guess canvas looks. 0 = plain white paper; 1–10 = the premium papers / brushes (owner's
 * picks R01, R02, R05, R07–R12, R14 from the premium gallery) — admin preview for now (the server
 * keeps everyone else on 0). The host picks one at create (options.look), so every phone draws the
 * same canvas. A look sets the paper, an optional pattern on it, the starting ink and how lines are
 * drawn (glow, glitter, chalk dashes, gradient ink). Purely visual: the strokes sent are the same.
 */
export type DrawLook = {
  key: string;
  /** Paper colour (two = a soft radial gradient from the top-left). */
  paper: [string] | [string, string];
  /** Pattern on the paper: grid lines (blueprint), stars (galaxy) or chalk dust. */
  deco?: 'grid' | 'stars' | 'dust';
  decoColor?: string;
  /** Starting ink (first colour ball). */
  ink: string;
  /** Lines in the starting ink use this gradient instead (fire, gold ink). */
  grad?: string[];
  /** A soft glow under every line. */
  glow?: boolean;
  /** Glitter dots along every line. */
  glitter?: string;
  /** Chalk: lines broken into short dashes. */
  chalk?: boolean;
  /** Marker ink a little see-through. */
  opacity?: number;
  /** Ultra packs: the approved paper picture under the drawing (rubbed-out parts show it again). */
  pic?: number;
  /** Frame colour round the canvas (ultra packs). */
  edge?: string;
  /** Ultra pack u (its approved frame goes round the canvas). */
  ultra?: number;
};

/** The real colour of each ultra paper (the middle of its Housie ticket picture): used for the pen's
 *  contrast check and for white fills, so both match what is seen on the board (2027-01-02). */
const ULTRA_PAPER_MID: Record<number, string> = {
  0: '#470A1C', 1: '#500C37', 2: '#221813', 3: '#1B3C6A', 4: '#2B1039', 5: '#F2EFF8', 6: '#E1AD90',
  7: '#760D75', 8: '#2A1255', 9: '#672740', 10: '#090709', 11: '#280207', 12: '#091953', 13: '#131231', 14: '#352E13',
};
/** Every premium board's own starting pen: bright, in the pack's colour (owner, 2027-01-02: Gold fell back
 *  to red because its ink was too dark on its paper; now yellow). Hearts and Molten Lava = red. */
const ULTRA_PEN: Record<number, string> = {
  0: '#FF3B4E', 1: '#FF8FD0', 2: '#FFD93B', 3: '#CFF4FF', 4: '#DDB0FF', 7: '#FF9AE0', 8: '#FFC4DD',
  9: '#FFD8C4', 10: '#E3E7EC', 11: '#FF4632', 12: '#8FD8FF', 13: '#22E6FF', 14: '#FFE95C',
};
/** Starting pens drawn as shiny metal (owner, 2027-01-02: Pure Black = platinum like its Create Room
 *  button): light and dark bands repeated over the board, so even a short line shows the shine. */
const ULTRA_PEN_GRAD: Record<number, string[]> = {
  10: ['#FFFFFF', '#9AA1AB', '#F1F3F6', '#FFFFFF', '#A3AAB4', '#F8FAFC', '#FFFFFF', '#9AA1AB', '#F1F3F6', '#FFFFFF', '#A3AAB4', '#FFFFFF'],
};

export const DRAW_LOOKS: DrawLook[] = [
  { key: 'plain', paper: ['#FFFFFF'], ink: '#111827' },
  { key: 'glitter', paper: ['#FFFFFF'], ink: '#EAB308', glitter: '#F59E0B' },
  { key: 'neon', paper: ['#0B0B1A'], ink: '#22D3EE', glow: true },
  { key: 'chalkboard', paper: ['#14532D'], deco: 'dust', decoColor: '#FFFFFF', ink: '#F9FAFB', chalk: true },
  { key: 'fire', paper: ['#0C0A09'], ink: '#F97316', grad: ['#FDE047', '#F97316', '#DC2626'], glow: true },
  { key: 'galaxy', paper: ['#4C1D95', '#0B0326'], deco: 'stars', decoColor: '#FFFFFF', ink: '#F472B6', glow: true },
  { key: 'goldInk', paper: ['#0B0906'], ink: '#D97706', grad: ['#FDE68A', '#D97706', '#FDE68A'] },
  { key: 'sparklePink', paper: ['#FFF1F2'], ink: '#EC4899', glitter: '#F9A8D4' },
  { key: 'blueprint', paper: ['#1E40AF'], deco: 'grid', decoColor: '#93C5FD', ink: '#F8FAFC' },
  { key: 'kraft', paper: ['#C8A170'], ink: '#1C1917', opacity: 0.88 },
  { key: 'ice', paper: ['#0C4A6E'], ink: '#E0F2FE', glow: true, glitter: '#BAE6FD' },
  // Theme packs (PACK_DRAW_FROM + i).
  ...THEME_PACKS.map((p): DrawLook =>
    p.ultra != null
      ? { key: `pk_${p.id}`, ...p.draw, ink: ULTRA_PEN[p.ultra] ?? p.draw.ink, grad: ULTRA_PEN_GRAD[p.ultra], paper: [ULTRA_PAPER_MID[p.ultra] ?? ULTRA_ART[p.ultra].paperColor], deco: undefined, pic: undefined, edge: ULTRA_ART[p.ultra].rushRim, ultra: p.ultra }
      : { key: `pk_${p.id}`, ...p.draw },
  ),
];

export const PREMIUM_DRAW_FROM = 1;

export function drawLook(i: number | undefined | null): DrawLook {
  return DRAW_LOOKS[Math.max(0, Math.min(DRAW_LOOKS.length - 1, Math.floor(Number(i) || 0)))];
}

/** Small glitter dots along a line (points x, y, … in canvas units), as one path. */
export function glitterPath(p: number[], k: number, r: number): string {
  let d = '';
  for (let i = 0; i + 1 < p.length; i += 10) {
    // Spread a little to either side of the line, the same on every phone (from the point index).
    const off = ((i * 7919) % 13) - 6;
    const x = p[i] * k + off * r * 0.5;
    const y = p[i + 1] * k - off * r * 0.4;
    d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
  return d;
}

/** The paper's pattern as one path (canvas side s). */
export function paperDeco(look: DrawLook, s: number): string {
  if (look.deco === 'grid') {
    let d = '';
    const n = 12;
    for (let i = 1; i < n; i++) {
      const v = ((i * s) / n).toFixed(1);
      d += `M${v} 0V${s}M0 ${v}H${s}`;
    }
    return d;
  }
  if (look.deco === 'stars' || look.deco === 'dust') {
    let d = '';
    const n = look.deco === 'stars' ? 46 : 70;
    for (let i = 0; i < n; i++) {
      const x = ((i * 0.618034) % 1) * s;
      const y = ((i * 0.754877 + 0.13) % 1) * s;
      const r = look.deco === 'stars' ? 0.6 + (i % 3) * 0.55 : 0.5 + (i % 2) * 0.4;
      d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    }
    return d;
  }
  return '';
}
