// @ts-nocheck — drawing helpers ported 1:1 from the gallery (plain JS); the exports below are typed.
/* eslint-disable */
// Premium Show card backs (K…) and Find the Spy cards (P…), ported from the owner's design gallery
// (docs/premium/gallery.html; generator in the session scratchpad). Each returns an SVG string drawn
// with SvgXml. Admin preview for now.

import { THEME_PACKS } from './themePacks';
import { packCardBackXml, packSpyXml, packSpyWord } from './packArt';

const stp=cs=>cs.map((c,i)=>`<stop offset="${(i/(cs.length-1)).toFixed(3)}" stop-color="${c}"/>`).join('');
const LG=(id,cs,x2=1,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stp(cs)}</linearGradient>`;
const f1=n=>n.toFixed(1);
const s4=(x,y,r,f,o=1)=>`<path d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}z" fill="${f}" opacity="${o}"/>`;
const s5=(x,y,r,f,s='none',w=.8)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;d+=(i?'L':'M')+f1(x+rr*Math.cos(a))+' '+f1(y+rr*Math.sin(a))}return `<path d="${d}z" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`};
const heartP=(x,y,s)=>`M${x} ${y+s*.9}C${x-s*1.1} ${y+s*.15} ${x-s*.95} ${y-s*.75} ${x-s*.45} ${y-s*.7}C${x-s*.2} ${y-s*.68} ${x} ${y-s*.45} ${x} ${y-s*.3}C${x} ${y-s*.45} ${x+s*.2} ${y-s*.68} ${x+s*.45} ${y-s*.7}C${x+s*.95} ${y-s*.75} ${x+s*1.1} ${y+s*.15} ${x} ${y+s*.9}z`;
const EMB={
 crown:(c,a)=>`<path d="M-11 6L-12-6L-5 0L0-9L5 0L12-6L11 6Z" fill="${a}" stroke="${c}" stroke-width=".7" stroke-linejoin="round"/><rect x="-11" y="5" width="22" height="3.5" rx="1" fill="${a}"/>`,
 star:(c,a)=>s5(0,0,11,a,c,.7),
 diamond:(c,a)=>`<path d="M-11-3L-6-9H6L11-3L0 11Z" fill="${a}" stroke="${c}" stroke-width=".7"/><path d="M-11-3H11M-6-9L-2-3L0 11L2-3L6-9M-2-3L0-9L2-3" fill="none" stroke="${c}" stroke-width=".5"/>`,
 feather:(c,a)=>`<ellipse rx="8" ry="11" fill="#16a34a"/><ellipse rx="5.6" ry="8" fill="${a}"/><ellipse rx="3.6" ry="5" fill="#1d4ed8"/><ellipse rx="1.6" ry="2.4" fill="#0b1020"/>`,
 mandala:(c,a)=>`${[...Array(8)].map((_,i)=>`<ellipse cy="-7" rx="2.8" ry="6" fill="${a}" transform="rotate(${i*45})"/>`).join('')}<circle r="3.6" fill="${c}" stroke="${a}" stroke-width="1"/>`,
 planet:(c,a)=>`<circle r="7.5" fill="${a}"/><ellipse rx="13" ry="3.8" fill="none" stroke="${a}" stroke-width="1.6" transform="rotate(-20)"/><circle cx="-2.6" cy="-2.6" r="2" fill="#fff" opacity=".5"/>`,
 heart:(c,a)=>`<path d="${heartP(0,-1,10)}" fill="${a}"/><ellipse cx="-4.5" cy="-5" rx="2.4" ry="1.5" fill="#fff" opacity=".55" transform="rotate(-30 -4.5 -5)"/>`,
 sun:(c,a)=>`${[...Array(12)].map((_,i)=>`<path d="M-1.6-7L0-13L1.6-7Z" fill="${a}" transform="rotate(${i*30})"/>`).join('')}<circle r="6.5" fill="${a}"/><circle r="3.6" fill="${c}"/>`,
 claw:(c,a)=>[-6,0,6].map(x=>`<path d="M${x-2}-10C${x+3}-4 ${x+3} 3 ${x-2} 10" fill="none" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>`).join(''),
 lotus:(c,a)=>[-50,-25,0,25,50].map(d=>`<ellipse cy="-4" rx="3.2" ry="8" fill="${a}" transform="rotate(${d} 0 4)"/>`).join(''),
 moon:(c,a)=>`<path d="M3-10A10 10 0 1 0 9 6A8 8 0 0 1 3-10Z" fill="${a}"/>`+s5(6,-6,2.6,a),
 flame:(c,a)=>`<path d="M0 11C-9 7-9-2-1-12C0-5 6-4 7 2C8 7 4 11 0 11Z" fill="${a}"/><path d="M0 9C-4 7-4 2 0-3C1 1 3 2 3 5C3 7 2 9 0 9Z" fill="${c}"/>`,
 snow:(c,a)=>`<g stroke="${a}" stroke-width="2" stroke-linecap="round">${[0,60,120].map(r=>`<line y1="-11" y2="11" transform="rotate(${r})"/>`).join('')}</g>`,
 kolam:(c,a)=>`<g fill="none" stroke="${a}" stroke-width="1.3">${[0,90,180,270].map(r=>`<path d="M0 0C4-4 8-4 8 0S4 4 0 0" transform="rotate(${r})"/>`).join('')}<circle r="10" stroke-dasharray="1.5 2.2"/></g>`
};
const PAT={
 lattice:(a)=>[...Array(22)].map((_,i)=>`<line x1="${i*10-110}" y1="0" x2="${i*10}" y2="112" stroke="${a}" stroke-width=".6"/><line x1="${i*10}" y1="0" x2="${i*10-110}" y2="112" stroke="${a}" stroke-width=".6"/>`).join(''),
 dots:(a)=>[...Array(10)].map((_,r)=>[...Array(7)].map((_,c)=>`<circle cx="${6+c*11+(r%2)*5.5}" cy="${6+r*11}" r="1.3" fill="${a}"/>`).join('')).join(''),
 rays:(a)=>[...Array(24)].map((_,i)=>i%2?'':`<path d="M39 56L${f1(39+90*Math.cos(i*Math.PI/12))} ${f1(56+90*Math.sin(i*Math.PI/12))}L${f1(39+90*Math.cos((i+1)*Math.PI/12))} ${f1(56+90*Math.sin((i+1)*Math.PI/12))}Z" fill="${a}"/>`).join(''),
 stripes:(a)=>[...Array(9)].map((_,i)=>`<path d="M-5 ${i*14}C15 ${i*14-6} 25 ${i*14+8} 40 ${i*14}S65 ${i*14-6} 85 ${i*14+4}L85 ${i*14+8}C65 ${i*14+2} 55 ${i*14+12} 40 ${i*14+5}S15 ${i*14+3} -5 ${i*14+5}Z" fill="${a}"/>`).join(''),
 damask:(a)=>[...Array(6)].map((_,r)=>[...Array(4)].map((_,c)=>{const x=10+c*20+(r%2)*10,y=10+r*20;return [0,90,180,270].map(t=>`<ellipse cx="${x}" cy="${y-3}" rx="1.6" ry="3.2" fill="${a}" transform="rotate(${t} ${x} ${y})"/>`).join('')}).join('')).join(''),
 stars:(a)=>[...Array(22)].map((_,i)=>s4((i*29)%78,(i*47)%112,i%3?1.4:2.6,a)).join(''),
 scales:(a)=>[...Array(12)].map((_,r)=>[...Array(6)].map((_,c)=>`<path d="M${c*14+(r%2)*7-7} ${r*10}a7 7 0 0 0 14 0" fill="none" stroke="${a}" stroke-width=".8"/>`).join('')).join(''),
 waves:(a)=>[...Array(12)].map((_,i)=>`<path d="M0 ${i*10}q6.5-5 13 0t13 0 13 0 13 0 13 0 13 0" fill="none" stroke="${a}" stroke-width=".8"/>`).join('')
};

