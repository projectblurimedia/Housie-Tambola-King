import type { AppTheme } from './colors';
import { mixHex as mix } from './colors';

/**
 * The page background (owner's pick, 2026-12-19: "Portal + fleur-de-lis crown" from the backgrounds
 * gallery): a nebula sky in the app theme's colours, stars and shooting stars, two light beams from the
 * header's left and right buttons down onto a glowing portal ring at the bottom, a gold fleur-de-lis
 * crown in the ring and Housie balls round it. Built as one SVG string for the screen size (parsed once
 * per theme + size). No blur filters — soft light is drawn with radial gradients, cheap on low-end phones.
 */

/** Seeded random numbers, so the stars sit in the same places on every screen. */
function rnd(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n: number) => n.toFixed(1);

const glow = (id: string, x: number, y: number, r: number, col: string, o = 0.5) =>
  `<defs><radialGradient id="${id}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${col}" stop-opacity="${o}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id})"/>`;
const blob = (id: string, x: number, y: number, rx: number, ry: number, col: string, o: number) =>
  `<defs><radialGradient id="${id}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${col}" stop-opacity="${o}"/><stop offset=".55" stop-color="${col}" stop-opacity="${(o * 0.45).toFixed(2)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#${id})"/>`;
const sparkle = (x: number, y: number, r: number, col = '#FFF6C8', o = 0.9) =>
  `<path d="M${f(x)} ${f(y - r)} Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)} Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)} Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)} Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)}Z" fill="${col}" opacity="${o.toFixed(2)}"/>`;
const shadow = (x: number, y: number, rx: number, o = 0.45) =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(rx * 0.22)}" fill="#000" opacity="${o}"/>`;

function ball(id: string, x: number, y: number, r: number, col: string, num: number) {
  return `<defs><radialGradient id="${id}" cx="32%" cy="28%" r="75%"><stop offset="0" stop-color="${mix(col, '#FFFFFF', 0.55)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${mix(col, '#000000', 0.6)}"/></radialGradient></defs>${shadow(x, y + r * 1.02, r * 0.85)}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id})"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.52)}" fill="#fff"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.52)}" fill="none" stroke="#F5C542" stroke-width="${f(r * 0.06)}"/><text x="${f(x)}" y="${f(y + r * 0.2)}" text-anchor="middle" font-family="Poppins_700Bold" font-size="${f(r * 0.55)}" fill="#2a1438">${num}</text><ellipse cx="${f(x - r * 0.38)}" cy="${f(y - r * 0.5)}" rx="${f(r * 0.3)}" ry="${f(r * 0.16)}" fill="#fff" opacity=".7" transform="rotate(-30 ${f(x - r * 0.38)} ${f(y - r * 0.5)})"/>`;
}

