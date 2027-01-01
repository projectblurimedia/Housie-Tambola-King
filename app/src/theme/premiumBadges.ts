import { THEME_PACKS } from './themePacks';
import { ULTRA_ART } from './ultraAssets';

/** Premium name badges (owner's picks from the design gallery; gendered ones — King / Queen — replaced by G19 / G20, 2026-12-11): a small pill beside the name. */
export type NameBadgeSpec = { code: string; emoji: string; bg: [string, string]; fg: string; border?: string; /** ultra packs: the pack's own symbol picture instead of the emoji */ img?: number; /** Premium packs: the medallion tag (owner's pick T01-3) — symbol in a metal medallion, name on the pack's gradient */ medal?: readonly string[] };

export const NAME_BADGES: NameBadgeSpec[] = [
  { code: 'G19', emoji: '🎯', bg: ['#FDE68A', '#B45309'], fg: '#3B1D00' },
  { code: 'G20', emoji: '🎲', bg: ['#FBCFE8', '#DB2777'], fg: '#500724' },
  { code: 'G03', emoji: '⭐', bg: ['#1E1B4B', '#4338CA'], fg: '#FDE68A' },
  { code: 'G06', emoji: '🔥', bg: ['#7F1D1D', '#EA580C'], fg: '#FFFFFF' },
  { code: 'G07', emoji: '🏠', bg: ['#111827', '#374151'], fg: '#FACC15', border: '#FACC15' },
  { code: 'G08', emoji: '💎', bg: ['#E0F2FE', '#38BDF8'], fg: '#0C4A6E' },
  { code: 'G09', emoji: '⚡', bg: ['#FEF08A', '#F59E0B'], fg: '#422006' },
  { code: 'G10', emoji: '🍀', bg: ['#14532D', '#22C55E'], fg: '#FFFFFF' },
  { code: 'G11', emoji: '🏆', bg: ['#1E3A8A', '#2563EB'], fg: '#FDE68A', border: '#FDE68A' },
  { code: 'G12', emoji: '🎉', bg: ['#7E22CE', '#EC4899'], fg: '#FFFFFF' },
  { code: 'G13', emoji: '🥷', bg: ['#000000', '#27272A'], fg: '#F87171', border: '#F87171' },
  { code: 'G14', emoji: '✨', bg: ['#FFF7CF', '#F5B700'], fg: '#5A2E00' },
  { code: 'G15', emoji: '💜', bg: ['#3B0764', '#9333EA'], fg: '#FDE68A', border: '#FDE68A' },
  { code: 'G16', emoji: '🎸', bg: ['#BE123C', '#7C3AED'], fg: '#FFFFFF' },
  { code: 'G17', emoji: '😎', bg: ['#0E7490', '#22D3EE'], fg: '#FFFFFF' },
  { code: 'G18', emoji: '🌟', bg: ['#F59E0B', '#DB2777'], fg: '#FFFFFF' },
];