type CardBackSpec = { bg: string[]; acc: string; pat: string; pc?: string; po?: number; med: string; em: string; ec?: string };
type SpyCardSpec = { t: string; bg: string[]; bd: string; wc: string; wy?: number; fs?: number; font?: string; wglow?: string };

export const CARD_BACKS: { key: string; code: string; spec: CardBackSpec }[] = [
  { key: 'royalRed', code: 'K01', spec: {"bg":["#b91c1c","#7f1d1d","#450a0a"],"acc":"#facc15","pat":"damask","med":"#450a0a","em":"crown"} },
  { key: 'goldFoil', code: 'K03', spec: {"bg":["#fef3c7","#f5b700","#b45309"],"acc":"#7a4a00","pat":"rays","pc":"#fff7cf","po":0.4,"med":"#fde68a","em":"star"} },
  { key: 'neon', code: 'K04', spec: {"bg":["#0b0b1a","#05050c","#1e1b4b"],"acc":"#22d3ee","pat":"lattice","pc":"#db2777","po":0.45,"med":"#05050c","em":"star","ec":"#f472b6"} },
  { key: 'peacock', code: 'K05', spec: {"bg":["#0e7490","#1e3a8a","#0c4a6e"],"acc":"#fde68a","pat":"scales","pc":"#22c55e","po":0.45,"med":"#0c4a6e","em":"feather"} },
  { key: 'blackGold', code: 'K06', spec: {"bg":["#292524","#0c0a09","#1c1917"],"acc":"#d4af37","pat":"lattice","po":0.3,"med":"#0c0a09","em":"crown"} },
  { key: 'rubyMandala', code: 'K07', spec: {"bg":["#e11d48","#9f1239","#4c0519"],"acc":"#fcd34d","pat":"rays","pc":"#fda4af","po":0.2,"med":"#4c0519","em":"mandala"} },
  { key: 'galaxy', code: 'K08', spec: {"bg":["#312e81","#1e1b4b","#7c3aed"],"acc":"#e9d5ff","pat":"stars","pc":"#fff","po":0.85,"med":"#1e1b4b","em":"planet","ec":"#fde68a"} },
  { key: 'diamond', code: 'K09', spec: {"bg":["#f8fafc","#cbd5e1","#94a3b8"],"acc":"#475569","pat":"lattice","po":0.35,"med":"#e2e8f0","em":"diamond","ec":"#0e7490"} },
  { key: 'sapphire', code: 'K11', spec: {"bg":["#3b82f6","#1e40af","#172554"],"acc":"#e2e8f0","pat":"waves","po":0.35,"med":"#172554","em":"snow"} },
  { key: 'roseGold', code: 'K12', spec: {"bg":["#ffe4e6","#f6cbb7","#b76e79"],"acc":"#7f3b45","pat":"dots","pc":"#fff","po":0.6,"med":"#fff1f2","em":"heart","ec":"#e11d48"} },
  { key: 'tiger', code: 'K13', spec: {"bg":["#fb923c","#ea580c","#9a3412"],"acc":"#fde68a","pat":"stripes","pc":"#1c1917","po":0.75,"med":"#1c1917","em":"claw","ec":"#fb923c"} },
  { key: 'sunburst', code: 'K14', spec: {"bg":["#fde68a","#f59e0b","#c2410c"],"acc":"#7c2d12","pat":"rays","pc":"#fff7cf","po":0.45,"med":"#fef3c7","em":"sun","ec":"#ea580c"} },
  { key: 'emeraldLattice', code: 'K15', spec: {"bg":["#059669","#065f46","#022c22"],"acc":"#fde68a","pat":"lattice","po":0.3,"med":"#022c22","em":"lotus"} },
  { key: 'royalPurple', code: 'K16', spec: {"bg":["#7e22ce","#581c87","#2e1065"],"acc":"#fcd34d","pat":"damask","po":0.35,"med":"#2e1065","em":"crown"} },
  { key: 'midnightMoon', code: 'K17', spec: {"bg":["#1e3a8a","#0f172a","#020617"],"acc":"#fde68a","pat":"stars","pc":"#fff","po":0.8,"med":"#020617","em":"moon"} },
  { key: 'phoenixFire', code: 'K18', spec: {"bg":["#f97316","#dc2626","#7f1d1d"],"acc":"#fef08a","pat":"scales","pc":"#fde68a","po":0.35,"med":"#7f1d1d","em":"flame","ec":"#fde047"} },
  { key: 'pearlWhite', code: 'K19', spec: {"bg":["#ffffff","#f1f5f9","#e2e8f0"],"acc":"#94a3b8","pat":"dots","pc":"#cbd5e1","po":0.8,"med":"#f8fafc","em":"heart","ec":"#f472b6"} },
  { key: 'kolam', code: 'K20', spec: {"bg":["#b91c1c","#991b1b","#7f1d1d"],"acc":"#fff7ed","pat":"dots","pc":"#fff","po":0.55,"med":"#7f1d1d","em":"kolam"} },
  { key: 'iceCrystal', code: 'K21', spec: {"bg":["#e0f2fe","#7dd3fc","#0284c7"],"acc":"#0c4a6e","pat":"waves","pc":"#fff","po":0.6,"med":"#f0f9ff","em":"snow","ec":"#0284c7"} },
  { key: 'jadeDragon', code: 'K22', spec: {"bg":["#34d399","#047857","#064e3b"],"acc":"#fcd34d","pat":"scales","pc":"#d1fae5","po":0.35,"med":"#064e3b","em":"mandala"} },
];

