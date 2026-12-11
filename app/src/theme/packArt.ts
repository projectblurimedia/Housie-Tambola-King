// SVG drawings for the theme packs (ported from the packs gallery, without filters so
// react-native-svg draws them the same on every phone). Each returns an SVG string for SvgXml.
import { THEME_PACKS, type PackMotif, type ThemePack } from './themePacks';

const f1 = (n: number) => n.toFixed(1);
const stops = (cs: string[]) => cs.map((c, i) => `<stop offset="${(i / Math.max(1, cs.length - 1)).toFixed(3)}" stop-color="${c}"/>`).join('');
const LG = (id: string, cs: string[], x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(cs)}</linearGradient>`;
const RG = (id: string, cs: string[]) => `<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5">${stops(cs)}</radialGradient>`;

const STAR = (() => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 4.2 : 10;
    d += (i ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(r * Math.sin(a));
  }
  return d + 'Z';
})();
const GEAR = (() => {
  let d = '';
  const n = 10;
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n;
    const r = i % 2 ? 7.2 : 10;
    const a2 = a + (Math.PI / n) * 0.55;
    d += (i ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(r * Math.sin(a)) + 'L' + f1(r * Math.cos(a2)) + ' ' + f1(r * Math.sin(a2));
  }
  return d + 'ZM3.2 0A3.2 3.2 0 1 0-3.2 0A3.2 3.2 0 1 0 3.2 0Z';
})();

/** Crescent: the circle r 9 at (-1, 0) minus the circle r 7.4 at (3.4, -2.6). */
const MOON = (() => {
  const [x1, y1, r1, x2, y2, r2] = [-1, 0.6, 9, 3.4, -2.2, 7.4];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(r1 * r1 - a * a);
  const mx = x1 + (a * dx) / d;
  const my = y1 + (a * dy) / d;
  const p = [mx + (h * dy) / d, my - (h * dx) / d];
  const q = [mx - (h * dy) / d, my + (h * dx) / d];
  return `M${f1(p[0])} ${f1(p[1])}A${r1} ${r1} 0 1 0 ${f1(q[0])} ${f1(q[1])}A${r2} ${r2} 0 0 1 ${f1(p[0])} ${f1(p[1])}Z`;
})();

