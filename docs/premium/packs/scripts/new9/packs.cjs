// The owner's 9 picks from the 20-theme gallery → a full ultra pack each (11 pictures).
const fs = require('fs'), path = require('path');
const { pattern, phone, rnd, T } = require('./lib.cjs');
const S = require('./sym.cjs');
const F = "Georgia, 'Times New Roman', serif", SANS = "'Segoe UI', Arial, sans-serif";

// extra per theme: home-run yards, colour-rush suits, draw paper, badge, ring ornament
const X = {
  'Masquerade':     { yards: ['#A855F7', '#F5C542', '#EC4899', '#22D3EE'], paper: '#F6EEFF', pink: '#3B0764', badge: 'Masked Royal', orn: 'feathers' },
  'Sakura Night':   { yards: ['#F472B6', '#FBCFE8', '#A78BFA', '#38BDF8'], paper: '#FFF5F8', pink: '#831843', badge: 'Sakura Soul', orn: 'petals' },
  'Rose Gold Luxe': { yards: ['#E8A598', '#F5D0C5', '#B76E79', '#FDE68A'], paper: '#FFF4EF', pink: '#5A3029', badge: 'Rose Gold', orn: 'wings' },
  'Diwali Rangoli': { yards: ['#F59E0B', '#EF4444', '#22C55E', '#EC4899'], paper: '#FFF8E7', pink: '#7C2D12', badge: 'Festival Star', orn: 'rays' },
  'Molten Lava':    { yards: ['#DC2626', '#F97316', '#9F1239', '#FB7185'], paper: '#240A0C', pink: '#FCA5A5', badge: 'Fire Heart', orn: 'flames' },
  'Deep Glow':      { yards: ['#22D3EE', '#818CF8', '#34D399', '#F0ABFC'], paper: '#0B1B3A', pink: '#7DF9FF', badge: 'Deep Glow', orn: 'tentacles' },
  'Neon Cyber':     { yards: ['#22D3EE', '#E879F9', '#A3E635', '#FACC15'], paper: '#0A1020', pink: '#67E8F9', badge: 'Cyber Ace', orn: 'circuit' },
  'Peacock Royale': { yards: ['#14B8A6', '#2563EB', '#F5C542', '#22C55E'], paper: '#F2FBFA', pink: '#0C4A6E', badge: 'Peacock Pride', orn: 'feathers' },
  'Thunder Storm':  { yards: ['#38BDF8', '#A78BFA', '#FACC15', '#F1F5F9'], paper: '#111827', pink: '#7DD3FC', badge: 'Storm Bringer', orn: 'bolts' },
};
const SYM = { 'Rose Gold Luxe': 'solitaire', 'Diwali Rangoli': 'd02', 'Molten Lava': 'f04', 'Deep Glow': 'o51', 'Peacock Royale': 'p41' };
const WORD = { 'Masquerade': ['MASQUE', 'the masked court'], 'Sakura Night': ['SAKURA', 'the blossom court'], 'Rose Gold Luxe': ['LUXE', 'the house of rose gold'], 'Diwali Rangoli': ['DIWALI', 'the festival of lights'], 'Molten Lava': ['INFERNO', 'the volcano'], 'Deep Glow': ['ABYSS', 'the deep'], 'Neon Cyber': ['CYBER', 'the grid'], 'Peacock Royale': ['PEACOCK', 'the peacock throne'], 'Thunder Storm': ['STORM', 'the storm'] };
const PICKS = [18, 14, 15, 12, 8, 9, 6, 2, 16].map((n) => { const b = T[n - 1]; return { ...b, ...X[b.n], bare: b.n === 'Rose Gold Luxe', sym: SYM[b.n] || b.sym, word: WORD[b.n][0], order: WORD[b.n][1], no: n }; });