export const SPY_CARDS: { key: string; code: string; spec: SpyCardSpec }[] = [
  { key: 'masquerade', code: 'SP05', spec: {"t":"mask","bg":["#9f1239","#4c0519","#2a0310"],"bd":"#f5c542","wc":"#fde68a","wy":112,"wglow":"#4c0519"} },
  { key: 'topSecret', code: 'P01', spec: {"t":"file","bg":["#fcd34d","#d6a26b"],"bd":"#78350f","wc":"#1c1917","wy":96,"fs":16} },
  { key: 'goldEnvelope', code: 'P02', spec: {"t":"envelope","bg":["#fef3c7","#f5b700","#b45309"],"bd":"#7a4a00","wc":"#5a2e00","wy":110} },
  { key: 'agentId', code: 'P03', spec: {"t":"id","bg":["#a5f3fc","#f0abfc","#fde68a"],"bd":"#fff","wc":"#4c1d95","wy":100,"fs":15} },
  { key: 'noirAgent', code: 'P04', spec: {"t":"noir","bg":["#1c1917","#0c0a09"],"bd":"#d4af37","wc":"#f5c542","wy":104} },
  { key: 'fingerprint', code: 'P06', spec: {"t":"finger","bg":["#0f172a","#020617"],"bd":"#22d3ee","wc":"#e0f2fe","wy":100,"wglow":"#0e7490"} },
  { key: 'royalScroll', code: 'P07', spec: {"t":"scroll","bg":["#fef3c7","#fde68a"],"bd":"#92400e","wc":"#7c2d12","wy":94} },
  { key: 'neonEye', code: 'P08', spec: {"t":"neon","bg":["#0b0b1a","#05050c"],"bd":"#db2777","wc":"#f472b6","wy":100,"wglow":"#500724"} },
  { key: 'steelVault', code: 'P09', spec: {"t":"vault","bg":["#e2e8f0","#94a3b8"],"bd":"#475569","wc":"#0f172a","wy":104} },
  { key: 'maharajaSeal', code: 'P10', spec: {"t":"royal","bg":["#9f1239","#4c0519"],"bd":"#fcd34d","wc":"#fde68a","wy":100} },
];

