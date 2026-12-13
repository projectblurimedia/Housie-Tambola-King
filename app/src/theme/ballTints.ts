import { currentAppTheme } from './colors';

const hexToHsl = (h: string): [number, number, number] => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, s, l];
};
const hslToHex = (h: number, s: number, l: number): string => {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * A theme colour made into a rich "jewel" ball colour (owner, 2026-12-13: on some themes the balls
 * were muddy — #3D2C06, #323137 — or washed-out pastels): the theme's own hue, saturation lifted,
 * lightness kept in the middle. Grey themes (Steel, Black Diamond) stay grey = polished metal.
 */
export function jewelTone(hex: string): string {
  const [h, s, l] = hexToHsl(hex);
  if (s < 0.2) return hslToHex(h, Math.min(s, 0.12), clamp(l, 0.42, 0.62)); // metal
  return hslToHex(h, Math.max(s, 0.68), clamp(l, 0.4, 0.54));
}

/**
 * Three clearly different ball colours from the theme: its own colours (main first, then the
 * Create / Join card colours) as jewel tones, each next ball the one furthest from those picked.
 */
export function themeBallTints(): [string, string, string] {
  const th = currentAppTheme();
  const cands = [th.primary, th.createCard[1], th.joinCard[0], th.createCard[0], th.joinCard[1], th.primaryLight, th.hero[2]].map(jewelTone);
  const lab = (c: string) => {
    const [h, s, l] = hexToHsl(c);
    const rad = (h * Math.PI) / 180;
    return [Math.cos(rad) * s * 100, Math.sin(rad) * s * 100, l * 160];
  };
  const dist = (a: string, b: string) => {
    const A = lab(a);
    const B = lab(b);
    return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
  };
  const out = [cands[0]];
  while (out.length < 3) {
    let best = cands[0];
    let bestD = -1;
    cands.forEach((c, i) => {
      const d = Math.min(...out.map((o) => dist(o, c))) - i * 2; // the theme's main colours first
      if (d > bestD) {
        bestD = d;
        best = c;
      }
    });
    out.push(best);
  }
  // Same colour twice (a one-colour theme): the extra balls become a lighter / deeper shade of it.
  if (dist(out[0], out[1]) < 12) out[1] = hslToHex(hexToHsl(out[0])[0], hexToHsl(out[0])[1], 0.6);
  if (dist(out[0], out[2]) < 12 || dist(out[1], out[2]) < 12) out[2] = hslToHex(hexToHsl(out[0])[0], hexToHsl(out[0])[1], 0.34);
  return [out[0], out[1], out[2]];
}