/** A light beam from (x, y) to (tx, ty), widening to w on each side and fading out. */
function beam(id: string, x: number, y: number, tx: number, ty: number, w: number, col: string, o: number) {
  const dx = tx - x;
  const dy = ty - y;
  const L = Math.hypot(dx, dy);
  const nx = -dy / L;
  const ny = dx / L;
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x)}" y1="${f(y)}" x2="${f(tx)}" y2="${f(ty)}"><stop offset="0" stop-color="${col}" stop-opacity="${o}"/><stop offset=".75" stop-color="${col}" stop-opacity="${(o * 0.45).toFixed(2)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="M${f(x + nx * 3)} ${f(y + ny * 3)} L${f(x - nx * 3)} ${f(y - ny * 3)} L${f(tx - nx * w)} ${f(ty - ny * w)} L${f(tx + nx * w)} ${f(ty + ny * w)}Z" fill="url(#${id})"/>${glow(id + 's', x, y, 18, col, 0.7)}`;
}

// ---- Fleur-de-lis crown (gallery crown 3), drawn round (0, 0) at scale 1, about 104 wide ----
const GOLD_DEFS = `<linearGradient id="cg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6B4202"/><stop offset=".14" stop-color="#C8930F"/><stop offset=".3" stop-color="#FFF6CF"/><stop offset=".42" stop-color="#F3C94B"/><stop offset=".62" stop-color="#A8740A"/><stop offset=".8" stop-color="#F8DC7A"/><stop offset="1" stop-color="#6B4202"/></linearGradient><linearGradient id="cgv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF8D6"/><stop offset=".35" stop-color="#EFC144"/><stop offset=".62" stop-color="#93620A"/><stop offset="1" stop-color="#F0CB5E"/></linearGradient><radialGradient id="cp" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#F3ECE0"/><stop offset="1" stop-color="#9E917C"/></radialGradient><linearGradient id="cvl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3A8A"/><stop offset="1" stop-color="#0B1336"/></linearGradient>`;
function cut(cx: number, cy: number, r: number, c: string, setting = true) {
  const pts = (k: number) =>
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map((i) => `${f(cx + Math.cos((i * Math.PI) / 4 + Math.PI / 8) * r * k)},${f(cy + Math.sin((i * Math.PI) / 4 + Math.PI / 8) * r * k)}`)
      .join(' ');
  return `${setting ? `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 1.3)}" fill="url(#cgv)" stroke="#5A3802" stroke-width=".5"/>` : ''}<polygon points="${pts(1)}" fill="${c}"/><polygon points="${pts(0.55)}" fill="${mix(c, '#FFFFFF', 0.35)}" opacity=".8"/><path d="M${f(cx - r)} ${f(cy)} L${f(cx)} ${f(cy - r)} L${f(cx + r * 0.2)} ${f(cy - r * 0.2)}Z" fill="#fff" opacity=".45"/><path d="M${f(cx + r)} ${f(cy)} L${f(cx)} ${f(cy + r)} L${f(cx - r * 0.2)} ${f(cy + r * 0.2)}Z" fill="#000" opacity=".3"/><circle cx="${f(cx - r * 0.35)}" cy="${f(cy - r * 0.38)}" r="${f(r * 0.22)}" fill="#fff"/>`;
}
const pearl = (cx: number, cy: number, r: number) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" fill="url(#cp)"/>`;
const glint = (x: number, y: number, r: number) =>
  `<path d="M${x} ${y - r} L${f(x + r * 0.18)} ${f(y - r * 0.18)} L${x + r} ${y} L${f(x + r * 0.18)} ${f(y + r * 0.18)} L${x} ${y + r} L${f(x - r * 0.18)} ${f(y + r * 0.18)} L${x - r} ${y} L${f(x - r * 0.18)} ${f(y - r * 0.18)}Z" fill="#fff"/>`;
const fleur = (x: number, yb: number, h: number) =>
  `<g transform="translate(${x} ${yb}) scale(${(h / 40).toFixed(3)})"><path d="M0 -40 C8 -30 8 -18 0 -8 C-8 -18 -8 -30 0 -40Z" fill="url(#cg)" stroke="#5A3802" stroke-width="1"/><path d="M-2 -10 C-14 -10 -22 -22 -16 -30 C-12 -22 -6 -18 -2 -16Z" fill="url(#cg)" stroke="#5A3802" stroke-width="1"/><path d="M2 -10 C14 -10 22 -22 16 -30 C12 -22 6 -18 2 -16Z" fill="url(#cg)" stroke="#5A3802" stroke-width="1"/><rect x="-10" y="-10" width="20" height="5" rx="2" fill="url(#cgv)" stroke="#5A3802" stroke-width=".8"/><path d="M-4 -5 L0 0 L4 -5Z" fill="url(#cgv)"/></g>`;
function crown(x: number, y: number, s: number) {
  const bandPearls = [-33, -11, 11, 33].map((k) => pearl(k, 19.5, 1.7)).join('');
  const lowPearls = [-44, -33, -11, 11, 33, 44].map((k) => pearl(k, 43.5, 1.7)).join('');
  return `<defs>${GOLD_DEFS}</defs><g transform="translate(${f(x)} ${f(y)}) scale(${s.toFixed(3)})">${shadow(0, 56, 60, 0.55)}<path d="M-46 22 Q0 -4 46 22Z" fill="url(#cvl)"/>${fleur(0, 14, 46)}${fleur(-24, 18, 36)}${fleur(24, 18, 36)}${fleur(-44, 22, 26)}${fleur(44, 22, 26)}${cut(0, -14, 3, '#E11D48', false)}<path d="M-52 16 Q0 8 52 16 L52 46 Q0 38 -52 46Z" fill="url(#cg)" stroke="#5A3802" stroke-width="1.2"/><path d="M-52 20 Q0 12 52 20" fill="none" stroke="#FFF8D6" stroke-width="1.3"/><path d="M-52 42 Q0 34 52 42" fill="none" stroke="#5A3802" stroke-width="1"/>${bandPearls}${cut(0, 30, 7, '#E11D48')}${cut(-22, 31, 5, '#2563EB')}${cut(22, 31, 5, '#2563EB')}${cut(-40, 33, 3.8, '#059669')}${cut(40, 33, 3.8, '#059669')}${lowPearls}${glint(-24, -14, 6)}${glint(14, 26, 5)}${glint(0, -34, 6)}</g>`;
}

/**
 * The whole scene for a W × H screen. `beamY` is the header buttons' centre line; the beams start
 * just inside the left and right header buttons.
 */
export function portalSceneXml(t: AppTheme, W: number, H: number, beamY: number): string {
  const k = W / 284; // the scene was designed on a 284-wide phone
  const h0 = mix(t.hero[0], t.hero[1], 0.6);
  const [, h1, h2] = t.hero;
  const pl = t.primaryLight;
  const neb = [pl, t.createCard[1], t.joinCard[1], '#F5C542'];
  const balls = [t.createCard[1], t.joinCard[1], '#E11D48', '#F59E0B', '#10B981'];
  // Ring and crown sit on the bottom; everything else spreads over the height.
  const cx = W / 2;
  const ry = H - 56 * k;
  const out: string[] = [];
  out.push(
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(h0, h1, 0.8)}"/><stop offset=".6" stop-color="${h1}"/><stop offset="1" stop-color="${h2}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sky)"/>`,
  );
  // Nebula: soft coloured clouds.
  const R = rnd(3);
  for (let i = 0; i < 8; i++) {
    out.push(blob(`nb${i}`, R() * W, R() * H, (50 + R() * 80) * k * 1.3, (30 + R() * 50) * k * 1.3, neb[i % neb.length], 0.4 * (0.5 + R() * 0.5)));
  }
  // Stars.
  const S = rnd(11);
  let stars = '';
  for (let i = 0; i < 120; i++) {
    const r = S() * 1.3 + 0.3;
    stars += `<circle cx="${f(S() * W)}" cy="${f(S() * H)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(0.35 + S() * 0.65).toFixed(2)}"/>`;
  }
  out.push(stars);
  // Two shooting stars.
  for (const [x, y, l, i] of [
    [120 * k, H * 0.1, 46 * k, 0],
    [250 * k, H * 0.42, 30 * k, 1],
  ]) {
    out.push(
      `<defs><linearGradient id="sh${i}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><line x1="${f(x - l)}" y1="${f(y - l * 0.45)}" x2="${f(x)}" y2="${f(y)}" stroke="url(#sh${i})" stroke-width="1.6" stroke-linecap="round"/><circle cx="${f(x)}" cy="${f(y)}" r="1.8" fill="#fff"/>`,
    );
  }
  // Beams from the header buttons onto the ring.
  const bx = 30;
  out.push(beam('b1', bx, beamY, cx - 18 * k, ry - 2 * k, 50 * k, pl, 0.38), beam('b2', W - bx, beamY, cx + 18 * k, ry - 2 * k, 50 * k, pl, 0.38));
  // Portal ring.
  const rx = 108 * k;
  const rr = 44 * k;
  out.push(
    glow('pg', cx, ry, rx * 1.4, pl, 0.55),
    `<ellipse cx="${f(cx)}" cy="${f(ry)}" rx="${f(rx)}" ry="${f(rr)}" fill="none" stroke="${pl}" stroke-opacity=".35" stroke-width="${f(16 * k)}"/>`,
    `<ellipse cx="${f(cx)}" cy="${f(ry)}" rx="${f(rx)}" ry="${f(rr)}" fill="none" stroke="${pl}" stroke-opacity=".7" stroke-width="${f(6 * k)}"/>`,
    `<ellipse cx="${f(cx)}" cy="${f(ry)}" rx="${f(rx)}" ry="${f(rr)}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="${f(2.2 * k)}"/>`,
    `<ellipse cx="${f(cx)}" cy="${f(ry)}" rx="${f(rx * 0.72)}" ry="${f(rr * 0.7)}" fill="${pl}" opacity=".22"/>`,
    `<ellipse cx="${f(cx)}" cy="${f(ry)}" rx="${f(rx * 1.18)}" ry="${f(rr * 1.2)}" fill="none" stroke="#F5C542" stroke-opacity=".6" stroke-dasharray="${f(2 * k)} ${f(7 * k)}" stroke-width="${f(2 * k)}"/>`,
    `<ellipse cx="${f(cx)}" cy="${f(ry)}" rx="${f(rx * 1.36)}" ry="${f(rr * 1.38)}" fill="none" stroke="#F5C542" stroke-opacity=".3" stroke-width="${f(k)}"/>`,
    glow('pool', cx, ry - 8 * k, 70 * k, pl, 0.55),
  );
  // Crown in the ring, balls round it.
  out.push(crown(cx, ry - 40 * k, 0.8 * k));
  out.push(
    ball('ba', cx - 90 * k, ry - 36 * k, 15 * k, balls[0], 7),
    ball('bb', cx + 90 * k, ry - 43 * k, 14 * k, balls[1], 65),
    ball('bc', cx - 116 * k, ry + 42 * k, 15 * k, balls[3], 90),
    ball('bd', cx + 120 * k, ry + 36 * k, 13 * k, balls[4], 12),
  );
  // Gold sparkles round the bottom.
  const G = rnd(5);
  for (let i = 0; i < 22; i++) out.push(sparkle(G() * W, H - (G() * 224 * k), (2 + G() * 5) * k, '#FFF6C8', 0.4 + G() * 0.5));
  // Soft vignette.
  out.push(
    `<defs><radialGradient id="vg" cx="50%" cy="45%" r="78%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#vg)"/>`,
  );
  // Softly blurred as a whole (owner: the picture stood out too much; glass cards over a soft scene read as frosted).
  const soft = `<defs><filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${f(1.5 * k)}"/></filter></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}">${soft}<g filter="url(#soft)">${out.join('')}</g></svg>`;
}
