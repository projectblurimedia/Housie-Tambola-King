/**
 * Each party game's illustration as SVG (drawn with SvgXml), 160 × 120. Kept as plain strings
 * so they can also be rendered off-device for previews.
 */
import type { PartyKind } from '@/services/partyService';

const spy = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<defs>
  <radialGradient id="spGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FDE68A" stop-opacity="0.5"/><stop offset="1" stop-color="#FDE68A" stop-opacity="0"/></radialGradient>
  <linearGradient id="spCard" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF5"/><stop offset="1" stop-color="#E7E1CF"/></linearGradient>
  <linearGradient id="spHat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset="1" stop-color="#0F172A"/></linearGradient>
  <linearGradient id="spCoat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B45309"/><stop offset="1" stop-color="#78350F"/></linearGradient>
  <linearGradient id="spGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1A8"/><stop offset="0.5" stop-color="#F5B700"/><stop offset="1" stop-color="#9A6200"/></linearGradient>
</defs>
<circle cx="80" cy="60" r="56" fill="url(#spGlow)"/>
<g transform="translate(30 70) rotate(-14)">
  <rect x="-16" y="-24" width="32" height="46" rx="6" fill="#000" opacity="0.25" transform="translate(2 3)"/>
  <rect x="-16" y="-24" width="32" height="46" rx="6" fill="url(#spCard)" stroke="#D4A017" stroke-width="1.6"/>
  <rect x="-10" y="-6" width="20" height="4" rx="2" fill="#9F1239"/><rect x="-7" y="2" width="14" height="3" rx="1.5" fill="#FB7185"/>
</g>
<g transform="translate(130 70) rotate(14)">
  <rect x="-16" y="-24" width="32" height="46" rx="6" fill="#000" opacity="0.25" transform="translate(2 3)"/>
  <rect x="-16" y="-24" width="32" height="46" rx="6" fill="url(#spCard)" stroke="#D4A017" stroke-width="1.6"/>
  <rect x="-10" y="-6" width="20" height="4" rx="2" fill="#9F1239"/><rect x="-7" y="2" width="14" height="3" rx="1.5" fill="#FB7185"/>
</g>
<path d="M50 112 C52 88 64 80 80 80 C96 80 108 88 110 112 Z" fill="url(#spCoat)"/>
<path d="M80 80 L72 112 M80 80 L88 112" stroke="#451A03" stroke-width="2" opacity="0.6"/>
<circle cx="80" cy="62" r="17" fill="#F2C29B"/>
<rect x="64" y="57" width="32" height="9" rx="4.5" fill="#0F172A"/>
<circle cx="72" cy="61.5" r="4" fill="#38BDF8" opacity="0.55"/><circle cx="88" cy="61.5" r="4" fill="#38BDF8" opacity="0.55"/>
<path d="M74 72 Q80 75 86 72" stroke="#7C2D12" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<ellipse cx="80" cy="48" rx="31" ry="6" fill="url(#spHat)"/>
<path d="M62 48 C62 30 68 24 80 24 C92 24 98 30 98 48 Z" fill="url(#spHat)"/>
<rect x="62" y="41" width="36" height="5" fill="#9F1239"/>
<g transform="translate(118 30)">
  <circle cx="0" cy="0" r="11" fill="#E0F2FE" opacity="0.35" stroke="url(#spGold)" stroke-width="3.5"/>
  <path d="M8 8 L18 18" stroke="url(#spGold)" stroke-width="5" stroke-linecap="round"/>
  <text x="0" y="5" font-size="14" font-weight="700" text-anchor="middle" fill="#FDE68A">?</text>
</g>
<path d="M24 22 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 Z" fill="#FFF7D6"/>
</svg>`;

const card = (x: number, y: number, r: number, a: string, b: string, sym: string) => `
<g transform="translate(${x} ${y}) rotate(${r})">
  <rect x="-20" y="-30" width="40" height="60" rx="7" fill="#000" opacity="0.25" transform="translate(2 3)"/>
  <rect x="-20" y="-30" width="40" height="60" rx="7" fill="#FFFDF5"/>
  <rect x="-16.5" y="-26.5" width="33" height="53" rx="5" fill="url(#${a})"/>
  <rect x="-16.5" y="-26.5" width="33" height="26" rx="5" fill="#fff" opacity="0.18"/>
  ${sym}
  <circle cx="-11" cy="-21" r="2.4" fill="#fff" opacity="0.9"/><circle cx="11" cy="21" r="2.4" fill="#fff" opacity="0.9"/>
  <defs><linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b.split(',')[0]}"/><stop offset="1" stop-color="${b.split(',')[1]}"/></linearGradient></defs>
