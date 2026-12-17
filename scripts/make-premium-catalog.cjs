#!/usr/bin/env node
/**
 * Builds admin-web/src/pages/premiumCatalog.json — every premium look in the app drawn exactly as
 * the app draws it (the app's own SVG components rendered to SVG text through a small
 * react-native-svg → <svg> shim) plus the colours the admin site needs for themes, tickets and
 * boards. Run after adding premium looks:  node scripts/make-premium-catalog.cjs
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.join(__dirname, '..');
const src = path.join(root, 'app', 'src');
const admin = path.join(root, 'admin-web');
const { build } = require(require.resolve('esbuild', { paths: [path.join(root, 'app')] }));
const S = src.split(path.sep).join('/');
const A = admin.split(path.sep).join('/');

const shimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-'));
// react-native-svg → plain SVG elements.
fs.writeFileSync(path.join(shimDir, 'svg.js'), `
const React = require('react');
const tag = (t) => { const C = (p) => React.createElement(t, p); C.displayName = t; return C; };
const Svg = (p) => React.createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: p.viewBox || ('0 0 ' + p.width + ' ' + p.height), ...p });
module.exports = { __esModule: true, default: Svg, Svg, Circle: tag('circle'), Ellipse: tag('ellipse'), G: tag('g'), Line: tag('line'), Path: tag('path'),
  Rect: tag('rect'), Polygon: tag('polygon'), Polyline: tag('polyline'), Defs: tag('defs'), Stop: tag('stop'), ClipPath: tag('clipPath'),
  LinearGradient: tag('linearGradient'), RadialGradient: tag('radialGradient'), Text: tag('text'), TSpan: tag('tspan') };
`);
// react-native: just enough for the drawing modules to load.
fs.writeFileSync(path.join(shimDir, 'rn.js'), `
const React = require('react');
const V = (p) => React.createElement('div', null, p.children);
class Value { constructor(v) { this.v = v; } setValue() {} interpolate() { return 0; } }
const anim = { start() {}, stop() {} };
module.exports = { View: V, Text: V, Pressable: V, Modal: V, ScrollView: V, StyleSheet: { create: (s) => s, absoluteFill: {}, absoluteFillObject: {}, hairlineWidth: 1 },
  Dimensions: { get: () => ({ width: 400, height: 800 }) }, Platform: { OS: 'web', select: (o) => o.default },
  Easing: { linear: 0, quad: 0, cubic: 0, sin: 0, out: () => 0, in: () => 0, inOut: () => 0, bezier: () => 0 },
  Animated: { View: V, Value, timing: () => anim, loop: () => anim, sequence: () => anim, parallel: () => anim, delay: () => anim, spring: () => anim, createAnimatedComponent: (c) => c },
  useWindowDimensions: () => ({ width: 400, height: 800 }) };
`);
// Every other package (expo, i18n, stores …): a do-nothing stand-in, enough for modules to load.
fs.writeFileSync(path.join(shimDir, 'stub.js'), `
const h = { get: (t, k) => (k === '__esModule' ? true : k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : P), apply: () => P, construct: () => P };
const P = new Proxy(function () {}, h);
module.exports = P;
`);
const entry = `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StrikeMark } from '@/components/StrikeMark';
import { celebrationPosterChildren } from '@/components/Celebration';
import { scenePoster, SceneBg } from '@/components/celebrations/ScenePlayer';
export { SCENE_CODES, SCENE_BY_CODE } from '@/components/celebrations/sim';
import Svg, { G } from 'react-native-svg';
import { StillDie } from '@/screens/party/parts/Die3D';
import { Pawn } from '@/screens/party/parts/BoardBits';
import { DrawLookThumb } from '@/screens/party/parts/DrawThumb';
import { LudoLookThumb } from '@/screens/party/parts/LudoArt';
export { ludoDie } from '@/screens/party/parts/LudoBoard';
export { APP_THEMES } from '@/theme/colors';
export { TICKET_SETS } from '@/theme/premiumTickets';
export { LUDO_LOOKS, sideColors } from '@/screens/party/parts/ludoLooks';
export { RUSH_DECKS } from '@/screens/party/parts/rushDecks';
export { BIZ_LOOKS } from '@/screens/party/parts/bizLooks';
export { cardBackXml, spyCardXml } from '@/theme/premiumCards';
export { frameXml } from '@/theme/premiumFrames';
export { STORE_ITEMS } from '@/data/storeCatalog';
export { THEME_PACKS } from '@/theme/themePacks';
export { PACK_BADGES } from '@/theme/premiumBadges';
const svg = (el) => renderToStaticMarkup(el);
export const strikeSvg = (kind, colors) => svg(React.createElement(StrikeMark, { kind, colors, size: 50 }));
export const celebSvg = (kind) => {
  const W = 240, H = 150;
  return svg(React.createElement(Svg, { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H }, celebrationPosterChildren(kind, W, H)));
};
export const sceneAt = (code, W, H, t) => svg(React.createElement(Svg, { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H }, scenePoster(code, W, H, t)));
export const dieSvg = (design, top) => inner(svg(React.createElement(StillDie, { top, size: 40, design })));
export const pawnSvg = (color, dark) => inner(svg(React.createElement(Pawn, { color, dark, size: 26 })));
const inner = (h) => { const a = h.indexOf('<svg'); const b = h.lastIndexOf('</svg>'); return a < 0 ? '' : h.slice(a, b + 6); };
export const drawSvg = (index) => svg(React.createElement(DrawLookThumb, { index, size: 150 }));
export const ludoSvg = (index) => svg(React.createElement(LudoLookThumb, { index, size: 150 }));
`;
const tmp = path.join(shimDir, 'out.cjs');
/** A Colour Rush deck as a picture: its card back and three cards in the deck's colours, fanned. */
function rushSvg(D) {
  const card = (x, rot, fill, label, dark) => '<g transform="translate(' + x + ' 30) rotate(' + rot + ' 24 35)"><rect width="48" height="71" rx="6" fill="' + (dark ? '#111' : '#fff') + '" stroke="' + D.edge + '" stroke-width="1.5"/><rect x="4" y="4" width="40" height="63" rx="4" fill="' + fill + '"/><ellipse cx="24" cy="35.5" rx="15" ry="22" fill="' + D.gem + '" transform="rotate(-22 24 35.5)"/><text x="24" y="43" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="20" fill="' + fill + '">' + label + '</text></g>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 130"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + D.felt[0] + '"/><stop offset="1" stop-color="' + D.felt[1] + '"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + D.back[0] + '"/><stop offset="1" stop-color="' + D.back[1] + '"/></linearGradient></defs>'
    + '<rect width="150" height="130" rx="10" fill="url(#f)"/>'
    + '<g transform="translate(8 26) rotate(-14 24 35)"><rect width="48" height="71" rx="6" fill="url(#b)" stroke="' + D.edge + '" stroke-width="2"/><text x="24" y="43" text-anchor="middle" font-size="22">' + D.emblem + '</text></g>'
    + card(42, -10, D.suits[0], '7') + card(64, 0, D.suits[2], '+2') + card(88, 12, D.suits[3], '⇄') + '</svg>';
}
/** A Business look as a picture: ring of squares with country strips, corners, the middle drawing and two dice. */
function bizSvg(L) {
  const N = 11, U = 150 / N, strips = ['#DC2626', '#2563EB', '#16A34A', '#F59E0B', '#9333EA', '#0891B2', '#DB2777', '#65A30D'];
  let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 156 156"><rect x="-3" y="-3" width="156" height="156" rx="8" fill="' + L.bg + '" stroke="' + L.edge + '" stroke-width="2"/>';
  let k = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (i > 0 && i < N - 1 && j > 0 && j < N - 1) continue;
    const corner = (i === 0 || i === N - 1) && (j === 0 || j === N - 1);
    const x = j * U, y = i * U;
    out += '<rect x="' + (x + 0.6) + '" y="' + (y + 0.6) + '" width="' + (U - 1.2) + '" height="' + (U - 1.2) + '" rx="1.5" fill="' + (corner ? L.corner : k % 5 === 2 ? L.special : L.tile) + '" stroke="' + L.line + '" stroke-width=".6"/>';
    if (!corner && k % 5 !== 2) {
      const c = strips[Math.floor(k / 3) % strips.length];
      const sw = U * 0.28;
      out += i === 0 ? '<rect x="' + (x + 0.6) + '" y="' + (y + 0.6) + '" width="' + (U - 1.2) + '" height="' + sw + '" fill="' + c + '"/>'
        : i === N - 1 ? '<rect x="' + (x + 0.6) + '" y="' + (y + U - 0.6 - sw) + '" width="' + (U - 1.2) + '" height="' + sw + '" fill="' + c + '"/>'
        : j === 0 ? '<rect x="' + (x + 0.6) + '" y="' + (y + 0.6) + '" width="' + sw + '" height="' + (U - 1.2) + '" fill="' + c + '"/>'
        : '<rect x="' + (x + U - 0.6 - sw) + '" y="' + (y + 0.6) + '" width="' + sw + '" height="' + (U - 1.2) + '" fill="' + c + '"/>';
    }
    k++;
  }
  out += '<svg x="' + U + '" y="' + U + '" width="' + (150 - 2 * U) + '" height="' + (150 - 2 * U) + '" viewBox="16 16 118 118" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="150" height="150" fill="' + L.centre + '"/>' + L.centreArt + '</svg>';
  out += '<text x="75" y="62" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="13" fill="' + L.title + '" stroke="' + L.titleEdge + '" stroke-width=".6">BUSINESS</text>';
  const die = (x, n) => {
    const P = { 3: [[.26, .26], [.5, .5], [.74, .74]], 5: [[.26, .26], [.74, .26], [.5, .5], [.26, .74], [.74, .74]] }[n];
    return '<rect x="' + x + '" y="72" width="22" height="22" rx="5" fill="' + L.die + '" stroke="' + L.dieEdge + '" stroke-width="1.6"/>' + P.map(([a, b]) => '<circle cx="' + (x + a * 22) + '" cy="' + (72 + b * 22) + '" r="2.1" fill="' + L.pip + '"/>').join('');
  };
  return out + die(50, 5) + die(78, 3) + '</svg>';
}

