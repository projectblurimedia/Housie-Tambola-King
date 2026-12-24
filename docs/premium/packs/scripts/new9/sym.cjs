// Theme symbols, drawn round (0,0) in about a 32-unit box. g = gradient id prefix.
const S = {};
S.lotus = (g) => `<g>${[-60,-30,0,30,60].map(a=>`<path d="M0 6 C-6 -2 -5 -12 0 -18 C5 -12 6 -2 0 6Z" transform="rotate(${a} 0 6)" fill="url(#${g}a)" stroke="${'#7a2e4f'}" stroke-width=".6"/>`).join('')}<ellipse cx="0" cy="8" rx="13" ry="3" fill="url(#${g}b)"/><circle cx="0" cy="2" r="2.4" fill="#FFE27A"/></g>`;
S.feather = (g) => `<g><path d="M0 18 C-1 4 -9 -6 0 -18 C9 -6 1 4 0 18Z" fill="url(#${g}b)"/><ellipse cx="0" cy="-6" rx="6.5" ry="8" fill="#0E7490"/><ellipse cx="0" cy="-6" rx="4.4" ry="5.6" fill="#22D3EE"/><ellipse cx="0" cy="-5.5" rx="2.6" ry="3.4" fill="#1E3A8A"/><ellipse cx="-.6" cy="-6.6" rx=".9" ry="1.2" fill="#fff" opacity=".8"/><path d="M0 18 L0 -14" stroke="#FFE27A" stroke-width=".8"/></g>`;
S.ruby = (g) => `<g><path d="M-14 -5 L-8 -13 L8 -13 L14 -5 L0 15Z" fill="url(#${g}a)" stroke="#FFE27A" stroke-width="1.2"/><path d="M-14 -5 L14 -5 M-8 -13 L-4 -5 L0 15 M8 -13 L4 -5 L0 15 M-4 -5 L0 -13 L4 -5" stroke="#FFD1DC" stroke-width=".6" fill="none" opacity=".8"/><path d="M-8 -11 L-3 -11 L-5 -7Z" fill="#fff" opacity=".7"/></g>`;
S.pearl = (g) => `<g><circle r="13" fill="url(#${g}a)"/><circle cx="-4.5" cy="-5" r="4" fill="#fff" opacity=".85"/><circle r="13" fill="none" stroke="#E8D9B0" stroke-width="1"/></g>`;
S.chip = (g) => `<g><rect x="-10" y="-10" width="20" height="20" rx="3" fill="#0B0F1A" stroke="url(#${g}a)" stroke-width="1.8"/>${[-6,0,6].map(v=>`<path d="M${v} -10 V-15 M${v} 10 V15 M-10 ${v} H-15 M10 ${v} H15" stroke="url(#${g}a)" stroke-width="1.4"/>`).join('')}<rect x="-5" y="-5" width="10" height="10" rx="1.5" fill="url(#${g}a)"/></g>`;
S.aurora = (g) => `<g><path d="M0 -16 L3.2 -3.2 L16 0 L3.2 3.2 L0 16 L-3.2 3.2 L-16 0 L-3.2 -3.2Z" fill="url(#${g}a)"/><path d="M0 -9 L1.6 -1.6 L9 0 L1.6 1.6 L0 9 L-1.6 1.6 L-9 0 L-1.6 -1.6Z" fill="#fff" opacity=".9" transform="rotate(45)"/></g>`;
S.flame = (g) => `<g><path d="M0 16 C-11 13 -12 2 -5 -6 C-4 -1 -1 0 0 -2 C-2 -9 2 -14 4 -17 C5 -9 13 -4 11 6 C10 12 5 16 0 16Z" fill="url(#${g}a)"/><path d="M0 14 C-5 12 -6 5 -1 0 C0 4 3 4 3 2 C6 6 5 12 0 14Z" fill="#FFF3B0"/></g>`;
S.jelly = (g) => `<g><path d="M-12 0 C-12 -9 -6 -14 0 -14 C6 -14 12 -9 12 0 C8 2 -8 2 -12 0Z" fill="url(#${g}a)" opacity=".95"/>${[-8,-4,0,4,8].map(x=>`<path d="M${x} 1 C${x-2} 6 ${x+2} 10 ${x} 16" stroke="#7DF9FF" stroke-width="1.2" fill="none" opacity=".85"/>`).join('')}<ellipse cx="-4" cy="-8" rx="3" ry="2" fill="#fff" opacity=".6"/></g>`;
S.tiger = (g) => `<g><circle r="14" fill="url(#${g}a)"/>${['M-14 -4 Q-7 -2 -9 4','M14 -4 Q7 -2 9 4','M-6 -14 Q-3 -8 -6 -4','M6 -14 Q3 -8 6 -4','M0 -14 L0 -8','M-12 8 Q-6 6 -6 11','M12 8 Q6 6 6 11'].map(d=>`<path d="${d}" stroke="#1A0E05" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join('')}<circle cx="-5" cy="-1" r="1.8" fill="#1A0E05"/><circle cx="5" cy="-1" r="1.8" fill="#1A0E05"/><path d="M-3 5 L3 5 L0 8Z" fill="#1A0E05"/></g>`;
S.dragon = (g) => `<g><path d="M-14 6 C-10 -10 8 -14 12 -4 C14 2 8 6 4 2 C2 -2 -4 -2 -6 4 C-8 10 -2 14 6 12" fill="none" stroke="url(#${g}a)" stroke-width="4.5" stroke-linecap="round"/><circle cx="10" cy="-6" r="1.4" fill="#FFE27A"/>${[-11,-6,0,5].map((x,i)=>`<path d="M${x} ${[-2,-9,-11,-9][i]} l-2 -4 l4 1z" fill="#FFE27A"/>`).join('')}</g>`;
S.diya = (g) => `<g><path d="M-14 4 Q0 18 14 4 Q0 9 -14 4Z" fill="url(#${g}a)" stroke="#7C2D12" stroke-width=".8"/><path d="M0 3 C-4 -2 -3 -9 0 -15 C3 -9 4 -2 0 3Z" fill="#FDBA74"/><path d="M0 2 C-2 -1 -1.5 -5 0 -9 C1.5 -5 2 -1 0 2Z" fill="#FFF7D6"/></g>`;
S.dome = (g) => `<g><path d="M-12 14 V2 C-12 -8 -6 -12 0 -16 C6 -12 12 -8 12 2 V14Z" fill="url(#${g}a)" stroke="#B88A2E" stroke-width="1"/><path d="M0 -16 V-20" stroke="#D4A017" stroke-width="1.4"/><circle cx="0" cy="-21" r="1.6" fill="#D4A017"/><path d="M-5 14 V5 C-5 1 5 1 5 5 V14" fill="#1F1A14" opacity=".6"/></g>`;
S.sakura = (g) => `<g>${[0,72,144,216,288].map(a=>`<path d="M0 0 C-6 -6 -5 -13 0 -15 L1.5 -12.5 L3 -15 C7 -12 6 -6 0 0Z" transform="rotate(${a})" fill="url(#${g}a)"/>`).join('')}<circle r="2.6" fill="#BE185D"/>${[0,72,144,216,288].map(a=>`<circle cx="0" cy="-5" r=".9" fill="#FDE68A" transform="rotate(${a+36})"/>`).join('')}</g>`;
S.crownR = (g) => `<g><path d="M-15 8 L-13 -8 L-6 0 L0 -12 L6 0 L13 -8 L15 8Z" fill="url(#${g}a)" stroke="#7A3E2B" stroke-width=".7"/><rect x="-15" y="8" width="30" height="5" rx="1.5" fill="url(#${g}a)"/><circle cx="0" cy="-12" r="2" fill="#FFF"/><circle cx="-13" cy="-8" r="1.5" fill="#fff"/><circle cx="13" cy="-8" r="1.5" fill="#fff"/></g>`;
S.bolt = (g) => `<g><path d="M4 -17 L-10 3 L-1 3 L-5 17 L10 -4 L1 -4Z" fill="url(#${g}a)" stroke="#E0F2FE" stroke-width=".8"/></g>`;
S.sun = (g) => `<g>${Array.from({length:12},(_,i)=>`<path d="M0 -16 L2 -10 L-2 -10Z" transform="rotate(${i*30})" fill="url(#${g}a)"/>`).join('')}<circle r="8" fill="url(#${g}a)"/><path d="M-14 10 Q-6 5 0 9 Q6 13 14 8 L14 14 L-14 14Z" fill="#7C2D12" opacity=".9"/></g>`;
S.mask = (g) => `<g><path d="M-16 -4 C-12 -10 -4 -8 0 -4 C4 -8 12 -10 16 -4 C15 6 6 9 0 4 C-6 9 -15 6 -16 -4Z" fill="url(#${g}a)" stroke="#FFE27A" stroke-width="1"/><ellipse cx="-7" cy="-1" rx="3.6" ry="2.4" fill="#120518"/><ellipse cx="7" cy="-1" rx="3.6" ry="2.4" fill="#120518"/><path d="M10 -8 C14 -16 18 -16 20 -18" stroke="#C084FC" stroke-width="2" fill="none"/></g>`;
S.firefly = (g) => `<g><circle cx="0" cy="3" r="9" fill="#FDE047" opacity=".25"/><circle cx="0" cy="3" r="5" fill="url(#${g}a)"/><ellipse cx="-5" cy="-4" rx="5" ry="3" fill="#ECFCCB" opacity=".75" transform="rotate(-30 -5 -4)"/><ellipse cx="5" cy="-4" rx="5" ry="3" fill="#ECFCCB" opacity=".75" transform="rotate(30 5 -4)"/><circle cx="0" cy="-7" r="2.4" fill="#14532D"/></g>`;
S.glass = (g) => `<g><path d="M-7 -15 H7 L5 0 C4 4 -4 4 -5 0Z" fill="url(#${g}a)" stroke="#FFF1B8" stroke-width=".8"/><path d="M0 3 V13 M-6 14 H6" stroke="#FFF1B8" stroke-width="1.6" stroke-linecap="round"/>${[[-2,-9],[2,-6],[-1,-3],[3,-12]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".9" fill="#fff"/>`).join('')}</g>`;
S.panther = (g) => `<g><path d="M-13 -12 L-9 -3 M13 -12 L9 -3" stroke="url(#${g}a)" stroke-width="3" stroke-linecap="round"/><path d="M-12 -4 C-12 -12 12 -12 12 -4 C12 8 6 14 0 14 C-6 14 -12 8 -12 -4Z" fill="#0B0614" stroke="url(#${g}a)" stroke-width="1.6"/><path d="M-7 -1 L-3 1 L-7 2Z M7 -1 L3 1 L7 2Z" fill="#A3E635"/><path d="M-2 7 L2 7 L0 9Z" fill="url(#${g}a)"/></g>`;
S.emerald = (g) => `<g><path d="M-8 -14 H8 L14 -8 V8 L8 14 H-8 L-14 8 V-8Z" fill="url(#${g}a)" stroke="#FFE27A" stroke-width="1.3"/><path d="M-4 -8 H4 L8 -4 V4 L4 8 H-4 L-8 4 V-4Z" fill="#34D399" opacity=".6"/><path d="M-8 -14 L-4 -8 M8 -14 L4 -8 M14 8 L8 4 M-14 8 L-8 4" stroke="#D1FAE5" stroke-width=".6"/></g>`;
module.exports = S;

// ---- premium redraws (2026-12-24) ----
// Rose Gold Luxe: a solitaire diamond ring in rose gold
S.solitaire = (g) => `<g><circle cx="0" cy="5" r="10.5" fill="none" stroke="url(#${g}a)" stroke-width="3.6"/><circle cx="0" cy="5" r="10.5" fill="none" stroke="#FFE4E6" stroke-width=".7" opacity=".8" transform="translate(-.6 -.6)"/>
<path d="M-4.5 -6 L-2.5 -9 H2.5 L4.5 -6 L2 -4.5 H-2Z" fill="url(#${g}a)" stroke="#6B3A30" stroke-width=".5"/>
<path d="M-9 -15 L-5.5 -19 H5.5 L9 -15 L0 -5Z" fill="#F8FAFC" stroke="#94A3B8" stroke-width=".6"/><path d="M-9 -15 H9 M-5.5 -19 L-3 -15 L0 -5 M5.5 -19 L3 -15 L0 -5 M-3 -15 L0 -19 L3 -15" stroke="#CBD5E1" stroke-width=".5" fill="none"/>
<path d="M-6 -17.5 L-3.5 -17.5 L-5 -15.5Z" fill="#fff"/><path d="M11 -18 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1z" fill="#fff"/></g>`;
// Diwali: a brass diya with an engraved band and a layered glowing flame
S.diya2 = (g) => `<g><ellipse cx="0" cy="-6" rx="9" ry="11" fill="#FDE68A" opacity=".22"/><ellipse cx="0" cy="-6" rx="5.5" ry="8" fill="#FDBA74" opacity=".35"/>
<path d="M0 1 C-5 -3 -4.5 -10 0 -17 C4.5 -10 5 -3 0 1Z" fill="url(#${g}a)"/><path d="M0 0 C-2.6 -2.5 -2.2 -7 0 -11 C2.2 -7 2.6 -2.5 0 0Z" fill="#FFF7D6"/>
<path d="M-16 2 Q-15 13 0 14 Q15 13 16 2 Q12 4 14 0 L-14 0 Q-12 4 -16 2Z" fill="url(#${g}b)" stroke="#7C2D12" stroke-width=".7"/>
<path d="M-14 3.5 Q0 6.5 14 3.5" stroke="#FEF3C7" stroke-width=".8" fill="none"/>${[-10, -5, 0, 5, 10].map((x) => `<circle cx="${x}" cy="${8 + Math.abs(x) * -.12}" r=".9" fill="#FEF3C7"/>`).join('')}
<ellipse cx="0" cy="16" rx="7" ry="1.8" fill="#7C2D12" opacity=".7"/><path d="M-16 2 L-19 -1 L-15 0Z" fill="url(#${g}b)"/></g>`;
// Molten Lava: a layered flame with a white-hot core and embers
S.flame2 = (g) => `<g><path d="M0 17 C-13 14 -15 1 -7 -8 C-6 -2 -3 -1 -2 -3 C-4 -11 1 -16 4 -19 C5 -11 15 -6 13 5 C12 12 6 17 0 17Z" fill="url(#${g}b)"/>
<path d="M0 15 C-9 13 -10 4 -5 -3 C-4 1 -1 2 0 0 C-1 -6 2 -10 4 -12 C5 -6 11 -2 9 6 C8 11 4 15 0 15Z" fill="url(#${g}a)"/>
<path d="M0 13 C-5 12 -5.5 6 -2 2 C-1 4 1 4 1.5 2.5 C3.5 5 4.5 11 0 13Z" fill="#FFF7D6"/>
<circle cx="-10" cy="-12" r="1.2" fill="#FDE047"/><circle cx="11" cy="-14" r=".9" fill="#FED7AA"/><circle cx="14" cy="-6" r=".7" fill="#FDE047"/></g>`;
// Deep Glow: a glowing jellyfish with frills, inner light and flowing tentacles
S.jelly2 = (g) => `<g><ellipse cx="0" cy="-4" rx="16" ry="13" fill="#7DF9FF" opacity=".16"/>
${[-9, -5, -1, 3, 7].map((x, i) => `<path d="M${x} 0 C${x - 3} 6 ${x + 3} 10 ${x} 15 C${x - 2} 18 ${x + 1} 20 ${x - 1} 22" stroke="${i % 2 ? '#C4B5FD' : '#7DF9FF'}" stroke-width="${i % 2 ? 1 : 1.4}" fill="none" stroke-linecap="round" opacity=".9"/>`).join('')}
<path d="M-13 0 C-13 -10 -7 -15 0 -15 C7 -15 13 -10 13 0 C10 2 7 -1 4 1.5 C1 -1 -1 -1 -4 1.5 C-7 -1 -10 2 -13 0Z" fill="url(#${g}a)"/>
<path d="M-9 -2 C-9 -9 -4 -12 0 -12 C4 -12 9 -9 9 -2" fill="none" stroke="#E0F2FE" stroke-width=".8" opacity=".7"/>
<ellipse cx="0" cy="-6" rx="5" ry="3.5" fill="#F0ABFC" opacity=".55"/><ellipse cx="-4" cy="-10" rx="3" ry="1.6" fill="#fff" opacity=".7"/>
${[[-11, 8], [10, 12], [-6, 19], [7, 3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#E0F2FE"/>`).join('')}</g>`;
// Peacock Royale: a real peacock-feather eye with barbs and iridescent rings
S.feather2 = (g) => `<g transform="rotate(-18)"><path d="M0 19 C-6 12 -12 2 -10 -10 C-8 -18 8 -18 10 -10 C12 2 6 12 0 19Z" fill="#0F766E" opacity=".55"/><path d="M0 19 V-18" stroke="#FDE68A" stroke-width="1"/>
${Array.from({ length: 14 }, (_, i) => { const y = 16 - i * 2.4, w = 3 + Math.sin((i / 13) * Math.PI) * 9; return `<path d="M0 ${y} Q${-w * .6} ${y - 2} ${-w} ${y - 4.5} M0 ${y} Q${w * .6} ${y - 2} ${w} ${y - 4.5}" stroke="${i > 8 ? '#34D399' : '#0D9488'}" stroke-width=".8" fill="none" opacity=".95"/>`; }).join('')}
<ellipse cx="0" cy="-7" rx="8.5" ry="10.5" fill="#15803D"/><ellipse cx="0" cy="-7" rx="7" ry="9" fill="#EAB308"/><ellipse cx="0" cy="-6.5" rx="5.6" ry="7.2" fill="#0E7490"/>
<ellipse cx="0" cy="-6" rx="4" ry="5.2" fill="#1D4ED8"/><path d="M0 -10.5 C-3 -9 -3 -3 0 -1.5 C3 -3 3 -9 0 -10.5Z" fill="#0B1E5B"/><ellipse cx="-1" cy="-8" rx="1" ry="1.5" fill="#fff" opacity=".75"/></g>`;

// ---- round 3 (2026-12-24) ----
// Molten Lava: a tall royal flame — three tongues, a white-hot heart, a soft halo and rising sparks
S.flame3 = (g) => `<g><ellipse cx="0" cy="2" rx="15" ry="18" fill="#F97316" opacity=".18"/><ellipse cx="0" cy="4" rx="10" ry="13" fill="#FDE047" opacity=".14"/>
<path d="M-1 19 C-14 16 -16 4 -10 -4 C-10 1 -8 3 -6 2 C-9 -6 -5 -12 -2 -15 C-3 -9 0 -7 1 -9 C1 -15 4 -19 7 -21 C6 -13 14 -9 14 1 C14 11 7 19 -1 19Z" fill="url(#${g}b)"/>
<path d="M-1 17 C-10 14 -11 6 -7 0 C-6 4 -4 5 -3 4 C-5 -2 -2 -7 0 -9 C0 -4 3 -3 4 -5 C5 -9 7 -12 9 -13 C9 -7 12 -3 11 4 C10 11 5 17 -1 17Z" fill="url(#${g}a)"/>
<path d="M0 16 C-6 14 -6.5 8 -3.5 4 C-2.5 6.5 -1 7 0 5.5 C0 3 1.5 1 3 0 C3 4 6 6 5.5 10 C5 14 3 16 0 16Z" fill="#FFF7D6"/><ellipse cx="0" cy="12" rx="2.4" ry="3" fill="#fff"/>
${[[-9, -14, 1.2], [10, -19, 1], [13, -8, .8], [-12, -6, .7], [4, -24, .9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FDE047"/><circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="#FDBA74" opacity=".25"/>`).join('')}</g>`;
// Deep Glow: a glowing nautilus shell with a pearl of light at its mouth
S.nautilus = (g) => {
  // log spiral chambers
  let ch = '';
  for (let i = 0; i < 9; i++) { const a = -i * .62, r1 = 15 * Math.exp(-i * .2), r2 = 15 * Math.exp(-(i + 1) * .2); ch += `<path d="M${(Math.cos(a) * r1).toFixed(2)} ${(Math.sin(a) * r1).toFixed(2)} Q0 0 ${(Math.cos(a - .62) * r2).toFixed(2)} ${(Math.sin(a - .62) * r2).toFixed(2)}" stroke="#E0F2FE" stroke-width="${(.9 - i * .07).toFixed(2)}" fill="none" opacity=".75"/>`; }
  return `<g transform="translate(1 0)"><circle r="17" fill="#7DF9FF" opacity=".12"/><path d="M15 0 C15 9 8 16 -1 16 C-10 16 -16 9 -16 0 C-16 -9 -9 -15 0 -15 C6 -15 11 -11 12 -6 C9 -10 3 -11 -1 -9 C-6 -7 -8 -1 -6 4 C-4 8 1 9 5 7 C9 5 11 2 11 -1 C13 0 15 -1 15 0Z" fill="url(#${g}a)"/>
${ch}<path d="M-16 0 C-16 -9 -9 -15 0 -15" stroke="#fff" stroke-width="1.1" fill="none" opacity=".7"/>
<circle cx="13" cy="5" r="3.6" fill="#F0ABFC" opacity=".45"/><circle cx="13" cy="5" r="2.3" fill="#fff"/><circle cx="12.2" cy="4.2" r=".8" fill="#E0F2FE"/>
${[[-12, 13, .9], [17, -10, .8], [-4, -19, .7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#E0F2FE" stroke-width=".5"/>`).join('')}</g>`;
};
// (round 3b) a solid flame without gaps, and a clearer nautilus
S.flame3 = (g) => `<g><ellipse cx="0" cy="4" rx="16" ry="18" fill="#FB923C" opacity=".16"/>
<path d="M0 20 C-13 20 -16 8 -12 -2 C-10 -8 -6 -10 -5 -17 C-1 -13 0 -9 0 -7 C2 -13 5 -19 9 -23 C10 -15 15 -9 14 4 C13 14 8 20 0 20Z" fill="url(#${g}b)" stroke="#7F1D1D" stroke-width=".6"/>
<path d="M0 18 C-9 18 -11 9 -8 3 C-6 -1 -4 -3 -3 -8 C0 -5 1 -2 1 0 C3 -5 5 -9 7 -12 C8 -5 11 -1 10 7 C9 14 5 18 0 18Z" fill="url(#${g}a)"/>
<path d="M0 17 C-5 17 -6 11 -4 7 C-3 5 -2 4 -1.5 1.5 C.5 3 1.5 5 1.5 6.5 C3 5 4 3.5 5 2 C6 6 7 9 6 12 C5 15 3 17 0 17Z" fill="#FFF7D6"/><ellipse cx="0" cy="13" rx="2.2" ry="2.8" fill="#fff"/>
<path d="M-8 4 C-9 -2 -6 -5 -5 -10" stroke="#FFF7D6" stroke-width=".8" fill="none" opacity=".6"/>
${[[-10, -15, 1.3], [12, -18, 1.1], [15, -6, .9], [-14, -5, .8], [5, -27, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="#FEF08A" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFFBEB"/>`).join('')}</g>`;
S.nautilus = (g) => {
  let st = '';
  for (let i = 0; i < 8; i++) { const a = -2.6 + i * .62; st += `<path d="M-4 1 Q${(-4 + Math.cos(a + .5) * 9).toFixed(1)} ${(1 + Math.sin(a + .5) * 9).toFixed(1)} ${(-2 + Math.cos(a) * 16).toFixed(1)} ${(Math.sin(a) * 16).toFixed(1)}" stroke="#7C3AED" stroke-width="1.6" fill="none" opacity=".55"/>`; }
  return `<g><circle cx="0" cy="0" r="19" fill="#22D3EE" opacity=".12"/><clipPath id="${g}nc"><circle cx="-2" cy="0" r="15"/></clipPath>
<circle cx="-2" cy="0" r="15" fill="url(#${g}a)"/><g clip-path="url(#${g}nc)">${st}</g>
<path d="M-4 1 m0 -4.5 a4.5 4.5 0 1 1 -4.2 6 a3 3 0 1 1 3.5 -3.4" stroke="#E0F2FE" stroke-width="1.2" fill="none"/>
<path d="M7 -12 C17 -8 18 9 8 14 C12 6 12 -4 7 -12Z" fill="#0B1E3A" stroke="#E0F2FE" stroke-width=".8"/>
<circle cx="12" cy="1" r="4.2" fill="#F0ABFC" opacity=".4"/><circle cx="12" cy="1" r="2.6" fill="#fff"/><circle cx="11.2" cy=".2" r=".9" fill="#E0F2FE"/>
<path d="M-15 -5 C-13 -12 -7 -15 -1 -15" stroke="#fff" stroke-width="1.2" fill="none" opacity=".75"/>
${[[-14, 13, 1], [18, -12, .9], [-6, -19, .8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#E0F2FE" stroke-width=".5"/>`).join('')}</g>`;
};
// Deep Glow: a glowing pearl in an open shell
S.pearlshell = (g) => {
  const ribs = (y0, up) => Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (.1 + i * .1); const x = -Math.cos(a) * 15, y = y0 + (up ? -1 : 1) * Math.sin(a) * 13; return `<path d="M0 ${y0} L${x.toFixed(1)} ${y.toFixed(1)}" stroke="#E0F2FE" stroke-width=".6" opacity=".6"/>`; }).join('');
  return `<g><ellipse cx="0" cy="2" rx="18" ry="16" fill="#7DF9FF" opacity=".13"/>
<path d="M-16 -1 C-14 -14 -6 -19 0 -19 C6 -19 14 -14 16 -1 C8 -5 -8 -5 -16 -1Z" fill="url(#${g}a)" stroke="#E0F2FE" stroke-width=".7"/>${ribs(-2, true)}
<path d="M-16 4 C-14 15 -6 18 0 18 C6 18 14 15 16 4 C8 8 -8 8 -16 4Z" fill="url(#${g}b)" stroke="#E0F2FE" stroke-width=".7"/>${ribs(5, false)}
<path d="M-16 4 C-8 8 8 8 16 4 C8 2 -8 2 -16 4Z" fill="#0B1E3A"/>
<circle cx="0" cy="2" r="9" fill="#F0ABFC" opacity=".3"/><circle cx="0" cy="2" r="5.6" fill="url(#${g}pl)"/><circle cx="-1.8" cy=".2" r="1.6" fill="#fff"/>
<defs><radialGradient id="${g}pl" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#F5E1FF"/><stop offset="1" stop-color="#C4B5FD"/></radialGradient></defs>
${[[-14, -16, 1], [16, -14, .8], [12, 18, .7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#E0F2FE" stroke-width=".5"/>`).join('')}</g>`;
};

// owner's picks from the 200-symbol gallery (2026-12-24)
const S50 = require('./sym50.cjs');
for (const code of ['P41', 'D02', 'D147', 'F03', 'F04', 'O51', 'B38', 'B66', 'B71', 'R34']) S[code.toLowerCase()] = (g) => S50.symbol(code, g + 'q');
// Pure Black: a platinum chess king with a black diamond (2026-12-24)
S.king = (g) => `<g><ellipse cy="14" rx="16" ry="9" fill="#fff" opacity=".07"/><path d="M-11 18 H11 L9 12 H-9Z" fill="url(#${g}a)" stroke="#000" stroke-width=".6"/><rect x="-12" y="17" width="24" height="3.4" rx="1.4" fill="url(#${g}a)" stroke="#000" stroke-width=".5"/><path d="M-7.5 12 C-7.5 4 -5.5 -3 -4.2 -8 H4.2 C5.5 -3 7.5 4 7.5 12Z" fill="url(#${g}a)" stroke="#000" stroke-width=".6"/><path d="M-4.6 10 C-4.6 4 -3.4 -2 -2.6 -6" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" fill="none" stroke-linecap="round"/><rect x="-7" y="-11" width="14" height="3.4" rx="1.2" fill="url(#${g}a)" stroke="#000" stroke-width=".5"/><path d="M-5.5 -11 C-6.5 -16 6.5 -16 5.5 -11Z" fill="url(#${g}a)" stroke="#000" stroke-width=".5"/><path d="M-1.3 -22 H1.3 V-19 H4.2 V-16.6 H1.3 V-14.4 H-1.3 V-16.6 H-4.2 V-19 H-1.3Z" fill="url(#${g}a)" stroke="#000" stroke-width=".5"/><path d="M0 0 L3.2 3.4 L0 7 L-3.2 3.4Z" fill="#0A0A0A" stroke="#E5E7EB" stroke-width=".8"/><path d="M0 0 L1.4 3.4 L0 7" fill="#4B5563" opacity=".8"/></g>`;