</g>`;
const show = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<defs><radialGradient id="g2" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#67E8F9" stop-opacity="0.45"/><stop offset="1" stop-color="#67E8F9" stop-opacity="0"/></radialGradient></defs>
<g transform="translate(80 62) scale(1.28) translate(-80 -60)">
${card(52, 66, -22, 'c1', '#F87171,#B91C1C', '<path d="M0 8 C-12 0 -10 -12 0 -6 C10 -12 12 0 0 8 Z" fill="#fff"/>')}
${card(80, 58, 0, 'c2', '#60A5FA,#1D4ED8', '<path d="M0 -10 C6 -2 8 4 0 10 C-8 4 -6 -2 0 -10 Z" fill="#fff"/>')}
${card(108, 66, 22, 'c3', '#4ADE80,#15803D', '<path d="M-7 8 C-9 -4 0 -10 8 -8 C8 2 2 9 -7 8 Z" fill="#fff"/>')}
</g>
<path d="M80 6 l2.4 -7 l2.4 7 l7 2.4 l-7 2.4 l-2.4 7 l-2.4 -7 l-7 -2.4 Z" fill="#FFF7D6" transform="translate(52 6)"/>
</svg>`;

// Royal Pachisi (2026-12-16): a tilted cross board with four colour yards, the centre medallion,
// glossy pawns and a die.
const pawn = (x: number, y: number, c: string, d: string) => `
<g transform="translate(${x} ${y})"><ellipse cx="0" cy="9" rx="7" ry="2.6" fill="rgba(0,0,0,0.35)"/><path d="M-6 8 Q-4 -1 -2.5 -3 L2.5 -3 Q4 -1 6 8 Z" fill="${d}"/><circle cy="-6" r="5" fill="${c}" stroke="${d}" stroke-width="1"/><circle cx="-1.8" cy="-8" r="1.6" fill="#fff" opacity="0.8"/></g>`;
const ludo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
  <defs><radialGradient id="lg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FDE68A" stop-opacity="0.45"/><stop offset="1" stop-color="#FDE68A" stop-opacity="0"/></radialGradient>
  <linearGradient id="ldie" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E5DCCB"/></linearGradient></defs>
  <circle cx="80" cy="60" r="58" fill="url(#lg)"/>
  <ellipse cx="80" cy="112" rx="58" ry="6" fill="rgba(0,0,0,0.25)"/>
  <g transform="translate(34 12) rotate(-7 46 46)">
    <rect x="-4" y="-4" width="100" height="100" rx="9" fill="#3B1A06" stroke="#F5D06F" stroke-width="2.4"/>
    <rect x="0" y="0" width="36" height="36" rx="5" fill="#E53935"/><rect x="56" y="0" width="36" height="36" rx="5" fill="#2E9E44"/>
    <rect x="56" y="56" width="36" height="36" rx="5" fill="#F2B705"/><rect x="0" y="56" width="36" height="36" rx="5" fill="#1E6FD9"/>
    <rect x="7" y="7" width="22" height="22" rx="5" fill="#FFFDF7"/><rect x="63" y="7" width="22" height="22" rx="5" fill="#FFFDF7"/>
    <rect x="63" y="63" width="22" height="22" rx="5" fill="#FFFDF7"/><rect x="7" y="63" width="22" height="22" rx="5" fill="#FFFDF7"/>
    <rect x="36" y="0" width="20" height="92" fill="#FFFDF7"/><rect x="0" y="36" width="92" height="20" fill="#FFFDF7"/>
    <rect x="42.7" y="6" width="6.6" height="30" fill="#2E9E44" opacity="0.75"/><rect x="42.7" y="56" width="6.6" height="30" fill="#F2B705" opacity="0.75"/>
    <rect x="6" y="42.7" width="30" height="6.6" fill="#E53935" opacity="0.75"/><rect x="56" y="42.7" width="30" height="6.6" fill="#1E6FD9" opacity="0.75"/>
    <g stroke="#C9B48A" stroke-width="0.6"><line x1="42.67" y1="0" x2="42.67" y2="92"/><line x1="0" y1="42.67" x2="92" y2="42.67"/><line x1="49.34" y1="0" x2="49.34" y2="92"/><line x1="0" y1="49.34" x2="92" y2="49.34"/></g>
    <polygon points="36,36 46,46 36,56" fill="#E53935"/><polygon points="36,36 46,46 56,36" fill="#2E9E44"/><polygon points="56,36 46,46 56,56" fill="#F2B705"/><polygon points="36,56 46,46 56,56" fill="#1E6FD9"/>
    <circle cx="46" cy="46" r="5.5" fill="#FDE68A" stroke="#B45309" stroke-width="1"/>
    ${pawn(14, 14, '#EF4444', '#991B1B')}${pawn(70, 18, '#22C55E', '#166534')}${pawn(46, 24, '#EF4444', '#991B1B')}${pawn(76, 72, '#FACC15', '#A16207')}${pawn(22, 70, '#3B82F6', '#1E3A8A')}
  </g>
  <g transform="translate(118 80) rotate(14)">
    <rect x="-13" y="-13" width="26" height="26" rx="6" fill="url(#ldie)" stroke="#B9AB92" stroke-width="1.2"/>
    <circle cx="-6" cy="-6" r="2.4" fill="#1F2937"/><circle cx="6" cy="-6" r="2.4" fill="#1F2937"/><circle cx="-6" cy="0" r="2.4" fill="#1F2937"/><circle cx="6" cy="0" r="2.4" fill="#1F2937"/><circle cx="-6" cy="6" r="2.4" fill="#1F2937"/><circle cx="6" cy="6" r="2.4" fill="#1F2937"/>
  </g>