// Theme packs: each pack's card back and spy card (drawn by theme/packArt).
THEME_PACKS.forEach((p, i) => {
  CARD_BACKS.push({ key: `pk_${p.id}`, code: p.code, spec: { pack: i } as unknown as CardBackSpec });
  SPY_CARDS.push({ key: `pk_${p.id}`, code: p.code, spec: { pack: i } as unknown as SpyCardSpec });
});

export const isCardBack = (k: string | null | undefined): k is string => !!k && CARD_BACKS.some((c) => c.key === k);
/** Store code of a card back key (sent to the server) and back again. */
export const cardBackCode = (k: string | null | undefined) => CARD_BACKS.find((c) => c.key === k)?.code ?? null;
export const cardBackKey = (code: string | null | undefined) => (code ? (CARD_BACKS.find((c) => c.code === code)?.key ?? null) : null);
export const isSpyCard = (k: string | null | undefined): k is string => !!k && SPY_CARDS.some((c) => c.key === k);

const cache = new Map<string, string>();

/** One card back, 78 × 112 viewBox (plus a little room for the shadow). */
export function cardBackXml(key: string): string {
  const hit = cache.get('k' + key);
  if (hit) return hit;
  const p: any = CARD_BACKS.find((c) => c.key === key)!.spec;
  if (p.pack != null) return packCardBackXml(p.pack);
  const id = 'k' + key;
  const xml = `<svg viewBox="-1 -1 81 117"><defs>${LG(id + 'b', p.bg)}<clipPath id="${id}c"><rect width="78" height="112" rx="8"/></clipPath></defs><rect x="1" y="3" width="78" height="112" rx="8" fill="#000" opacity=".35"/><rect width="78" height="112" rx="8" fill="url(#${id}b)" stroke="${p.acc}" stroke-width="1.4"/><g clip-path="url(#${id}c)" opacity="${p.po || 0.28}">${(PAT as any)[p.pat](p.pc || p.acc)}</g><rect x="5" y="5" width="68" height="102" rx="5.5" fill="none" stroke="${p.acc}" stroke-width="1.5"/><rect x="8" y="8" width="62" height="96" rx="4" fill="none" stroke="${p.acc}" stroke-width=".6"/>${[[8, 8], [70, 8], [8, 104], [70, 104]].map(([x, y]) => `<path d="M${x} ${y - 4}L${x + 4} ${y}L${x} ${y + 4}L${x - 4} ${y}Z" fill="${p.acc}"/>`).join('')}<circle cx="39" cy="56" r="18" fill="${p.med}" stroke="${p.acc}" stroke-width="1.6"/><circle cx="39" cy="56" r="14.5" fill="none" stroke="${p.acc}" stroke-width=".6"/><g transform="translate(39 56)">${(EMB as any)[p.em](p.med, p.ec || p.acc)}</g><path d="M2 8Q4 2 12 2H40Q20 20 2 40Z" fill="#fff" opacity=".1"/></svg>`;
  cache.set('k' + key, xml);
  return xml;
}

