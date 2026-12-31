/**
 * Theme packs (owner's 14 picks, 2026-12-11, from the packs gallery): one topic per pack, and every
 * look of the pack is made from the same palette + motif — app theme, profile ring, ticket with its
 * strike, winner celebration, Colour Rush deck / Royal Pachisi / Business / Draw & Guess boards, Show
 * card back and Spy card. The Store sells a pack as a whole (store_items kind 'bundle', PK01…PK14);
 * admin accounts can apply it now, everyone else sees "Coming soon".
 *
 * Index rule (keep stable — the server stores the board numbers in party_games.options):
 * pack i → Colour Rush deck PACK_RUSH_FROM + i, Royal Pachisi look PACK_LUDO_FROM + i,
 * Business look PACK_BIZ_FROM + i, Draw look PACK_DRAW_FROM + i, profile ring F(40 + i).
 */

export type PackId =
  | 'hearts' | 'kisses' | 'royal' | 'ice' | 'galaxy' | 'wood' | 'obsidian'
  | 'steel' | 'blackrose' | 'diwali' | 'moon' | 'butterfly' | 'phoenix' | 'neon'
  | 'uhearts' | 'ukisses' | 'uroyal' | 'uice' | 'ugalaxy' | 'udiamond' | 'usteel' | 'umasq'
  | 'usakura' | 'urosegold' | 'unoir' | 'ulava' | 'udeep' | 'uneon' | 'ustorm';

export type PackMotif = 'heart' | 'lips' | 'crown' | 'snow' | 'star' | 'leaf' | 'cut' | 'gear' | 'rose' | 'diya' | 'moon' | 'butterfly' | 'flame' | 'bolt';

/** A pack's own dark-mode page / card / line colours (else mixed from its header colours). */
export interface DarkSurfaces {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
}

export interface ThemePack {
  id: PackId;
  /** Store code (store_items, kind 'bundle'). */
  code: string;
  mot: PackMotif;
  dark: boolean;
  hero: [string, string, string];
  acc: string;
  acc2: string;
  ink: string;
  /** Polished metal: light, main, deep, highlight, darkest. */
  metal: [string, string, string, string, string];
  paper: [string, string];
  /** App surfaces for the app theme. */
  app: { primary: string; primaryDark: string; primaryLight: string; page: string; pageAlt: string; pageBorder: string; dark?: DarkSurfaces };
  /** Ticket: frame gradient, paper, number cell + border, ink, blank cell, line colour; strike mark + colours. */
  ticket: { frame: string[]; paper: string; cell: string; cellBorder: string; ink: string; blankCell: string; line: string; mark: string; markColors: [string, string] };
  /** Colour Rush deck: card colours (tiles), frame (grout), emblem (topIcon); the rest is the old board data. */
  snakes: { tiles: string[]; grout: string; numC: string; top: string; topIcon: string; icons: string[]; snake: 'bands' | 'dots' | 'python' | 'cute' | 'neon'; ladder: 'rope' | 'rainbow' | 'gold' | 'candy' | 'white' };
  pawns: [string, string, string, string, string, string];
  /** Board die: face gradient, edge, border, pip look. */
  die: { face: [string, string]; edge: string; border?: string; pip: 'dot' | 'flower' | 'diamond' | 'sparkle' | 'drop' | 'glow'; pipColor: string; oneColor?: string; shine?: boolean };
  /** Royal Pachisi board decoration. */
  chammaDeco: 'none' | 'inlay' | 'dots' | 'kolam';
  /** Draw & Guess paper extras. */
  draw: { paper: [string] | [string, string]; ink: string; deco?: 'grid' | 'stars' | 'dust'; decoColor?: string; grad?: string[]; glow?: boolean; glitter?: string };
  /** The celebration's sound (one of the existing celebration sounds). */
  sound: string;
  /** Home Create / Join cards, hand-tuned per pack (owner, 2026-12-11: the made-up ones looked off);
   *  stops = a richer metal / wood sweep for the big cards; button = primary buttons. */
  cards: {
    create: [string, string]; join: [string, string]; createStops?: string[]; joinStops?: string[]; button?: string[];
    /** Text on the primary button (dark on light metals such as platinum / ice). */
    buttonInk?: string;
    /** Card gradient (dark → light), card edge metal and the soft glow over the top of cards. */
    cardStops?: [string, string, string]; edge?: [string, string, string, string]; glow?: string;
    /** Text on the Home Create / Join cards (dark on light metal cards) and the accent tiles' colours. */
    createInk?: string; joinInk?: string; accent?: [string, string];
    /** First colour pair of the settings icon circles (default: the Create card). */
    tint?: [string, string];
  };
  /** Ultra packs: index into ULTRA_ART (picture ring, card back, spy card, strike, sound). */
  ultra?: number;
  /** Hand-set board colours where the palette alone is off (Business tiles / ink, Home Run). */
  bizOver?: Record<string, string | boolean>;
  ludoOver?: Record<string, unknown>;
}

const GOLDM: ThemePack['metal'] = ['#fff7cf', '#f5b700', '#8a5a00', '#ffe27a', '#6b3a00'];