</svg>`;

// Colour Rush (2026-12-16): three of our own cards fanned (lightning band, tilted gem) over a back.
const rcard = (x: number, y: number, r: number, c1: string, c2: string, val: string) => `
<g transform="translate(${x} ${y}) rotate(${r})">
  <rect x="-19" y="-28" width="38" height="56" rx="6" fill="rgba(0,0,0,0.3)" transform="translate(2 3)"/>
  <rect x="-19" y="-28" width="38" height="56" rx="6" fill="#FFFFFF"/>
  <rect x="-16.5" y="-25.5" width="33" height="51" rx="4.5" fill="${c1}"/>
  <path d="M-30 6 L30 -22 L30 -14 L-30 14 Z" fill="#fff" opacity="0.16"/>
  <rect x="-10" y="-10" width="20" height="20" rx="4" fill="#FFFDF5" transform="rotate(45)"/>
  <text x="0" y="6" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="17" fill="${c2}">${val}</text>
  <text x="-11" y="-16" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="7" fill="#fff">${val}</text>
</g>`;
const rush = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
  <defs><radialGradient id="rg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FDBA74" stop-opacity="0.5"/><stop offset="1" stop-color="#FDBA74" stop-opacity="0"/></radialGradient>
  <linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B0764"/><stop offset="1" stop-color="#0F0524"/></linearGradient></defs>
  <circle cx="80" cy="60" r="58" fill="url(#rg)"/>
  <ellipse cx="80" cy="110" rx="56" ry="6" fill="rgba(0,0,0,0.25)"/>
  <g transform="translate(40 58) rotate(-24)">
    <rect x="-19" y="-28" width="38" height="56" rx="6" fill="#F5D06F"/><rect x="-16.5" y="-25.5" width="33" height="51" rx="4.5" fill="url(#rb)"/>
    <circle r="11" fill="rgba(0,0,0,0.3)" stroke="#F5D06F" stroke-width="1.6"/><path d="M2 -8 L-5 2 L0 2 L-2 9 L5 -1 L0 -1 Z" fill="#F5D06F"/>
  </g>
  ${rcard(64, 58, -10, '#E5383B', '#E5383B', '7')}
  ${rcard(90, 56, 6, '#1F6FEB', '#1F6FEB', '+2')}
  ${rcard(116, 62, 20, '#1FA34A', '#1FA34A', '5')}
  <path d="M80 6 l2.4 -7 l2.4 7 l7 2.4 l-7 2.4 l-2.4 7 l-2.4 -7 l-7 -2.4 Z" fill="#FFF7D6" transform="translate(46 10)"/>
</svg>`;