/** One spy card without its word (the app draws the word on top), 120 × 156 viewBox. */
export function spyCardXml(key: string): string {
  const hit = cache.get('p' + key);
  if (hit) return hit;
  const p: any = SPY_CARDS.find((c) => c.key === key)!.spec;
  if (p.pack != null) return packSpyXml(p.pack);
  const id = 'p' + key;
  let art = '';
   const base=`<rect x="10" y="14" width="100" height="128" rx="10" fill="url(#${id}b)" stroke="${p.bd}" stroke-width="2"/>`;
   switch(p.t){
    case 'file':art=`<path d="M8 22H44L50 14H112V140H8Z" fill="${p.bg[1]}" stroke="#78350f" stroke-width="1"/><rect x="14" y="10" width="92" height="118" rx="2" fill="#fffdf5" transform="rotate(-3 60 70)"/><path d="M6 30H114V144H6Z" fill="url(#${id}b)" stroke="#78350f" stroke-width="1"/><g transform="rotate(-12 60 58)"><rect x="24" y="44" width="72" height="22" rx="3" fill="none" stroke="#dc2626" stroke-width="2.4"/><text x="60" y="60" text-anchor="middle" font-family="Poppins_800ExtraBold" font-size="11" fill="#dc2626" letter-spacing="1">TOP SECRET</text></g><path d="M92 22v22a5 5 0 0 0 10 0V18a3.5 3.5 0 0 0-7 0v24" fill="none" stroke="#94a3b8" stroke-width="1.8"/><line x1="22" y1="108" x2="98" y2="108" stroke="#78350f" stroke-width=".6" opacity=".5"/><line x1="22" y1="116" x2="80" y2="116" stroke="#78350f" stroke-width=".6" opacity=".5"/>`;break;
    case 'envelope':art=`${base}<path d="M10 24L60 70L110 24" fill="none" stroke="${p.bd}" stroke-width="1.6"/><path d="M10 142L50 96M110 142L70 96" stroke="${p.bd}" stroke-width="1" opacity=".6"/><circle cx="60" cy="70" r="13" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1.5"/><circle cx="60" cy="70" r="9" fill="none" stroke="#fca5a5" stroke-width=".6" opacity=".6"/><g transform="translate(60 70) scale(.6)">${EMB.crown('#7f1d1d','#fecaca')}</g>`;break;
    case 'id':art=`${base}<rect x="10" y="14" width="100" height="22" rx="10" fill="#fff" opacity=".25"/><text x="60" y="29" text-anchor="middle" font-family="Poppins_700Bold" font-size="8" fill="#4c1d95" letter-spacing="2">AGENT ID</text><rect x="20" y="42" width="30" height="34" rx="4" fill="#fff" opacity=".7"/><circle cx="35" cy="54" r="6.5" fill="#4c1d95" opacity=".7"/><path d="M23 76c2-10 22-10 24 0Z" fill="#4c1d95" opacity=".7"/>${[0,1,2].map(i=>`<rect x="56" y="${46+i*9}" width="${44-i*10}" height="4" rx="2" fill="#fff" opacity=".6"/>`).join('')}<g fill="#1e1b4b" opacity=".7">${[...Array(22)].map((_,i)=>`<rect x="${22+i*3.5}" y="118" width="${i%3?1.2:2.2}" height="14"/>`).join('')}</g>`;break;
    case 'noir':art=`${base}<rect x="15" y="19" width="90" height="118" rx="7" fill="none" stroke="${p.bd}" stroke-width=".7"/><g fill="${p.bd}"><path d="M42 48Q60 40 78 48L74 50Q60 46 46 50Z"/><path d="M48 49Q50 34 60 34Q70 34 72 49Z"/><path d="M46 56h11v5H46zM63 56h11v5H63z"/><path d="M57 58h6" stroke="${p.bd}" stroke-width="1.5"/><path d="M40 78Q42 66 60 66Q78 66 80 78L82 74Q60 60 38 74Z" opacity=".9"/></g>`;break;
    case 'telegram':art=`${base}<text x="60" y="34" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="11" fill="#7c2d12" letter-spacing="2">TELEGRAM</text><line x1="20" y1="40" x2="100" y2="40" stroke="#7c2d12" stroke-width=".8"/><rect x="80" y="46" width="20" height="24" fill="#fff" stroke="#b91c1c" stroke-width="1" stroke-dasharray="2 1.4"/>${s5(90,58,6,'#b91c1c')}${[52,60,68,110,118].map((y,i)=>`<line x1="20" y1="${y}" x2="${i<3?72:100}" y2="${y}" stroke="#7c2d12" stroke-width=".5" opacity=".5"/>`).join('')}<circle cx="34" cy="124" r="10" fill="none" stroke="#1e3a8a" stroke-width="1.2" opacity=".6"/>`;break;
    case 'finger':art=`${base}<g fill="none" stroke="${p.bd}" stroke-width="1.3" opacity=".9" stroke-linecap="round">${[6,10,14,18,22].map(r=>`<path d="M${60-r} 58a${r} ${r+4} 0 0 1 ${r*2} 0v${6+r/3}"/>`).join('')}</g><rect x="22" y="36" width="76" height="2" fill="${p.bd}" opacity=".9"/><text x="60" y="132" text-anchor="middle" font-family="Poppins_600SemiBold" font-size="7" fill="${p.bd}" letter-spacing="2">ACCESS GRANTED</text>`;break;
    case 'scroll':art=`<rect x="16" y="22" width="88" height="114" fill="url(#${id}b)"/><rect x="10" y="14" width="100" height="12" rx="6" fill="${p.bd}"/><rect x="10" y="132" width="100" height="12" rx="6" fill="${p.bd}"/><rect x="10" y="16" width="100" height="3" rx="1.5" fill="#fff" opacity=".35"/><rect x="10" y="134" width="100" height="3" rx="1.5" fill="#fff" opacity=".35"/><g transform="translate(60 56)">${EMB.mandala('#7c2d12',p.bd)}</g><path d="M88 116l4 12 2.5-4.5 4.5 1.5-4.5-11" fill="#b91c1c"/><circle cx="91" cy="117" r="6" fill="#b91c1c" stroke="#7f1d1d"/>`;break;
    case 'neon':art=`${base}<rect x="16" y="20" width="88" height="116" rx="8" fill="none" stroke="${p.bd}" stroke-width="1.2" opacity=".6"/><g fill="none" stroke="${p.wc}" stroke-width="2"><path d="M34 58Q60 36 86 58Q60 80 34 58Z"/><circle cx="60" cy="58" r="8"/></g><circle cx="60" cy="58" r="3.4" fill="${p.wc}"/>`;break;
    case 'vault':art=`${base}${[...Array(4)].map((_,i)=>`<circle cx="${[18,102,18,102][i]}" cy="${[22,22,134,134][i]}" r="2.2" fill="#64748b"/>`).join('')}<circle cx="60" cy="58" r="22" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><circle cx="60" cy="58" r="15" fill="#94a3b8" stroke="#475569"/>${[...Array(12)].map((_,i)=>`<line x1="60" y1="38" x2="60" y2="41" stroke="#334155" stroke-width="1.2" transform="rotate(${i*30} 60 58)"/>`).join('')}<path d="M60 47V58L68 62" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;break;
    case 'mask':art=`${base}<g opacity=".22" fill="${p.bd}">${[[30,40],[90,40],[60,96],[30,128],[90,128]].map(([x,y])=>`<path d="M${x} ${y-7}Q${x+5} ${y} ${x} ${y+7}Q${x-5} ${y} ${x} ${y-7}ZM${x-7} ${y}Q${x} ${y+4} ${x+7} ${y}Q${x} ${y-4} ${x-7} ${y}Z"/>`).join('')}</g><rect x="15" y="19" width="90" height="118" rx="7" fill="none" stroke="${p.bd}" stroke-width=".8"/>${[[-26,'#0e7490'],[-12,'#15803d'],[0,'#1d4ed8'],[12,'#15803d'],[26,'#0e7490']].map(([a,c])=>`<g transform="rotate(${a} 60 62)"><path d="M60 62Q55 44 60 26Q65 44 60 62Z" fill="${c}" stroke="#fcd34d" stroke-width=".5"/><ellipse cx="60" cy="31" rx="3.6" ry="4.6" fill="#fcd34d"/><ellipse cx="60" cy="31.5" rx="2.3" ry="3" fill="#0c4a6e"/><circle cx="60" cy="32" r="1.1" fill="#22d3ee"/></g>`).join('')}<path d="M26 62Q30 50 46 54Q56 57 60 62Q64 57 74 54Q90 50 94 62Q92 78 76 78Q66 78 60 70Q54 78 44 78Q28 78 26 62Z" fill="#f5c542" stroke="#7a4a00" stroke-width="1.2"/><path d="M30 62Q34 54 46 57Q55 60 58 64" fill="none" stroke="#fff7d6" stroke-width="1" opacity=".7"/><path d="M36 66Q44 58 52 66Q44 72 36 66Z" fill="#2a0310"/><path d="M68 66Q76 58 84 66Q76 72 68 66Z" fill="#2a0310"/><circle cx="60" cy="58" r="3.4" fill="#be123c" stroke="#7a4a00" stroke-width=".8"/><circle cx="59" cy="57" r="1" fill="#fff" opacity=".8"/>${[[34,74],[86,74],[46,76],[74,76]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.4" fill="#fff" opacity=".85"/>`).join('')}<path d="M94 64Q104 70 100 84" fill="none" stroke="#7a4a00" stroke-width="1.6"/>`;break;
    case 'royal':art=`${base}<rect x="16" y="20" width="88" height="116" rx="7" fill="none" stroke="${p.bd}" stroke-width=".8"/>${[[22,26],[98,26],[22,130],[98,130]].map(([x,y])=>`<g transform="translate(${x} ${y})">${EMB.kolam('#000',p.bd).replace('r="10"','r="5"')}</g>`).join('')}<g transform="translate(60 54) scale(1.3)">${EMB.crown('#78350f',p.bd)}</g>`;break}
  
  const xml = `<svg viewBox="4 8 112 140"><defs>${LG(id + 'b', p.bg)}</defs>${art}</svg>`;
  cache.set('p' + key, xml);
  return xml;
}

/** Where the word sits on a spy card (share of the card height from the top) and its colour. */
export function spyWordStyle(key: string): { top: number; color: string; glow?: string } {
  const p = SPY_CARDS.find((c) => c.key === key)!.spec as any;
  if (p.pack != null) return packSpyWord(p.pack);
  return { top: ((p.wy ?? 92) - 8) / 140, color: p.wc, glow: p.wglow };
}