export const THEME_PACKS: ThemePack[] = [
  {
    id: 'hearts', code: 'PK01', mot: 'heart', dark: false,
    hero: ['#1f000b', '#6d0019', '#c2183b'], acc: '#ff2d55', acc2: '#ffc2cf', ink: '#5c0016',
    metal: ['#fff0f3', '#ff7a96', '#9b1030', '#ffd0da', '#6d0019'], paper: ['#fff5f7', '#ffe4ea'],
    // Soft blush pages (the strong pinks were too much — owner, 2026-12-13); dark mode = deep wine.
    app: { primary: '#C2183B', primaryDark: '#6D0019', primaryLight: '#FF7A96', page: '#FFF8F9', pageAlt: '#FCEEF1', pageBorder: '#F3D7DE', dark: { bg: '#100709', surface: '#1A0D11', surfaceAlt: '#231318', border: '#3F1C26' } },
    ticket: { frame: ['#FF7A96', '#C2183B', '#6D0019'], paper: '#FFF5F7', cell: '#FFF5F7', cellBorder: '#FFF5F7', ink: '#5C0016', blankCell: '#FFF5F7', line: '#5C0016', mark: 'heart', markColors: ['#E11D48', '#9B1030'] },
    snakes: { tiles: ['#FFE4EA', '#FFD0DA', '#FFF0F3', '#FFC2CF', '#FFDDE5'], grout: '#C2183B', numC: '#5C0016', top: '#FFC2CF', topIcon: '💖', icons: ['❤️', '💖', '💘', '💝', '🌹', '💌', '💗', '🥰', '💞', '🍫', '🎀', '💓', '🧸', '🌷'], snake: 'dots', ladder: 'candy' },
    pawns: ['#E11D48', '#7C3AED', '#F59E0B', '#0EA5E9', '#16A34A', '#EC4899'],
    die: { face: ['#FFF0F3', '#FFD0DA'], edge: '#FF7A96', border: '#C2183B', pip: 'dot', pipColor: '#C2183B', oneColor: '#FF2D55', shine: true },
    chammaDeco: 'dots',
    draw: { paper: ['#FFF5F7'], ink: '#C2183B', glitter: '#FF7A96' },
    sound: 'N-VL1',
    cards: { create: ['#9B1030', '#FF2D55'], join: ['#6D0019', '#C2183B'] },
  },
  {
    id: 'kisses', code: 'PK02', mot: 'lips', dark: false,
    hero: ['#3b0326', '#9d174d', '#f472b6'], acc: '#e11d74', acc2: '#fbcfe8', ink: '#831843',
    metal: ['#fff1ea', '#f6cbb7', '#b76e79', '#fbd5c5', '#7f3b45'], paper: ['#fff7fa', '#fde7f0'],
    app: { primary: '#BE185D', primaryDark: '#831843', primaryLight: '#F9A8D4', page: '#FFF8FB', pageAlt: '#FBEEF4', pageBorder: '#F1D6E3', dark: { bg: '#11070E', surface: '#1B0C17', surfaceAlt: '#24121F', border: '#421D37' } },
    ticket: { frame: ['#FBD5C5', '#E11D74', '#9D174D', '#F6CBB7'], paper: '#FFF7FA', cell: '#FFFFFF', cellBorder: '#FBCFE8', ink: '#831843', blankCell: '#FDE7F0', line: '#DB2777', mark: 'kiss', markColors: ['#D1003F', '#7A0026'] },
    snakes: { tiles: ['#FDE7F0', '#FBCFE8', '#FFF1EA', '#FBD5C5', '#FCE7F3'], grout: '#B76E79', numC: '#831843', top: '#FBCFE8', topIcon: '💋', icons: ['💋', '💄', '💕', '🌸', '💌', '🎀', '💐', '🌷', '💗', '🥂', '💍', '🦢', '🍓', '🩷'], snake: 'dots', ladder: 'gold' },
    pawns: ['#E11D74', '#B76E79', '#7C3AED', '#0EA5E9', '#F59E0B', '#16A34A'],
    die: { face: ['#FFF7FA', '#FBD5C5'], edge: '#F6CBB7', border: '#B76E79', pip: 'dot', pipColor: '#E11D74', oneColor: '#9D174D', shine: true },
    chammaDeco: 'inlay',
    draw: { paper: ['#FFF7FA', '#FDE7F0'], ink: '#E11D74', glitter: '#F6CBB7' },
    sound: 'N-VL2',
    cards: { create: ['#C2185B', '#F472B6'], join: ['#831843', '#DB2777'] },
  },
  {
    id: 'royal', code: 'PK03', mot: 'crown', dark: false,
    hero: ['#0a0702', '#2d2005', '#6b4d06'], acc: '#f5b700', acc2: '#fde68a', ink: '#5a2e00',
    metal: GOLDM, paper: ['#fffdf3', '#fdf3d4'],
    app: { primary: '#A16207', primaryDark: '#2D2005', primaryLight: '#FACC15', page: '#FFFBEB', pageAlt: '#FDF3D4', pageBorder: '#FDE68A' },
    ticket: { frame: ['#FFF7CF', '#F5B700', '#8A5A00', '#FFE27A'], paper: '#FFFDF3', cell: '#FFFFFF', cellBorder: '#FDE68A', ink: '#5A2E00', blankCell: '#FDF3D4', line: '#B45309', mark: 'crown', markColors: ['#F5B700', '#7A4A00'] },
    snakes: { tiles: ['#FFFDF3', '#FDF3D4', '#FEF3C7', '#FFF8DE'], grout: '#D4AF37', numC: '#5A2E00', top: '#FDE68A', topIcon: '👑', icons: ['👑', '💎', '🏰', '🗝️', '⚜️', '🏺', '🐘', '🦚', '🪙', '🏆', '🦁', '🎺', '🛕', '💰'], snake: 'python', ladder: 'gold' },
    pawns: ['#B91C1C', '#1D4ED8', '#047857', '#7E22CE', '#0F172A', '#EA580C'],
    die: { face: ['#FFF7CF', '#F5D06F'], edge: '#B8860B', border: '#8A5A00', pip: 'diamond', pipColor: '#7A4A00' },
    chammaDeco: 'inlay',
    draw: { paper: ['#FFFDF3'], ink: '#B45309', grad: ['#FDE68A', '#D97706', '#FDE68A'] },
    sound: 'W07-A',
    cards: { create: ['#8A5A00', '#D4A017'], join: ['#2D2005', '#8A6508'], createStops: ['#6B4A08', '#B8860B', '#F2CF63', '#C4951C', '#6B4A08'], joinStops: ['#1A1205', '#3D2C06', '#8A6508', '#3D2C06', '#1A1205'], button: ['#E9C25A', '#B8860B', '#7A5400'] },
  },
  {
    id: 'ice', code: 'PK04', mot: 'snow', dark: false,
    hero: ['#020f1f', '#0c4a6e', '#38bdf8'], acc: '#0ea5e9', acc2: '#e0f2fe', ink: '#0c4a6e',
    metal: ['#ffffff', '#bae6fd', '#0369a1', '#e0f2fe', '#075985'], paper: ['#f7fcff', '#e3f3fd'],
    app: { primary: '#0369A1', primaryDark: '#0C4A6E', primaryLight: '#7DD3FC', page: '#F0F9FF', pageAlt: '#E3F3FD', pageBorder: '#BAE6FD' },
    ticket: { frame: ['#FFFFFF', '#BAE6FD', '#0369A1'], paper: '#F7FCFF', cell: '#FFFFFF', cellBorder: '#BAE6FD', ink: '#0C4A6E', blankCell: '#E3F3FD', line: '#0284C7', mark: 'snow', markColors: ['#0EA5E9', '#075985'] },
    snakes: { tiles: ['#F7FCFF', '#E0F2FE', '#DBEAFE', '#ECFEFF', '#E3F3FD'], grout: '#7DD3FC', numC: '#075985', top: '#BAE6FD', topIcon: '❄️', icons: ['❄️', '⛄', '🐧', '🐻‍❄️', '🏔️', '🧊', '☃️', '🌨️', '🦌', '⛸️', '🦊', '🎿', '🌟', '🦭'], snake: 'bands', ladder: 'white' },
    pawns: ['#1D4ED8', '#7C3AED', '#DB2777', '#0F766E', '#EA580C', '#0F172A'],
    die: { face: ['#FFFFFF', '#E0F2FE'], edge: '#BAE6FD', border: '#38BDF8', pip: 'diamond', pipColor: '#0284C7' },
    chammaDeco: 'dots',
    draw: { paper: ['#0C4A6E', '#082F49'], ink: '#E0F2FE', glow: true, glitter: '#BAE6FD' },
    sound: 'W15-A',
    cards: { create: ['#0369A1', '#38BDF8'], join: ['#0C4A6E', '#0284C7'] },
  },
  {
    id: 'galaxy', code: 'PK05', mot: 'star', dark: true,
    hero: ['#03010b', '#2e1065', '#7c3aed'], acc: '#c084fc', acc2: '#f0abfc', ink: '#ede9fe',
    metal: ['#f5d0fe', '#a855f7', '#1e1b4b', '#f472b6', '#312e81'], paper: ['#140b30', '#1e1145'],
    app: { primary: '#7C3AED', primaryDark: '#2E1065', primaryLight: '#C084FC', page: '#F5F3FF', pageAlt: '#EDE9FE', pageBorder: '#DDD6FE' },
    ticket: { frame: ['#F0ABFC', '#7C3AED', '#1E1B4B', '#3B82F6'], paper: '#140B30', cell: '#1E1145', cellBorder: '#7C3AED', ink: '#F5D0FE', blankCell: '#0B0620', line: '#A855F7', mark: 'star', markColors: ['#F0ABFC', '#7C3AED'] },
    snakes: { tiles: ['#1E1B4B', '#2E1065', '#312E81', '#1E1145'], grout: '#7C3AED', numC: '#F5D0FE', top: '#F0ABFC', topIcon: '🪐', icons: ['🚀', '🪐', '🌙', '⭐', '☄️', '🛸', '👽', '🌌', '🛰️', '🌠', '🌍', '🔭', '✨', '🌑'], snake: 'neon', ladder: 'gold' },
    pawns: ['#F0ABFC', '#22D3EE', '#FDE68A', '#A3E635', '#FB923C', '#F472B6'],
    die: { face: ['#2E1065', '#1E1B4B'], edge: '#140B30', border: '#C084FC', pip: 'sparkle', pipColor: '#F0ABFC' },
    chammaDeco: 'dots',
    draw: { paper: ['#4C1D95', '#0B0326'], ink: '#F0ABFC', deco: 'stars', decoColor: '#FFFFFF', glow: true },
    sound: 'N-GX2',
    cards: { create: ['#6D28D9', '#C026D3'], join: ['#1E1B4B', '#4F46E5'] },
  },
  {
    id: 'wood', code: 'PK06', mot: 'leaf', dark: false,
    hero: ['#1a0d04', '#4a2511', '#8b5a2b'], acc: '#b45309', acc2: '#f3d9a4', ink: '#3b1f0b',
    metal: ['#fde8b0', '#c8963e', '#6b4416', '#e9c77e', '#4a2e0c'], paper: ['#f6e7c8', '#ead39f'],
    app: { primary: '#92400E', primaryDark: '#4A2511', primaryLight: '#E9C77E', page: '#FDF6EC', pageAlt: '#F6E7C8', pageBorder: '#EAD39F' },
    ticket: { frame: ['#E9C77E', '#8B5A2B', '#4A2511'], paper: '#F6E7C8', cell: '#FFF8E8', cellBorder: '#D6B07A', ink: '#3B1F0B', blankCell: '#EAD39F', line: '#8B5A2B', mark: 'leaf', markColors: ['#B45309', '#4A2511'] },
    snakes: { tiles: ['#E9C77E', '#D6B07A', '#C8963E', '#F3D9A4', '#DDB97F'], grout: '#6B4416', numC: '#3B1F0B', top: '#F3D9A4', topIcon: '🌳', icons: ['🍁', '🍂', '🌰', '🦉', '🐿️', '🌳', '🪵', '🍄', '🦔', '🌲', '🦌', '🪺', '🍃', '🐻'], snake: 'python', ladder: 'rope' },
    pawns: ['#B91C1C', '#1D4ED8', '#15803D', '#CA8A04', '#7E22CE', '#0F172A'],
    die: { face: ['#F6E7C8', '#E9C77E'], edge: '#C8963E', border: '#6B4416', pip: 'dot', pipColor: '#4A2511', oneColor: '#B91C1C', shine: true },
    chammaDeco: 'inlay',
    draw: { paper: ['#E9D2A6'], ink: '#3B1F0B' },
    sound: 'rosePetals',
    cards: { create: ['#6B4416', '#B45309'], join: ['#3B1F0B', '#8B5A2B'], createStops: ['#5A3412', '#8B5A2B', '#B07A3E', '#8B5A2B', '#5A3412'], joinStops: ['#2E1607', '#4A2511', '#6B4416', '#4A2511'], button: ['#B07A3E', '#8B5A2B', '#4A2511'] },
  },
  {
    id: 'obsidian', code: 'PK07', mot: 'cut', dark: true,
    hero: ['#020206', '#0f0b1e', '#2a1748'], acc: '#a78bfa', acc2: '#67e8f9', ink: '#ede9fe',
    metal: ['#e0e7ff', '#a78bfa', '#1e1b4b', '#67e8f9', '#0f0a24'], paper: ['#0b0816', '#151027'],
    app: { primary: '#6D28D9', primaryDark: '#0F0B1E', primaryLight: '#A78BFA', page: '#F5F3FF', pageAlt: '#EDE9FE', pageBorder: '#DDD6FE' },
    ticket: { frame: ['#67E8F9', '#A78BFA', '#1E1B4B', '#0F0A24'], paper: '#0B0816', cell: '#151027', cellBorder: '#4C1D95', ink: '#E0E7FF', blankCell: '#05040B', line: '#A78BFA', mark: 'gem', markColors: ['#A78BFA', '#67E8F9'] },
    snakes: { tiles: ['#0B0816', '#151027', '#1E1B4B', '#120C24'], grout: '#67E8F9', numC: '#E0E7FF', top: '#A78BFA', topIcon: '💎', icons: ['💎', '🔮', '🪩', '✨', '🌌', '🖤', '🦇', '🌑', '⚡', '🗝️', '🧿', '🪐', '💜', '🌀'], snake: 'neon', ladder: 'white' },
    pawns: ['#67E8F9', '#A78BFA', '#F472B6', '#A3E635', '#FDE68A', '#FB923C'],
    die: { face: ['#1E1B4B', '#0B0816'], edge: '#05040B', border: '#67E8F9', pip: 'glow', pipColor: '#A78BFA' },
    chammaDeco: 'inlay',
    draw: { paper: ['#151027', '#05040B'], ink: '#67E8F9', glow: true, glitter: '#A78BFA' },
    sound: 'W06-C',
    cards: { create: ['#1E1B4B', '#6D28D9'], join: ['#05040B', '#2A1748'] },
  },
  {
    id: 'steel', code: 'PK08', mot: 'gear', dark: false,
    hero: ['#090b0e', '#1f2937', '#4b5563'], acc: '#f59e0b', acc2: '#d1d5db', ink: '#111827',
    metal: ['#f9fafb', '#a1a7b0', '#374151', '#e5e7eb', '#1f2937'], paper: ['#eceef1', '#dadde2'],
    app: { primary: '#374151', primaryDark: '#111827', primaryLight: '#D1D5DB', page: '#F3F4F6', pageAlt: '#E5E7EB', pageBorder: '#D1D5DB' },
    ticket: { frame: ['#F9FAFB', '#A1A7B0', '#374151'], paper: '#ECEEF1', cell: '#FFFFFF', cellBorder: '#C3C8CF', ink: '#111827', blankCell: '#DADDE2', line: '#4B5563', mark: 'gear', markColors: ['#6B7280', '#1F2937'] },
    snakes: { tiles: ['#E5E7EB', '#D1D5DB', '#F3F4F6', '#CBD5E1'], grout: '#374151', numC: '#111827', top: '#F59E0B', topIcon: '⚙️', icons: ['⚙️', '🔩', '🔧', '🛠️', '⛓️', '🏭', '🚂', '🤖', '🔋', '🧲', '🏗️', '🚀', '⚒️', '🛞'], snake: 'bands', ladder: 'white' },
    pawns: ['#F59E0B', '#DC2626', '#2563EB', '#16A34A', '#7C3AED', '#0F172A'],
    die: { face: ['#F9FAFB', '#D1D5DB'], edge: '#A1A7B0', border: '#374151', pip: 'dot', pipColor: '#1F2937', oneColor: '#F59E0B', shine: true },
    chammaDeco: 'dots',
    draw: { paper: ['#1F2937'], ink: '#F8FAFC', deco: 'grid', decoColor: '#4B5563' },
    sound: 'W02-B',
    cards: { create: ['#374151', '#9CA3AF'], join: ['#111827', '#4B5563'], createStops: ['#2B3038', '#6B7280', '#C9CED6', '#7B828C', '#2B3038'], joinStops: ['#0B0F16', '#1F2937', '#4B5563', '#1F2937', '#0B0F16'], button: ['#9CA3AF', '#4B5563', '#1F2937'] },
  },
  {
    id: 'blackrose', code: 'PK09', mot: 'rose', dark: true,
    hero: ['#050003', '#2a0610', '#7f1d1d'], acc: '#e11d48', acc2: '#fecdd3', ink: '#ffe4e6',
    metal: GOLDM, paper: ['#120509', '#1d0810'],
    app: { primary: '#BE123C', primaryDark: '#2A0610', primaryLight: '#FDA4AF', page: '#FFF1F2', pageAlt: '#FFE4E6', pageBorder: '#FECDD3' },
    ticket: { frame: ['#FFE27A', '#B8860B', '#2A0610', '#F5B700'], paper: '#120509', cell: '#1D0810', cellBorder: '#7F1D1D', ink: '#FFE4E6', blankCell: '#08020A', line: '#E11D48', mark: 'rose', markColors: ['#E11D48', '#FECDD3'] },
    snakes: { tiles: ['#1D0810', '#2A0610', '#3B0A1A', '#120509'], grout: '#D4AF37', numC: '#FECDD3', top: '#F5B700', topIcon: '🌹', icons: ['🌹', '🥀', '🖤', '🕯️', '🗝️', '🦇', '💍', '🍷', '🌙', '🕊️', '🎻', '💌', '🦋', '🌑'], snake: 'neon', ladder: 'gold' },
    pawns: ['#E11D48', '#F5B700', '#FECDD3', '#A78BFA', '#22D3EE', '#F8FAFC'],
    die: { face: ['#2A0610', '#120509'], edge: '#050003', border: '#F5B700', pip: 'diamond', pipColor: '#E11D48' },
    chammaDeco: 'inlay',
    draw: { paper: ['#2A0610', '#08020A'], ink: '#FB7185', glow: true, grad: ['#FECDD3', '#E11D48', '#9F1239'] },
    sound: 'W03-B',
    cards: { create: ['#7F1D1D', '#E11D48'], join: ['#2A0610', '#7F1D1D'] },
  },
  {
    id: 'diwali', code: 'PK10', mot: 'diya', dark: false,
    hero: ['#1a0500', '#5a1a02', '#b45309'], acc: '#f59e0b', acc2: '#fde68a', ink: '#451a03',
    metal: GOLDM, paper: ['#fffaf0', '#fdecc8'],
    app: { primary: '#C2410C', primaryDark: '#5A1A02', primaryLight: '#FDBA74', page: '#FFF8EB', pageAlt: '#FDECC8', pageBorder: '#FED7AA' },
    ticket: { frame: ['#FFE27A', '#F59E0B', '#B45309', '#5A1A02'], paper: '#FFFAF0', cell: '#FFFFFF', cellBorder: '#FED7AA', ink: '#451A03', blankCell: '#FDECC8', line: '#C2410C', mark: 'diya', markColors: ['#F97316', '#B45309'] },
    snakes: { tiles: ['#FDE68A', '#FED7AA', '#FBCFE8', '#FFFAF0', '#FDBA74'], grout: '#B45309', numC: '#451A03', top: '#F59E0B', topIcon: '🪔', icons: ['🪔', '🎆', '🎇', '🪅', '🍬', '🌼', '🪷', '✨', '🕯️', '🎊', '🥭', '🌺', '🍯', '🎉'], snake: 'dots', ladder: 'gold' },
    pawns: ['#DC2626', '#16A34A', '#2563EB', '#9333EA', '#F59E0B', '#DB2777'],
    die: { face: ['#FFFAF0', '#FDE68A'], edge: '#F59E0B', border: '#B45309', pip: 'sparkle', pipColor: '#C2410C' },
    chammaDeco: 'kolam',
    draw: { paper: ['#1F0702', '#3B0D02'], ink: '#FBBF24', glow: true, glitter: '#FDE68A' },
    sound: 'W04-B',
    cards: { create: ['#C2410C', '#F59E0B'], join: ['#5A1A02', '#B45309'] },
  },
  {
    id: 'moon', code: 'PK11', mot: 'moon', dark: true,
    hero: ['#020617', '#0f1e3d', '#1e3a8a'], acc: '#fde68a', acc2: '#c7d2fe', ink: '#e0e7ff',
    // Moonlit silver-blue (owner, 2026-12-11: the gold ring did not match the night-blue theme).
    metal: ['#F8FAFF', '#C7D2FE', '#3B4C8F', '#E0E7FF', '#1E2A5A'], paper: ['#071026', '#0c1a38'],
    app: { primary: '#1E3A8A', primaryDark: '#0F1E3D', primaryLight: '#C7D2FE', page: '#EEF2FF', pageAlt: '#E0E7FF', pageBorder: '#C7D2FE' },
    ticket: { frame: ['#FEF3C7', '#FDE68A', '#1E3A8A', '#0F1E3D'], paper: '#071026', cell: '#0C1A38', cellBorder: '#1E3A8A', ink: '#E0E7FF', blankCell: '#030817', line: '#FDE68A', mark: 'moon', markColors: ['#FDE68A', '#A16207'] },
    snakes: { tiles: ['#0C1A38', '#0F1E3D', '#132652', '#071026'], grout: '#FDE68A', numC: '#E0E7FF', top: '#FDE68A', topIcon: '🌙', icons: ['🌙', '⭐', '🌟', '🦉', '🌌', '☁️', '🌠', '🔭', '🛌', '🌛', '✨', '🏮', '🐺', '🌑'], snake: 'neon', ladder: 'gold' },
    pawns: ['#FDE68A', '#C7D2FE', '#F472B6', '#67E8F9', '#A3E635', '#FB923C'],
    die: { face: ['#0F1E3D', '#071026'], edge: '#030817', border: '#FDE68A', pip: 'sparkle', pipColor: '#FDE68A' },
    chammaDeco: 'dots',
    draw: { paper: ['#1E3A8A', '#020617'], ink: '#FDE68A', deco: 'stars', decoColor: '#FFFFFF', glow: true },
    sound: 'W10-C',
    cards: { create: ['#1E3A8A', '#4C6EDB'], join: ['#0F1E3D', '#3730A3'], createStops: ['#172B66', '#1E3A8A', '#4C6EDB', '#7C93E8'], joinStops: ['#071026', '#0F1E3D', '#312E81', '#4338CA'] },
  },
  {
    id: 'butterfly', code: 'PK12', mot: 'butterfly', dark: false,
    hero: ['#1a0b2e', '#6b21a8', '#db2777'], acc: '#c026d3', acc2: '#fbcfe8', ink: '#4a044e',
    metal: ['#fff1fb', '#f0abfc', '#86198f', '#fbcfe8', '#581c87'], paper: ['#fefaff', '#f8e8ff'],
    app: { primary: '#A21CAF', primaryDark: '#4A044E', primaryLight: '#F0ABFC', page: '#FDF4FF', pageAlt: '#F8E8FF', pageBorder: '#F5D0FE' },
    ticket: { frame: ['#FBCFE8', '#C026D3', '#6B21A8'], paper: '#FEFAFF', cell: '#FFFFFF', cellBorder: '#F0ABFC', ink: '#4A044E', blankCell: '#F8E8FF', line: '#A21CAF', mark: 'butterfly', markColors: ['#DB2777', '#6B21A8'] },
    snakes: { tiles: ['#FDF4FF', '#F5D0FE', '#FBCFE8', '#E9D5FF', '#FAE8FF'], grout: '#A21CAF', numC: '#4A044E', top: '#F0ABFC', topIcon: '🦋', icons: ['🦋', '🌸', '🌷', '🌺', '🐝', '🌼', '🍀', '🐞', '🌻', '🪻', '🌿', '🐛', '💐', '🪷'], snake: 'cute', ladder: 'rainbow' },
    pawns: ['#C026D3', '#2563EB', '#F59E0B', '#16A34A', '#DC2626', '#0EA5E9'],
    die: { face: ['#FEFAFF', '#F5D0FE'], edge: '#F0ABFC', border: '#A21CAF', pip: 'flower', pipColor: '#C026D3', oneColor: '#DB2777' },
    chammaDeco: 'dots',
    draw: { paper: ['#FEFAFF', '#F8E8FF'], ink: '#A21CAF', glitter: '#F0ABFC' },
    sound: 'W16-B',
    cards: { create: ['#C026D3', '#DB2777'], join: ['#6B21A8', '#A21CAF'] },
  },
  {
    id: 'phoenix', code: 'PK13', mot: 'flame', dark: false,
    hero: ['#120200', '#7c1d06', '#ea580c'], acc: '#f97316', acc2: '#fde047', ink: '#431407',
    metal: GOLDM, paper: ['#fffaf3', '#ffedd5'],
    app: { primary: '#C2410C', primaryDark: '#7C1D06', primaryLight: '#FDBA74', page: '#FFF7ED', pageAlt: '#FFEDD5', pageBorder: '#FED7AA' },
    ticket: { frame: ['#FDE047', '#F97316', '#7C1D06'], paper: '#FFFAF3', cell: '#FFFFFF', cellBorder: '#FED7AA', ink: '#431407', blankCell: '#FFEDD5', line: '#EA580C', mark: 'flame', markColors: ['#F97316', '#FDE047'] },
    snakes: { tiles: ['#FFEDD5', '#FED7AA', '#FDBA74', '#FFF7ED', '#FDE68A'], grout: '#C2410C', numC: '#431407', top: '#F97316', topIcon: '🔥', icons: ['🔥', '🐦‍🔥', '🌋', '☀️', '🌶️', '⚡', '🧨', '🐉', '🌅', '☄️', '🦅', '🕯️', '🎇', '💥'], snake: 'bands', ladder: 'gold' },
    pawns: ['#DC2626', '#F59E0B', '#2563EB', '#16A34A', '#7C3AED', '#0F172A'],
    die: { face: ['#FFF7ED', '#FED7AA'], edge: '#FDBA74', border: '#C2410C', pip: 'glow', pipColor: '#EA580C' },
    chammaDeco: 'kolam',
    draw: { paper: ['#0C0A09'], ink: '#F97316', grad: ['#FDE047', '#F97316', '#DC2626'], glow: true },
    sound: 'W01-A',
    cards: { create: ['#DC2626', '#F59E0B'], join: ['#7C1D06', '#EA580C'] },
  },
  {
    id: 'neon', code: 'PK14', mot: 'bolt', dark: true,
    hero: ['#02010a', '#0b0520', '#1a0533'], acc: '#22d3ee', acc2: '#f0abfc', ink: '#e2e8f0',
    metal: ['#a5f3fc', '#22d3ee', '#0e7490', '#f0abfc', '#a21caf'], paper: ['#05030f', '#0c0822'],
    app: { primary: '#0E7490', primaryDark: '#0B0520', primaryLight: '#67E8F9', page: '#ECFEFF', pageAlt: '#CFFAFE', pageBorder: '#A5F3FC' },
    ticket: { frame: ['#22D3EE', '#A21CAF', '#05030F', '#F0ABFC'], paper: '#05030F', cell: '#0C0822', cellBorder: '#22D3EE', ink: '#A5F3FC', blankCell: '#02010A', line: '#22D3EE', mark: 'bolt', markColors: ['#22D3EE', '#F0ABFC'] },
    snakes: { tiles: ['#0B0B1A', '#16162B', '#111127', '#0C0822'], grout: '#22D3EE', numC: '#67E8F9', top: '#F0ABFC', topIcon: '⚡', icons: ['⚡', '🎮', '🕹️', '💿', '🎧', '👾', '🛸', '🎵', '🪩', '🎯', '💫', '🔮', '🌃', '🏎️'], snake: 'neon', ladder: 'white' },
    pawns: ['#22D3EE', '#F472B6', '#A3E635', '#FACC15', '#A78BFA', '#FB923C'],
    die: { face: ['#16162B', '#0B0B1A'], edge: '#05050C', border: '#22D3EE', pip: 'glow', pipColor: '#F0ABFC' },
    chammaDeco: 'dots',
    draw: { paper: ['#0B0B1A'], ink: '#22D3EE', glow: true },
    sound: 'W06-B',
    cards: { create: ['#0E7490', '#22D3EE'], join: ['#86198F', '#C026D3'] },
  },
];

