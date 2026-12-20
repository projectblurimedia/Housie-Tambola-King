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
  /** web preview pictures: https://…/ultra/u{i}_p01…p11.jpg */
  folder: string;
}

const PREVIEW_BASE = 'https://housie-tambola-king-admin.vercel.app/ultra/';

/* eslint-disable @typescript-eslint/no-require-imports */
export const ULTRA_ART: UltraArt[] = [
  { ring: require('../../assets/ultra/u0_ring.png'), back: require('../../assets/ultra/u0_back.png'), spy: require('../../assets/ultra/u0_spy.png'), strike: require('../../assets/ultra/u0_strike.png'), bizc: require('../../assets/ultra/u0_bizc.jpg'), win: null, num: '#FFFFFF', numStroke: '#6D0019', spyInk: '#F2C553', folder: 'u0' },
  { ring: require('../../assets/ultra/u1_ring.png'), back: require('../../assets/ultra/u1_back.png'), spy: require('../../assets/ultra/u1_spy.png'), strike: require('../../assets/ultra/u1_strike.png'), bizc: require('../../assets/ultra/u1_bizc.jpg'), win: require('../../assets/ultra/u1_win.wav'), num: '#FFFFFF', numStroke: '#7A0026', spyInk: '#F6CBB7', folder: 'u1' },
  { ring: require('../../assets/ultra/u2_ring.png'), back: require('../../assets/ultra/u2_back.png'), spy: require('../../assets/ultra/u2_spy.png'), strike: require('../../assets/ultra/u2_strike.png'), bizc: require('../../assets/ultra/u2_bizc.jpg'), win: require('../../assets/ultra/u2_win.wav'), num: '#3A2304', spyInk: '#F2CF63', folder: 'u2' },
  { ring: require('../../assets/ultra/u3_ring.png'), back: require('../../assets/ultra/u3_back.png'), spy: require('../../assets/ultra/u3_spy.png'), strike: require('../../assets/ultra/u3_strike.png'), bizc: require('../../assets/ultra/u3_bizc.jpg'), win: require('../../assets/ultra/u3_win.wav'), num: '#0B2545', numDy: 0.17, spyInk: '#DCEBFA', folder: 'u3' },
  { ring: require('../../assets/ultra/u4_ring.png'), back: require('../../assets/ultra/u4_back.png'), spy: require('../../assets/ultra/u4_spy.png'), strike: require('../../assets/ultra/u4_strike.png'), bizc: require('../../assets/ultra/u4_bizc.jpg'), win: require('../../assets/ultra/u4_win.wav'), num: '#FFFFFF', numStroke: '#1E0B3A', spyInk: '#F0ABFC', folder: 'u4' },
  { ring: require('../../assets/ultra/u5_ring.png'), back: require('../../assets/ultra/u5_back.png'), spy: require('../../assets/ultra/u5_spy.png'), strike: require('../../assets/ultra/u5_strike.png'), bizc: require('../../assets/ultra/u5_bizc.jpg'), win: require('../../assets/ultra/u5_win.wav'), num: '#111827', spyInk: '#F8FAFC', folder: 'u5' },
  { ring: require('../../assets/ultra/u6_ring.png'), back: require('../../assets/ultra/u6_back.png'), spy: require('../../assets/ultra/u6_spy.png'), strike: require('../../assets/ultra/u6_strike.png'), bizc: require('../../assets/ultra/u6_bizc.jpg'), win: require('../../assets/ultra/u6_win.wav'), num: '#F59E0B', numStroke: '#111827', spyInk: '#F59E0B', folder: 'u6' },
  { ring: require('../../assets/ultra/u7_ring.png'), back: require('../../assets/ultra/u7_back.png'), spy: require('../../assets/ultra/u7_spy.png'), strike: require('../../assets/ultra/u7_strike.png'), bizc: require('../../assets/ultra/u7_bizc.jpg'), win: require('../../assets/ultra/u7_win.wav'), num: '#FFF3C4', numStroke: '#3A0010', spyInk: '#F2C553', folder: 'u7' },
];
/* eslint-enable @typescript-eslint/no-require-imports */

/** The 11 approved preview pictures of an ultra pack (app theme, ring, badge, winner, ticket, Home Run, Colour Rush, Business, Draw & Guess, Show back, Spy card). */
export const ultraPreviews = (u: number): string[] =>
  Array.from({ length: 11 }, (_, k) => `${PREVIEW_BASE}${ULTRA_ART[u].folder}_p${String(k + 1).padStart(2, '0')}.jpg`);
