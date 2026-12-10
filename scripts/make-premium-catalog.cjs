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
const entry = `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StrikeMark } from '@/components/StrikeMark';
import { CelebrationIcon } from '@/components/Celebration';
import { ChammaLookThumb } from '@/screens/party/parts/ChammaThumb';
export { APP_THEMES } from '@/theme/colors';
export { TICKET_SETS } from '@/theme/premiumTickets';
export { BOARD_DESIGNS, designTile } from '@/screens/party/parts/snakesThemes';
export { CHAMMA_LOOKS } from '@/screens/party/parts/chammaLooks';
export { cardBackXml, spyCardXml } from '@/theme/premiumCards';
export { STORE_ITEMS } from '@/data/storeCatalog';
const svg = (el) => renderToStaticMarkup(el);
export const strikeSvg = (kind, colors) => svg(React.createElement(StrikeMark, { kind, colors, size: 50 }));
export const celebSvg = (kind) => svg(React.createElement(CelebrationIcon, { kind, size: 64 }));
export const chammaSvg = (index) => svg(React.createElement(ChammaLookThumb, { index, size: 110 }));
`;
const tmp = path.join(shimDir, 'out.cjs');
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
          const base = path.join(src, a.path.slice(2));
          const file = ['.tsx', '.ts', '/index.ts', '/index.tsx'].map((e) => base + e).find((f) => fs.existsSync(f));
          return { path: file ?? base };
        });
        b.onResolve({ filter: /^react(-dom)?(\/.*)?$/ }, (a) => ({ path: require.resolve(a.path, { paths: [A] }) }));
      },
    },
  ],
  resolveExtensions: ['.tsx', '.ts', '.js'],
});
const m = require(tmp);
fs.rmSync(shimDir, { recursive: true, force: true });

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
  } else if (it.kind === 'snakes') {
    const d = m.BOARD_DESIGNS[Number(it.key)];
    out.board = { frame: d.frame, edge: d.edge, icon: d.icons[0], tiles: Array.from({ length: 25 }, (_, i) => m.designTile(d, 76 + i)) };
  } else if (it.kind === 'chamma') {
    out.svg = m.chammaSvg(Number(it.key));
  } else if (it.kind === 'showBack') {
    out.svg = m.cardBackXml(it.key);
  } else if (it.kind === 'spyCard') {
    out.svg = m.spyCardXml(it.key);
  }
  return out;
});
const outFile = path.join(admin, 'src', 'pages', 'premiumCatalog.json');
fs.writeFileSync(outFile, JSON.stringify({ items }) + '\n');
console.log('wrote', path.relative(root, outFile), items.length, 'items');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
