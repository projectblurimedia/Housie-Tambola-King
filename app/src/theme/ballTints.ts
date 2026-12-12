import { currentAppTheme, mixHex } from './colors';

/**
 * Three clearly different ball colours from the theme (owner, 2026-12-11: two balls came out the
 * same colour): from the theme's card / brand colours, each next ball the one furthest from the
 * balls already picked. Only theme colours (no gold / pastel shades), so the balls always match the theme.
 */
export function themeBallTints(): [string, string, string] {
  const th = currentAppTheme();
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h: string) => {
    const [r, g, b] = rgb(h);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  };
  // Only a very dark colour is lifted a little (a pastel shade looked off-theme — owner, 2026-12-12).
  const lift = (h: string) => (lum(h) < 0.16 ? mixHex(h, '#FFFFFF', 0.18) : h);
  // Only the theme's own colours: its main colour first, then the Create / Join card colours.
  const cands = [th.primary, th.createCard[1], th.joinCard[0], th.createCard[0], th.joinCard[1], th.primaryLight, th.hero[2]].map(lift);
  const dist = (a: string, b: string) => {
    const A = rgb(a);
    const B = rgb(b);
    return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
  };
  const out = [cands[0]];
  while (out.length < 3) {
    let best = cands[0];
    let bestD = -1;
    // The theme's own colours first; lighter shades / gold only when they are clearly further apart.
    cands.forEach((c, i) => {
      const d = Math.min(...out.map((o) => dist(o, c))) - i * 2;
      if (d > bestD) {
        bestD = d;
        best = c;
      }
    });
    out.push(best);
  }
  return [out[0], out[1], out[2]];
}
