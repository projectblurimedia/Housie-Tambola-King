// Winner-celebration sounds: one per celebration (Store preview + over the winner card).
// Run: node scripts/make-celebration-sounds.cjs → app/assets/sounds/cel_<kind>.wav
// Ashta Chamma = X2 steel drum party. Run: node scripts/make-win-sounds.cjs
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'app', 'assets', 'sounds');
const SR = 22050;
fs.mkdirSync(OUT, { recursive: true });
let seed = 5;
const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const mk = (sec) => new Float32Array(Math.ceil(sec * SR));

/** Oscillator note with ADSR-ish envelope. wave: sine | square | saw | tri. */
function osc(b, t0, dur, m, { wave = 'sine', vol = 0.3, a = 0.005, d = 0, rel = 0.05, vib = 0, bend = 0, duty = 0.5 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR), f0 = hz(m); let ph = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const t = i / SR;
    const f = f0 * Math.pow(2, (bend * Math.max(0, 1 - t / 0.08)) / 12) * (1 + vib * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t / 0.25));
    ph = (ph + f / SR) % 1;
    let v = wave === 'square' ? (ph < duty ? 1 : -1) : wave === 'saw' ? ph * 2 - 1 : wave === 'tri' ? 1 - 4 * Math.abs(ph - 0.5) : Math.sin(2 * Math.PI * ph);
    const env = Math.min(1, t / a) * (d ? Math.exp(-d * t) : 1) * Math.min(1, (n - i) / (rel * SR));
    b[s0 + i] += vol * env * v;
  }
}
/** Biquad band-pass on a buffer region (for formants / colour). */
function bp(src, fc, q) {
  const out = new Float32Array(src.length), w = (2 * Math.PI * fc) / SR, al = Math.sin(w) / (2 * q);
  const b0 = al, b2 = -al, a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < src.length; i++) { const x = src[i]; const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
function lp(b, fc) { const a = Math.exp((-2 * Math.PI * fc) / SR); let y = 0; for (let i = 0; i < b.length; i++) { y = (1 - a) * b[i] + a * y; b[i] = y; } return b; }
const add = (b, src, g = 1, at = 0) => { const o = Math.floor(at * SR); for (let i = 0; i < src.length && o + i < b.length; i++) b[o + i] += src[i] * g; };
function noise(b, t0, dur, { vol = 0.3, d = 30, fc = 2000, q = 1 } = {}) {
  const n = Math.floor(dur * SR), raw = new Float32Array(n);
  for (let i = 0; i < n; i++) raw[i] = (R() * 2 - 1) * Math.exp((-d * i) / SR);
  add(b, bp(raw, fc, q), vol, t0);
}
const kick = (b, t, v = 0.9) => { const s0 = Math.floor(t * SR); let ph = 0; for (let i = 0; i < 0.35 * SR && s0 + i < b.length; i++) { const tt = i / SR, f = 45 + 110 * Math.exp(-tt * 30); ph += (2 * Math.PI * f) / SR; b[s0 + i] += v * Math.sin(ph) * Math.exp(-tt * 9); } };
const snare = (b, t, v = 0.5) => { noise(b, t, 0.18, { vol: v, d: 25, fc: 3000, q: 0.7 }); osc(b, t, 0.1, 55, { vol: v * 0.4, d: 30 }); };
const clap = (b, t, v = 0.4) => [0, 0.012, 0.024].forEach((o) => noise(b, t + o, 0.1, { vol: v, d: 60, fc: 1500, q: 0.9 }));
/** Plucked string (harp). */
function pluck(b, t0, m, vol = 0.4, dur = 1.6) {
  const N = Math.round(SR / hz(m)), line = new Float32Array(N); for (let i = 0; i < N; i++) line[i] = R() * 2 - 1;
  const s0 = Math.floor(t0 * SR); let p = 0;
  for (let i = 0; i < dur * SR && s0 + i < b.length; i++) { const nx = (p + 1) % N, v = line[p]; line[p] = 0.996 * 0.5 * (v + line[nx]); b[s0 + i] += vol * v; p = nx; }
}
/** Steel drum note: bright, slightly bending partials, quick decay. */
const steel = (b, t, m, v = 0.35) => { osc(b, t, 0.9, m, { vol: v, d: 5, bend: 0.3 }); osc(b, t, 0.6, m + 12, { vol: v * 0.45, d: 8 }); osc(b, t, 0.4, m + 19.02, { vol: v * 0.25, d: 12 }); };
/** Choir "aah": detuned saws through vowel formants. */
function choir(b, t0, dur, notes, vol = 0.2) {
  const n = Math.floor(dur * SR), raw = new Float32Array(n);
  for (const m of notes) for (const dt of [-0.08, 0, 0.08]) osc(raw, 0, dur, m + dt, { wave: 'saw', vol: 0.2, a: 0.25, rel: 0.4, vib: 0.006 });
  const f = new Float32Array(n);
  [[800, 1, 6], [1150, 0.6, 7], [2900, 0.25, 8]].forEach(([fc, g, q]) => { const y = bp(raw, fc, q); for (let i = 0; i < n; i++) f[i] += y[i] * g; });
  add(b, f, vol * 3, t0);
}
/** Shehnai-like reed: saw through a nasal formant, strong vibrato, small slides between notes. */
function reed(b, t0, notes, vol = 0.3) {
  let total = notes.reduce((s, [, d]) => s + d, 0);
  const raw = new Float32Array(Math.ceil(total * SR) + 10); let t = 0;
  for (const [m, d] of notes) { osc(raw, t, d + 0.03, m, { wave: 'saw', vol: 0.5, a: 0.03, rel: 0.04, vib: 0.012, bend: -0.6 }); t += d; }
  const y = bp(raw, 1300, 1.2), z = bp(raw, 2600, 2);
  for (let i = 0; i < y.length; i++) y[i] = y[i] * 0.8 + z[i] * 0.4;
  add(b, y, vol * 2.2, t0);
}
function finish(name, b, fade = 0.35) {
  const n = b.length, f = Math.floor(fade * SR);
  for (let i = 0; i < f; i++) b[n - 1 - i] *= i / f;
  let p = 0; for (const v of b) p = Math.max(p, Math.abs(v));
  const g = p ? 0.95 / p : 1; const data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(Math.tanh(b[i] * g * 1.1) * 0.93 * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(OUT, name + '.wav'), Buffer.concat([h, data]));
}


/* ---- extra instruments ---- */
/** Pitch glide from m0 to m1 (whistles, zaps, slides). */
function glide(b, t0, dur, m0, m1, { wave = 'sine', vol = 0.3, a = 0.01, rel = 0.05, curve = 1 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let ph = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const u = Math.pow(i / n, curve), f = hz(m0 + (m1 - m0) * u); ph = (ph + f / SR) % 1;
    const v = wave === 'saw' ? ph * 2 - 1 : wave === 'tri' ? 1 - 4 * Math.abs(ph - 0.5) : wave === 'square' ? (ph < 0.5 ? 1 : -1) : Math.sin(2 * Math.PI * ph);
    b[s0 + i] += vol * v * Math.min(1, i / SR / a) * Math.min(1, (n - i) / (rel * SR));
  }
}
/** Glockenspiel / chime: bright sine with inharmonic partials, ringing decay. */
const glock = (b, t, m, v = 0.25, d = 4) => { osc(b, t, 1.6, m, { vol: v, d }); osc(b, t, 0.7, m + 24, { vol: v * 0.3, d: d * 2.5 }); osc(b, t, 0.5, m + 31.2, { vol: v * 0.15, d: d * 3.5 }); };
/** Bell: rich inharmonic ring. */
const bell = (b, t, m, v = 0.3) => [[0, 1, 1.6], [12, 0.6, 2.2], [19.02, 0.35, 3], [24, 0.3, 3.5], [27.86, 0.2, 4.5], [-12, 0.25, 1.2]].forEach(([o, g, d]) => osc(b, t, 2.6, m + o, { vol: v * g, d }));
/** Brass: saws through a low-pass that opens with the attack. */
function brass(b, t0, dur, notes, vol = 0.3) {
  const raw = mk(dur + 0.1);
  for (const m of notes) for (const dt of [-0.05, 0.05]) osc(raw, 0, dur, m + dt, { wave: 'saw', vol: 0.25, a: 0.04, rel: 0.12, vib: 0.004 });
  add(b, lp(lp(raw, 2200), 2600), vol * 1.6, t0);
}
/** Flute: sine + breath, vibrato. */
function flute(b, t0, notes, vol = 0.25) {
  let t = t0;
  for (const [m, d] of notes) { osc(b, t, d + 0.02, m, { vol, a: 0.04, rel: 0.06, vib: 0.01 }); osc(b, t, d, m + 12, { vol: vol * 0.12, a: 0.05, rel: 0.06 }); noise(b, t, Math.min(0.12, d), { vol: vol * 0.25, d: 18, fc: hz(m) * 2, q: 3 }); t += d; }
}
/** Marimba / xylophone. */
const mallet = (b, t, m, v = 0.3, bright = false) => { osc(b, t, 0.8, m, { vol: v, d: 9 }); osc(b, t, 0.3, m + (bright ? 24 : 12), { vol: v * 0.35, d: 22 }); };
/** Noise through a band-pass that sweeps fc0 → fc1 (whooshes, rocket hiss, wind). */
function sweepNoise(b, t0, dur, fc0, fc1, { vol = 0.3, q = 1.5, a = 0.05, rel = 0.2 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const fc = fc0 * Math.pow(fc1 / fc0, i / n), w = (2 * Math.PI * fc) / SR, al = Math.sin(w) / (2 * q);
    const a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al, x = R() * 2 - 1;
    const y = (al * x - al * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y;
    b[s0 + i] += vol * y * Math.min(1, i / SR / a) * Math.min(1, (n - i) / (rel * SR));
  }
}
/** Deep boom: falling sine + low noise. */
const boom = (b, t, v = 0.9) => { kick(b, t, v); const raw = mk(1.4); noise(raw, 0, 1.4, { vol: 1, d: 3.2, fc: 120, q: 0.6 }); add(b, lp(raw, 300), v * 1.2, t); };
/** Crackle: many tiny pops spread over a time. */
const crackle = (b, t0, dur, n, v = 0.25) => { for (let i = 0; i < n; i++) noise(b, t0 + R() * dur, 0.03, { vol: v * (0.4 + R() * 0.6), d: 160, fc: 2500 + R() * 4000, q: 1.2 }); };
/** Coin "ching": two bright metallic partials. */
const ching = (b, t, v = 0.2, m = 96) => { osc(b, t, 0.5, m, { vol: v, d: 9 }); osc(b, t, 0.45, m + 6.3, { vol: v * 0.7, d: 11 }); osc(b, t, 0.3, m + 17.5, { vol: v * 0.35, d: 16 }); };
/** Soft pad chord. */
const pad = (b, t, dur, notes, v = 0.08) => notes.forEach((m) => [-0.07, 0.07].forEach((dt) => osc(b, t, dur, m + dt, { wave: 'tri', vol: v, a: 0.4, rel: 0.8 })));
/** Dhol: low thump with a quick bend + a slap. */
const dhol = (b, t, v = 0.6, slap = false) => { osc(b, t, 0.35, 41, { vol: v, d: 10, bend: 4 }); if (slap) noise(b, t, 0.08, { vol: v * 0.5, d: 50, fc: 1800, q: 1 }); };
/** Simple room reverb (Schroeder): makes everything sound fuller. */
function reverb(b, mix = 0.22) {
  const out = Float32Array.from(b);
  const combs = [1116, 1188, 1277, 1356].map((d) => Math.round((d * SR) / 44100));
  const wet = new Float32Array(b.length);
  for (const d of combs) { const buf = new Float32Array(d); let p = 0, f = 0; for (let i = 0; i < b.length; i++) { const y = buf[p]; f = y * 0.8 + f * 0.2; buf[p] = b[i] + f * 0.78; p = (p + 1) % d; wet[i] += y / combs.length; } }
  for (const d of [556, 441].map((x) => Math.round((x * SR) / 44100))) { const buf = new Float32Array(d); let p = 0; for (let i = 0; i < b.length; i++) { const bo = buf[p], x = wet[i]; buf[p] = x + bo * 0.5; wet[i] = bo - x * 0.5; p = (p + 1) % d; } }
  for (let i = 0; i < b.length; i++) out[i] += wet[i] * mix * 2.2;
  return out;
}
const save = (name, b, mix = 0.22, fade = 0.4) => finish('cel_' + name, reverb(b, mix), fade);
const C = 60, D = 62, E = 64, F = 65, G = 67, A = 69, B = 71;

/* ---- the 16 celebrations ---- */

{ // Fireworks: whistles up, big booms with crackle, a bright chord on top
  const b = mk(3.6);
  [[0, 0.1], [0.75, -0.2], [1.45, 0.05], [2.0, 0.2]].forEach(([t, p], i) => {
    glide(b, t, 0.42, 84 + i * 2, 96 + i * 2, { vol: 0.12, curve: 0.7 });
    boom(b, t + 0.45, 0.75); crackle(b, t + 0.55, 0.9, 40, 0.18);
    glock(b, t + 0.47, 84 + [0, 4, 7, 12][i], 0.12);
  });
  pad(b, 0.4, 3, [C, E, G, C + 12], 0.05);
  save('fireworks', b, 0.28);
}
{ // Coin rain: a cascade of chings over a happy marimba run
  const b = mk(3.2);
  for (let i = 0; i < 46; i++) { const t = 0.05 + (i / 46) * 2.4 + R() * 0.08; ching(b, t, 0.08 + R() * 0.08, 91 + Math.floor(R() * 10)); }
  [C, E, G, C + 12, E + 12, G + 12, C + 24].forEach((m, i) => mallet(b, 0.1 + i * 0.12, m, 0.22, true));
  [C + 12, G, E + 12, C + 24].forEach((m, i) => mallet(b, 1.4 + i * 0.18, m, 0.18, true));
  save('coinRain', b, 0.2);
}
{ // Rose petals: soft harp glissando, gentle chimes, warm pad
  const b = mk(3.8);
  [C, D, E, G, A, C + 12, D + 12, E + 12, G + 12, A + 12, C + 24].forEach((m, i) => pluck(b, 0.05 + i * 0.07, m, 0.22, 2.2));
  [E + 24, G + 12, C + 24, A + 12, E + 24].forEach((m, i) => glock(b, 1.0 + i * 0.42, m, 0.1, 3));
  pad(b, 0.1, 3.5, [F, A, C + 12, E + 12], 0.06);
  save('rosePetals', b, 0.34);
}
{ // Diya lights: temple bells, a sitar-like raga phrase, shimmer
  const b = mk(4.0);
  bell(b, 0, 72, 0.25); bell(b, 1.3, 79, 0.18); bell(b, 2.5, 84, 0.15);
  [[C, 0.22], [D, 0.22], [E, 0.22], [G, 0.3], [A, 0.22], [G, 0.22], [C + 12, 0.6]].reduce((t, [m, d]) => (pluck(b, t, m + 12, 0.3, 1.4), pluck(b, t + 0.01, m, 0.12, 1.2), t + d), 0.35);
  for (let i = 0; i < 14; i++) glock(b, 0.4 + R() * 3, 96 + Math.floor(R() * 8), 0.04, 6);
  pad(b, 0, 3.8, [C, G, C + 12], 0.05);
  save('diyaLights', b, 0.32);
}
{ // Confetti cannon: two pops, party horn, fanfare chord, paper rustle
  const b = mk(3.2);
  [0, 0.12].forEach((t) => { kick(b, t, 0.8); noise(b, t, 0.25, { vol: 0.7, d: 18, fc: 900, q: 0.6 }); });
  glide(b, 0.25, 0.5, 70, 79, { wave: 'square', vol: 0.12, curve: 0.5 });
  brass(b, 0.55, 0.22, [C + 12, E + 12, G + 12], 0.25); brass(b, 0.8, 0.9, [F + 12, A + 12, C + 24], 0.28);
  sweepNoise(b, 0.2, 2.6, 5000, 2500, { vol: 0.12, q: 0.8, rel: 1 });
  crackle(b, 0.3, 2.4, 60, 0.08);
  save('confettiCannon', b, 0.22);
}
{ // Lightning: zaps, cracks of thunder, deep rumble, an electric chord
  const b = mk(3.6);
  [0, 1.2, 2.0].forEach((t, i) => {
    noise(b, t, 0.18, { vol: 0.9, d: 20, fc: 3500, q: 0.5 });
    glide(b, t, 0.25, 100, 60, { wave: 'saw', vol: 0.1 });
    const raw = mk(1.8); noise(raw, 0, 1.8, { vol: 1, d: 1.8, fc: 90, q: 0.5 }); add(b, lp(raw, 200), 1.1 - i * 0.2, t + 0.08);
  });
  pad(b, 0.2, 3.2, [D, F, A, D + 12], 0.05);
  [74, 81, 86].forEach((m, i) => glock(b, 0.25 + i * 0.1, m, 0.1));
  save('lightning', b, 0.26);
}
{ // Crown drop: royal brass fanfare, timpani rolls, a bell as it lands
  const b = mk(3.8);
  brass(b, 0, 0.18, [G, C + 12], 0.3); brass(b, 0.2, 0.18, [G, C + 12], 0.3); brass(b, 0.4, 0.18, [G, C + 12], 0.3);
  brass(b, 0.6, 0.55, [C + 12, E + 12, G + 12], 0.32); brass(b, 1.2, 0.3, [B, D + 12, G + 12], 0.3); brass(b, 1.55, 1.3, [C + 12, E + 12, G + 12, C + 24], 0.36);
  for (let i = 0; i < 10; i++) osc(b, 1.1 + i * 0.045, 0.3, 36, { vol: 0.3, d: 14, bend: 2 });
  boom(b, 1.55, 0.5); bell(b, 1.6, 84, 0.18);
  save('crownDrop', b, 0.26);
}
{ // Peacock dance: bansuri flute melody over tabla / dhol, shimmering bells
  const b = mk(3.8);
  flute(b, 0.1, [[E + 12, 0.25], [G + 12, 0.25], [A + 12, 0.4], [G + 12, 0.2], [E + 12, 0.2], [D + 12, 0.25], [E + 12, 0.8]], 0.22);
  [0, 0.35, 0.5, 0.85, 1.2, 1.35, 1.7, 2.05, 2.2, 2.55].forEach((t, i) => dhol(b, t, 0.45, i % 3 === 1));
  for (let i = 0; i < 10; i++) glock(b, 0.3 + i * 0.32, 88 + (i % 4) * 3, 0.05, 5);
  pad(b, 0, 3.4, [A - 12, E, A], 0.05);
  save('peacockDance', b, 0.28);
}
{ // Balloon party: squeaky balloon, bouncy xylophone tune, pops
  const b = mk(3.2);
  glide(b, 0, 0.35, 76, 84, { wave: 'tri', vol: 0.12 });
  [[C + 12, 0.15], [E + 12, 0.15], [G + 12, 0.15], [E + 12, 0.15], [C + 24, 0.3], [G + 12, 0.15], [A + 12, 0.15], [C + 24, 0.5]].reduce((t, [m, d]) => (mallet(b, t, m, 0.26, true), t + d), 0.3);
  [0.35, 0.65, 0.95, 1.25, 1.55, 1.85].forEach((t) => osc(b, t, 0.15, 40, { vol: 0.35, d: 18 }));
  [1.9, 2.15, 2.4].forEach((t) => { noise(b, t, 0.08, { vol: 0.5, d: 60, fc: 1200, q: 0.7 }); });
  save('balloonParty', b, 0.2);
}
{ // Star shower: whooshes and a descending twinkle arpeggio over a dreamy pad
  const b = mk(3.8);
  [0, 0.9, 1.7].forEach((t) => sweepNoise(b, t, 0.6, 6000, 1500, { vol: 0.18, q: 2, rel: 0.3 }));
  [C + 36, B + 24, G + 24, E + 24, D + 24, C + 24, G + 12, E + 12].forEach((m, i) => glock(b, 0.1 + i * 0.13, m, 0.14, 3.5));
  [E + 24, G + 24, C + 36, G + 24, E + 36].forEach((m, i) => glock(b, 1.4 + i * 0.3, m, 0.09, 3.5));
  pad(b, 0, 3.6, [C, E, G, B], 0.05);
  save('starShower', b, 0.38);
}
{ // Treasure chest: creaking lid, a boom, a cascade of coins and a magic chord
  const b = mk(3.8);
  glide(b, 0, 0.45, 40, 46, { wave: 'saw', vol: 0.12 }); add(b, bp(Float32Array.from(b.slice(0, Math.floor(0.5 * SR))), 700, 3), 0.6, 0);
  boom(b, 0.5, 0.8); noise(b, 0.5, 0.4, { vol: 0.5, d: 10, fc: 1500, q: 0.6 });
  for (let i = 0; i < 36; i++) ching(b, 0.55 + R() * 2, 0.06 + R() * 0.08, 90 + Math.floor(R() * 12));
  [C, E, G, B, D + 12, G + 12].forEach((m, i) => pluck(b, 0.6 + i * 0.06, m + 12, 0.18, 2));
  pad(b, 0.6, 3, [C, E, G, B, D + 12], 0.06);
  save('treasureChest', b, 0.26);
}
{ // Love hearts: heartbeat, music-box melody, warm pad
  const b = mk(3.8);
  [0, 0.22, 0.9, 1.12].forEach((t, i) => osc(b, t, 0.25, 33, { vol: i % 2 ? 0.45 : 0.6, d: 14, bend: 3 }));
  [[G + 12, 0.25], [E + 24, 0.25], [D + 24, 0.25], [C + 24, 0.5], [E + 12, 0.25], [G + 12, 0.25], [C + 24, 0.8]].reduce((t, [m, d]) => (glock(b, t, m, 0.15, 3), t + d), 0.4);
  pad(b, 0.2, 3.4, [F, A, C + 12, E + 12], 0.07);
  save('loveHearts', b, 0.34);
}
{ // Rocket launch: rising hiss, big boom, crackling glitter, bright chord
  const b = mk(3.8);
  sweepNoise(b, 0, 1.1, 400, 6000, { vol: 0.5, q: 1.2, a: 0.2, rel: 0.05 });
  glide(b, 0, 1.1, 60, 96, { vol: 0.06, curve: 0.6 });
  boom(b, 1.1, 1); crackle(b, 1.25, 1.8, 90, 0.2);
  [C + 24, E + 24, G + 24, C + 36].forEach((m, i) => glock(b, 1.15 + i * 0.05, m, 0.1));
  brass(b, 1.2, 1.2, [C + 12, G + 12, C + 24], 0.18);
  save('rocketLaunch', b, 0.26);
}
{ // Holi colours: dhol groove, powder puffs, a cheerful whistle and shehnai phrase
  const b = mk(3.6);
  for (let i = 0; i < 14; i++) dhol(b, i * 0.2, i % 4 === 0 ? 0.7 : 0.4, i % 2 === 1);
  [0.1, 0.6, 1.1, 1.6].forEach((t) => noise(b, t, 0.5, { vol: 0.35, d: 7, fc: 700, q: 0.5 }));
  glide(b, 0.4, 0.3, 88, 93, { vol: 0.12 }); glide(b, 0.75, 0.3, 88, 93, { vol: 0.12 });
  reed(b, 1.2, [[A, 0.2], [C + 12, 0.2], [D + 12, 0.3], [E + 12, 0.25], [D + 12, 0.2], [C + 12, 0.6]], 0.2);
  save('holiColours', b, 0.22);
}
{ // Golden rain: endless shimmering chimes and an "aah" choir
  const b = mk(3.8);
  for (let i = 0; i < 60; i++) glock(b, R() * 3.2, [84, 86, 88, 91, 93, 96, 98, 100][Math.floor(R() * 8)], 0.04 + R() * 0.05, 5);
  choir(b, 0.1, 3.4, [C + 12, E + 12, G + 12], 0.12);
  sweepNoise(b, 0, 3.4, 9000, 7000, { vol: 0.05, q: 1, a: 0.5, rel: 1 });
  save('goldenRain', b, 0.36);
}
{ // Butterflies: fluttering wings, light harp arpeggios and a flute tune
  const b = mk(3.8);
  for (let k = 0; k < 4; k++) { const raw = mk(0.7); for (let i = 0; i < raw.length; i++) raw[i] = (R() * 2 - 1) * (0.5 + 0.5 * Math.sin((2 * Math.PI * 22 * i) / SR)) * Math.sin((Math.PI * i) / raw.length); add(b, bp(raw, 3000, 1), 0.06, k * 0.8); }
  [C, E, G, C + 12, E + 12, G + 12].forEach((m, i) => pluck(b, 0.05 + i * 0.09, m + 12, 0.16, 1.5));
  flute(b, 0.7, [[G + 12, 0.2], [A + 12, 0.2], [G + 12, 0.2], [E + 12, 0.3], [D + 12, 0.2], [E + 12, 0.25], [C + 12, 0.7]], 0.18);
  [F, A, C + 12, F + 12].forEach((m, i) => pluck(b, 2.3 + i * 0.09, m + 12, 0.14, 1.4));
  save('butterflies', b, 0.32);
}
console.log('celebration sounds written');