/** Motif paths in a −10…10 box: main shape, light details (white), dark lines. */
const M: Record<PackMotif, { d?: string; hi?: string; ln?: string; fl?: string; st?: string; extra?: (fill: string, dark: string) => string }> = {
  heart: { d: 'M0 8.6C-9.5 2.4-11.2-4.8-6.4-8.2C-3.4-10.2-0.6-8.6 0-5.6C0.6-8.6 3.4-10.2 6.4-8.2C11.2-4.8 9.5 2.4 0 8.6Z', hi: 'M-6.4-6.2C-4.6-7.6-3-7.2-2.2-6' },
  lips: { d: 'M-10.5 0.4C-8-3.6-5.4-6-2.6-5.2C-1.4-4.8-0.5-4.2 0-3.6C0.5-4.2 1.4-4.8 2.6-5.2C5.4-6 8-3.6 10.5 0.4C7.6 5.2 3.8 7.2 0 7.2C-3.8 7.2-7.6 5.2-10.5 0.4Z', ln: 'M-9.6 0.6C-6 1.6-2.6 2.2 0 1.4C2.6 2.2 6 1.6 9.6 0.6', hi: 'M-5 3.6C-2.5 4.8 2.5 4.8 5 3.6' },
  crown: {
    d: 'M-10.5 6.5L-11.5-5.5L-5.2 0.2L0-9.5L5.2 0.2L11.5-5.5L10.5 6.5Z',
    extra: () => '<circle cx="-5" cy="5" r="1.2" fill="#e11d48"/><circle cy="5" r="1.4" fill="#2563eb"/><circle cx="5" cy="5" r="1.2" fill="#10b981"/><circle cy="-9.5" r="1.4" fill="#fff7cf"/>',
  },
  snow: { st: 'M0-10V10M-8.66-5L8.66 5M-8.66 5L8.66-5M0-6.5L-2.6-9M0-6.5L2.6-9M0 6.5L-2.6 9M0 6.5L2.6 9M-5.6-3.25L-8.6-2.6M-5.6-3.25L-6.2-6.4M5.6 3.25L8.6 2.6M5.6 3.25L6.2 6.4M5.6-3.25L8.6-2.6M5.6-3.25L6.2-6.4M-5.6 3.25L-8.6 2.6M-5.6 3.25L-6.2 6.4' },
  star: { d: STAR, hi: 'M-1.5-6L0-9' },
  leaf: { d: 'M0-10.5C7.5-6.5 8.6 3 0 10.5C-8.6 3-7.5-6.5 0-10.5Z', ln: 'M0-9V10M0-3L4-6M0 1L4.6-2M0-3L-4-6M0 1L-4.6-2M0 5L4 2.6M0 5L-4 2.6' },
  cut: { d: 'M-10-3.2L-5.6-9H5.6L10-3.2L0 10.2Z', fl: 'M-10-3.2H10M-5.6-9L-2.8-3.2L0-9L2.8-3.2L5.6-9M-2.8-3.2L0 10.2L2.8-3.2M-10-3.2L0 10.2M10-3.2L0 10.2' },
  gear: { d: GEAR },
  // A rich red garden rose (owner, 2026-12-11: the old one was not premium): green leaves, a deep
  // red cup, a bright red bloom with a curled spiral heart and a soft pink highlight.
  rose: {
    d: 'M-6.4-1.6C-7.4-6.4-3.8-9.8 0-9.6C3.8-9.8 7.4-6.4 6.4-1.6C4.4 0.6-4.4 0.6-6.4-1.6Z',
    extra: () =>
      '<path d="M-0.6 5.6C-4.6 9-9.4 8.2-10.4 4.4C-6.8 3-3.2 3.6-0.6 5.6Z" fill="#15803D" stroke="#052E16" stroke-width=".6"/>' +
      '<path d="M0.6 5.6C4.6 9 9.4 8.2 10.4 4.4C6.8 3 3.2 3.6 0.6 5.6Z" fill="#166534" stroke="#052E16" stroke-width=".6"/>' +
      '<path d="M-1.4 5.8C-4.4 6.8-7 6.2-8.6 4.8M1.4 5.8C4.4 6.8 7 6.2 8.6 4.8" fill="none" stroke="#4ADE80" stroke-width=".45" opacity=".8"/>' +
      '<path d="M-7-4.6C-10.2-3.4-10.6 1.6-8 4.4C-6.6 2.4-6.2-0.6-7-4.6ZM7-4.6C10.2-3.4 10.6 1.6 8 4.4C6.6 2.4 6.2-0.6 7-4.6Z" fill="#881337" stroke="#4C0519" stroke-width=".6"/>' +
      '<path d="M-7.6-2.4C-8.4 3.4-4.4 7.4 0 7.4C4.4 7.4 8.4 3.4 7.6-2.4C5.6-0.6 3-0.2 0-0.6C-3-0.2-5.6-0.6-7.6-2.4Z" fill="#9F1239" stroke="#4C0519" stroke-width=".7"/>' +
      '<path d="M-5.4 0.6C-4.6 4.4-1.6 6.2 1.2 6.4C-0.6 4.8-1.2 2.6-0.6 0.2C-2.4 0.6-4 0.8-5.4 0.6Z" fill="#BE123C" opacity=".9"/>' +
      '<path d="M-6.4-1.6C-7.4-6.4-3.8-9.8 0-9.6C3.8-9.8 7.4-6.4 6.4-1.6C4.4 0.6-4.4 0.6-6.4-1.6Z" fill="#E11D48" stroke="#4C0519" stroke-width=".7"/>' +
      '<path d="M-4.2 2.6C-2.4 4.6 2.4 4.6 4.2 2.6M-6.4-1.6C-4-3.6-2.4-1 0-0.6C2.4-1 4-3.6 6.4-1.6" fill="none" stroke="#881337" stroke-width=".7"/>' +
      '<path d="M0-6.8C-2.8-6.8-3.8-3.6-1.6-2.4C0.6-1.2 2.8-2.8 2.2-5C1.8-6.2 0.2-6.2-0.4-5.2" fill="none" stroke="#881337" stroke-width=".9" stroke-linecap="round"/>' +
      '<path d="M-4.6-6.8C-3.4-8.4-1.6-9-0.2-9M-5.6 1.4C-4.6 3.4-3 4.6-1.4 5" fill="none" stroke="#FDA4AF" stroke-width=".8" opacity=".85" stroke-linecap="round"/>',
  },
  diya: {
    d: 'M-10.4 1.2C-9.2 8.6 9.2 8.6 10.4 1.2C4 3.6-4 3.6-10.4 1.2Z',
    ln: 'M-7 4.4C-2.4 5.8 2.4 5.8 7 4.4',
    extra: () => '<path d="M0-10.6C3.4-6.4 3.6-2.2 0 0.6C-3.6-2.2-3.4-6.4 0-10.6Z" fill="#fbbf24" stroke="#ea580c" stroke-width=".6"/><path d="M0-5.6C1.4-3.8 1.4-2 0-0.8C-1.4-2-1.4-3.8 0-5.6Z" fill="#fff7cf"/>',
  },
  // A smooth crescent with soft craters and a little four-point star beside it (owner, 2026-12-11).
  moon: {
    d: MOON,
    hi: 'M-7.6-3.6C-8.6-0.6-8.2 3-6.2 5.6',
    extra: (fill) =>
      '<circle cx="-5.2" cy="2.4" r="1.1" fill="#000" opacity=".12"/><circle cx="-3.4" cy="6" r=".7" fill="#000" opacity=".12"/>' +
      '<path d="M6.4-9.6L7.1-7.5L9.2-6.8L7.1-6.1L6.4-4L5.7-6.1L3.6-6.8L5.7-7.5Z" fill="' + fill + '" opacity=".95"/>',
  },
  butterfly: {
    d: 'M0-2C-2.6-8.6-10-10.4-10.4-4.4C-10.6-0.4-5.4 1-1.2 0.2C-6 2.2-8.4 7-5.4 9.2C-2.4 10.6-0.4 5.6 0 2C0.4 5.6 2.4 10.6 5.4 9.2C8.4 7 6 2.2 1.2 0.2C5.4 1 10.6-0.4 10.4-4.4C10-10.4 2.6-8.6 0-2Z',
    ln: 'M0-3V7M0-3L-2-7M0-3L2-7',
    extra: () => '<path d="M-7.6-5.4C-7.6-3.4-5.6-2.4-3.6-2.8C-4.6-4.8-5.8-6-7.6-5.4ZM7.6-5.4C7.6-3.4 5.6-2.4 3.6-2.8C4.6-4.8 5.8-6 7.6-5.4Z" fill="#fff" opacity=".35"/>',
  },
  flame: {
    d: 'M0 10.4C-7.2 10.4-9.4 3.4-6.4-2.2C-5.4 1-3.4 1.2-3.2-1C-3.2-5.4 0-7.6 1-10.6C2.2-6.4 7.4-3.2 7.4 3.2C7.4 7.4 4.2 10.4 0 10.4Z',
    extra: () => '<path d="M0 9.2C-3.2 9.2-4.4 6.2-2.2 3C-1.2 5.2 1 4.4 0 1C3.2 3 4.4 6.2 3.2 8.2C2.4 9 1.2 9.2 0 9.2Z" fill="#fde047" opacity=".9"/>',
  },
  bolt: { d: 'M2.6-10.5L-6.8 1.4H-1.2L-3.4 10.5L7-2.4H1.4L4.2-10.5Z' },
};

