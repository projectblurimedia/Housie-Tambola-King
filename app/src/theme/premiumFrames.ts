// @ts-nocheck — drawing helpers ported 1:1 from the owner's design gallery (plain JS); the exports below are typed.
import { THEME_PACKS, packFrameCode } from './themePacks';
import { packRingXml } from './packArt';
// Premium profile rings (photo frames F…, owner's picks): a metal ring with its own ornament drawn
// around the player's photo. The ring is stored with the avatar ("a5|F01"), so every phone shows it.
let UID = 0;
const stp=cs=>cs.map((c,i)=>`<stop offset="${(i/(cs.length-1)).toFixed(3)}" stop-color="${c}"/>`).join('');
const LG=(id,cs,x2=1,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stp(cs)}</linearGradient>`;
const RG=(id,cs,cx=.35,cy=.3,r=.75)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stp(cs)}</radialGradient>`;
const f1=n=>n.toFixed(1);
const s4=(x,y,r,f,o=1)=>`<path d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}z" fill="${f}" opacity="${o}"/>`;
const s5=(x,y,r,f,s='none',w=.8)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;d+=(i?'L':'M')+f1(x+rr*Math.cos(a))+' '+f1(y+rr*Math.sin(a))}return `<path d="${d}z" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`};
const pol=(a,r,cx=70,cy=76)=>[cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180)];
const heartP=(x,y,s)=>`M${x} ${y+s*.9}C${x-s*1.1} ${y+s*.15} ${x-s*.95} ${y-s*.75} ${x-s*.45} ${y-s*.7}C${x-s*.2} ${y-s*.68} ${x} ${y-s*.45} ${x} ${y-s*.3}C${x} ${y-s*.45} ${x+s*.2} ${y-s*.68} ${x+s*.45} ${y-s*.7}C${x+s*.95} ${y-s*.75} ${x+s*1.1} ${y+s*.15} ${x} ${y+s*.9}z`;
/* photo frames: metal ring + drawn ornament. o = ornament colours [light, main, dark] */
const crownSvg=(id,o,jw)=>`<path d="M47 41L42 15L57 27L70 8L83 27L98 15L93 41Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width="1.2" stroke-linejoin="round"/><path d="M50 37L46.5 20L56 28" fill="none" stroke="#fff" stroke-width=".9" opacity=".55"/><rect x="46" y="35" width="48" height="8" rx="2.5" fill="url(#${id}o)" stroke="${o[2]}" stroke-width="1"/>${[57,70,83].map((x,i)=>`<circle cx="${x}" cy="39" r="2.7" fill="${jw[i%jw.length]}" stroke="${o[2]}" stroke-width=".6"/><circle cx="${x-.8}" cy="38.2" r=".8" fill="#fff" opacity=".8"/>`).join('')}${[[42,14],[70,7],[98,14]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.2" fill="${o[0]}" stroke="${o[2]}" stroke-width=".7"/>`).join('')}`;
const flameAt=(a,r,s,id)=>{const [x,y]=pol(a,r);return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${a+90}) scale(${s})"><path d="M0 3C-8-2-7-12-1-24C0-16 6-14 7-7C8-1 4 3 0 3Z" fill="url(#${id}f)"/><path d="M0 2C-4 0-3-6 0-12C1-7 4-5 3-1C2 1 1 2 0 2Z" fill="#fff3b0"/></g>`};
const ORN={
 crown:(o,id,p)=>({front:crownSvg(id,o,p.jewels||['#e11d48','#2563eb','#10b981'])+s4(30,40,4,'#fff',.9)+s4(112,52,3,'#fff',.8)}),
 flame:(o,id)=>({back:[...Array(18)].map((_,i)=>flameAt(i*20-90,41,i%2?.85:1.15,id)).join('')}),
 diamond:(o,id)=>({front:`<path d="M55 23L62 12H78L85 23L70 42Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width="1"/><path d="M55 23H85M62 12L66 23L70 42L74 23L78 12M66 23L70 12L74 23" fill="none" stroke="${o[2]}" stroke-width=".7"/><path d="M60 21L64 14H68Z" fill="#fff" opacity=".85"/>`+[[-40,52],[200,50],[150,52],[20,52],[95,50]].map(([a,r],i)=>{const [x,y]=pol(a,r);return s4(x,y,i%2?3.4:5,'#fff',.95)}).join('')}),
 stars:(o,id)=>({front:s5(70,25,14,`url(#${id}o)`,o[2],1)+[...Array(10)].map((_,i)=>{const [x,y]=pol(-60+i*36+18*(i>4),50);return i===0||i===9?'':s5(x,y,i%2?3.6:5,o[1],o[2],.5)}).join('')+s4(40,30,3.5,'#fff')+s4(102,32,3,'#fff')}),
 icecrown:(o,id)=>({front:[-3,-2,-1,0,1,2,3].map(i=>{const x=70+i*7.5,h=26-Math.abs(i)*5;return `<path d="M${x-4.2} 40L${x} ${40-h}L${x+4.2} 40Z" fill="url(#${id}o)" stroke="#fff" stroke-width=".7" stroke-linejoin="round"/>`}).join('')+`<rect x="45" y="37" width="50" height="6" rx="3" fill="${o[1]}" stroke="#fff" stroke-width=".7"/>`+[[24,60],[116,60]].map(([x,y])=>`<g stroke="#fff" stroke-width="1.4" stroke-linecap="round">${[0,60,120].map(a=>`<line x1="${x}" y1="${y-7}" x2="${x}" y2="${y+7}" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`).join('')}),
 galaxy:(o,id)=>({back:`<circle cx="70" cy="76" r="55" fill="none" stroke="${o[0]}" stroke-width=".6" stroke-dasharray="2 3" opacity=".8"/>`,front:`<circle cx="104" cy="36" r="12" fill="url(#${id}o)"/><ellipse cx="104" cy="36" rx="21" ry="6" fill="none" stroke="${o[0]}" stroke-width="2.2" transform="rotate(-22 104 36)"/><circle cx="99" cy="31" r="3" fill="#fff" opacity=".45"/>`+[[30,34,4],[24,96,3],[116,104,3.5],[50,18,2.5],[70,134,3]].map(([x,y,r])=>s4(x,y,r,'#fff')).join('')+`<circle cx="36" cy="120" r="5" fill="${o[1]}"/>`}),
 heart:(o,id)=>({front:`<path d="${heartP(70,26,15)}" fill="url(#${id}o)" stroke="${o[2]}" stroke-width="1.1"/><ellipse cx="63" cy="20" rx="3.5" ry="2.2" fill="#fff" opacity=".6" transform="rotate(-30 63 20)"/>`+[[28,56,5],[112,56,5],[34,112,4],[106,112,4]].map(([x,y,s])=>`<path d="${heartP(x,y,s)}" fill="${o[1]}" opacity=".9"/>`).join('')}),
 sun:(o,id)=>({back:[...Array(24)].map((_,i)=>{const a=i*15,a1=pol(a-4.5,43),a2=pol(a,i%2?55:63),a3=pol(a+4.5,43);return `<path d="M${f1(a1[0])} ${f1(a1[1])}L${f1(a2[0])} ${f1(a2[1])}L${f1(a3[0])} ${f1(a3[1])}Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".4"/>`}).join('')}),
 wings:(o,id)=>{const w=[0,1,2,3,4].map(k=>`<path d="M0 0C-8 -5 -20 -5 ${-30+k*2} 0C-20 4 -8 4 0 0Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".6" transform="translate(34 78) rotate(${10+k*17})"/>`).join('');return {back:`<g>${w}</g><g transform="translate(140 0) scale(-1 1)">${w}</g>`}},
 laurel:(o,id)=>{const side=[...Array(8)].map((_,i)=>{const a=105+i*15,[x,y]=pol(a,46);return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="7" ry="2.8" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".5" transform="rotate(${a+60} ${f1(x)} ${f1(y)})"/>`}).join('');return {front:`<g>${side}</g><g transform="translate(140 0) scale(-1 1)">${side}</g><path d="M62 124L70 118L78 124L74 132L70 128L66 132Z" fill="${o[1]}" stroke="${o[2]}" stroke-width=".7"/>`}},
 lotus:(o,id)=>({front:[-60,-35,-12,12,35,60].map(d=>{const [x,y]=pol(90+d,42);return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="5.5" ry="13" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".7" transform="rotate(${d} ${f1(x)} ${f1(y)})"/>`}).join('')+`<path d="M52 24C58 14 64 14 70 6C76 14 82 14 88 24C80 22 74 26 70 32C66 26 60 22 52 24Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".8"/>`}),
 peacock:(o,id)=>({back:[...Array(11)].map((_,i)=>{const a=-170+i*16,[x1,y1]=pol(a,38),[x2,y2]=pol(a,58);return `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${o[2]}" stroke-width="1"/><ellipse cx="${f1(x2)}" cy="${f1(y2)}" rx="6" ry="8.5" fill="#16a34a" transform="rotate(${a+90} ${f1(x2)} ${f1(y2)})"/><ellipse cx="${f1(x2)}" cy="${f1(y2)}" rx="4" ry="5.8" fill="#facc15" transform="rotate(${a+90} ${f1(x2)} ${f1(y2)})"/><ellipse cx="${f1(x2)}" cy="${f1(y2)}" rx="2.6" ry="3.6" fill="#1d4ed8" transform="rotate(${a+90} ${f1(x2)} ${f1(y2)})"/>`}).join('')}),
 thunder:(o,id)=>{const b=(x,y,s,r)=>`<path d="M0 -16L-7 2H-1L-5 17L9 -4H2L6 -16Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".8" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;return {front:b(22,62,1.2,-15)+b(118,62,1.2,15)+b(70,22,1,0)+s4(36,30,3,'#fff')+s4(106,118,3,'#fff')}},
 moon:(o,id)=>({front:`<path d="M44 12A22 22 0 1 0 62 50A18 18 0 0 1 44 12Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width="1" transform="translate(-14 -4)"/>`+[[96,22,6],[112,40,4],[118,90,3.6],[28,110,3.2],[84,10,3]].map(([x,y,r],i)=>s5(x,y,r,o[0],o[2],.4)).join('')}),
 butterfly:(o,id)=>{const bf=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C-7-17-20-17-18-5S-4 3 0 0ZM0 0C7-17 20-17 18-5S4 3 0 0ZM0 1C-6 3-15 7-12 14S-2 10 0 2ZM0 1C6 3 15 7 12 14S2 10 0 2Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".7"/><circle cx="-10" cy="-7" r="2.5" fill="#fff" opacity=".7"/><circle cx="10" cy="-7" r="2.5" fill="#fff" opacity=".7"/><rect x="-1.2" y="-10" width="2.4" height="22" rx="1.2" fill="${o[2]}"/></g>`;return {front:bf(70,24,1,0)+bf(26,108,.6,-25)+bf(116,100,.55,20)}},
 rainbow:(o,id)=>({front:[[-40,52],[200,50],[150,52],[20,52],[95,52],[260,52]].map(([a,r],i)=>{const [x,y]=pol(a,r);return s4(x,y,i%2?3.4:5.5,'#fff')}).join('')}),
 phoenix:(o,id)=>{const w=[0,1,2,3,4].map(k=>`<path d="M0 0C-8 -5 -20 -6 ${-32+k*2} ${-2-k}C-20 4 -8 4 0 0Z" fill="url(#${id}o)" stroke="${o[2]}" stroke-width=".6" transform="translate(36 74) rotate(${5+k*16})"/>`).join('');return {back:`<g>${w}</g><g transform="translate(140 0) scale(-1 1)">${w}</g>`+[...Array(7)].map((_,i)=>flameAt(-150+i*20,41,.9,id)).join('')}}
};

/** 140 × 140 viewBox; the photo sits in the circle r 31.5 at (70, 76). lite = ring only (small avatars). */
function frameSvg(p, id, lite) {
  const o = p.o;
  const orn = lite ? {} : ORN[p.orn](o, id, p);
  return `<svg viewBox="0 0 140 140"><defs>${LG(id + 'r', p.ring)}${LG(id + 'o', [o[0], o[1], o[2]], 0.3, 1)}${LG(id + 'f', ['#dc2626', '#f97316', '#facc15'], 0, 1)}${RG(id + 'g', [p.glow, 'rgba(0,0,0,0)'], 0.5, 0.5, 0.5)}</defs>${lite ? '' : `<path d="M4 76a66 66 0 1 0 132 0a66 66 0 1 0-132 0ZM38.5 76a31.5 31.5 0 1 0 63 0a31.5 31.5 0 1 0-63 0Z" fill-rule="evenodd" fill="url(#${id}g)" opacity=".75"/>`}${orn.back || ''}<circle cx="70" cy="76" r="38" fill="none" stroke="url(#${id}r)" stroke-width="11"/><circle cx="70" cy="76" r="43.6" fill="none" stroke="${p.ring[0]}" stroke-width="1" opacity=".9"/><circle cx="70" cy="76" r="32.4" fill="none" stroke="${p.ring[p.ring.length - 2]}" stroke-width="1.3"/>${p.beads ? [...Array(24)].map((_, i) => { const [x, y] = pol(i * 15, 38); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.3" fill="${p.beads}"/>`; }).join('') : ''}${orn.front || ''}</svg>`;
}

export const PHOTO_FRAMES: { key: string; code: string; spec: any }[] = [
  { key: 'F01', code: 'F01', spec: {"ring":["#fff7cf","#f5b700","#8a5a00","#ffe27a","#b45309"],"o":["#fff7cf","#f5b700","#7a4a00"],"orn":"crown","glow":"rgba(245,183,0,.55)","beads":"#fff7cf"} }, // Gold Crown
  { key: 'F03', code: 'F03', spec: {"ring":["#fde68a","#f97316","#991b1b","#f59e0b","#7f1d1d"],"o":["#fde68a","#f97316","#7f1d1d"],"orn":"flame","glow":"rgba(249,115,22,.6)"} }, // Flame
  { key: 'F04', code: 'F04', spec: {"ring":["#ffffff","#cbd5e1","#64748b","#f1f5f9","#94a3b8"],"o":["#ffffff","#a5f3fc","#0e7490"],"orn":"diamond","glow":"rgba(165,243,252,.6)","beads":"#e0f2fe"} }, // Diamond
  { key: 'F11', code: 'F11', spec: {"ring":["#fff7cf","#facc15","#a16207","#fde68a","#854d0e"],"o":["#fff7cf","#facc15","#854d0e"],"orn":"stars","glow":"rgba(250,204,21,.55)"} }, // Star Halo
  { key: 'F13', code: 'F13', spec: {"ring":["#f0f9ff","#7dd3fc","#0369a1","#e0f2fe","#0c4a6e"],"o":["#ffffff","#bae6fd","#0369a1"],"orn":"icecrown","glow":"rgba(125,211,252,.6)"} }, // Ice Crown
  { key: 'F14', code: 'F14', spec: {"ring":["#c4b5fd","#7c3aed","#1e1b4b","#ec4899","#312e81"],"o":["#f0abfc","#a855f7","#4c1d95"],"orn":"galaxy","glow":"rgba(168,85,247,.6)"} }, // Galaxy
  { key: 'F16', code: 'F16', spec: {"ring":["#ffe4e6","#f6cbb7","#b76e79","#fbcfe8","#7f3b45"],"o":["#fecdd3","#f43f5e","#881337"],"orn":"heart","glow":"rgba(244,114,182,.55)"} }, // Rose Gold Heart
  { key: 'F19', code: 'F19', spec: {"ring":["#fff7cf","#fbbf24","#b45309","#fde68a","#92400e"],"o":["#fef3c7","#f59e0b","#92400e"],"orn":"sun","glow":"rgba(251,191,36,.6)"} }, // Sun Rays
  { key: 'F21', code: 'F21', spec: {"ring":["#fff7cf","#f5b700","#8a5a00","#ffe27a","#b45309"],"o":["#ffffff","#fde68a","#b45309"],"orn":"wings","glow":"rgba(253,230,138,.6)"} }, // Royal Wings
  { key: 'F22', code: 'F22', spec: {"ring":["#fff7cf","#eab308","#854d0e","#fde68a","#713f12"],"o":["#fef9c3","#ca8a04","#713f12"],"orn":"laurel","glow":"rgba(202,138,4,.5)"} }, // Golden Laurel
  { key: 'F23', code: 'F23', spec: {"ring":["#fff","#fce7f3","#be185d","#fbcfe8","#9d174d"],"o":["#fdf2f8","#f472b6","#9d174d"],"orn":"lotus","glow":"rgba(244,114,182,.5)"} }, // Lotus Bloom
  { key: 'F25', code: 'F25', spec: {"ring":["#fecdd3","#e11d48","#4c0519","#fb7185","#881337"],"o":["#fff7cf","#f5b700","#7a4a00"],"orn":"crown","jewels":["#e11d48","#be123c","#e11d48"],"glow":"rgba(225,29,72,.55)","beads":"#fda4af"} }, // Ruby Crown
  { key: 'F26', code: 'F26', spec: {"ring":["#a7f3d0","#10b981","#064e3b","#6ee7b7","#065f46"],"o":["#fff7cf","#f5b700","#7a4a00"],"orn":"crown","jewels":["#10b981","#047857","#10b981"],"glow":"rgba(16,185,129,.55)","beads":"#a7f3d0"} }, // Emerald Crown
  { key: 'F27', code: 'F27', spec: {"ring":["#e0f2fe","#22d3ee","#1d4ed8","#a5f3fc","#1e3a8a"],"o":["#fef9c3","#facc15","#a16207"],"orn":"thunder","glow":"rgba(34,211,238,.6)"} }, // Thunder
  { key: 'F28', code: 'F28', spec: {"ring":["#e2e8f0","#64748b","#0f172a","#cbd5e1","#1e293b"],"o":["#fef9c3","#facc15","#a16207"],"orn":"moon","glow":"rgba(148,163,184,.5)"} }, // Moon & Stars
  { key: 'F29', code: 'F29', spec: {"ring":["#f5f3ff","#c4b5fd","#6d28d9","#e9d5ff","#4c1d95"],"o":["#fbcfe8","#ec4899","#701a75"],"orn":"butterfly","glow":"rgba(196,181,253,.6)"} }, // Butterfly
  { key: 'F31', code: 'F31', spec: {"ring":["#fde68a","#f97316","#991b1b","#f59e0b","#7f1d1d"],"o":["#fef3c7","#f97316","#991b1b"],"orn":"phoenix","glow":"rgba(220,38,38,.6)"} }, // Phoenix
  { key: 'F32', code: 'F32', spec: {"ring":["#ef4444","#f97316","#facc15","#22c55e","#3b82f6","#a855f7"],"o":["#fff","#fff","#fff"],"orn":"rainbow","glow":"rgba(255,255,255,.4)"} }, // Rainbow Halo
];
// Theme packs: rings F40… (drawn by theme/packArt).
THEME_PACKS.forEach((p, i) => PHOTO_FRAMES.push({ key: packFrameCode(i), code: packFrameCode(i), spec: { pack: i } }));
export const FRAME_NAMES: Record<string, string> = {
  F01: 'goldCrown',
  F03: 'flame',
  F04: 'diamond',
  F11: 'starHalo',
  F13: 'iceCrown',
  F14: 'galaxy',
  F16: 'roseGoldHeart',
  F19: 'sunRays',
  F21: 'royalWings',
  F22: 'goldenLaurel',
  F23: 'lotusBloom',
  F25: 'rubyCrown',
  F26: 'emeraldCrown',
  F27: 'thunder',
  F28: 'moonAndStars',
  F29: 'butterfly',
  F31: 'phoenix',
  F32: 'rainbowHalo',
  ...Object.fromEntries(THEME_PACKS.map((p, i) => [packFrameCode(i), `pk_${p.id}`])),
};
export const isPhotoFrame = (k: string | null | undefined): k is string => !!k && PHOTO_FRAMES.some((f) => f.code === k);

const cache = new Map<string, string>();
export function frameXml(code: string, lite = false): string | null {
  const ck = code + (lite ? 'l' : '');
  const hit = cache.get(ck);
  if (hit) return hit;
  const f = PHOTO_FRAMES.find((x) => x.code === code);
  if (!f) return null;
  const xml = f.spec.pack != null ? packRingXml(f.spec.pack, lite) : frameSvg(f.spec, 'fr' + ck, lite);
  cache.set(ck, xml);
  return xml;
}

/** "a5|F01|G03" → { avatar: 'a5', frame: 'F01', badge: 'G03' } (ring and name badge both optional). */
export function splitAvatarKey(k: string | null | undefined): { avatar: string; frame: string | null; badge: string | null; back: string | null; theme: string | null } {
  const [avatar, ...rest] = String(k ?? 'a1').split('|');
  const frame = rest.find((x) => x.startsWith('F')) ?? null;
  const badge = rest.find((x) => /^G[0-9]{2}$/.test(x)) ?? null;
  // Show card back's store code (K.. or a pack's PK..), after a B.
  const back = rest.find((x) => /^B(K|PK)[0-9]{2}$/.test(x))?.slice(1) ?? null;
  // The owner's app theme (letter avatars only, '|T<key>' since 2026-12-29), so others see the letter in that theme.
  const theme = rest.find((x) => /^T[A-Za-z0-9_]{1,40}$/.test(x))?.slice(1) ?? null;
  return { avatar: avatar || 'a1', frame: isPhotoFrame(frame) ? frame : null, badge, back, theme };
}
