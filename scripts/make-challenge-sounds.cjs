// Challenge sounds (owner, 2027-01-01): a step of today's tasks done, a day / the challenge done.
// Run: node scripts/make-challenge-sounds.cjs
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'app', 'assets', 'sounds');
const SR = 22050;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const mk = (sec) => new Float32Array(Math.ceil(sec * SR));

/** Bell / glass tone: a few inharmonic sine partials with their own decay. */
function bell(b, t0, m, vol = 0.3, dur = 1.0) {
  const parts = [[1, 1, 4.5], [2.0, 0.45, 7], [3.01, 0.22, 10], [4.2, 0.12, 14]];
  const s0 = Math.floor(t0 * SR);
  for (const [r, g, d] of parts) {
    const f = hz(m) * r;
    for (let i = 0; i < dur * SR && s0 + i < b.length; i++) {
      const t = i / SR;
      b[s0 + i] += vol * g * Math.sin(2 * Math.PI * f * t) * Math.exp(-d * t) * Math.min(1, t / 0.004);
    }
  }
}
/** Soft marimba: sine + octave, fast decay. */
function mallet(b, t0, m, vol = 0.3) {
  const s0 = Math.floor(t0 * SR);
  for (let i = 0; i < 0.6 * SR && s0 + i < b.length; i++) {
    const t = i / SR;
    b[s0 + i] += vol * (Math.sin(2 * Math.PI * hz(m) * t) + 0.35 * Math.sin(2 * Math.PI * hz(m + 12) * t) * Math.exp(-14 * t)) * Math.exp(-7 * t) * Math.min(1, t / 0.003);
  }
}
/** Small room echo. */
function room(b) {
  const taps = [[0.043, 0.28], [0.071, 0.2], [0.113, 0.14], [0.167, 0.09]];
  const out = Float32Array.from(b);
  for (const [d, g] of taps) { const o = Math.floor(d * SR); for (let i = o; i < b.length; i++) out[i] += b[i - o] * g; }
  return out;
}
function finish(name, b, fade = 0.25) {
  const n = b.length, f = Math.floor(fade * SR);
  for (let i = 0; i < f; i++) b[n - 1 - i] *= i / f;
  let p = 0; for (const v of b) p = Math.max(p, Math.abs(v));
  const g = p ? 0.9 / p : 1; const data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(Math.tanh(b[i] * g) * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(OUT, name + '.wav'), Buffer.concat([h, data]));
}


// Challenge step done (owner, 2027-01-01): a quick rising sparkle while the progress bar fills.
{
  const b = mk(1.1);
  [[0, 72], [0.07, 76], [0.14, 79], [0.21, 84]].forEach(([t, m]) => mallet(b, t, m, 0.28));
  bell(b, 0.3, 88, 0.22, 0.75);
  bell(b, 0.36, 91, 0.1, 0.6);
  finish('challenge_step', room(b));
}
// Day complete / challenge complete: a bright little fanfare (C E G C) with a shimmering bell chord.
{
  const b = mk(1.6);
  [[0, 60], [0.1, 64], [0.2, 67], [0.3, 72]].forEach(([t, m]) => mallet(b, t, m, 0.34));
  [72, 76, 79, 84].forEach((m, i) => bell(b, 0.42 + i * 0.015, m, 0.2, 1.1));
  bell(b, 0.42, 96, 0.08, 0.9);
  finish('challenge_day', room(b), 0.4);
}