/** One motif at (x, y), s wide. */
export function motif(mot: PackMotif, x: number, y: number, s: number, fill: string, dark: string, opacity = 1): string {
  const m = M[mot];
  const k = s / 20;
  let body = '';
  if (m.st) body = `<path d="${m.st}" fill="none" stroke="${fill}" stroke-width="2.1" stroke-linecap="round"/><circle r="1.8" fill="${fill}"/>`;
  else {
    body = `<path d="${m.d}" fill="${fill}" stroke="${dark}" stroke-width=".8" stroke-linejoin="round" fill-rule="${mot === 'gear' ? 'evenodd' : 'nonzero'}"/>`;
    if (m.fl) body += `<path d="${m.fl}" fill="none" stroke="#fff" stroke-width=".6" opacity=".6"/>`;
    if (m.ln) body += `<path d="${m.ln}" fill="none" stroke="${dark}" stroke-width=".8" opacity=".7"/>`;
    if (m.hi) body += `<path d="${m.hi}" fill="none" stroke="#fff" stroke-width="1" opacity=".55" stroke-linecap="round"/>`;
    if (m.extra) body += m.extra(fill, dark);
  }
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(3)})" opacity="${opacity}">${body}</g>`;
}

/** A staggered pattern of the motif over a w × h box. */
function pattern(p: ThemePack, w: number, h: number, step: number, col: string, op: number) {
  let s = '';
  let row = 0;
  for (let y = step / 2; y < h + step; y += step) {
    for (let x = (row % 2) * (step / 2); x < w + step; x += step) s += motif(p.mot, x, y, step * 0.42, col, col);
    row++;
  }
  return `<g opacity="${op}">${s}</g>`;
}