/**
 * Ultra packs (owner's approved redesigns, 2026-12-20; admin / premium preview only for now).
 * Appended after the 14 packs, so they get pack slots 14–21 everywhere (boards, ring F54–F61,
 * store codes PK15–PK22); their badges are G81–G88 (G54–G80 are taken). Colours follow the approved
 * home screens; ring, card back, spy card and strike are the approved drawings (theme/ultraAssets).
 */
const byId = (id: PackId) => THEME_PACKS.find((p) => p.id === id)!;
const ULTRA_BASE: [PackId, PackId, Partial<ThemePack>][] = [
  ['hearts', 'uhearts', {
    dark: true, paper: ['#2a0812', '#3a0a1a'], metal: ['#fff7cf', '#d4a017', '#8a5a00', '#ffe27a', '#4a0a14'],
    ticket: { frame: ["#FFE27A","#D4A017","#8A5A00","#F5D06F"], paper: '#3A0818', cell: '#3A0818', cellBorder: '#3A0818', ink: '#FFE9EE', blankCell: '#3A0818', line: '#FFE9EE', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#FFF8EE'], ink: '#C2183B', glitter: '#F2C553' },
  }],
  ['kisses', 'ukisses', {
    dark: true, paper: ['#2a0a20', '#3a1030'],
    ticket: { frame: ["#FBD5C5","#E11D74","#9D174D","#F6CBB7"], paper: '#3A0F2A', cell: '#3A0F2A', cellBorder: '#3A0F2A', ink: '#FFE4F0', blankCell: '#3A0F2A', line: '#FFE4F0', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#FAD0DE', '#F8C8D8'], ink: '#9D174D', glitter: '#F6CBB7' },
  }],
  ['royal', 'uroyal', {
    paper: ['#141005', '#1d1708'],
    ticket: { frame: ["#FFE27A","#D4A017","#8A5A00","#F5D06F"], paper: '#16120A', cell: '#16120A', cellBorder: '#16120A', ink: '#F8E7B0', blankCell: '#16120A', line: '#F8E7B0', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#F3E6C8'], ink: '#5A3A06', grad: ['#FDE68A', '#B8860B', '#FDE68A'] },
    dark: true,
    app: { primary: '#B8860B', primaryDark: '#1A1205', primaryLight: '#F2CF63', page: '#FFFBEB', pageAlt: '#FDF3D4', pageBorder: '#FDE68A', dark: { bg: '#0A0702', surface: '#17110A', surfaceAlt: '#211808', border: '#4A3A12' } },
    cards: { create: ['#8A5A00', '#D4A017'], join: ['#120C03', '#5A420A'], createStops: ['#6B4A08', '#B8860B', '#F2CF63', '#C4951C', '#6B4A08'], joinStops: ['#0A0702', '#1A1205', '#3D2C06', '#1A1205', '#0A0702'], button: ['#E9C25A', '#B8860B', '#7A5400'] },
  }],
  ['ice', 'uice', {
    dark: true, hero: ['#06182e', '#0b2848', '#3e6fa8'], paper: ['#0b2848', '#123a66'],
    ticket: { frame: ["#FFFFFF","#BAE6FD","#3E6FA8","#E0F2FE"], paper: '#123A66', cell: '#123A66', cellBorder: '#123A66', ink: '#FFFFFF', blankCell: '#123A66', line: '#FFFFFF', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#EAF8FA', '#F8FCFF'], ink: '#0B2545', glitter: '#BAE6FD' },
  }],
  ['galaxy', 'ugalaxy', {
    paper: ['#140b30', '#1e1145'],
    ticket: { frame: ["#F472B6","#C026D3","#7C3AED","#F0ABFC"], paper: '#1A0A2E', cell: '#1A0A2E', cellBorder: '#1A0A2E', ink: '#FFFFFF', blankCell: '#1A0A2E', line: '#FFFFFF', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
  }],
  ['obsidian', 'udiamond', {
    // recoloured from the obsidian pack (the normal pack keeps its own colours)
    snakes: { tiles: ['#F5F3FB', '#EDEAF6', '#D8D6F0', '#EFEBF8'], grout: '#0798AB', numC: '#000929', top: '#260686', topIcon: '💎', icons: ['💎', '🔮', '🪩', '✨', '🌌', '🖤', '🦇', '🌑', '⚡', '🗝️', '🧿', '🪐', '💜', '🌀'], snake: 'neon', ladder: 'white' },
    pawns: ['#0798AB', '#260686', '#9F0C59', '#92DB1B', '#876D02', '#D66304'],
    chammaDeco: 'inlay',
    hero: ['#000000', '#0d0d10', '#2a2a30'], acc: '#E5E7EB', acc2: '#F8FAFC', ink: '#F8FAFC',
    metal: ['#ffffff', '#d1d5db', '#4b5563', '#f3f4f6', '#1f2937'], paper: ['#0a0a0c', '#141418'],
    app: { primary: '#6B7280', primaryDark: '#111111', primaryLight: '#E5E7EB', page: '#F3F4F6', pageAlt: '#E5E7EB', pageBorder: '#D1D5DB', dark: { bg: '#050506', surface: '#111114', surfaceAlt: '#1A1A1F', border: '#3A3A42' } },
    ticket: { frame: ['#000000', '#2B3037', '#C8CED6', '#0C0E11'], paper: '#FCFCFC', cell: '#FCFCFC', cellBorder: '#F3F3F3', ink: '#04070A', blankCell: '#FCFCFC', line: '#2B3037', mark: 'gem', markColors: ['#04070A', '#636363'] },
    die: { face: ['#F6F6F6', '#FDFDFD'], edge: '#FFFFFF', border: '#191C21', pip: 'diamond', pipColor: '#04070A' },
    draw: { paper: ['#F8F8F8', '#FDFDFD'], ink: '#04070A', glow: true, glitter: '#2B3037' },
    cards: { create: ['#1F2937', '#9CA3AF'], join: ['#000000', '#374151'] },
  }],
  ['steel', 'usteel', {
    // recoloured from the steel pack (the normal pack keeps its own colours)
    hero: ['#120C08', '#412515', '#8B4923'], acc: '#F59E0B', acc2: '#E7C9B8', ink: '#1C1A1F',
    metal: ['#DEDCDA', '#DC9B75', '#6A3A1E', '#E6D2C6', '#412515'], paper: ['#E2D5CE', '#E7CDBD'],
    ticket: { frame: ['#DEDCDA', '#DC9B75', '#6A3A1E'], paper: '#E2D5CE', cell: '#DEDEDE', cellBorder: '#E6C1AC', ink: '#1C1A1F', blankCell: '#E7CDBD', line: '#8B4923', mark: 'gear', markColors: ['#BE622D', '#412515'] },
    snakes: { tiles: ['#E6D2C6', '#E7C9B8', '#E0D9D5', '#E7C9B8'], grout: '#6A3A1E', numC: '#1C1A1F', top: '#F59E0B', topIcon: '⚙️', icons: ['⚙️', '🔩', '🔧', '🛠️', '⛓️', '🏭', '🚂', '🤖', '🔋', '🧲', '🏗️', '🚀', '⚒️', '🛞'], snake: 'bands', ladder: 'white' },
    pawns: ['#F59E0B', '#DC2626', '#2563EB', '#16A34A', '#7C3AED', '#0F172A'],
    die: { face: ['#DEDCDA', '#E7C9B8'], edge: '#DC9B75', border: '#6A3A1E', pip: 'dot', pipColor: '#412515', oneColor: '#F59E0B', shine: true },
    chammaDeco: 'dots',
    draw: { paper: ['#412515'], ink: '#EFF0F1', deco: 'grid', decoColor: '#8B4923' },
    cards: { create: ['#6A3A1E', '#DB9770'], join: ['#1C1A1F', '#8B4923'], createStops: ['#4B2B18', '#BE622D', '#E7C6B4', '#D06F37', '#4B2B18'], joinStops: ['#17110D', '#412515', '#8B4923', '#412515', '#17110D'], button: ['#DB9770', '#8B4923', '#412515'] },
    dark: true,
    bizOver: { tile: '#C77B4A', special: '#B8693E', ink: '#2A1208', line: '#5A2A12', centre: '#2A140A', bg: '#140A05' },
    app: { primary: '#8B4923', primaryDark: '#140D09', primaryLight: '#F59E0B', page: '#E0D9D5', pageAlt: '#E6D2C6', pageBorder: '#E7C9B8', dark: { bg: '#140D09', surface: '#291910', surfaceAlt: '#351F12', border: '#64371D' } },
  }],
  // Masquerade (gallery 18, approved 2026-12-24)
  ['galaxy', 'umasq', {
    // app colours = Burgundy Velvet (owner, 2027-01-01: the green gradient was not nice); the pictures keep their peacock green
    dark: true, hero: ["#0F0206","#5E0B26","#A3264F"], acc: '#FFC6D6', acc2: '#FFD7E2', ink: '#FFF5F8',
    metal: ['#FFF1A8', '#D4A017', '#7A5200', '#FFF1A8', '#432D00'], paper: ['#03100B', '#052117'],
    app: { primary: '#C2456E', primaryDark: '#5E0B26', primaryLight: '#FFC6D6', page: '#FFF7FA', pageAlt: '#FCEEF3', pageBorder: '#F7DCE5', dark: { bg: '#0F0206', surface: '#2A0712', surfaceAlt: '#3A0F1E', border: '#7A5200' } },
    ticket: { frame: ['#FFF1A8', '#D4A017', '#7A5200', '#FFF1A8'], paper: '#0A2B1F', cell: '#0A2B1F', cellBorder: '#0A2B1F', ink: '#F5FCFF', blankCell: '#0A2B1F', line: '#F5FCFF', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#EEFAFF'], ink: '#056642' },
    cards: { create: ['#8A1438', '#C2456E'], join: ['#22040F', '#5E0B26'] },
  }],
  // Sakura Night (gallery 14, approved 2026-12-24)
  ['butterfly', 'usakura', {
    dark: true, hero: ["#0F172A","#1E1B4B","#3B0764"], acc: '#F9A8D4', acc2: '#FFF1F2', ink: '#FFF1F2',
    metal: ['#FFE4E6', '#F9A8D4', '#9D174D', '#FFE4E6', '#560D2A'], paper: ['#070B18', '#0D1024'],
    app: { primary: '#EC4899', primaryDark: '#1E1B4B', primaryLight: '#F9A8D4', page: '#FEF2F9', pageAlt: '#FDE5F2', pageBorder: '#FCD4EA', dark: { bg: '#070B18', surface: '#141530', surfaceAlt: '#22233C', border: '#6D1643' } },
    ticket: { frame: ['#FFE4E6', '#F9A8D4', '#9D174D', '#FFE4E6'], paper: '#141530', cell: '#141530', cellBorder: '#141530', ink: '#FFF1F2', blankCell: '#141530', line: '#FFF1F2', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#FFF5F8'], ink: '#831843' },
    cards: { create: ['#9D174D', '#EC4899'], join: ['#1E1B4B', '#3B0764'] },
  }],
  // Rose Gold Luxe (gallery 15, approved 2026-12-24)
  ['kisses', 'urosegold', {
    dark: true, hero: ["#1E0A16","#4A1832","#9C4A5E"], acc: '#FFD7C2', acc2: '#FFF6EE', ink: '#FFF6F0',
    metal: ['#FFF8F0', '#F3C29E', '#B06A4E', '#FFF8F0', '#613A2B'], paper: ['#12060E', '#24101C'],
    app: { primary: '#F7C9A8', primaryDark: '#4A1832', primaryLight: '#FFD7C2', page: '#FFF9F6', pageAlt: '#FFF3ED', pageBorder: '#FFEBE1', dark: { bg: '#12060E', surface: '#2A1222', surfaceAlt: '#37202F', border: '#814B3F' } },
    ticket: { frame: ['#FFF8F0', '#F3C29E', '#B06A4E', '#FFF8F0'], paper: '#2A1222', cell: '#2A1222', cellBorder: '#2A1222', ink: '#FFF6F0', blankCell: '#2A1222', line: '#FFF6F0', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#FFF4EF'], ink: '#5A3029' },
    cards: { create: ['#C2607A', '#F7C9A8'], join: ['#4A1832', '#9C4A5E'] },
  }],
  // Pure Black (gallery 21a, approved 2026-12-24)
  ['obsidian', 'unoir', {
    dark: true, hero: ["#000000","#050505","#121212"], acc: '#F1F5F9', acc2: '#FFFFFF', ink: '#F5F5F5',
    metal: ['#FFFFFF', '#B8BEC6', '#34383E', '#FFFFFF', '#1D1F22'], paper: ['#000000', '#040404'],
    app: { primary: '#3A3A3A', primaryDark: '#050505', primaryLight: '#F1F5F9', page: '#FDFEFE', pageAlt: '#FBFCFD', pageBorder: '#F8FAFC', dark: { bg: '#000000', surface: '#080808', surfaceAlt: '#171717', border: '#4A4E55' } },
    ticket: { frame: ['#FFFFFF', '#B8BEC6', '#34383E', '#FFFFFF'], paper: '#080808', cell: '#080808', cellBorder: '#080808', ink: '#F5F5F5', blankCell: '#080808', line: '#F5F5F5', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#0A0A0A'], ink: '#E5E7EB' },
    cards: { create: ['#141414', '#3A3A3A'], join: ['#050505', '#121212'] },
  }],
  // Molten Lava (gallery 8, approved 2026-12-24)
  ['phoenix', 'ulava', {
    dark: true, hero: ["#0A0203","#1C0406","#3A0608"], acc: '#FF5A3A', acc2: '#FF8A3A', ink: '#FFF1F0',
    metal: ['#FFE0B0', '#E0502A', '#6A0A0A', '#FFE0B0', '#3A0606'], paper: ['#0A0102', '#1C0406'],
    app: { primary: '#E0303A', primaryDark: '#1C0406', primaryLight: '#FF5A3A', page: '#FFE6E1', pageAlt: '#FFCEC4', pageBorder: '#FFAD9D', dark: { bg: '#0A0102', surface: '#1A0608', surfaceAlt: '#281517', border: '#4E0909' } },
    ticket: { frame: ['#FFE0B0', '#E0502A', '#6A0A0A', '#FFE0B0'], paper: '#1A0608', cell: '#1A0608', cellBorder: '#1A0608', ink: '#FFF1F0', blankCell: '#1A0608', line: '#FFF1F0', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#240A0C'], ink: '#FCA5A5' },
    cards: { create: ['#8A0A14', '#E0303A'], join: ['#1C0406', '#3A0608'] },
  }],
  // Deep Glow (gallery 9, approved 2026-12-24)
  ['ice', 'udeep', {
    // recoloured from the ice pack (the normal pack keeps its own colours)
    snakes: { tiles: ['#9DB4FF', '#89A5FF', '#85A1FF', '#94ADFF', '#8DA7FC'], grout: '#3665FF', numC: '#011B72', top: '#698CFF', topIcon: '❄️', icons: ['❄️', '⛄', '🐧', '🐻‍❄️', '🏔️', '🧊', '☃️', '🌨️', '🦌', '⛸️', '🦊', '🎿', '🌟', '🦭'], snake: 'bands', ladder: 'white' },
    pawns: ['#1037B9', '#7C3AED', '#DB2777', '#081E65', '#EA580C', '#0B1124'],
    die: { face: ['#FFFFFF', '#89A5FF'], edge: '#698CFF', border: '#003AF9', pip: 'diamond', pipColor: '#0026A5' },
    chammaDeco: 'dots',
    dark: true, hero: ["#010514","#04123F","#142B76"], acc: '#3967FF', acc2: '#89A5FF', ink: '#97AFFF',
    metal: ['#89A5FF', '#003AF9', '#133195', '#89A5FF', '#0B1B52'], paper: ['#00030D', '#010924'],
    app: { primary: '#002AB3', primaryDark: '#04123F', primaryLight: '#3967FF', page: '#94ADFF', pageAlt: '#83A0FF', pageBorder: '#6E90FF', dark: { bg: '#00030D', surface: '#040D29', surfaceAlt: '#101833', border: '#0E2570' } },
    ticket: { frame: ['#89A5FF', '#003AF9', '#133195', '#89A5FF'], paper: '#040D29', cell: '#040D29', cellBorder: '#040D29', ink: '#97AFFF', blankCell: '#040D29', line: '#97AFFF', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#071131'], ink: '#3967FF' },
    cards: { create: ['#1037B9', '#002AB3'], join: ['#04123F', '#142B76'] },
  }],
  // Neon Cyber (gallery 6, approved 2026-12-24)
  ['neon', 'uneon', {
    dark: true, hero: ["#030712","#0B1120","#1E1B4B"], acc: '#E879F9', acc2: '#67E8F9', ink: '#ECFEFF',
    metal: ['#A5F3FC', '#22D3EE', '#C026D3', '#A5F3FC', '#6A1574'], paper: ['#02040A', '#060B18'],
    app: { primary: '#C026D3', primaryDark: '#0B1120', primaryLight: '#E879F9', page: '#FCEBFE', pageAlt: '#F8D7FD', pageBorder: '#F4BCFC', dark: { bg: '#02040A', surface: '#0A1020', surfaceAlt: '#191E2D', border: '#801E94' } },
    ticket: { frame: ['#A5F3FC', '#22D3EE', '#C026D3', '#A5F3FC'], paper: '#0A1020', cell: '#0A1020', cellBorder: '#0A1020', ink: '#ECFEFF', blankCell: '#0A1020', line: '#ECFEFF', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#0A1020'], ink: '#67E8F9' },
    cards: { create: ['#0891B2', '#C026D3'], join: ['#0B1120', '#1E1B4B'] },
  }],
  // Thunder Storm (gallery 16, approved 2026-12-24)
  ['neon', 'ustorm', {
    // recoloured from the neon pack (the normal pack keeps its own colours)
    snakes: { tiles: ['#1E1B0A', '#302D15', '#2C280F', '#272305'], grout: '#FFE121', numC: '#FFED76', top: '#FFF7C1', topIcon: '⚡', icons: ['⚡', '🎮', '🕹️', '💿', '🎧', '👾', '🛸', '🎵', '🪩', '🎯', '💫', '🔮', '🌃', '🏎️'], snake: 'neon', ladder: 'white' },
    pawns: ['#FFE121', '#FFEE7C', '#A3E635', '#FACC15', '#FFF29D', '#FB923C'],
    die: { face: ['#302D15', '#1E1B0A'], edge: '#0E0C04', border: '#FFE121', pip: 'glow', pipColor: '#FFF7C1' },
    chammaDeco: 'dots',
    dark: true, hero: ["#252109","#2C280F","#423D1C"], acc: '#FFF091', acc2: '#FFFFFF', ink: '#FFFFFF',
    metal: ['#FFFFFC', '#FFEC70', '#A18E11', '#FFFFFC', '#584E0A'], paper: ['#151305', '#252109'],
    app: { primary: '#FFE643', primaryDark: '#2C280F', primaryLight: '#FFF091', page: '#FFFFFF', pageAlt: '#FFFDF3', pageBorder: '#FFFAD8', dark: { bg: '#151305', surface: '#302B0C', surfaceAlt: '#3E391B', border: '#796B10' } },
    ticket: { frame: ['#FFFFFC', '#FFEC70', '#A18E11', '#FFFFFC'], paper: '#302B0C', cell: '#302B0C', cellBorder: '#302B0C', ink: '#FFFFFF', blankCell: '#302B0C', line: '#FFFFFF', mark: 'heart', markColors: ['#FFFFFF', '#000000'] },
    draw: { paper: ['#2C280F'], ink: '#FFF091' },
    cards: { create: ['#F9D90A', '#FFE643'], join: ['#2C280F', '#423D1C'] },
  }],
];
/** Premium finish per premium pack (owner, 2026-12-31): its own metal buttons, card edge and glow —
 *  Pure Black pure black with platinum, Frozen Ice icy, and so on. */
type Finish = Partial<ThemePack['cards']> & { primary?: string; primaryLight?: string; primaryDark?: string };
const FINISH: Partial<Record<string, Finish>> = {
  uhearts: { button: ['#FFD1DC', '#F43F6E', '#B0123F', '#FF7A99', '#7A0A2A'], edge: ['#FFE4E6', '#E11D48', '#FFC2CF', '#9F1239'], glow: '#FDA4AF',
    createStops: ['#5A0A1F', '#B0123F', '#FF7A99', '#C21A4A', '#5A0A1F'], joinStops: ['#1F0008', '#4A0617', '#8A0D2E', '#4A0617', '#1F0008'] },
  ukisses: { button: ['#FFE0EC', '#FF4F9A', '#C2185B', '#FF8CBF', '#880E4F'], edge: ['#FFE4F0', '#EC4899', '#FFD1E6', '#9D174D'], glow: '#F9A8D4',
    createStops: ['#6B0A3A', '#C2185B', '#FF8CBF', '#D81B70', '#6B0A3A'], joinStops: ['#240012', '#4E0A2C', '#8A1450', '#4E0A2C', '#240012'] },
  uroyal: { button: ['#FFF1B8', '#E9B637', '#B7801A', '#E8C25A', '#9A6408'], buttonInk: '#2A1600' },
  uice: { button: ['#FFFFFF', '#DDF4FF', '#9AD8F5', '#E8F8FF', '#5FB3DB'], buttonInk: '#0B3A5A', edge: ['#FFFFFF', '#7DD3FC', '#E0F7FF', '#38BDF8'], glow: '#BAE6FD',
    createStops: ['#0B4F7A', '#2B8CC4', '#9EDCF7', '#3B9AD0', '#0B4F7A'], joinStops: ['#06223F', '#0E3E66', '#2B6A99', '#0E3E66', '#06223F'] },
  ugalaxy: { button: ['#E9D5FF', '#8B5CF6', '#4C1D95', '#C084FC', '#2E1065'], edge: ['#F5F3FF', '#A78BFA', '#FFFFFF', '#6D28D9'], glow: '#C4B5FD',
    createStops: ['#1E0B4A', '#5B21B6', '#A78BFA', '#6D28D9', '#1E0B4A'], joinStops: ['#05021A', '#140A3A', '#2E1065', '#140A3A', '#05021A'] },
  umasq: { button: ['#FFC2D4', '#C2456E', '#8A0F3A', '#E0507E', '#4A0618'], edge: ['#FFF1A8', '#D4A017', '#FFE27A', '#7A5200'], glow: '#FFC6D6',
    createStops: ['#4A0618', '#8A0F3A', '#E0507E', '#A3264F', '#4A0618'], joinStops: ['#0F0206', '#22040F', '#5E0B26', '#22040F', '#0F0206'] },
  usakura: { button: ['#FFE4F1', '#F472B6', '#BE185D', '#F9A8D4', '#831843'], edge: ['#FFF0F7', '#F472B6', '#FFFFFF', '#BE185D'], glow: '#FBCFE8',
    createStops: ['#5A0F35', '#BE185D', '#F9A8D4', '#DB2777', '#5A0F35'], joinStops: ['#0A0B24', '#1E1B4B', '#3B0764', '#1E1B4B', '#0A0B24'] },
  urosegold: { button: ['#FFF1E8', '#F2B8A0', '#C27C6A', '#F7D3C2', '#8C4A3C'], buttonInk: '#3A1510', edge: ['#FFE9DF', '#C27C6A', '#FFD7C2', '#8C4A3C'], glow: '#F7C9A8',
    // Create = the theme's plum → rose with a rose-gold sweep (owner, 2026-12-31: the copper did not match)
    createStops: ['#3A1228', '#8E3E58', '#F2B8A8', '#B85A70', '#3A1228'], joinStops: ['#14060E', '#2E0F20', '#5A2240', '#2E0F20', '#14060E'] },
  // pure black: no grey anywhere, platinum buttons and edges
  unoir: { primary: '#141416', button: ['#FFFFFF', '#E3E7EC', '#9AA1AB', '#F1F3F6', '#6B7280'], buttonInk: '#0A0A0A', edge: ['#FFFFFF', '#8E959E', '#F1F5F9', '#4B5058'], glow: '#FFFFFF',
    cardStops: ['#000000', '#050506', '#101012'], create: ['#000000', '#16171A'], join: ['#000000', '#0A0A0B'],
    createStops: ['#7C838E', '#E3E7EC', '#FFFFFF', '#BFC5CD', '#6B7280'], createInk: '#0A0A0A', joinStops: ['#000000', '#040404', '#17181B', '#040404', '#000000'], accent: ['#1A1B1E', '#3A3D43'] },
  ulava: { button: ['#FFE0A3', '#FF7A2E', '#D9261C', '#FFB066', '#7A0A0A'], edge: ['#FFE0A3', '#E0502A', '#FFB066', '#6A0A0A'], glow: '#FF8A3A',
    createStops: ['#4A0406', '#B0141C', '#FF7A2E', '#C81E1E', '#4A0406'], joinStops: ['#0A0102', '#1C0406', '#3A0608', '#1C0406', '#0A0102'] },
  udeep: { button: ['#E6EEFF', '#4C7BFF', '#0A2FA8', '#8FB0FF', '#04123F'], edge: ['#FFFFFF', '#9CA3AF', '#E5E7EB', '#4B5563'], glow: '#93C5FD',
    createStops: ['#04123F', '#0A2FA8', '#6E95FF', '#1037B9', '#04123F'], joinStops: ['#00030D', '#04123F', '#142B76', '#04123F', '#00030D'] },
  uneon: { button: ['#67E8F9', '#22D3EE', '#C026D3', '#E879F9', '#7E22CE'], edge: ['#22D3EE', '#E879F9', '#67E8F9', '#C026D3'], glow: '#E879F9',
    createStops: ['#14002A', '#5B0A8A', '#E040FB', '#7B1FA2', '#14002A'], joinStops: ['#00121C', '#004A63', '#22D3EE', '#00607F', '#00121C'], accent: ['#5B0A8A', '#C026D3'] },
  ustorm: { primary: '#6E520A', primaryDark: '#1A1405', primaryLight: '#FFE27A', button: ['#FFF1B8', '#E9B637', '#B7801A', '#E8C25A', '#9A6408'], buttonInk: '#2A1600', glow: '#FFE27A',
    edge: ['#FFF1B8', '#B7801A', '#FFE27A', '#6E4A06'], accent: ['#3A2C06', '#8A6A12'], tint: ['#6E520A', '#C9A227'], join: ['#0B0904', '#3A2E0A'],
    joinStops: ['#050402', '#1A1405', '#4A3A0C', '#1A1405', '#050402'] },
};
ULTRA_BASE.forEach(([base, id, over], u) => {
  const b = byId(base);
  // the strike is a picture; keep the base strike colours for hints / line ticks
  const ticket = over.ticket ? { ...over.ticket, mark: b.ticket.mark, markColors: b.ticket.markColors } : b.ticket;
  const { primary, primaryLight, primaryDark, ...fin } = FINISH[id] ?? {};
  const pack = { ...b, ...over, ticket, id, code: `PK${15 + u}`, ultra: u } as ThemePack;
  pack.cards = { ...pack.cards, ...fin };
  if (pack.app) pack.app = { ...pack.app, ...(primary ? { primary } : {}), ...(primaryLight ? { primaryLight } : {}), ...(primaryDark ? { primaryDark } : {}) };
  THEME_PACKS.push(pack);
});
/** The 14 theme packs sold in the Store (the ultra packs follow them). */
export const ULTRA_FROM = 14;
export const isUltraPack = (p: ThemePack) => p.ultra != null;

/** First index of the pack boards in each board list (after the earlier premium looks). */
/** Colour Rush card deck of pack i (the pack's old Snakes design slot). */
export const PACK_RUSH_FROM = 20;
/** Royal Pachisi board of pack i (the pack's old Ashta Chamma look slot). */
export const PACK_LUDO_FROM = 11;
export const PACK_BIZ_FROM = 17;
export const PACK_DRAW_FROM = 11;
export const packFrameCode = (i: number) => `F${40 + i}`;
export const packKey = (p: ThemePack) => `pk_${p.id}`;
export const packCelebration = (p: ThemePack) => `PK-${p.id}`;
export const packByCode = (code: string) => THEME_PACKS.find((p) => p.code === code) ?? null;

/** "#rrggbb" + alpha → rgba(). */
export function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
