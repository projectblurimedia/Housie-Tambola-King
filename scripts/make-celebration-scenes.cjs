#!/usr/bin/env node
/**
 * Renders the sounds of the owner's picked celebrations (final list) to WAV, exactly as the premium
 * gallery plays them: the gallery's own Web Audio synth (scripts/celebration-gallery/*.js) runs in
 * Node (node-web-audio-api) on an OfflineAudioContext, every sound scheduled on the same timeline as the
 * animation (app/src/components/celebrations/sim.ts uses the same event times).
 *
 *   node scripts/make-celebration-scenes.cjs        → app/assets/sounds/cel_<code>.wav
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const GAL = path.join(__dirname, 'celebration-gallery');
const OUT = path.join(ROOT, 'app', 'assets', 'sounds');
const CODES = ['W01-A', 'W01-C', 'W02-B', 'W03-B', 'W04-B', 'W05-A', 'W05-B', 'W06-B', 'W06-C', 'W07-A', 'W09-B', 'W09-C', 'W10-C', 'W13-A', 'W14-A', 'W14-B', 'W14-C', 'W15-A', 'W16-A', 'W16-B', 'N-PK3', 'N-VL1', 'N-VL2', 'N-VL3', 'N-GX2', 'N-TR1'];
const RATE = 22050;

const src = ['engine.js', 'extra.js', 'r3.js'].map((f) => fs.readFileSync(path.join(GAL, f), 'utf8')).join('\n;\n');
// node-web-audio-api (npm i node-web-audio-api; set NODE_PATH to its node_modules if it is not installed here).
const WA = require('node-web-audio-api');
// The gallery is browser code: a throw-away canvas / document mock is enough to load it.
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'getTransform' ? () => ({}) : () => ({ addColorStop() {} })), set: (o, k, v) => ((o[k] = v), true) });
const canvas = () => ({ getContext: () => ctx, getBoundingClientRect: () => ({ width: 300, height: 300 }), width: 0, height: 0 });
global.Path2D = class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} };
global.document = { createElement: canvas, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null, fonts: null };
global.window = global; global.devicePixelRatio = 1; global.matchMedia = () => ({ matches: false });
const api = new Function('WA', src + '\n;return { C, setAC: (a, m, r, n) => { AC = a; MS = m; RV = r; NB = n; } };')(WA);

async function render(code) {
  const d = api.C.find((x) => x.code === code);
  if (!d) throw new Error('missing ' + code);
  const AC = new WA.OfflineAudioContext(1, Math.ceil((d.dur + 0.6) * RATE), RATE);
  const cp = AC.createDynamicsCompressor(); cp.connect(AC.destination);
  const MS = AC.createGain(); MS.gain.value = 0.7; MS.connect(cp);
  const RV = AC.createConvolver(); const L = AC.sampleRate * 2.4, b = AC.createBuffer(2, L, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 2.6; }
  RV.buffer = b; const rg = AC.createGain(); rg.gain.value = 0.45; RV.connect(rg); rg.connect(cp);
  const NB = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); const nd = NB.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  api.setAC(AC, MS, RV, NB);
  for (const [t, f] of d.snd) f(t + 0.02);
  const buf = await AC.startRendering();
  const ch = buf.getChannelData(0);
  let pk = 1e-6; for (let i = 0; i < ch.length; i++) pk = Math.max(pk, Math.abs(ch[i]));
  const g = Math.min(4, 0.89 / pk);
  const pcm = Buffer.alloc(ch.length * 2);
  for (let i = 0; i < ch.length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[i] * g)) * 32767), i * 2);
  return pcm;
}

function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
(async () => {
  for (const code of CODES) {
    const file = path.join(OUT, `cel_${code}.wav`);
    fs.writeFileSync(file, wav(await render(code)));
    console.log(code, (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
  }
})();
