/**
 * Ultra packs (2026-12-20): the owner's approved redesigned packs. Their ring, Show back, Spy card and
 * ticket strike are the approved drawings saved as pictures (assets/ultra, made from the design
 * scripts in docs/premium/packs/scripts). Index u = 0…7 = PK01 Hearts, PK02 Kisses, PK03 Royal Gold,
 * PK04 Frozen Ice, PK05 Galaxy, PK07 Black Diamond, PK08 Brushed Steel, PK09 Black Rose.
 *
 * Ring picture: 180-unit box, photo hole centred at (90, 98) with radius 35 units.
 * Spy picture 112 : 140 with a plate for the word at 0.795 of the height.
 */
export interface UltraArt {
  ring: number;
  back: number;
  spy: number;
  strike: number;
  /** Business board middle: the approved board's centre emblem */
  bizc: number;
  /** winner sound (pack 0 uses the existing Ruby heartbeat sound) */
  win: number | null;
  /** number colour on top of the strike symbol, with an optional outline */
  num: string;
  numStroke?: string;
  /** move the number down inside the symbol (part of the cell) */
  numDy?: number;
  /** spy word colour */
  spyInk: string;
  /** approved ticket: frame + paper picture (numbers removed) and its 3 × 9 grid in picture units */
  ticket: number;
  grid: { W: number; H: number; x0: number; y0: number; d: number; fs: number };
  /** number colour on the plain ticket */
  ink: string;
  /** Home Run: the approved board without pieces (grid + the app's 2.5 % margin) and its four side colours */
  ludo: number;
  ludoPawns: [string, string, string, string];
  /** Colour Rush: the approved table (no cards), card back picture, card colours (red, yellow, green, blue) and card rim */
  rushFelt: number;
  rushBack: number;
  rushSuits: [string, string, string, string];
  rushRim: string;
  /** Draw & Guess: the approved paper without the sample doodle, and its main colour (eraser) */
  paper: number;
  paperColor: string;
  /** Draw & Guess: the approved paper frame (paper + 16 units round it, 2 px a unit) and its size in units */
  dframe: number;
  dframeSize: [number, number];
  /** web preview pictures: https://…/ultra/u{i}_p01…p11.jpg */
  folder: string;
}

const PREVIEW_BASE = 'https://housie-tambola-king-admin.vercel.app/ultra/';