/** The pack's surface (gradient + soft motif pattern + gloss) for a w × h box. */
function surface(p: ThemePack, id: string, w: number, h: number, light = !p.dark) {
  const cs = light ? [p.paper[0], p.paper[1], p.paper[0]] : [p.hero[0], p.hero[1], p.hero[0]];
  return {
    defs: LG(id + 's', cs),
    body:
      `<rect width="${w}" height="${h}" fill="url(#${id}s)"/>` +
      pattern(p, w, h, Math.max(13, Math.min(w, h) / 4.5), light ? p.acc : p.acc2, light ? 0.13 : 0.2) +
      `<path d="M0 ${f1(h * 0.32)}L${f1(w * 0.38)} 0H${f1(w * 0.52)}L0 ${f1(h * 0.56)}Z" fill="#fff" opacity=".1"/>`,
  };
}

const cache = new Map<string, string>();
const memo = (k: string, make: () => string) => {
  const hit = cache.get(k);
  if (hit) return hit;
  const v = make();
  cache.set(k, v);
  return v;
};

/** Profile ring, 140 × 140 viewBox, photo circle r 31.5 at (70, 76) left clear. lite = ring only. */
export function packRingXml(i: number, lite = false): string {
  return memo(`r${i}${lite ? 'l' : ''}`, () => {
    const p = THEME_PACKS[i];
    const id = 'pkr' + i + (lite ? 'l' : '');
    const cx = 70;
    const cy = 76;
    let beads = '';
    for (let k = 0; k < 12; k++) {
      const a = (k * 30 * Math.PI) / 180;
      beads += `<circle cx="${f1(cx + 39.5 * Math.cos(a))}" cy="${f1(cy + 39.5 * Math.sin(a))}" r="1.4" fill="${p.metal[0]}"/>`;
    }
    const band = `<circle cx="${cx}" cy="${cy}" r="38.5" fill="none" stroke="url(#${id}r)" stroke-width="8"/><circle cx="${cx}" cy="${cy}" r="42.8" fill="none" stroke="${p.metal[0]}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="32.3" fill="none" stroke="${p.metal[2]}" stroke-width="1.4"/>`;
    if (lite) return `<svg viewBox="0 0 140 140"><defs>${LG(id + 'r', p.metal)}</defs>${band}${beads}</svg>`;
    let rays = '';
    for (let k = 0; k < 16; k++) rays += `<rect x="69.3" y="23" width="1.4" height="6" rx=".8" fill="${p.acc2}" opacity=".55" transform="rotate(${k * 22.5} ${cx} ${cy})"/>`;
    let side = '';
    (
      [
        [-49, 56, 10],
        [49, 56, 10],
        [-35, 101, 8],
        [35, 101, 8],
      ] as const
    ).forEach(([dx, y, s]) => (side += motif(p.mot, cx + dx, y, s, `url(#${id}o)`, p.metal[2])));
    // Glow as a ring (evenodd) so it never tints the photo.
    const glow = `<path d="M${cx - 54} ${cy}a54 54 0 1 0 108 0a54 54 0 1 0-108 0ZM${cx - 32} ${cy}a32 32 0 1 1 64 0a32 32 0 1 1-64 0Z" fill-rule="evenodd" fill="url(#${id}g)"/>`;
    return `<svg viewBox="0 0 140 140"><defs>${LG(id + 'r', p.metal)}${LG(id + 'o', [p.metal[0], p.acc, p.metal[2]], 0.8, 1)}${RG(id + 'g', [p.acc + 'aa', p.acc + '00'])}</defs>${glow}${rays}${band}${beads}${side}${motif(p.mot, cx, 33, 24, `url(#${id}o)`, p.metal[2])}</svg>`;
  });
}

/** Show card back, 81 × 117 viewBox like the other backs. */
export function packCardBackXml(i: number): string {
  return memo(`k${i}`, () => {
    const p = THEME_PACKS[i];
    const id = 'pkk' + i;
    const W = 78;
    const H = 112;
    const s = surface(p, id, W, H, false);
    return `<svg viewBox="-1 -1 81 117"><defs>${s.defs}${LG(id + 'f', p.metal)}${RG(id + 'md', [p.hero[2], p.hero[0]])}<clipPath id="${id}c"><rect width="${W}" height="${H}" rx="8"/></clipPath></defs>
<rect x="1" y="3" width="${W}" height="${H}" rx="8" fill="#000" opacity=".35"/><g clip-path="url(#${id}c)">${s.body}${pattern(p, W, H, 13, p.metal[0], 0.3)}</g>
<rect width="${W}" height="${H}" rx="8" fill="none" stroke="url(#${id}f)" stroke-width="2"/><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="5" fill="none" stroke="url(#${id}f)" stroke-width="1.4"/><rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="3.5" fill="none" stroke="url(#${id}f)" stroke-width=".6"/>
${[[9, 9], [W - 9, 9], [9, H - 9], [W - 9, H - 9]].map(([x, y]) => motif(p.mot, x, y, 8, `url(#${id}f)`, p.metal[2])).join('')}
<circle cx="${W / 2}" cy="${H / 2}" r="20" fill="url(#${id}md)" stroke="url(#${id}f)" stroke-width="2.2"/><circle cx="${W / 2}" cy="${H / 2}" r="16" fill="none" stroke="url(#${id}f)" stroke-width=".7"/>${motif(p.mot, W / 2, H / 2, 23, `url(#${id}f)`, p.metal[2])}</svg>`;
  });
}

/** Spy card without its word (the app draws the word), 112 × 140 viewBox from (4, 8). */
export function packSpyXml(i: number): string {
  return memo(`p${i}`, () => {
    const p = THEME_PACKS[i];
    const id = 'pkp' + i;
    const s = surface(p, id, 100, 128, false);
    return `<svg viewBox="4 8 112 140"><defs>${s.defs}${LG(id + 'f', p.metal)}<clipPath id="${id}c"><rect x="10" y="14" width="100" height="128" rx="10"/></clipPath></defs>
<g clip-path="url(#${id}c)"><g transform="translate(10 14)">${s.body}</g><rect x="10" y="14" width="100" height="20" fill="#000" opacity=".5"/>
<text x="60" y="27.5" text-anchor="middle" font-family="Poppins_700Bold" font-size="8" letter-spacing="2.4" fill="${p.metal[0]}">CLASSIFIED</text>
<g transform="rotate(-12 60 50)"><rect x="26" y="40" width="68" height="17" rx="3" fill="none" stroke="${p.acc}" stroke-width="1.8"/><text x="60" y="52" text-anchor="middle" font-family="Poppins_700Bold" font-size="8" fill="${p.acc}" letter-spacing="1">TOP SECRET</text></g>
${motif(p.mot, 60, 78, 28, `url(#${id}f)`, p.metal[2])}<rect x="22" y="98" width="76" height="26" rx="13" fill="#000" opacity=".55"/></g>
<rect x="10" y="14" width="100" height="128" rx="10" fill="none" stroke="url(#${id}f)" stroke-width="2.2"/></svg>`;
  });
}
/** Where the word sits on a pack spy card and its colour. */
export const packSpyWord = (i: number) => ({ top: (111 - 8) / 140, color: '#FFFFFF', glow: THEME_PACKS[i].acc });

/** Business board middle drawing (viewBox 0 0 150 150). */
export function packBizCentre(i: number): string {
  const p = THEME_PACKS[i];
  return `<rect x="16" y="16" width="118" height="118" rx="6" fill="${p.dark ? p.hero[0] : p.paper[0]}"/>${pattern(p, 150, 150, 22, p.dark ? p.acc2 : p.acc, 0.14)}<circle cx="75" cy="75" r="40" fill="none" stroke="${p.metal[1]}" stroke-width="1" opacity=".7"/>${motif(p.mot, 75, 46, 24, p.metal[1], p.metal[2])}`;
}