const draw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<defs><radialGradient id="dg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F0ABFC" stop-opacity="0.5"/><stop offset="1" stop-color="#F0ABFC" stop-opacity="0"/></radialGradient></defs>
<circle cx="80" cy="60" r="58" fill="url(#dg)"/>
<g transform="rotate(-6 80 60)">
  <rect x="34" y="18" width="92" height="76" rx="8" fill="#FFFFFF" stroke="#7E22CE" stroke-width="3"/>
  <path d="M48 76 q10 -30 24 -8 q8 12 18 -14 q8 -18 22 2" fill="none" stroke="#EF4444" stroke-width="5" stroke-linecap="round"/>
  <circle cx="60" cy="40" r="9" fill="none" stroke="#3B82F6" stroke-width="4"/>
  <path d="M96 34 l10 14 h-20 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="2"/>
</g>
<g transform="translate(112 70) rotate(35)">
  <rect x="-5" y="-30" width="10" height="44" rx="3" fill="#F59E0B"/>
  <rect x="-5" y="-30" width="10" height="8" rx="2" fill="#F472B6"/>
  <path d="M-5 14 l5 12 l5 -12 Z" fill="#FDE68A"/><path d="M-1.6 22 l1.6 4 l1.6 -4 Z" fill="#111827"/>
</g>
<g font-family="Arial" font-weight="bold" font-size="13" fill="#FDE68A"><text x="80" y="108" text-anchor="middle">A _ _ L E</text></g>
<circle cx="140" cy="22" r="10" fill="#22C55E"/><path d="M135 22 l4 4 l7 -8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>`;

const biz = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<defs><radialGradient id="bg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FDE68A" stop-opacity="0.45"/><stop offset="1" stop-color="#FDE68A" stop-opacity="0"/></radialGradient></defs>
<circle cx="80" cy="60" r="58" fill="url(#bg)"/>
<g transform="translate(30 14) rotate(-8 50 46)">
  <rect x="0" y="0" width="100" height="92" rx="8" fill="#FFFBEB" stroke="#B45309" stroke-width="2.5"/>
  <rect x="18" y="18" width="64" height="56" rx="4" fill="#065F46"/>
  <rect x="0" y="0" width="18" height="18" fill="#16A34A"/><rect x="82" y="0" width="18" height="18" fill="#DC2626"/><rect x="0" y="74" width="18" height="18" fill="#0EA5E9"/><rect x="82" y="74" width="18" height="18" fill="#475569"/>
  <rect x="20" y="0" width="14" height="5" fill="#F97316"/><rect x="36" y="0" width="14" height="5" fill="#F97316"/><rect x="52" y="0" width="14" height="5" fill="#3B82F6"/><rect x="68" y="0" width="12" height="5" fill="#3B82F6"/>
  <rect x="95" y="20" width="5" height="16" fill="#EC4899"/><rect x="95" y="38" width="5" height="16" fill="#EC4899"/><rect x="0" y="20" width="5" height="16" fill="#22C55E"/><rect x="0" y="38" width="5" height="16" fill="#22C55E"/>
  <path d="M36 54 l14 -12 l14 12 v14 h-28 Z" fill="#FDE68A" stroke="#92400E" stroke-width="1.5"/><rect x="46" y="58" width="8" height="10" fill="#92400E"/>
</g>
<g transform="translate(118 84)"><rect x="-11" y="-11" width="22" height="22" rx="5" fill="#fff" stroke="#94A3B8"/><circle cx="-5" cy="-5" r="2.4" fill="#111"/><circle cx="5" cy="5" r="2.4" fill="#111"/><circle cx="0" cy="0" r="2.4" fill="#111"/></g>
<g transform="translate(26 92)"><circle r="11" fill="#F5B700" stroke="#92400E" stroke-width="2"/><text x="-4" y="5" font-family="Arial" font-weight="bold" font-size="13" fill="#7C2D12">₹</text></g>
</svg>`;

export const GAME_ART: Record<PartyKind, string> = { spy, show, ludo, rush, draw, biz };