/* eslint-disable @typescript-eslint/no-require-imports */
export const ULTRA_ART: UltraArt[] = [
  { ring: require('../../assets/ultra/u0_ring.png'), back: require('../../assets/ultra/u0_back.png'), spy: require('../../assets/ultra/u0_spy.png'), strike: require('../../assets/ultra/u0_strike.png'), ludo: require('../../assets/ultra/u0_ludo.jpg'), rushFelt: require('../../assets/ultra/u0_rushfelt.jpg'), rushBack: require('../../assets/ultra/u0_rushback.png'), paper: require('../../assets/ultra/u0_paper.jpg'), dframe: require('../../assets/ultra/u0_dframe.jpg'), dframeSize: [552, 352], paperColor: '#F8EFE4', rushSuits: ['#E0143E', '#F2B32A', '#13A866', '#2D6FE0'], rushRim: '#E2B65A', ludoPawns: ['#B5122C', '#0E7A5A', '#6E2A8C', '#D6336C'], bizc: require('../../assets/ultra/u0_bizc.jpg'), win: null, num: '#FFFFFF', numStroke: '#6D0019', spyInk: '#F2C553', folder: 'u0', ticket: require('../../assets/ultra/u0_ticket.jpg'), grid: { W: 568, H: 232, x0: 60, y0: 60, d: 56, fs: 25 }, ink: '#F2C553' },
  { ring: require('../../assets/ultra/u1_ring.png'), back: require('../../assets/ultra/u1_back.png'), spy: require('../../assets/ultra/u1_spy.png'), strike: require('../../assets/ultra/u1_strike.png'), ludo: require('../../assets/ultra/u1_ludo.jpg'), rushFelt: require('../../assets/ultra/u1_rushfelt.jpg'), rushBack: require('../../assets/ultra/u1_rushback.png'), paper: require('../../assets/ultra/u1_paper.jpg'), dframe: require('../../assets/ultra/u1_dframe.jpg'), dframeSize: [564, 322], paperColor: '#FDDDE7', rushSuits: ['#E5214A', '#E3A010', '#0BA36C', '#2563EB'], rushRim: '#F3C1C9', ludoPawns: ['#CA1734', '#16A092', '#8128CF', '#F9771C'], bizc: require('../../assets/ultra/u1_bizc.jpg'), win: require('../../assets/ultra/u1_win.wav'), num: '#FFFFFF', numStroke: '#7A0026', spyInk: '#F6CBB7', folder: 'u1', ticket: require('../../assets/ultra/u1_ticket.jpg'), grid: { W: 562, H: 224, x0: 57, y0: 59, d: 56, fs: 25 }, ink: '#FFD6E3' },
  { ring: require('../../assets/ultra/u2_ring.png'), back: require('../../assets/ultra/u2_back.png'), spy: require('../../assets/ultra/u2_spy.png'), strike: require('../../assets/ultra/u2_strike.png'), ludo: require('../../assets/ultra/u2_ludo.jpg'), rushFelt: require('../../assets/ultra/u2_rushfelt.jpg'), rushBack: require('../../assets/ultra/u2_rushback.png'), paper: require('../../assets/ultra/u2_paper.jpg'), dframe: require('../../assets/ultra/u2_dframe.jpg'), dframeSize: [512, 432], paperColor: '#F1E5CA', rushSuits: ['#C81E2A', '#D9A52A', '#14855A', '#2D55C8'], rushRim: '#E2B65A', ludoPawns: ['#A61926', '#244597', '#166F4C', '#602886'], bizc: require('../../assets/ultra/u2_bizc.jpg'), win: require('../../assets/ultra/u2_win.wav'), num: '#3A2304', spyInk: '#F2CF63', folder: 'u2', ticket: require('../../assets/ultra/u2_ticket.jpg'), grid: { W: 571, H: 239, x0: 61, y0: 70, d: 56, fs: 25 }, ink: '#F2CF63' },
  { ring: require('../../assets/ultra/u3_ring.png'), back: require('../../assets/ultra/u3_back.png'), spy: require('../../assets/ultra/u3_spy.png'), strike: require('../../assets/ultra/u3_strike.png'), ludo: require('../../assets/ultra/u3_ludo.jpg'), rushFelt: require('../../assets/ultra/u3_rushfelt.jpg'), rushBack: require('../../assets/ultra/u3_rushback.png'), paper: require('../../assets/ultra/u3_paper.jpg'), dframe: require('../../assets/ultra/u3_dframe.jpg'), dframeSize: [512, 424], paperColor: '#F0F9FE', rushSuits: ['#E11D48', '#F59E0B', '#10B981', '#2563EB'], rushRim: '#DCEBFA', ludoPawns: ['#2A67EB', '#16BB84', '#E2224C', '#F5A010'], bizc: require('../../assets/ultra/u3_bizc.jpg'), win: require('../../assets/ultra/u3_win.wav'), num: '#0B2545', numStroke: '#FFFFFF', numDy: 0.13, spyInk: '#DCEBFA', folder: 'u3', ticket: require('../../assets/ultra/u3_ticket.jpg'), grid: { W: 571, H: 241, x0: 61, y0: 74, d: 56, fs: 25 }, ink: '#E6EEF8' },
  { ring: require('../../assets/ultra/u4_ring.png'), back: require('../../assets/ultra/u4_back.png'), spy: require('../../assets/ultra/u4_spy.png'), strike: require('../../assets/ultra/u4_strike.png'), ludo: require('../../assets/ultra/u4_ludo.jpg'), rushFelt: require('../../assets/ultra/u4_rushfelt.jpg'), rushBack: require('../../assets/ultra/u4_rushback.png'), paper: require('../../assets/ultra/u4_paper.jpg'), dframe: require('../../assets/ultra/u4_dframe.jpg'), dframeSize: [512, 436], paperColor: '#180B39', rushSuits: ['#EC4899', '#F59E0B', '#10B981', '#3B82F6'], rushRim: '#E879F9', ludoPawns: ['#EC4C9B', '#4085F6', '#15BA84', '#F5A010'], bizc: require('../../assets/ultra/u4_bizc.jpg'), win: require('../../assets/ultra/u4_win.wav'), num: '#FFFFFF', numStroke: '#1E0B3A', spyInk: '#F0ABFC', folder: 'u4', ticket: require('../../assets/ultra/u4_ticket.jpg'), grid: { W: 571, H: 239, x0: 61, y0: 70, d: 56, fs: 25 }, ink: '#F5D0FE' },
  { ring: require('../../assets/ultra/u5_ring.png'), back: require('../../assets/ultra/u5_back.png'), spy: require('../../assets/ultra/u5_spy.png'), strike: require('../../assets/ultra/u5_strike.png'), ludo: require('../../assets/ultra/u5_ludo.jpg'), rushFelt: require('../../assets/ultra/u5_rushfelt.jpg'), rushBack: require('../../assets/ultra/u5_rushback.png'), paper: require('../../assets/ultra/u5_paper.jpg'), dframe: require('../../assets/ultra/u5_dframe.jpg'), dframeSize: [514, 446], paperColor: '#14121F', rushSuits: ['#C8102E', '#F59E0B', '#0E9F6E', '#1D4ED8'], rushRim: '#E5E7EB', ludoPawns: ['#B61731', '#20A478', '#3E67DB', '#BF7E12'], bizc: require('../../assets/ultra/u5_bizc.jpg'), win: require('../../assets/ultra/u5_win.wav'), num: '#111827', spyInk: '#F8FAFC', folder: 'u5', ticket: require('../../assets/ultra/u5_ticket.jpg'), grid: { W: 571, H: 239, x0: 61, y0: 79, d: 56, fs: 28 }, ink: '#E8C27A' },
  { ring: require('../../assets/ultra/u6_ring.png'), back: require('../../assets/ultra/u6_back.png'), spy: require('../../assets/ultra/u6_spy.png'), strike: require('../../assets/ultra/u6_strike.png'), ludo: require('../../assets/ultra/u6_ludo.jpg'), rushFelt: require('../../assets/ultra/u6_rushfelt.jpg'), rushBack: require('../../assets/ultra/u6_rushback.png'), paper: require('../../assets/ultra/u6_paper.jpg'), dframe: require('../../assets/ultra/u6_dframe.jpg'), dframeSize: [512, 428], paperColor: '#2B2F37', rushSuits: ['#E5383B', '#F59E0B', '#10B981', '#3B82F6'], rushRim: '#CBD5E1', ludoPawns: ['#F5A112', '#DC2727', '#346EED', '#25A955'], bizc: require('../../assets/ultra/u6_bizc.jpg'), win: require('../../assets/ultra/u6_win.wav'), num: '#F59E0B', numStroke: '#111827', spyInk: '#F59E0B', folder: 'u6', ticket: require('../../assets/ultra/u6_ticket.jpg'), grid: { W: 579, H: 243, x0: 65, y0: 72, d: 56, fs: 26 }, ink: '#23272D' },
  { ring: require('../../assets/ultra/u7_ring.png'), back: require('../../assets/ultra/u7_back.png'), spy: require('../../assets/ultra/u7_spy.png'), strike: require('../../assets/ultra/u7_strike.png'), ludo: require('../../assets/ultra/u7_ludo.jpg'), rushFelt: require('../../assets/ultra/u7_rushfelt.jpg'), rushBack: require('../../assets/ultra/u7_rushback.png'), paper: require('../../assets/ultra/u7_paper.jpg'), dframe: require('../../assets/ultra/u7_dframe.jpg'), dframeSize: [512, 428], paperColor: '#FBF5EA', rushSuits: ['#BE123C', '#D4A23A', '#047857', '#1D4ED8'], rushRim: '#E2B65A', ludoPawns: ['#9F1239', '#D5A43E', '#DB2777', '#7C3AED'], bizc: require('../../assets/ultra/u7_bizc.jpg'), win: require('../../assets/ultra/u7_win.wav'), num: '#FFF3C4', numStroke: '#3A0010', spyInk: '#F2C553', folder: 'u7', ticket: require('../../assets/ultra/u7_ticket.jpg'), grid: { W: 579, H: 243, x0: 65, y0: 72, d: 56, fs: 26 }, ink: '#F2C553' },
];
/* eslint-enable @typescript-eslint/no-require-imports */

/** The 11 approved preview pictures of an ultra pack (app theme, ring, badge, winner, ticket, Home Run, Colour Rush, Business, Draw & Guess, Show back, Spy card). */
export const ultraPreviews = (u: number): string[] =>
  Array.from({ length: 11 }, (_, k) => `${PREVIEW_BASE}${ULTRA_ART[u].folder}_p${String(k + 1).padStart(2, '0')}.jpg`);