function pack(t, pi) {
  const id = 'p' + pi, m = t.metal, r = rnd(pi * 131 + 7);
  const u = (k) => `url(#${id}${k})`;
  const defs = `
<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m[0]}"/><stop offset=".35" stop-color="${m[1]}"/><stop offset=".55" stop-color="${m[0]}"/><stop offset=".8" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></linearGradient>
<linearGradient id="${id}mv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m[0]}"/><stop offset=".5" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></linearGradient>
<linearGradient id="${id}sa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.sa[0]}"/><stop offset=".5" stop-color="${t.sa[1]}"/><stop offset="1" stop-color="${t.sa[2]}"/></linearGradient>
<linearGradient id="${id}sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sa[1]}"/><stop offset="1" stop-color="${t.sa[2]}"/></linearGradient>
<radialGradient id="${id}gr" cx=".5" cy=".4" r=".85"><stop offset="0" stop-color="${t.hero[2]}"/><stop offset=".55" stop-color="${t.hero[1]}"/><stop offset="1" stop-color="${t.page[0]}"/></radialGradient>
<radialGradient id="${id}gl" r=".5"><stop offset="0" stop-color="${t.acc}" stop-opacity=".55"/><stop offset="1" stop-color="${t.acc}" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}ph" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#E6DDEB"/><stop offset="1" stop-color="#8E8496"/></radialGradient>
<linearGradient id="${id}gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="${id}sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".6"/></filter>
<filter id="${id}glw" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  const svg = (W, H, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`;
  const sym = (x, y, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${S[t.sym](id + 's').replace(new RegExp(`url\\(#${id}s([ab])\\)`, 'g'), (_, k) => u('s' + k))}</g>`;
  let clipN = 0;
  // the theme's ground with its own texture, clipped to a rounded box
  const ground = (x, y, w, h, rx) => {
    const c = `${id}c${clipN++}`;
    return `<clipPath id="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath><g clip-path="url(#${c})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${u('gr')}"/><g transform="translate(${x} ${y}) scale(${w / 300} ${h / 600})">${pattern(t, 300, 600, pi * 3 + clipN)}</g><rect x="${x}" y="${y}" width="${w}" height="${h * .5}" fill="${u('gloss')}" opacity=".25"/></g>`;
  };
  const frame = (x, y, w, h, rx, b = 8) => `<g filter="url(#${id}sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${u('m')}"/></g><rect x="${x + b * .45}" y="${y + b * .45}" width="${w - b * .9}" height="${h - b * .9}" rx="${rx - b * .4}" fill="none" stroke="#fff" stroke-width=".8" opacity=".55"/>` + ground(x + b, y + b, w - 2 * b, h - 2 * b, Math.max(2, rx - b * .8)) + `<rect x="${x + b}" y="${y + b}" width="${w - 2 * b}" height="${h - 2 * b}" rx="${Math.max(2, rx - b * .8)}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1"/>`;
  const medal = (x, y, rr, s = 1) => `<g transform="translate(${x} ${y})"><circle r="${rr * 1.9}" fill="${u('gl')}"/><g filter="url(#${id}sh)"><circle r="${rr + 3.5}" fill="${u('m')}"/></g><circle r="${rr}" fill="${u('gr')}"/><circle r="${rr}" fill="none" stroke="#000" stroke-opacity=".4"/></g>` + sym(x, y, rr / 17 * s);
  const mtext = (x, y, txt, fs, ls = 0, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="${fs}" letter-spacing="${ls}" fill="${u('mv')}" stroke="#000" stroke-opacity=".55" stroke-width="${fs * .06}" paint-order="stroke">${txt}</text>`;
  const sparkle = (x, y, s, c = '#fff') => `<path d="M${x} ${y - s}L${x + s * .22} ${y - s * .22}L${x + s} ${y}L${x + s * .22} ${y + s * .22}L${x} ${y + s}L${x - s * .22} ${y + s * .22}L${x - s} ${y}L${x - s * .22} ${y - s * .22}Z" fill="${c}" opacity=".9"/>`;
  // ring ornaments beside the top medallion (mirrored)
  const orn = (cx, cy, k) => {
    const side = (sx) => {
      const X = (v) => cx + sx * v;
      switch (t.orn) {
        case 'feathers': return [0, 1, 2].map((i) => { const a = sx * (52 + i * 20), L = 40 - i * 5; return `<g transform="translate(${X(14)} ${cy + 2}) rotate(${a})"><path d="M0 0 C${L * .22} ${-L * .25} ${L * .2} ${-L * .7} 0 ${-L} C${-L * .2} ${-L * .7} ${-L * .22} ${-L * .25} 0 0Z" fill="${i === 1 ? u('sa') : u('m')}" stroke="#000" stroke-opacity=".3" stroke-width=".6"/><path d="M0 0 V${-L * .95}" stroke="${m[2]}" stroke-width=".9"/><ellipse cy="${-L * .72}" rx="${L * .1}" ry="${L * .14}" fill="${t.yards[3]}" stroke="${m[0]}" stroke-width=".8"/></g>`; }).join('');
        case 'petals': return [0, 1, 2].map((i) => `<path d="M0 0 C-5 -6 -4 -13 0 -15 C4 -13 5 -6 0 0Z" transform="translate(${X(26 + i * 15)} ${cy - 4 - i * 6}) rotate(${sx * (50 + i * 20)}) scale(1.3)" fill="${u('sa')}" stroke="${m[1]}" stroke-width=".6"/>`).join('') + sparkle(X(66), cy - 26, 4);
        case 'wings': return [0, 1, 2, 3].map((i) => `<path d="M${X(14)} ${cy} C${X(34)} ${cy - 8 - i * 7} ${X(58 + i * 4)} ${cy - 14 - i * 8} ${X(70 + i * 2)} ${cy - 18 - i * 9} L${X(60 + i * 3)} ${cy - 6 - i * 6} C${X(40)} ${cy - 2 - i * 2} ${X(26)} ${cy + 4} ${X(14)} ${cy + 6}Z" fill="${u('m')}" stroke="#000" stroke-opacity=".28" stroke-width=".6"/>`).join('');
        case 'rays': return Array.from({ length: 5 }, (_, i) => `<path d="M${X(14)} ${cy} L${X(58)} ${cy - 30 + i * 12} L${X(56)} ${cy - 24 + i * 12}Z" fill="${u('m')}"/>`).join('') + `<circle cx="${X(60)}" cy="${cy - 6}" r="4" fill="${t.yards[1]}" stroke="${m[0]}"/>`;
        case 'flames': return [0, 1].map((i) => `<path d="M${X(16 + i * 22)} ${cy + 6} C${X(10 + i * 22)} ${cy - 8} ${X(22 + i * 22)} ${cy - 18} ${X(26 + i * 24)} ${cy - 30 - i * 6} C${X(32 + i * 22)} ${cy - 14} ${X(40 + i * 22)} ${cy - 6} ${X(32 + i * 22)} ${cy + 6}Z" fill="${u('sa')}" stroke="#7C2D12" stroke-width=".6"/>`).join('');
        case 'tentacles': return [0, 1, 2].map((i) => `<path d="M${X(14)} ${cy + 2 + i * 4} C${X(34)} ${cy - 12 + i * 8} ${X(50)} ${cy + 10 + i * 6} ${X(66 - i * 6)} ${cy - 4 + i * 10}" stroke="${t.pink}" stroke-width="${2.2 - i * .4}" fill="none" opacity=".9" filter="url(#${id}glw)"/>`).join('');
        case 'circuit': return `<path d="M${X(14)} ${cy} H${X(34)} L${X(44)} ${cy - 10} H${X(64)} M${X(24)} ${cy} L${X(34)} ${cy + 10} H${X(56)}" stroke="${u('m')}" stroke-width="2" fill="none"/><circle cx="${X(66)}" cy="${cy - 10}" r="3" fill="${t.yards[0]}" filter="url(#${id}glw)"/><circle cx="${X(58)}" cy="${cy + 10}" r="2.6" fill="${t.yards[1]}" filter="url(#${id}glw)"/>`;
        case 'bolts': return `<path d="M${X(18)} ${cy - 4} L${X(40)} ${cy - 18} L${X(36)} ${cy - 8} L${X(62)} ${cy - 26} L${X(44)} ${cy - 2} L${X(48)} ${cy - 10}Z" fill="${u('sa')}" stroke="#E0F2FE" stroke-width=".6" filter="url(#${id}glw)"/>`;
      }
      return '';
    };
    return `<g transform="scale(${k})" transform-origin="${cx} ${cy}">${side(1)}${side(-1)}</g>`;
  };
  const items = {};

  // 1 App theme (the gallery's Home screen)
  items.theme = () => [phone(t, 100 + pi), 300, 600];

  // 2 Photo ring
  items.ring = () => {
    const W = 300, H = 330, cx = 150, cy = 178, R = 102;
    let b = `<circle cx="${cx}" cy="${cy}" r="${R + 30}" fill="${u('gl')}" opacity=".7"/>`;
    b += orn(cx, cy - R - 2, 1.25);
    b += `<g filter="url(#${id}sh)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="${u('m')}"/></g>`;
    b += `<circle cx="${cx}" cy="${cy}" r="${R - 6}" fill="${u('gr')}"/>`;
    // the band's own texture: the theme symbol all round + jewels
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, rr = R - 13; b += i % 4 === 0 ? `<circle cx="${cx + Math.cos(a) * rr}" cy="${cy + Math.sin(a) * rr}" r="4.6" fill="${t.yards[(i / 4) % 4]}" stroke="${m[0]}" stroke-width="1.4"/>` : sym(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, .3, (a * 180) / Math.PI + 90); }
    b += `<circle cx="${cx}" cy="${cy}" r="${R - 20}" fill="${u('m')}"/><circle cx="${cx}" cy="${cy}" r="${R - 24}" fill="${u('ph')}"/>`;
    b += `<circle cx="${cx}" cy="${cy - 16}" r="22" fill="#776D80"/><path d="M${cx - 44} ${cy + 52} C${cx - 40} ${cy + 14} ${cx + 40} ${cy + 14} ${cx + 44} ${cy + 52}Z" fill="#776D80"/>`;
    b += `<circle cx="${cx}" cy="${cy}" r="${R - 24}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>`;
    b += medal(cx, cy - R + 2, 22) + sym(cx, cy + R - 2, .5) + sparkle(cx + 40, cy - R - 16, 5) + sparkle(cx - 70, cy - 60, 3.5);
    return [svg(W, H, b), W, H];
  };

  // 3 Name badge
  items.badge = () => {
    const W = 300, H = 90;
    let b = frame(14, 14, 272, 62, 31, 5) + (t.bare ? `<circle cx="50" cy="45" r="26" fill="${u('gl')}"/>` + sym(50, 47, 1.35) : medal(50, 45, 19)) + mtext(170, 46, t.badge.toUpperCase(), 17, 2.5) + sparkle(268, 26, 4) + sparkle(258, 64, 2.6);
    return [svg(W, H, b), W, H];
  };

  // housie ticket body (used by the ticket and the winner card)
  const NUMS = [3, 0, 24, 0, 45, 51, 0, 72, 0, 0, 15, 0, 33, 0, 58, 64, 0, 88, 8, 0, 27, 39, 0, 0, 67, 79, 0];
  const ticketBody = (x, y, w, h, struck) => {
    const cw = w / 9, ch = h / 3;
    let b = '';
    for (let i = 1; i < 9; i++) b += `<path d="M${x + i * cw} ${y + 4} V${y + h - 4}" stroke="${m[0]}" stroke-opacity=".12"/>`;
    for (let i = 1; i < 3; i++) b += `<path d="M${x + 4} ${y + i * ch} H${x + w - 4}" stroke="${m[0]}" stroke-opacity=".12"/>`;
    NUMS.forEach((n, i) => {
      const cx = x + (i % 9 + .5) * cw, cy = y + (Math.floor(i / 9) + .5) * ch;
      if (!n) { b += `<circle cx="${cx}" cy="${cy}" r="1.6" fill="${m[1]}" opacity=".45"/>`; return; }
      if (struck.has(n)) b += sym(cx, cy, Math.min(cw, ch) / 38) + `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="${ch * .42}" fill="#fff" stroke="#000" stroke-width="${ch * .06}" paint-order="stroke">${n}</text>`;
      else b += `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-style="italic" font-weight="700" font-size="${ch * .46}" fill="${u('mv')}" stroke="#000" stroke-opacity=".5" stroke-width="${ch * .03}" paint-order="stroke">${n}</text>`;
    });
    return b;
  };

  // 4 Winner card
  items.win = () => {
    const W = 420, H = 640;
    let b = `<rect width="${W}" height="${H}" fill="#000" opacity=".0"/>` + frame(20, 40, 380, 580, 26, 9);
    b += `<circle cx="210" cy="190" r="170" fill="${u('gl')}"/>`;
    for (let i = 0; i < 22; i++) b += sparkle(40 + r() * 340, 60 + r() * 300, 1.5 + r() * 3, i % 3 ? '#fff' : t.acc);
    b += `<g filter="url(#${id}sh)"><path d="M90 22 H330 L316 46 L330 70 H90 L104 46Z" fill="${u('m')}"/></g><path d="M96 26 H324 L312 46 L324 66 H96 L108 46Z" fill="${t.page[0]}"/>` + mtext(210, 46, 'WINNER!', 24, 4);
    b += orn(210, 120, 1.5) + (t.bare ? `<circle cx="210" cy="160" r="70" fill="${u('gl')}"/>` + sym(210, 160, 3.4) : medal(210, 160, 50, 1.2));
    b += `<g filter="url(#${id}sh)"><rect x="70" y="250" width="280" height="50" rx="25" fill="${u('m')}"/></g><rect x="74" y="254" width="272" height="42" rx="21" fill="${t.page[0]}"/>` + mtext(210, 275, 'Ravi', 24, 1);
    b += `<text x="210" y="330" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="20" letter-spacing="2" fill="${t.ink}">FULL HOUSIE</text><text x="210" y="360" text-anchor="middle" font-family="${F}" font-weight="700" font-size="26" fill="${t.acc}">₹ 500</text>`;
    b += frame(44, 392, 332, 132, 12, 5) + ticketBody(52, 400, 316, 116, new Set(NUMS.filter(Boolean)));
    b += `<text x="210" y="572" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="15" fill="${t.ink}" opacity=".85">Congratulations!</text>`;
    return [svg(W, H, b), W, H];
  };

  // 5 Housie ticket
  items.ticket = () => {
    const W = 600, H = 250;
    let b = frame(10, 30, 580, 210, 18, 10) + ticketBody(26, 52, 548, 172, new Set([3, 24, 51, 15, 58, 64, 27, 79]));
    b += t.bare ? sym(300, 28, 1.45) : medal(300, 30, 20);
    return [svg(W, H, b), W, H];
  };

  // 6 Home Run board + its coins and die
  items.ludo = () => {
    const W = 440, H = 540, B = 12, S0 = W - 2 * B - 16, c = S0 / 15, x0 = B + 8, y0 = B + 8, N = 15 * c;
    const ST = {
      'Masquerade':     { cell: 'gem', yard: 'arch', mid: 'star', bg: 'quilt' },
      'Sakura Night':   { cell: 'round', yard: 'circle', mid: 'flower', bg: 'dots' },
      'Rose Gold Luxe': { cell: 'diamond', yard: 'frame', mid: 'diamond', bg: 'quilt' },
      'Diwali Rangoli': { cell: 'plain', yard: 'petal', mid: 'flower', bg: 'rays' },
      'Molten Lava':    { cell: 'gem', yard: 'circle', mid: 'star', bg: 'cracks' },
      'Deep Glow':      { cell: 'round', yard: 'circle', mid: 'rings', bg: 'waves' },
      'Neon Cyber':     { cell: 'plain', yard: 'frame', mid: 'diamond', bg: 'grid' },
      'Peacock Royale': { cell: 'round', yard: 'petal', mid: 'flower', bg: 'scales' },
      'Thunder Storm':  { cell: 'diamond', yard: 'arch', mid: 'rings', bg: 'rays' },
    }[t.n] || { cell: 'plain', yard: 'frame', mid: 'star', bg: 'quilt' };
    const around = (n2, fn) => { let o = ''; for (let q = 0; q < n2; q++) o += fn(q); return o; };
    let b = frame(B - 6, B - 6, W - 2 * B + 12, W - 2 * B + 12, 18, 8);
    b += `<defs><clipPath id="${id}lb"><rect x="${x0}" y="${y0}" width="${N}" height="${N}"/></clipPath></defs><rect x="${x0}" y="${y0}" width="${N}" height="${N}" fill="${t.page[1]}"/>`;
    // the board's own background pattern
    let bg = '';
    const ink = m[0];
    if (ST.bg === 'quilt') for (let k = -15; k <= 30; k++) bg += `<path d="M${x0 + k * c} ${y0} l${N} ${N} M${x0 + k * c} ${y0} l${-N} ${N}" stroke="${ink}" stroke-opacity=".1" stroke-width=".8"/>`;
    if (ST.bg === 'dots') for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) if ((i + j) % 2 === 0) bg += `<circle cx="${x0 + i * c / 2}" cy="${y0 + j * c / 2}" r="1.1" fill="${ink}" opacity=".16"/>`;
    if (ST.bg === 'rays') for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18; bg += `<path d="M${x0 + N / 2} ${y0 + N / 2} L${x0 + N / 2 + Math.cos(a) * N} ${y0 + N / 2 + Math.sin(a) * N}" stroke="${ink}" stroke-opacity=".09" stroke-width="${k % 2 ? 1 : 3}"/>`; }
    if (ST.bg === 'waves') for (let j = 0; j < 30; j++) { let d = `M${x0} ${y0 + j * c / 2}`; for (let i = 0; i < 15; i++) d += ` q${c / 4} ${-c / 5} ${c / 2} 0 t${c / 2} 0`; bg += `<path d="${d}" stroke="${ink}" stroke-opacity=".1" fill="none" stroke-width=".9"/>`; }
    if (ST.bg === 'grid') { for (let k = 0; k <= 30; k++) bg += `<path d="M${x0 + k * c / 2} ${y0} V${y0 + N} M${x0} ${y0 + k * c / 2} H${x0 + N}" stroke="${t.acc}" stroke-opacity=".12" stroke-width=".6"/>`; for (let k = 0; k < 40; k++) bg += `<circle cx="${x0 + Math.floor(r() * 30) * c / 2}" cy="${y0 + Math.floor(r() * 30) * c / 2}" r="1.6" fill="${t.acc}" opacity=".5"/>`; }
    if (ST.bg === 'scales') for (let j = 0; j < 32; j++) for (let i = 0; i < 16; i++) bg += `<path d="M${x0 + i * c + (j % 2) * c / 2 - c / 2} ${y0 + j * c / 2} a${c / 2} ${c / 2} 0 0 0 ${c} 0" stroke="${ink}" stroke-opacity=".1" fill="none" stroke-width=".8"/>`;
    if (ST.bg === 'cracks') for (let k = 0; k < 16; k++) { let x = x0 + r() * N, y = y0 + r() * N, d = `M${x} ${y}`; for (let s = 0; s < 6; s++) { x += (r() - .5) * c * 2; y += (r() - .5) * c * 2; d += ` L${x} ${y}`; } bg += `<path d="${d}" stroke="${t.sa[1]}" stroke-opacity=".45" fill="none" stroke-width="1.2"/>`; }
    b += `<g clip-path="url(#${id}lb)">${bg}</g>`;
    // a path square in the pack's own shape
    const cell = (i, j, fill, op = 1) => {
      const X = x0 + i * c, Y0 = y0 + j * c, cx = X + c / 2, cy = Y0 + c / 2;
      if (ST.cell === 'round') return `<circle cx="${cx}" cy="${cy}" r="${c * .43}" fill="${fill}" fill-opacity="${op}" stroke="${m[1]}" stroke-opacity=".55" stroke-width=".9"/>`;
      if (ST.cell === 'gem') return `<rect x="${X + c * .07}" y="${Y0 + c * .07}" width="${c * .86}" height="${c * .86}" rx="${c * .22}" fill="${fill}" fill-opacity="${op}" stroke="${m[1]}" stroke-opacity=".5" stroke-width=".8"/><rect x="${X + c * .18}" y="${Y0 + c * .14}" width="${c * .64}" height="${c * .16}" rx="${c * .08}" fill="#fff" opacity=".18"/>`;
      if (ST.cell === 'diamond') return `<rect x="${X}" y="${Y0}" width="${c}" height="${c}" fill="${fill}" fill-opacity="${op * .55}" stroke="${m[1]}" stroke-opacity=".4" stroke-width=".6"/><path d="M${cx} ${Y0 + c * .16} L${X + c * .84} ${cy} L${cx} ${Y0 + c * .84} L${X + c * .16} ${cy}Z" fill="${fill}" fill-opacity="${Math.min(1, op * 1.6)}" stroke="${m[0]}" stroke-opacity=".35" stroke-width=".6"/>`;
      return `<rect x="${X}" y="${Y0}" width="${c}" height="${c}" fill="${fill}" fill-opacity="${op}" stroke="${ST.bg === 'grid' ? t.acc : '#000'}" stroke-opacity="${ST.bg === 'grid' ? .6 : .35}" stroke-width=".7"/>`;
    };
    const Y = t.yards;
    for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { const inYard = (i < 6 || i > 8) && (j < 6 || j > 8); const centre = i >= 6 && i <= 8 && j >= 6 && j <= 8; if (!inYard && !centre) b += cell(i, j, '#FFFFFF', (i + j) % 2 ? .12 : .2); }
    for (let k = 1; k < 6; k++) { b += cell(k, 7, Y[0], .85) + cell(7, k, Y[1], .85) + cell(14 - k, 7, Y[2], .85) + cell(7, 14 - k, Y[3], .85); }
    b += cell(1, 6, Y[0], .95) + cell(8, 1, Y[1], .95) + cell(13, 8, Y[2], .95) + cell(6, 13, Y[3], .95);
    for (const [i, j] of [[2, 8], [6, 2], [12, 6], [8, 12]]) b += `<circle cx="${x0 + (i + .5) * c}" cy="${y0 + (j + .5) * c}" r="${c * .48}" fill="${t.page[0]}" stroke="${u('m')}" stroke-width="1.4"/>` + sym(x0 + (i + .5) * c, y0 + (j + .5) * c, c / 46);
    // yards in the pack's own shape
    const spots = [[1.9, 1.9], [4.1, 1.9], [1.9, 4.1], [4.1, 4.1]];
    [[0, 0], [9, 0], [9, 9], [0, 9]].forEach(([i, j], k) => {
      const X = x0 + i * c, Yy = y0 + j * c, s = 6 * c, mx = X + s / 2, my = Yy + s / 2;
      b += `<rect x="${X}" y="${Yy}" width="${s}" height="${s}" fill="${Y[k]}"/><rect x="${X}" y="${Yy}" width="${s}" height="${s}" fill="${u('gloss')}" opacity=".5"/>`;
      if (ST.yard === 'circle') b += `<circle cx="${mx}" cy="${my}" r="${s * .43}" fill="${t.page[0]}" stroke="${u('m')}" stroke-width="2.4"/><circle cx="${mx}" cy="${my}" r="${s * .37}" fill="none" stroke="${Y[k]}" stroke-opacity=".6" stroke-width="1"/>` + `<g opacity=".22">${sym(mx, my, 1.3)}</g>`;
      else if (ST.yard === 'arch') b += `<path d="M${X + c * .8} ${Yy + s - c * .8} V${Yy + c * 2.6} A${s / 2 - c * .8} ${s / 2 - c * .8} 0 0 1 ${X + s - c * .8} ${Yy + c * 2.6} V${Yy + s - c * .8}Z" fill="${t.page[0]}" stroke="${u('m')}" stroke-width="2.2"/><path d="M${X + c * 1.15} ${Yy + s - c * 1.1} V${Yy + c * 2.7} A${s / 2 - c * 1.15} ${s / 2 - c * 1.15} 0 0 1 ${X + s - c * 1.15} ${Yy + c * 2.7} V${Yy + s - c * 1.1}Z" fill="none" stroke="${Y[k]}" stroke-opacity=".6" stroke-width="1"/>` + sym(mx, Yy + c * 1.25, .5);
      else if (ST.yard === 'petal') { b += around(8, (q) => `<ellipse cx="${mx}" cy="${my - s * .3}" rx="${s * .13}" ry="${s * .19}" fill="${Y[k]}" stroke="${u('m')}" stroke-width="1.2" transform="rotate(${q * 45} ${mx} ${my})"/>`) + `<circle cx="${mx}" cy="${my}" r="${s * .34}" fill="${t.page[0]}" stroke="${u('m')}" stroke-width="2.2"/>`; }
      else b += `<rect x="${X + c * .7}" y="${Yy + c * .7}" width="${s - c * 1.4}" height="${s - c * 1.4}" rx="${c * .3}" fill="${t.page[0]}" stroke="${u('m')}" stroke-width="2.4"/><rect x="${X + c * 1.05}" y="${Yy + c * 1.05}" width="${s - c * 2.1}" height="${s - c * 2.1}" rx="${c * .2}" fill="none" stroke="${Y[k]}" stroke-opacity=".7" stroke-width="1"/>` + [[1.05, 1.05], [4.95, 1.05], [1.05, 4.95], [4.95, 4.95]].map(([a, d]) => `<circle cx="${X + a * c}" cy="${Yy + d * c}" r="2.4" fill="${u('m')}"/>`).join('');
      for (const [a, d] of spots) b += `<circle cx="${X + a * c}" cy="${Yy + d * c}" r="${c * .62}" fill="none" stroke="${Y[k]}" stroke-width="1.6" opacity=".8"/>`;
    });
    // the home in the middle
    const cx = x0 + 7.5 * c, cy = y0 + 7.5 * c, L = x0 + 6 * c, Rr = x0 + 9 * c, Tt = y0 + 6 * c, Bb = y0 + 9 * c;
    const tri = `<path d="M${L} ${Tt} L${cx} ${cy} L${L} ${Bb}Z" fill="${Y[0]}"/><path d="M${L} ${Tt} L${cx} ${cy} L${Rr} ${Tt}Z" fill="${Y[1]}"/><path d="M${Rr} ${Tt} L${cx} ${cy} L${Rr} ${Bb}Z" fill="${Y[2]}"/><path d="M${L} ${Bb} L${cx} ${cy} L${Rr} ${Bb}Z" fill="${Y[3]}"/>`;
    if (ST.mid === 'flower') b += `<rect x="${L}" y="${Tt}" width="${3 * c}" height="${3 * c}" fill="${t.page[0]}"/>` + [[-1, 0, 0], [0, -1, 1], [1, 0, 2], [0, 1, 3]].map(([dx, dy, k]) => `<ellipse cx="${cx + dx * c * .85}" cy="${cy + dy * c * .85}" rx="${dx ? c * .85 : c * .55}" ry="${dy ? c * .85 : c * .55}" fill="${Y[k]}" stroke="${u('m')}" stroke-width="1.2"/>`).join('') + medal(cx, cy, c * .7);
    else if (ST.mid === 'star') b += tri + `<path d="${(() => { let d = ''; for (let q = 0; q < 16; q++) { const rr = q % 2 ? c * .55 : c * 1.35, a = q * Math.PI / 8 - Math.PI / 2; d += (q ? 'L' : 'M') + (cx + Math.cos(a) * rr) + ' ' + (cy + Math.sin(a) * rr); } return d + 'Z'; })()}" fill="${u('m')}" filter="url(#${id}sh)"/>` + `<circle cx="${cx}" cy="${cy}" r="${c * .62}" fill="${t.page[0]}"/>` + sym(cx, cy, c / 34);
    else if (ST.mid === 'diamond') b += tri + `<path d="M${cx} ${cy - c * 1.25} L${cx + c * 1.25} ${cy} L${cx} ${cy + c * 1.25} L${cx - c * 1.25} ${cy}Z" fill="${u('m')}" filter="url(#${id}sh)"/><path d="M${cx} ${cy - c * .95} L${cx + c * .95} ${cy} L${cx} ${cy + c * .95} L${cx - c * .95} ${cy}Z" fill="${t.page[0]}"/>` + sym(cx, cy, c / 36);
    else if (ST.mid === 'rings') b += tri + `<circle cx="${cx}" cy="${cy}" r="${c * 1.3}" fill="none" stroke="${u('m')}" stroke-width="2.4"/><circle cx="${cx}" cy="${cy}" r="${c * 1.05}" fill="${t.page[0]}" stroke="${u('m')}" stroke-width="1.2"/>` + sym(cx, cy, c / 30);
    else b += tri + medal(cx, cy, c * .95);
    // coins in the yards
    const coin = (x, y, col, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g filter="url(#${id}sh)"><circle r="${c * .55}" fill="${u('m')}"/></g><circle r="${c * .44}" fill="${col}"/><circle r="${c * .44}" fill="${u('gloss')}"/><circle r="${c * .34}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-dasharray="1.2 1.6"/></g>` + sym(x, y, c / 60 * s);
    [[0, 0], [9, 0], [9, 9], [0, 9]].forEach(([i, j], k) => { for (const [a, d] of spots) b += coin(x0 + (i + a) * c, y0 + (j + d) * c, Y[k]); });
    const py = W + 48;
    Y.forEach((col, k) => { b += coin(60 + k * 62, py, col, 1.7); });
    const dx = 360, ds = 64;
    b += `<g filter="url(#${id}sh)"><rect x="${dx - ds / 2}" y="${py - ds / 2}" width="${ds}" height="${ds}" rx="14" fill="${u('m')}"/></g><rect x="${dx - ds / 2 + 3}" y="${py - ds / 2 + 3}" width="${ds - 6}" height="${ds - 6}" rx="11" fill="${t.page[0]}"/>`;
    for (const [a, d] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) b += sym(dx + a * 17, py + d * 17, .36);
    return [svg(W, H, b), W, H];
  };

  // 7 Colour Rush cards (ticket ground, the suit colour as the glowing border)
  items.rush = () => {
    const W = 640, H = 420;
    let b = frame(6, 6, W - 12, H - 12, 28, 9);
    const card = (x, y, rot, col, val, wild) => {
      let o = `<g transform="translate(${x} ${y}) rotate(${rot})"><g filter="url(#${id}sh)"><rect x="-58" y="-86" width="116" height="172" rx="14" fill="${wild ? 'url(#' + id + 'wild)' : col}"/></g>` + ground(-53, -81, 106, 162, 11) + `<rect x="-53" y="-81" width="106" height="162" rx="11" fill="none" stroke="${wild ? '#fff' : col}" stroke-width="1.6" opacity=".9" filter="url(#${id}glw)"/>`;
      o += `<g opacity=".25">${sym(0, 0, 2.2)}</g>`;
      o += `<ellipse cx="0" cy="0" rx="40" ry="56" transform="rotate(25)" fill="none" stroke="${wild ? '#fff' : col}" stroke-width="2.4" opacity=".85"/>`;
      o += `<text x="0" y="2" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="${val.length > 1 ? 40 : 54}" fill="${wild ? '#fff' : col}" stroke="#000" stroke-opacity=".6" stroke-width="2" paint-order="stroke">${val}</text>`;
      o += `<text x="-38" y="-62" text-anchor="middle" font-family="${F}" font-weight="800" font-size="16" fill="${wild ? '#fff' : col}">${val}</text><text x="38" y="74" text-anchor="middle" font-family="${F}" font-weight="800" font-size="16" fill="${wild ? '#fff' : col}" transform="rotate(180 38 68)">${val}</text>`;
      return o + '</g>';
    };
    b += `<defs><linearGradient id="${id}wild" x1="0" y1="0" x2="1" y2="1">${t.yards.map((c, i) => `<stop offset="${i / 3}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
    const back = `<g transform="translate(88 210) rotate(-8)"><g filter="url(#${id}sh)"><rect x="-58" y="-86" width="116" height="172" rx="14" fill="${u('m')}"/></g>${ground(-52, -80, 104, 160, 10)}${medal(0, 0, 28)}<text x="0" y="58" text-anchor="middle" font-family="${F}" font-weight="800" font-size="13" letter-spacing="2" fill="${u('mv')}">RUSH</text></g>`;
    b += back;
    b += card(222, 222, -16, t.yards[0], '7') + card(300, 206, -6, t.yards[1], '+2') + card(378, 204, 4, t.yards[2], '⇄') + card(456, 214, 13, t.yards[3], '⊘') + card(536, 232, 22, null, 'W', true);
    return [svg(W, H, b), W, H];
  };

  // 8 Business board
  items.biz = () => {
    const W = 440, H = 440, x0 = 14, s0 = W - 28, corner = s0 * .13, side = (s0 - 2 * corner) / 9;
    let b = frame(6, 6, W - 12, H - 12, 22, 8);
    const G = [t.yards[0], t.yards[1], t.yards[2], t.yards[3], t.acc, m[1], t.sa[1], t.create[1]];
    const tile = (x, y, w, h, strip, k) => {
      let o = `<rect x="${x + .8}" y="${y + .8}" width="${w - 1.6}" height="${h - 1.6}" rx="2.5" fill="${k % 2 ? t.card : t.page[1]}" stroke="${m[0]}" stroke-opacity=".35" stroke-width=".7"/>`;
      const sw = 6;
      if (strip === 'T') o += `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${sw}" rx="2" fill="${G[k % 8]}"/>`;
      if (strip === 'B') o += `<rect x="${x + 2}" y="${y + h - 2 - sw}" width="${w - 4}" height="${sw}" rx="2" fill="${G[k % 8]}"/>`;
      if (strip === 'L') o += `<rect x="${x + 2}" y="${y + 2}" width="${sw}" height="${h - 4}" rx="2" fill="${G[k % 8]}"/>`;
      if (strip === 'R') o += `<rect x="${x + w - 2 - sw}" y="${y + 2}" width="${sw}" height="${h - 4}" rx="2" fill="${G[k % 8]}"/>`;
      return o;
    };
    for (let i = 0; i < 9; i++) {
      const kk = Math.floor(i / 3);
      const special = i === 4;
      b += tile(x0 + corner + i * side, x0, side, corner, special ? '' : 'T', kk) + (special ? sym(x0 + corner + (i + .5) * side, x0 + corner / 2, .5) : '');
      b += tile(x0 + corner + i * side, x0 + s0 - corner, side, corner, special ? '' : 'B', kk + 4) + (special ? sym(x0 + corner + (i + .5) * side, x0 + s0 - corner / 2, .5) : '');
      b += tile(x0, x0 + corner + i * side, corner, side, special ? '' : 'L', kk + 6) + (special ? sym(x0 + corner / 2, x0 + corner + (i + .5) * side, .5) : '');
      b += tile(x0 + s0 - corner, x0 + corner + i * side, corner, side, special ? '' : 'R', kk + 2) + (special ? sym(x0 + s0 - corner / 2, x0 + corner + (i + .5) * side, .5) : '');
    }
    [[x0, x0, 'START'], [x0 + s0 - corner, x0, 'PRISON'], [x0 + s0 - corner, x0 + s0 - corner, 'VACATION'], [x0, x0 + s0 - corner, 'GO TO PRISON']].forEach(([x, y, n], k) => {
      b += `<rect x="${x + 1}" y="${y + 1}" width="${corner - 2}" height="${corner - 2}" rx="5" fill="${u('m')}"/><rect x="${x + 3.5}" y="${y + 3.5}" width="${corner - 7}" height="${corner - 7}" rx="4" fill="${t.page[0]}"/>` + sym(x + corner / 2, y + corner / 2 - 5, .55) + `<text x="${x + corner / 2}" y="${y + corner - 9}" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="${n.length > 8 ? 5.4 : 7}" fill="${t.ink}">${n}</text>`;
    });
    // centre emblem
    const cx = W / 2, cy = H / 2;
    b += `<circle cx="${cx}" cy="${cy}" r="110" fill="${u('gl')}" opacity=".8"/>` + orn(cx, cy - 46, 1.2) + medal(cx, cy - 34, 34) + mtext(cx, cy + 28, 'BUSINESS', 26, 4);
    const die = (x, y, n) => { let o = `<g filter="url(#${id}sh)"><rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="7" fill="${u('m')}"/></g><rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="5.5" fill="${t.page[0]}"/>`; const P = { 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }[n]; for (const [a, d] of P) o += sym(x + a * 7, y + d * 7, .17); return o; };
    b += die(cx - 22, cy + 66, 3) + die(cx + 22, cy + 66, 5);
    return [svg(W, H, b), W, H];
  };

  // 9 Draw & Guess
  items.draw = () => {
    const W = 360, H = 500;
    let b = frame(6, 6, W - 12, H - 12, 24, 9);
    // top bar: round badge, word pill, timer
    b += `<g transform="translate(46 50)"><circle r="24" fill="${u('m')}"/><circle r="20.5" fill="${t.page[0]}"/><text y="-5" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="7" fill="${t.ink}">ROUND</text><text y="8" text-anchor="middle" font-family="${F}" font-weight="800" font-size="14" fill="${t.acc}">2/3</text></g>`;
    b += `<g filter="url(#${id}sh)"><rect x="80" y="30" width="200" height="40" rx="20" fill="${u('m')}"/></g><rect x="83" y="33" width="194" height="34" rx="17" fill="${t.page[0]}"/>` + sym(98, 50, .32) + sym(262, 50, .32) + mtext(180, 51, '_ A _ _ E', 20, 3);
    b += `<g transform="translate(316 50)"><circle r="22" fill="${t.page[0]}" stroke="${m[2]}" stroke-width="4"/><circle r="22" fill="none" stroke="${t.acc}" stroke-width="4" stroke-dasharray="${2 * Math.PI * 22 * .66} 999" transform="rotate(-90)" filter="url(#${id}glw)"/><text y="6" text-anchor="middle" font-family="${F}" font-weight="800" font-size="17" fill="${t.ink}">42</text></g>`;
    // canvas
    b += `<g filter="url(#${id}sh)"><rect x="24" y="88" width="312" height="300" rx="12" fill="${u('m')}"/></g><rect x="29" y="93" width="302" height="290" rx="9" fill="${t.paper}"/>`;
    const ink = t.pink;
    b += `<g stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M110 300 V220 L180 170 L250 220 V300Z"/><path d="M160 300 V255 H200 V300"/><path d="M128 235 H150 V255 H128Z"/><path d="M60 330 C120 316 240 316 300 330"/></g><circle cx="276" cy="138" r="18" fill="${t.yards[1]}" opacity=".9"/><g stroke="${t.yards[1]}" stroke-width="3" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${276 + Math.cos(a) * 24} ${138 + Math.sin(a) * 24} L${276 + Math.cos(a) * 32} ${138 + Math.sin(a) * 32}"/>`; }).join('')}</g>`;
    // tray: colour gems in the symbol's shape + tool coins
    b += `<g filter="url(#${id}sh)"><rect x="20" y="400" width="320" height="82" rx="41" fill="${u('m')}"/></g><rect x="24" y="404" width="312" height="74" rx="37" fill="${t.page[0]}"/>`;
    const gems = [...t.yards, '#FFFFFF', '#111111', t.acc, t.sa[1]];
    gems.forEach((g, i) => { b += `<circle cx="${52 + i * 36}" cy="424" r="12" fill="${g}" stroke="${u('m')}" stroke-width="2"/><circle cx="${48 + i * 36}" cy="420" r="3.5" fill="#fff" opacity=".55"/>`; });
    const tools = ['✎', '◧', '⌫', '↶', '↷', '🗑'];
    tools.forEach((tl, i) => { const x = 70 + i * 44; b += `<circle cx="${x}" cy="460" r="13" fill="${u('m')}"/>${i === 0 ? `<circle cx="${x}" cy="460" r="16" fill="none" stroke="${t.acc}" stroke-width="1.6"/>` : ''}<text x="${x}" y="465" text-anchor="middle" font-family="${SANS}" font-size="13" fill="${t.page[0]}">${tl}</text>`; });
    return [svg(W, H, b), W, H];
  };

  // 10 Show card back
  items.show = () => {
    const W = 200, H = 290;
    let b = frame(8, 8, 184, 274, 16, 8);
    b += `<rect x="24" y="24" width="152" height="242" rx="10" fill="none" stroke="${u('m')}" stroke-width="1.4"/><rect x="30" y="30" width="140" height="230" rx="8" fill="none" stroke="${m[0]}" stroke-opacity=".4" stroke-width=".8" stroke-dasharray="2 3"/>`;
    b += sym(40, 40, .42) + sym(160, 40, .42) + sym(40, 250, .42, 180) + sym(160, 250, .42, 180);
    b += medal(100, 145, 36, 1.15);
    return [svg(W, H, b), W, H];
  };

  // 11 Find the Spy card
  items.spy = () => {
    const W = 320, H = 220;
    let b = frame(6, 6, W - 12, H - 12, 16, 8);
    b += medal(160, 78, 34, 1.1);
    const ry = 168;
    for (const mm of [1, -1]) { const Xx = (x) => 160 + mm * (x - 160); b += `<path d="M${Xx(82)} ${ry - 8} L${Xx(56)} ${ry - 10} L${Xx(64)} ${ry} L${Xx(56)} ${ry + 10} L${Xx(82)} ${ry + 8}Z" fill="${t.sa[1]}" stroke="${m[0]}" stroke-width=".8"/>`; }
    b += `<g filter="url(#${id}sh)"><rect x="78" y="${ry - 15}" width="164" height="30" rx="7" fill="${u('m')}"/></g><rect x="80.5" y="${ry - 12.5}" width="159" height="25" rx="5.5" fill="${t.page[0]}"/>` + mtext(160, ry + 1, 'TOP SECRET', 14, 4);
    return [svg(W, H, b), W, H];
  };

  // ===== v2 (2026-12-24): rings, Business, Show back and Spy card at the approved ultra packs' level =====
  const D2 = `<linearGradient id="${id}en" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.hero[1]}"/><stop offset="1" stop-color="${t.page[0]}"/></linearGradient>
