import type { TicketTheme } from './ticketThemes';

/**
 * Premium ticket sets (owner's picks 2026-12-10, docs/premium/picks.txt): each ticket comes with its
 * OWN strike mark (drawn by components/StrikeMark). Shown to the admin only until the store opens.
 */
export type MarkKind =
  | 'coin' | 'snow' | 'star' | 'heart' | 'petal' | 'gem' | 'sparkle' | 'crown'
  | 'rose' | 'butterfly' | 'diya' | 'eye' | 'flame' | 'pearl' | 'moon' | 'planet';

export interface TicketSet {
  /** Design id from the gallery (T01 …). */
  code: string;
  theme: TicketTheme;
  mark: MarkKind;
  /** Mark colours: main fill, detail / outline. */
  markColors: [string, string];
}

const a = (hex: string, o: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${o})`;
};
/** One ticket look from its frame, paper, number cells, ink and the blank-cell colour. */
const look = (frame: [string, string, ...string[]], paper: string, cell: string, cellBorder: string, ink: string, blankCell: string, line: string): TicketTheme => ({
  frame,
  paper,
  cell,
  cellBorder,
  ink,
  blank: a(line, 0.35),
  blankCell,
  divider: a(line, 0.4),
  faint: a(line, 0.22),
  brand: a(line, 0.55),
});

export const TICKET_SETS = {
  goldFoil: { code: 'T01', theme: look(['#FDE68A', '#F5B700', '#B45309'], '#FFFBEB', '#FFFDF5', '#FCD34D', '#7C2D12', '#FDE9B8', '#B45309'), mark: 'coin', markColors: ['#F5B700', '#7A4A00'] },
  iceCrystal: { code: 'T11', theme: look(['#E0F2FE', '#7DD3FC', '#0EA5E9'], '#F0F9FF', '#FFFFFF', '#BAE6FD', '#075985', '#DBEFFC', '#0284C7'), mark: 'snow', markColors: ['#0284C7', '#0369A1'] },
  galaxy: { code: 'T12', theme: look(['#1E1B4B', '#581C87', '#7C3AED'], '#F5F3FF', '#EDE9FE', '#C4B5FD', '#4C1D95', '#2E1065', '#7C3AED'), mark: 'star', markColors: ['#FACC15', '#7C3AED'] },
  valentine: { code: 'T13', theme: look(['#FB7185', '#F43F5E', '#BE123C'], '#FFF1F2', '#FFFFFF', '#FECDD3', '#9F1239', '#FFD5DC', '#E11D48'), mark: 'heart', markColors: ['#E11D48', '#9F1239'] },
  sunflower: { code: 'T17', theme: look(['#FDE047', '#FACC15', '#CA8A04'], '#FEFCE8', '#FFFFFF', '#FDE68A', '#713F12', '#FEF08A', '#A16207'), mark: 'petal', markColors: ['#EAB308', '#713F12'] },
  rubyRoyal: { code: 'T24', theme: look(['#E11D48', '#9F1239', '#4C0519'], '#FFF1F2', '#FFFFFF', '#FECDD3', '#881337', '#FFE4E6', '#9F1239'), mark: 'gem', markColors: ['#E11D48', '#FDA4AF'] },
  diamondDust: { code: 'T31', theme: look(['#F8FAFC', '#CBD5E1', '#94A3B8'], '#F8FAFC', '#FFFFFF', '#CBD5E1', '#1E293B', '#E2E8F0', '#64748B'), mark: 'sparkle', markColors: ['#38BDF8', '#0C4A6E'] },
  blackGold: { code: 'T32', theme: look(['#D4AF37', '#1C1917', '#000000', '#D4AF37'], '#1C1917', '#292524', '#D4AF37', '#F5C542', '#0C0A09', '#D4AF37'), mark: 'crown', markColors: ['#F5C542', '#7A4A00'] },
  roseQuartz: { code: 'T33', theme: look(['#FCE7F3', '#F9A8D4', '#F472B6'], '#FFF5F9', '#FFFFFF', '#FBCFE8', '#9D174D', '#FCE7F3', '#DB2777'), mark: 'rose', markColors: ['#E11D48', '#FECDD3'] },
  sapphireCrystal: { code: 'T34', theme: look(['#60A5FA', '#1E40AF', '#1E3A8A'], '#EFF6FF', '#FFFFFF', '#BFDBFE', '#1E3A8A', '#DBEAFE', '#1D4ED8'), mark: 'gem', markColors: ['#2563EB', '#BFDBFE'] },
  emeraldJewel: { code: 'T35', theme: look(['#FACC15', '#065F46', '#022C22', '#FACC15'], '#ECFDF5', '#FFFFFF', '#A7F3D0', '#064E3B', '#D1FAE5', '#047857'), mark: 'gem', markColors: ['#10B981', '#064E3B'] },
  amethyst: { code: 'T36', theme: look(['#C084FC', '#A855F7', '#581C87'], '#FAF5FF', '#FFFFFF', '#E9D5FF', '#581C87', '#F3E8FF', '#7E22CE'), mark: 'sparkle', markColors: ['#A855F7', '#3B0764'] },
  butterflyGarden: { code: 'T38', theme: look(['#86EFAC', '#22C55E', '#16A34A'], '#F7FEE7', '#FFFFFF', '#BBF7D0', '#166534', '#DCFCE7', '#16A34A'), mark: 'butterfly', markColors: ['#F472B6', '#701A75'] },
  goldenDiya: { code: 'T39', theme: look(['#F59E0B', '#3B1D00', '#0B0603', '#F59E0B'], '#FFF7ED', '#FFFFFF', '#FED7AA', '#9A3412', '#FFEDD5', '#C2410C'), mark: 'diya', markColors: ['#F97316', '#B45309'] },
  cherryBlossom: { code: 'T41', theme: look(['#FCE7F3', '#F9A8D4', '#EC4899'], '#FDF2F8', '#FFFFFF', '#FBCFE8', '#BE185D', '#FCE7F3', '#DB2777'), mark: 'petal', markColors: ['#F472B6', '#FEF08A'] },
  peacockEye: { code: 'T46', theme: look(['#FACC15', '#0E7490', '#1E3A8A', '#FACC15'], '#ECFEFF', '#FFFFFF', '#A5F3FC', '#155E75', '#CFFAFE', '#0E7490'), mark: 'eye', markColors: ['#1D4ED8', '#FDE047'] },
  lava: { code: 'T49', theme: look(['#EA580C', '#1C1917', '#0C0A09', '#EA580C'], '#1C1917', '#292524', '#9A3412', '#FDBA74', '#0C0A09', '#EA580C'), mark: 'flame', markColors: ['#F97316', '#FDE047'] },
  oceanPearl: { code: 'T50', theme: look(['#38BDF8', '#0369A1', '#0C4A6E'], '#F0F9FF', '#FFFFFF', '#BAE6FD', '#0C4A6E', '#E0F2FE', '#0369A1'), mark: 'pearl', markColors: ['#F8FAFC', '#7DD3FC'] },
  mintIce: { code: 'T51', theme: look(['#99F6E4', '#2DD4BF', '#14B8A6'], '#F0FDFA', '#FFFFFF', '#99F6E4', '#115E59', '#CCFBF1', '#0D9488'), mark: 'snow', markColors: ['#0D9488', '#115E59'] },
  pinkDiamond: { code: 'T54', theme: look(['#F472B6', '#EC4899', '#9D174D'], '#FDF2F8', '#FFFFFF', '#FBCFE8', '#9D174D', '#FCE7F3', '#BE185D'), mark: 'gem', markColors: ['#F472B6', '#FDF2F8'] },
  silverMoon: { code: 'T59', theme: look(['#E2E8F0', '#94A3B8', '#64748B'], '#F8FAFC', '#FFFFFF', '#CBD5E1', '#1E293B', '#E2E8F0', '#475569'), mark: 'moon', markColors: ['#CBD5E1', '#475569'] },
  nebula: { code: 'T60', theme: look(['#EC4899', '#7C3AED', '#2E1065', '#3B82F6'], '#FDF4FF', '#FFFFFF', '#F5D0FE', '#581C87', '#F3E8FF', '#7E22CE'), mark: 'planet', markColors: ['#A855F7', '#F472B6'] },
} satisfies Record<string, TicketSet>;

export type TicketSetKey = keyof typeof TICKET_SETS;
export const TICKET_SET_KEYS = Object.keys(TICKET_SETS) as TicketSetKey[];
export const isTicketSet = (k: string | null | undefined): k is TicketSetKey => !!k && k in TICKET_SETS;