/** One badge per theme pack (G40–G53, same order as THEME_PACKS), in the pack's own colours. */
const PACK_BADGE_EMOJI: Record<string, string> = {
  hearts: '💖', kisses: '💋', royal: '👑', ice: '❄️', galaxy: '🌌', wood: '🍂', obsidian: '💎',
  uhearts: '💖', ukisses: '💋', uroyal: '🦁', uice: '⛄', ugalaxy: '🌘', udiamond: '💎', usteel: '⚙️', umasq: '🎭', usakura: '🌸', urosegold: '🦋', unoir: '🥀', ulava: '🌋', udeep: '🐢', uneon: '💠', ustorm: '⚡',
  steel: '⚙️', blackrose: '🥀', diwali: '🪔', moon: '🌙', butterfly: '🦋', phoenix: '🔥', neon: '⚡',
};
/** G40–G53 for the 14 packs, G81–G88 for the ultra packs (G54–G80 are other badges). */
export const packBadgeCode = (i: number) => (i < 14 ? `G${40 + i}` : `G${81 + i - 14}`);
/** Hand-made looks where the pack colours alone looked flat (owner, 2026-12-11: Wooden Classic). */
const PACK_BADGE_LOOK: Record<string, Partial<NameBadgeSpec>> = {
  wood: { emoji: '🪵', bg: ['#F3D9A4', '#B07A3E'], fg: '#3B1F0B', border: '#6B4416' },
  steel: { bg: ['#F3F4F6', '#9CA3AF'], fg: '#111827', border: '#4B5563' },
  royal: { bg: ['#2D2005', '#8A6508'], fg: '#FDE68A', border: '#F2CF63' },
  moon: { bg: ['#0F1E3D', '#3730A3'], fg: '#FDE68A', border: '#C7D2FE' },
};
export const PACK_BADGES: NameBadgeSpec[] = THEME_PACKS.map((p, i) => ({
  code: packBadgeCode(i),
  emoji: PACK_BADGE_EMOJI[p.id] ?? '⭐',
  bg: [p.hero[1], p.hero[2]] as [string, string],
  fg: '#FFFFFF',
  border: p.metal[1],
  ...PACK_BADGE_LOOK[p.id],
  ...(p.ultra != null ? { img: ULTRA_ART[p.ultra].strike, bg: [p.hero[1], p.hero[2]] as [string, string], border: p.metal[1], medal: p.metal } : null),
}));
/** Free badges earned by playing (G60–G80; goals on the server, _achievements) — never sold. */
export const ACHIEVEMENT_BADGES: NameBadgeSpec[] = [
  { code: 'G60', emoji: '🥉', bg: ['#FDE7C7', '#C2773A'], fg: '#3B1D06', border: '#8A4B1C' },
  { code: 'G61', emoji: '🥈', bg: ['#F1F5F9', '#94A3B8'], fg: '#0F172A', border: '#475569' },
  { code: 'G62', emoji: '🥇', bg: ['#FEF3C7', '#D97706'], fg: '#3B1D06', border: '#92400E' },
  { code: 'G63', emoji: '🌠', bg: ['#1E1B4B', '#7C3AED'], fg: '#FDE68A', border: '#FDE68A' },
  { code: 'G64', emoji: '🏡', bg: ['#2D2005', '#B8860B'], fg: '#FFF7CF', border: '#F2CF63' },
  { code: 'G65', emoji: '🏰', bg: ['#450A0A', '#B91C1C'], fg: '#FDE68A', border: '#F2CF63' },
  { code: 'G66', emoji: '⚡', bg: ['#FEF9C3', '#EAB308'], fg: '#422006', border: '#A16207' },
  { code: 'G67', emoji: '📏', bg: ['#DCFCE7', '#16A34A'], fg: '#052E16', border: '#166534' },
  { code: 'G68', emoji: '🏛️', bg: ['#E0E7FF', '#4F46E5'], fg: '#FFFFFF', border: '#312E81' },
  { code: 'G69', emoji: '🎮', bg: ['#E0F2FE', '#0284C7'], fg: '#FFFFFF', border: '#075985' },
  { code: 'G70', emoji: '🛡️', bg: ['#334155', '#0F172A'], fg: '#E2E8F0', border: '#94A3B8' },
  { code: 'G71', emoji: '🏆', bg: ['#0F172A', '#1E293B'], fg: '#FDE68A', border: '#F2CF63' },
  { code: 'G72', emoji: '🎊', bg: ['#FCE7F3', '#C026D3'], fg: '#FFFFFF', border: '#701A75' },
  { code: 'G73', emoji: '🎆', bg: ['#2E1065', '#A21CAF'], fg: '#FDE68A', border: '#F0ABFC' },
  { code: 'G74', emoji: '🎨', bg: ['#FFE4E6', '#E11D48'], fg: '#FFFFFF', border: '#881337' },
  { code: 'G75', emoji: '🕵️', bg: ['#3A0A22', '#9F1239'], fg: '#FDE68A', border: '#F2CF63' },
  { code: 'G76', emoji: '💼', bg: ['#05010F', '#6D28D9'], fg: '#F0ABFC', border: '#F0ABFC' },
  { code: 'G77', emoji: '🃏', bg: ['#7C2D12', '#EA580C'], fg: '#FFFFFF', border: '#FB923C' },
  { code: 'G78', emoji: '🎲', bg: ['#064E3B', '#059669'], fg: '#FFFFFF', border: '#34D399' },
  { code: 'G80', emoji: '📣', bg: ['#0B1E5B', '#2563EB'], fg: '#FFFFFF', border: '#60A5FA' },
  { code: 'G79', emoji: '🤝', bg: ['#CCFBF1', '#0D9488'], fg: '#FFFFFF', border: '#115E59' },
];
export const isAchievementBadge = (code: string | null | undefined) => !!code && /^G(6[0-9]|7[0-9]|80)$/.test(code);

export const ALL_BADGES: NameBadgeSpec[] = [...NAME_BADGES, ...PACK_BADGES, ...ACHIEVEMENT_BADGES];

export const badgeSpec = (code: string | null | undefined): NameBadgeSpec | null =>
  (code && ALL_BADGES.find((b) => b.code === code)) || null;