<radialGradient id="${id}gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${t.acc}"/><stop offset="1" stop-color="${t.sa[2]}"/></radialGradient>
<radialGradient id="${id}coin" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${t.hero[2]}"/><stop offset="1" stop-color="${t.page[0]}"/></radialGradient>
<linearGradient id="${id}bev" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
<linearGradient id="${id}tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.hero[1]}"/><stop offset="1" stop-color="${t.page[0]}"/></linearGradient>
<linearGradient id="${id}paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3DF"/><stop offset="1" stop-color="#E9D7AE"/></linearGradient>`;
  const svg2 = (W, H, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}${D2}</defs>${body}</svg>`;
  // a big embossed coin: metal rim, bevel, a dark raised face and the symbol
  const coin = (x, y, rr, s = 1) => `<g transform="translate(${x} ${y})"><circle r="${rr * 1.7}" fill="${u('gl')}"/><g filter="url(#${id}sh)"><circle r="${rr + 5}" fill="${u('m')}"/></g><circle r="${rr + 5}" fill="${u('bev')}" opacity=".55"/><circle r="${rr + 1.5}" fill="none" stroke="${m[2]}" stroke-width="1.2"/>${Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return `<circle cx="${Math.cos(a) * (rr + 3.2)}" cy="${Math.sin(a) * (rr + 3.2)}" r=".75" fill="${m[0]}" opacity=".9"/>`; }).join('')}<circle r="${rr}" fill="${u('coin')}"/><circle r="${rr}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1"/><circle r="${rr - 2.5}" fill="none" stroke="${m[1]}" stroke-opacity=".5" stroke-width=".7"/></g>` + sym(x, y + rr * .04, (rr / 17) * .95 * s);
  const gem = (x, y, rr) => `<g transform="translate(${x} ${y})"><g filter="url(#${id}sh)"><circle r="${rr + 2.6}" fill="${u('m')}"/></g>${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<circle cx="${Math.cos(a) * (rr + 2.4)}" cy="${Math.sin(a) * (rr + 2.4)}" r="1.3" fill="${m[0]}"/>`; }).join('')}<circle r="${rr}" fill="${u('gem')}"/><path d="M${-rr * .45} ${-rr * .2} L0 ${-rr * .6} L${rr * .45} ${-rr * .2}" stroke="#fff" stroke-opacity=".7" stroke-width=".7" fill="none"/><circle cx="${-rr * .35}" cy="${-rr * .4}" r="${rr * .22}" fill="#fff" opacity=".85"/></g>`;
  // the wreath round the top of a ring: the theme's own pieces along the arc
  const wreath = (cx, cy, R) => {
    let o = '';
    const piece = (a, k, side) => {
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, rot = (a * 180) / Math.PI + 90, sc = 1 - k * .1;
      switch (t.orn) {
        case 'petals': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 20}) scale(${sc})">${[0, 72, 144, 216, 288].map((d) => `<path d="M0 0 C-3.5 -4 -3 -9 0 -10 C3 -9 3.5 -4 0 0Z" transform="rotate(${d})" fill="${u('sa')}" stroke="${m[2]}" stroke-width=".4"/>`).join('')}<circle r="1.6" fill="${m[0]}"/></g>`;
        case 'feathers': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 32}) scale(${sc * .9})"><path d="M0 4 C5 -4 5 -16 0 -26 C-5 -16 -5 -4 0 4Z" fill="${k % 2 ? u('m') : u('sa')}" stroke="#000" stroke-opacity=".3" stroke-width=".5"/><path d="M0 4 V-24" stroke="${m[2]}" stroke-width=".7"/><ellipse cy="-17" rx="2.6" ry="3.6" fill="${t.yards[k % 4]}" stroke="${m[0]}" stroke-width=".6"/></g>`;
        case 'wings': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 40}) scale(${sc})"><path d="M0 4 C6 -2 6 -14 0 -24 C-4 -14 -3 -2 0 4Z" fill="${u('m')}" stroke="#000" stroke-opacity=".3" stroke-width=".5"/><path d="M0 2 C2 -6 2 -14 0 -20" stroke="#fff" stroke-opacity=".6" stroke-width=".6" fill="none"/></g>`;
        case 'rays': return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})"><path d="M0 2 C-5 -4 -4 -12 0 -18 C4 -12 5 -4 0 2Z" fill="${u('m')}" stroke="${m[2]}" stroke-width=".5"/><path d="M0 -1 C-2 -5 -1.5 -10 0 -13 C1.5 -10 2 -5 0 -1Z" fill="${t.yards[k % 4]}"/></g>`;
        case 'flames': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 10}) scale(${sc * .95})"><path d="M0 4 C-8 0 -7 -10 -2 -15 C-2 -10 0 -9 1 -11 C1 -16 4 -19 6 -22 C6 -14 11 -9 8 -2 C7 2 4 4 0 4Z" fill="${u('sb')}"/><path d="M0 3 C-4 1 -4 -5 -1 -8 C0 -5 2 -5 2 -7 C4 -4 4 1 0 3Z" fill="#FFF3B0"/></g>`;
        case 'tentacles': return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 2 C-4 -6 4 -10 0 -18 C-3 -23 2 -26 0 -29" stroke="${k % 2 ? '#C4B5FD' : t.pink}" stroke-width="${2 - k * .2}" fill="none" stroke-linecap="round" filter="url(#${id}glw)"/><circle cy="-30" r="1.6" fill="#E0F2FE"/></g>`;
        case 'circuit': return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 2 V-10 L${side * 6} -16 V-24" stroke="${u('m')}" stroke-width="1.6" fill="none"/><circle cx="${side * 6}" cy="-25" r="2.2" fill="${t.yards[k % 4]}" filter="url(#${id}glw)"/></g>`;
        case 'bolts': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 12}) scale(${sc})"><path d="M2 -24 L-6 -9 L-1 -9 L-4 3 L6 -12 L1 -12Z" fill="${u('sa')}" stroke="#E0F2FE" stroke-width=".5" filter="url(#${id}glw)"/></g>`;
      }
      return '';
    };
    for (let k = 0; k < 5; k++) { const d = .32 + k * .2; o += piece(-Math.PI / 2 - d, k, -1) + piece(-Math.PI / 2 + d, k, 1); }
    return o;
  };

  items.ring = () => {
    const W = 300, H = 340, cx = 150, cy = 184, R = 98;
    let b = `<circle cx="${cx}" cy="${cy}" r="${R + 40}" fill="${u('gl')}" opacity=".85"/>` + wreath(cx, cy, R + 4);
    b += `<g filter="url(#${id}sh)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="${u('m')}"/></g><circle cx="${cx}" cy="${cy}" r="${R}" fill="${u('bev')}" opacity=".5"/>`;
    b += `<circle cx="${cx}" cy="${cy}" r="${R - 4}" fill="none" stroke="${m[2]}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${R - 7}" fill="${u('en')}"/>`;
    // enamel band: the theme's symbol all round, metal beads between
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2 - Math.PI / 2, rr = R - 16; if ([0, 5, 10, 15].includes(i)) continue; b += i % 2 ? `<circle cx="${cx + Math.cos(a) * rr}" cy="${cy + Math.sin(a) * rr}" r="1.6" fill="${m[0]}"/>` : sym(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, .26, (a * 180) / Math.PI + 90); }
    b += `<circle cx="${cx}" cy="${cy}" r="${R - 25}" fill="${u('m')}"/><circle cx="${cx}" cy="${cy}" r="${R - 25}" fill="${u('bev')}" opacity=".4" transform="rotate(180 ${cx} ${cy})"/><circle cx="${cx}" cy="${cy}" r="${R - 29}" fill="${u('ph')}"/>`;
    b += `<circle cx="${cx}" cy="${cy - 15}" r="21" fill="#776D80"/><path d="M${cx - 42} ${cy + 50} C${cx - 38} ${cy + 13} ${cx + 38} ${cy + 13} ${cx + 42} ${cy + 50}Z" fill="#776D80"/><circle cx="${cx}" cy="${cy}" r="${R - 29}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.4"/>`;
    b += gem(cx - R + 10, cy, 6) + gem(cx + R - 10, cy, 6);
    b += `<path d="M${cx} ${cy + R + 22} L${cx - 6} ${cy + R + 12} L${cx + 6} ${cy + R + 12}Z" fill="${u('gem')}" stroke="${m[1]}" stroke-width=".8"/>` + (t.bare ? sym(cx, cy + R + 4, .62) : coin(cx, cy + R + 2, 10, .9));
    b += (t.bare ? `<circle cx="${cx}" cy="${cy - R - 6}" r="40" fill="${u('gl')}"/>` + sym(cx, cy - R - 6, 2.15) : coin(cx, cy - R - 2, 27, 1.15)) + sparkle(cx + 44, cy - R - 26, 6) + sparkle(cx - 92, cy - 54, 3.5) + sparkle(cx + 98, cy + 40, 3);
    return [svg2(W, H, b), W, H];
  };

  items.show = () => {
    const W = 200, H = 290;
    let b = frame(6, 6, 188, 278, 16, 10);
    b += `<defs><radialGradient id="${id}shp" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="${t.hero[2]}"/><stop offset=".6" stop-color="${t.hero[1]}"/><stop offset="1" stop-color="${t.page[0]}"/></radialGradient><clipPath id="${id}shc"><rect x="18" y="18" width="164" height="254" rx="9"/></clipPath></defs><rect x="18" y="18" width="164" height="254" rx="9" fill="url(#${id}shp)"/>`;
    // faint symbol pattern over the whole panel
    let pat = '';
    for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) { const x = 22 + col * 39 + (row % 2) * 19.5, y = 30 + row * 38; pat += sym(x, y, .5); }
    b += `<g clip-path="url(#${id}shc)" opacity=".13">${pat}</g>`;
    b += `<rect x="26" y="26" width="148" height="238" rx="7" fill="none" stroke="${u('m')}" stroke-width="1.3"/>`;
    b += sym(40, 40, .62) + sym(160, 40, .62) + sym(40, 250, .62, 180) + sym(160, 250, .62, 180);
    // the big emblem in a polished double ring
    b += `<circle cx="100" cy="132" r="62" fill="${u('gl')}"/><g filter="url(#${id}sh)"><circle cx="100" cy="132" r="50" fill="${u('m')}"/></g><circle cx="100" cy="132" r="44" fill="${t.page[0]}"/><circle cx="100" cy="132" r="44" fill="url(#${id}shp)" opacity=".7"/><circle cx="100" cy="132" r="40" fill="none" stroke="${u('m')}" stroke-width="1.2"/>`;
    b += sym(100, 132, 1.72);
    b += `<g filter="url(#${id}sh)"><path d="M48 216 H152 L162 230 L152 244 H48 L38 230Z" fill="${u('m')}"/></g><path d="M51 219 H149 L157 230 L149 241 H51 L43 230Z" fill="${t.page[0]}"/>` + mtext(100, 230.5, t.word, t.word.length > 6 ? 12 : 14, 3.5);
    return [svg2(W, H, b), W, H];
  };

  items.spy = () => {
    const W = 320, H = 220;
    let b = frame(6, 6, W - 12, H - 12, 16, 9);
    b += `<text x="160" y="32" text-anchor="middle" font-family="${F}" font-style="italic" font-size="12.5" fill="${m[0]}" opacity=".95">by order of ${t.order}</text>`;
    // the dossier scroll with a wax seal
    b += `<g filter="url(#${id}sh)"><rect x="92" y="44" width="136" height="102" rx="3" fill="${u('paper')}"/></g><rect x="86" y="40" width="148" height="10" rx="5" fill="${u('m')}"/><rect x="86" y="140" width="148" height="10" rx="5" fill="${u('m')}"/>`;
    for (let i = 0; i < 6; i++) b += `<path d="M106 ${62 + i * 12} H${i === 5 ? 170 : 214}" stroke="#9A8358" stroke-width="1.1" opacity=".55"/>`;
    b += `<path d="M168 150 L160 172 L170 166 L176 176 L182 150Z" fill="${t.sa[1]}" stroke="${m[2]}" stroke-width=".6"/><path d="M196 150 L204 172 L194 166 L188 176 L182 150Z" fill="${t.sa[2]}" stroke="${m[2]}" stroke-width=".6"/>`;
    b += `<g transform="translate(182 128)"><circle r="20" fill="${t.sa[1]}"/><circle r="20" fill="${u('bev')}" opacity=".35"/>${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<circle cx="${Math.cos(a) * 19}" cy="${Math.sin(a) * 19}" r="3" fill="${t.sa[1]}"/>`; }).join('')}<circle r="14" fill="none" stroke="${t.sa[2]}" stroke-width="1.2"/></g>` + sym(182, 128, .62);
    const ry = 186;
    for (const mm of [1, -1]) { const Xx = (x) => 160 + mm * (x - 160); b += `<path d="M${Xx(84)} ${ry - 9} L${Xx(50)} ${ry - 11} L${Xx(60)} ${ry} L${Xx(50)} ${ry + 11} L${Xx(84)} ${ry + 9}Z" fill="${t.sa[2]}" stroke="${m[0]}" stroke-width=".8"/><path d="M${Xx(84)} ${ry - 9} L${Xx(76)} ${ry - 4} L${Xx(84)} ${ry + 9}" fill="#000" opacity=".35"/>`; }
    b += `<g filter="url(#${id}sh)"><rect x="76" y="${ry - 16}" width="168" height="32" rx="8" fill="${u('m')}"/></g><rect x="79" y="${ry - 13}" width="162" height="26" rx="6" fill="${t.page[0]}"/>` + mtext(160, ry + .5, 'TOP SECRET', 14, 4.5);
    return [svg2(W, H, b), W, H];
  };

  items.biz = () => {
    const W = 440, H = 440, x0 = 14, s0 = W - 28, cor = s0 * .135, side = (s0 - 2 * cor) / 9;
    let b = frame(6, 6, W - 12, H - 12, 22, 8);
    const G = [t.yards[0], t.yards[1], t.yards[2], t.yards[3], t.acc, t.sa[1], t.create[1], m[1]];
    const tile = (x, y, w, h, edge, k, special) => {
      let o = `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="3" fill="${u('tile')}" stroke="#fff" stroke-opacity=".16" stroke-width=".8"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${(h - 3) * .45}" rx="2.5" fill="#fff" opacity=".05"/>`;
      if (special) return o + sym(x + w / 2, y + h / 2, Math.min(w, h) / 46);
      const p = 3.2, th = 5.2, col = G[k % 8];
      if (edge === 'T') o += `<rect x="${x + p}" y="${y + p}" width="${w - 2 * p}" height="${th}" rx="${th / 2}" fill="${col}"/>`;
      if (edge === 'B') o += `<rect x="${x + p}" y="${y + h - p - th}" width="${w - 2 * p}" height="${th}" rx="${th / 2}" fill="${col}"/>`;
      if (edge === 'L') o += `<rect x="${x + p}" y="${y + p}" width="${th}" height="${h - 2 * p}" rx="${th / 2}" fill="${col}"/>`;
      if (edge === 'R') o += `<rect x="${x + w - p - th}" y="${y + p}" width="${th}" height="${h - 2 * p}" rx="${th / 2}" fill="${col}"/>`;
      o += `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="1.3" fill="#fff" opacity=".5"/>`;
      return o;
    };
    for (let i = 0; i < 9; i++) {
      const g = Math.floor(i / 3), sp = i === 1 || i === 4 || i === 7;
      b += tile(x0 + cor + i * side, x0, side, cor, 'T', g, sp);
      b += tile(x0 + s0 - cor, x0 + cor + i * side, cor, side, 'R', g + 2, sp);
      b += tile(x0 + cor + (8 - i) * side, x0 + s0 - cor, side, cor, 'B', g + 4, sp);
      b += tile(x0, x0 + cor + (8 - i) * side, cor, side, 'L', g + 6, sp);
    }
    [[x0, x0], [x0 + s0 - cor, x0], [x0 + s0 - cor, x0 + s0 - cor], [x0, x0 + s0 - cor]].forEach(([x, y], k) => {
      b += `<defs><linearGradient id="${id}cor${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.yards[k]}"/><stop offset="1" stop-color="${t.sa[2]}"/></linearGradient></defs><rect x="${x + 1}" y="${y + 1}" width="${cor - 2}" height="${cor - 2}" rx="7" fill="url(#${id}cor${k})"/><rect x="${x + 1}" y="${y + 1}" width="${cor - 2}" height="${(cor - 2) / 2}" rx="7" fill="#fff" opacity=".14"/><circle cx="${x + cor / 2}" cy="${y + cor / 2}" r="${cor * .3}" fill="${t.page[0]}" stroke="#fff" stroke-width="2"/>` + sym(x + cor / 2, y + cor / 2, cor / 62);
    });
    // centre: an oval medallion with marquee lights, the symbol and a script title
    const cx = W / 2, cy = H / 2, rx = 104, ry = 118;
    b += `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 22}" ry="${ry + 22}" fill="${u('gl')}"/><g filter="url(#${id}sh)"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${u('m')}"/></g><ellipse cx="${cx}" cy="${cy}" rx="${rx - 9}" ry="${ry - 9}" fill="${u('gr')}"/>`;
    b += `<clipPath id="${id}ov"><ellipse cx="${cx}" cy="${cy}" rx="${rx - 9}" ry="${ry - 9}"/></clipPath><g clip-path="url(#${id}ov)"><g transform="translate(${cx - rx} ${cy - ry}) scale(${(2 * rx) / 300} ${(2 * ry) / 600})">${pattern(t, 300, 600, pi + 50)}</g></g>`;
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; b += `<circle cx="${cx + Math.cos(a) * (rx - 4.5)}" cy="${cy + Math.sin(a) * (ry - 4.5)}" r="2.3" fill="#FFF7D6" filter="url(#${id}glw)"/>`; }
    b += `<text x="${cx}" y="${cy - 66}" text-anchor="middle" dominant-baseline="central" font-family="'Brush Script MT','Segoe Script',cursive" font-style="italic" font-size="40" fill="${u('mv')}" stroke="#000" stroke-opacity=".5" stroke-width="1.6" paint-order="stroke">Business</text>`;
    b += sym(cx, cy + 4, 2.3);
    const die = (x, y, P, rot) => { let o = `<g transform="rotate(${rot} ${x} ${y})"><g filter="url(#${id}sh)"><rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="7" fill="${u('m')}"/></g><rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="5.5" fill="${t.page[0]}"/>`; for (const [a, d] of P) o += `<circle cx="${x + a * 7}" cy="${y + d * 7}" r="2.6" fill="${t.acc}"/>`; return o + '</g>'; };
    b += die(cx - 22, cy + 76, [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], -10) + die(cx + 22, cy + 76, [[-1, -1], [0, 0], [1, 1]], 12);
    return [svg2(W, H, b), W, H];
  };
  return items;
}

const OUT = path.join(__dirname, 'packs');
fs.mkdirSync(OUT, { recursive: true });
const NAMES = { theme: 'App theme', ring: 'Profile ring', badge: 'Name badge', win: 'Winner card', ticket: 'Housie ticket', ludo: 'Home Run', rush: 'Colour Rush', biz: 'Business', draw: 'Draw & Guess', show: 'Show card back', spy: 'Spy card' };
const data = PICKS.map((t, pi) => {
  const it = pack(t, pi);
  const out = {};
  for (const [k, fn] of Object.entries(it)) { const [s, w, h] = fn(); out[k] = { s, w, h }; fs.writeFileSync(path.join(OUT, `n${t.no}_${k}.svg`), s); }
  return { t, out };
});
module.exports = { data, NAMES, PICKS };
if (require.main === module) console.log('ok', data.length);