(async () => {
await build({
  stdin: { contents: entry, resolveDir: root, loader: 'tsx' },
  bundle: true,
  format: 'cjs',
  platform: 'node',
  outfile: tmp,
  logLevel: 'error',
  jsx: 'automatic',
  nodePaths: [path.join(admin, 'node_modules')],
  plugins: [
    {
      name: 'shims',
      setup(b) {
        b.onResolve({ filter: /^react-native-svg$/ }, () => ({ path: path.join(shimDir, 'svg.js') }));
        b.onResolve({ filter: /^react-native$/ }, () => ({ path: path.join(shimDir, 'rn.js') }));
        b.onResolve({ filter: /^@\// }, (a) => {
          // App services / stores / i18n are not needed for drawings (and run code on load).
          if (/^@\/(services|state|lib|localization|hooks|navigation)\b/.test(a.path)) return { path: path.join(shimDir, 'stub.js') };
          const base = path.join(src, a.path.slice(2));
          const file = ['.tsx', '.ts', '/index.ts', '/index.tsx'].map((e) => base + e).find((f) => fs.existsSync(f));
          return { path: file ?? base };
        });
        b.onResolve({ filter: /^react(-dom)?(\/.*)?$/ }, (a) => ({ path: require.resolve(a.path, { paths: [A] }) }));
        b.onResolve({ filter: /^[^./]/ }, () => ({ path: path.join(shimDir, 'stub.js') }));
      },
    },
  ],
  resolveExtensions: ['.tsx', '.ts', '.js'],
  loader: { '.wav': 'empty', '.png': 'empty', '.jpg': 'empty', '.ttf': 'empty', '.mp3': 'empty', '.json': 'json' },
});
const m = require(tmp);
fs.rmSync(shimDir, { recursive: true, force: true });
// Every theme pack's looks as pictures (PACK_SHEET=<file.json>), for the owner's pack review sheet.
if (process.env.PACK_SHEET) {
  const packs = m.THEME_PACKS.map((p, i) => {
    const sc = m.SCENE_BY_CODE['PK-' + p.id];
    return {
      code: p.code, id: p.id, hero: p.hero, acc: p.acc, acc2: p.acc2, app: p.app, cards: p.cards, ticket: p.ticket, badge: m.PACK_BADGES[i],
      ring: m.frameXml('F' + (40 + i)), strike: m.strikeSvg(p.ticket.mark, p.ticket.markColors),
      back: m.cardBackXml('pk_' + p.id), spy: m.spyCardXml('pk_' + p.id),
      celeb: sc ? m.sceneAt('PK-' + p.id, 360, 240, sc.poster) : m.celebSvg('PK-' + p.id),
      ludo: m.ludoSvg(11 + i), rush: rushSvg(m.RUSH_DECKS[20 + i]), biz: bizSvg(m.BIZ_LOOKS[17 + i]), draw: m.drawSvg(11 + i),
      die: m.dieSvg(m.ludoDie(11 + i), 6),
    };
  });
  fs.writeFileSync(process.env.PACK_SHEET, JSON.stringify(packs));
  process.exit(0);
}
// Check sheet of the celebration scenes (SCENE_SHOTS=<file.html>): each scene at a few moments.
if (process.env.SCENE_SHOTS) {
  const rows = m.SCENE_CODES.map((c) => { const d = m.SCENE_BY_CODE[c]; const ts = [d.dur * 0.15, d.dur * 0.35, d.poster, d.dur * 0.7]; return '<div style="display:flex;gap:6px;align-items:center;margin:6px"><b style="color:#fff;width:60px;font:12px sans-serif">' + c + '</b>' + ts.map((t) => '<div>' + m.sceneAt(c, 150, 260, t) + '<div style="color:#aaa;font:10px sans-serif">' + t.toFixed(2) + 's</div></div>').join('') + '</div>'; }).join('');
  fs.writeFileSync(process.env.SCENE_SHOTS, '<html><body style="margin:0;background:#111;display:flex;flex-wrap:wrap">' + rows + '</body></html>');
  process.exit(0);
}

const items = m.STORE_ITEMS.map((it) => {
  const out = { code: it.code, kind: it.kind, key: it.key };
  if (it.kind === 'theme') {
    const t = m.APP_THEMES[it.key];
    out.theme = { hero: t.hero, page: t.page, pageBorder: t.pageBorder, createCard: t.createCard, joinCard: t.joinCard, ray: t.ray, primary: t.primary };
  } else if (it.kind === 'ticket') {
    const t = m.TICKET_SETS[it.key];
    out.ticket = { frame: t.theme.frame, paper: t.theme.paper, cell: t.theme.cell, cellBorder: t.theme.cellBorder, ink: t.theme.ink, blankCell: t.theme.blankCell, strike: m.strikeSvg(t.mark, t.markColors) };
  } else if (it.kind === 'celebration') {
    out.svg = m.celebSvg(it.key);
  } else if (it.kind === 'rush') {
    out.svg = rushSvg(m.RUSH_DECKS[Number(it.key)]);
  } else if (it.kind === 'ludo') {
    out.svg = m.ludoSvg(Number(it.key));
    out.die = [m.dieSvg(m.ludoDie(Number(it.key)), 6), m.dieSvg(m.ludoDie(Number(it.key)), 3)];
    out.pawns = m.sideColors(m.LUDO_LOOKS[Number(it.key)]).map((p) => m.pawnSvg(p.hex, p.dark));
  } else if (it.kind === 'biz') {
    out.svg = bizSvg(m.BIZ_LOOKS[Number(it.key)]);
  } else if (it.kind === 'draw') {
    out.svg = m.drawSvg(Number(it.key));
  } else if (it.kind === 'showBack') {
    out.svg = m.cardBackXml(it.key);
  } else if (it.kind === 'spyCard') {
    out.svg = m.spyCardXml(it.key);
  } else if (it.kind === 'bundle') {
    // A theme pack: its ring around the lion on the pack's header colours.
    const i = m.THEME_PACKS.findIndex((p) => p.id === it.key);
    const p = m.THEME_PACKS[i];
    out.theme = { hero: p.hero, page: p.app.page, pageBorder: p.app.pageBorder, createCard: [p.acc, p.hero[2]], joinCard: [p.hero[1], p.hero[2]], ray: p.acc2, primary: p.app.primary };
    out.svg = m.frameXml('F' + (40 + i)).replace('<svg viewBox="0 0 140 140">', '<svg viewBox="0 0 140 140"><rect width="140" height="140" fill="' + p.hero[1] + '"/><circle cx="70" cy="76" r="31.5" fill="#FDE68A"/><text x="70" y="86" text-anchor="middle" font-size="28">🦁</text>');
  } else if (it.kind === 'frame') {
    out.svg = m.frameXml(it.key).replace('<svg viewBox="0 0 140 140">', '<svg viewBox="0 0 140 140"><circle cx="70" cy="76" r="31.5" fill="#FDE68A"/><text x="70" y="86" text-anchor="middle" font-size="28">🦁</text>');
  }
  return out;
});
const outFile = path.join(admin, 'src', 'pages', 'premiumCatalog.json');
fs.writeFileSync(outFile, JSON.stringify({ items }) + '\n');
console.log('wrote', path.relative(root, outFile), items.length, 'items');

// Store pictures of the premium Snakes boards for the app (drawn here once, so the phone never draws
// them in the Store): Chrome headless screenshots of the app's own board drawing.
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (fs.existsSync(chrome)) {
  const { execFileSync } = require('child_process');
  const dir = path.join(root, 'app', 'assets', 'store');
  fs.mkdirSync(dir, { recursive: true });
  const N = 640;
  // Theme packs (2026-12-11): every pack board as a picture, so the pack preview on the phone shows
  // images instead of drawing four boards (it froze): Snakes 20–33, Ashta Chamma 11–24, Business 17–30, Draw 11–24.
  const shot = (name, svgText, n) => {
    const html = path.join(os.tmpdir(), 'pk_' + name + '.html');
    const fit = svgText.replace('<svg ', '<svg style="width:' + n + 'px;height:' + n + 'px;display:block" ');
    fs.writeFileSync(html, '<html><body style="margin:0;background:#000">' + fit + '</body></html>');
    const out = path.join(dir, name + '.jpg');
    execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--screenshot=' + out, '--window-size=' + n + ',' + n, 'file:///' + html.split(path.sep).join('/')], { stdio: 'ignore' });
  };
  for (let i = 0; i < m.THEME_PACKS.length; i++) {
    shot('pack_biz_' + i, bizSvg(m.BIZ_LOOKS[17 + i]), 360);
    shot('pack_draw_' + i, m.drawSvg(11 + i), 360);
  }
  console.log('wrote', m.THEME_PACKS.length * 2, 'pack board pictures');
}
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
