#!/usr/bin/env node
/**
 * Builds admin-web/src/pages/premiumCatalog.json — every premium look in the app (names, codes,
 * colours, card drawings) for the admin site's Premium page. Run after adding premium looks:
 *   node scripts/make-premium-catalog.cjs
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { buildSync } = require(require.resolve('esbuild', { paths: [path.join(__dirname, '..', 'app')] }));

const root = path.join(__dirname, '..');
const src = path.join(root, 'app', 'src');
const tmp = path.join(os.tmpdir(), 'premium-catalog-' + process.pid + '.cjs');
const S = src.split(path.sep).join('/');
const entry = `
export { APP_THEMES } from '${S}/theme/colors';
export { TICKET_SETS } from '${S}/theme/premiumTickets';
export { BOARD_DESIGNS, PREMIUM_DESIGN_FROM } from '${S}/screens/party/parts/snakesThemes';
export { CHAMMA_LOOKS, PREMIUM_CHAMMA_FROM } from '${S}/screens/party/parts/chammaLooks';
export { CARD_BACKS, SPY_CARDS, cardBackXml, spyCardXml } from '${S}/theme/premiumCards';
`;
buildSync({ stdin: { contents: entry, resolveDir: root, loader: 'ts' }, bundle: true, format: 'cjs', platform: 'node', outfile: tmp, logLevel: 'error' });
const m = require(tmp);
fs.unlinkSync(tmp);
const en = JSON.parse(fs.readFileSync(path.join(src, 'localization', 'en.json'), 'utf8'));
const celebSrc = fs.readFileSync(path.join(src, 'components', 'Celebration.tsx'), 'utf8');
const celeb = [...celebSrc.match(/export const CELEBRATIONS = \{([\s\S]*?)\}/)[1].matchAll(/(\w+): '(W\d+)'/g)].map((x) => ({ key: x[1], code: x[2] }));

const groups = [
  {
    id: 'themes', title: 'App themes', where: 'Profile → App theme (premium row)', items: Object.entries(m.APP_THEMES).filter(([, t]) => t.premium)
      .map(([k, t]) => ({ code: t.code, name: en.appTheme[k], colors: [...t.hero, t.primaryLight] })),
  },
  {
    id: 'tickets', title: 'Ticket sets', where: 'Profile → Ticket style → Ticket sets', items: Object.entries(m.TICKET_SETS)
      .map(([k, t]) => ({ code: t.code, name: en.premium.tickets[k], colors: [...t.theme.frame, t.theme.paper, ...t.markColors], note: 'Strike: ' + t.mark })),
  },
  { id: 'celebrations', title: 'Winner celebrations', where: 'Profile → Winner celebration', items: celeb.map((c) => ({ code: c.code, name: en.premium.celebrations[c.key] })) },
  {
    id: 'snakes', title: 'Snakes & Ladders boards (own die)', where: 'Snakes & Ladders → Create game → Board design', items: m.BOARD_DESIGNS.slice(m.PREMIUM_DESIGN_FROM)
      .map((d, i) => ({ code: 'N' + String(i + 1).padStart(2, '0'), name: en.party.snakes.designs[d.key], colors: [d.frame, d.edge, ...(d.tiles.pal || []).slice(0, 4)] })),
  },
  {
    id: 'chamma', title: 'Ashta Chamma boards', where: 'Ashta Chamma → Create game → Board look', items: m.CHAMMA_LOOKS.slice(m.PREMIUM_CHAMMA_FROM)
      .map((l, i) => ({ code: 'C' + String(i + 1).padStart(2, '0'), name: en.party.chamma.looks[l.key], colors: [l.bg, ...l.sq, ...l.safe, l.x, l.border] })),
  },
  { id: 'show', title: 'Show card backs', where: 'Profile → Show card backs', items: m.CARD_BACKS.map((c) => ({ code: c.code, name: en.premium.showBacks[c.key], svg: m.cardBackXml(c.key) })) },
  { id: 'spy', title: 'Find the Spy cards', where: 'Profile → Find the Spy cards', items: m.SPY_CARDS.map((c) => ({ code: c.code, name: en.premium.spyCards[c.key], svg: m.spyCardXml(c.key) })) },
];
const out = path.join(root, 'admin-web', 'src', 'pages', 'premiumCatalog.json');
fs.writeFileSync(out, JSON.stringify({ groups }, null, 1) + '\n');
console.log('wrote', path.relative(root, out), groups.map((g) => g.id + ' ' + g.items.length).join(', '));
