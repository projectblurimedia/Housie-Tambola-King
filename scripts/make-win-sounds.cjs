// Party game winner sounds (owner's picks, 2026-11-29, from the sound board):
// Find Seeta = X6 shehnai + dhol, Show = X11 rock victory, Snakes & Ladders = X9 guitar hero,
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

const strum = (b, t, notes, v, gap = 0.012, dur = 1.8) => notes.forEach((m, i) => pluck(b, t + i * gap, m, v, dur));
const E = [52, 59, 64, 68, 71, 76], A = [57, 64, 69, 73, 76, 81], B = [59, 66, 71, 75, 78, 83], D = [50, 57, 62, 66, 69, 74], G = [55, 59, 62, 67, 71, 79];

// X11 Rock victory: power chords with drums, ta-ta-TAAA.
{ seed = 111; const b = mk(2.8); const pow = (t, root, v, len = 0.4) => [root, root + 7, root + 12].forEach((m) => { osc(b, t, len, m, { wave: 'saw', vol: v, d: len > 1 ? 1.2 : 4, rel: 0.05 }); osc(b, t, len, m + 0.08, { wave: 'saw', vol: v * 0.7, d: len > 1 ? 1.2 : 4, rel: 0.05 }); }); pow(0, 52, 0.09, 0.16); pow(0.18, 52, 0.09, 0.16); pow(0.36, 55, 0.09, 0.16); pow(0.56, 57, 0.1, 1.9); lp(b, 3200); [0, 0.18, 0.36, 0.56].forEach((t) => kick(b, t, 0.8)); snare(b, 0.56, 0.5); noise(b, 0.56, 1.8, { vol: 0.15, d: 2, fc: 7000, q: 0.6 }); finish('win_show', b, 0.6); }
// X6 Shehnai celebration: an Indian reed melody over a dhol beat, like a wedding win.
{ seed = 66; const b = mk(2.8); reed(b, 0.05, [[67, 0.18], [69, 0.18], [71, 0.18], [72, 0.36], [74, 0.18], [72, 0.18], [71, 0.18], [72, 0.9]], 0.32); [0, 0.36, 0.54, 0.72, 1.08, 1.26, 1.44, 1.8].forEach((t, i) => { kick(b, t, i % 2 ? 0.5 : 0.8); if (i % 2) noise(b, t, 0.08, { vol: 0.25, d: 50, fc: 900, q: 1.5 }); }); finish('win_seeta', b, 0.5); }
// X9 Guitar hero: fast down-up strums climbing D – E – A, big final chord with a cymbal.
{ seed = 91; const b = mk(2.8); [[0, D, 0.2], [0.18, D, 0.14], [0.36, E, 0.22], [0.54, E, 0.15], [0.72, A, 0.3]].forEach(([t, c, v]) => strum(b, t, c, v, 0.01)); [0, 0.36, 0.72].forEach((t) => kick(b, t, 0.6)); snare(b, 0.18, 0.3); snare(b, 0.54, 0.3); noise(b, 0.72, 1.6, { vol: 0.12, d: 2.2, fc: 7000, q: 0.6 }); finish('win_snakes', b, 0.6); }
// X2 Steel drum party: a happy calypso phrase on steel pans with a shaker.
{ seed = 22; const b = mk(2.4); [[72, 0], [76, 0.15], [79, 0.3], [84, 0.45], [81, 0.6], [84, 0.75], [88, 0.9]].forEach(([m, t]) => steel(b, t, m)); [72, 76, 79].forEach((m) => steel(b, 1.2, m, 0.3)); for (let t = 0; t < 1.6; t += 0.075) noise(b, t, 0.05, { vol: 0.08, d: 80, fc: 7000, q: 1 }); finish('win_chamma', b); }
console.log('winner sounds written');
