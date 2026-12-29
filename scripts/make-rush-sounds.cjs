// Colour Rush own sounds (owner, 2026-12-29):
//  rush_swap.wav — Swap card: two whooshes crossing left↔right (filtered noise sweeping up then down)
//                  with a two-note "swap" glide (marimba E5 → B4 → E5) and a sparkle when the hands land, ~1.3 s.
//  rush_last.wav — "Last card!": a bright brass-like rising fanfare (C5 E5 G5 C6) over a snare roll and a
//                  cymbal splash, so every phone knows someone is on one card, ~1.4 s.
const fs = require('fs');
const path = require('path');
const SR = 22050;
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
function save(name, out) {
  const N = out.length;
  for (let i = Math.floor(0.07 * SR); i < N; i++) out[i] += 0.18 * out[i - Math.floor(0.07 * SR)]; // small room
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const buf = Buffer.alloc(44 + N * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round((out[i] / peak) * 0.88 * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(__dirname, '..', 'app', 'assets', 'sounds', name), buf);
  console.log(name, buf.length);
}
const tone = (out, t0, f, amp, dec, harm = [1, 0.4, 0.15]) => {
  for (let i = Math.floor(t0 * SR); i < out.length; i++) {
    const t = i / SR - t0;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * dec);
    if (env < 0.0005 && t > 0.05) break;
    let v = 0;
    harm.forEach((h, k) => (v += h * Math.sin(2 * Math.PI * f * (k + 1) * t)));
    out[i] += amp * env * v;
  }
};
// ---- swap
{
  const N = Math.floor(SR * 1.3), out = new Float32Array(N);
  // two crossing whooshes: band-passed noise whose centre sweeps
  for (const [t0, up] of [[0.0, true], [0.18, false]]) {
    let y1 = 0, y2 = 0;
    const L = 0.5;
    for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor((t0 + L) * SR)); i++) {
      const t = i / SR - t0, p = t / L;
      const fc = up ? 400 + 2600 * p : 3000 - 2600 * p;
      const r = 0.97, w = (2 * Math.PI * fc) / SR;
      const x = rnd();
      const y = x + 2 * r * Math.cos(w) * y1 - r * r * y2;
      y2 = y1; y1 = y;
      out[i] += 0.035 * y * Math.sin(Math.PI * p);
    }
  }
  tone(out, 0.12, 659.25, 0.32, 6, [1, 0.25, 0.5]); // E5
  tone(out, 0.32, 493.88, 0.3, 6, [1, 0.25, 0.5]); // B4
  tone(out, 0.52, 659.25, 0.34, 5, [1, 0.25, 0.5]); // E5
  tone(out, 0.62, 987.77, 0.2, 7); // B5 sparkle
  for (let k = 0; k < 10; k++) tone(out, 0.66 + k * 0.035, 2000 + 2500 * Math.abs(rnd()), 0.03, 16, [1]);
  save('rush_swap.wav', out);
}
// ---- last card
{
  const N = Math.floor(SR * 1.45), out = new Float32Array(N);
  // snare roll building up
  for (let k = 0; k < 14; k++) {
    const t0 = k * 0.028, a = 0.05 + k * 0.006;
    for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor((t0 + 0.06) * SR)); i++) {
      const t = i / SR - t0;
      out[i] += a * rnd() * Math.exp(-t * 60);
    }
  }
  // brass-like fanfare: saw-ish harmonics with a soft attack
  const brass = (t0, f, amp, len) => {
    for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor((t0 + len) * SR)); i++) {
      const t = i / SR - t0;
      const env = Math.min(1, t / 0.025) * (t > len - 0.08 ? Math.max(0, (len - t) / 0.08) : 1) * (1 - 0.25 * t / len);
      let v = 0;
      for (let h = 1; h <= 7; h++) v += Math.sin(2 * Math.PI * f * h * t * (1 + 0.002 * Math.sin(2 * Math.PI * 5.5 * t))) / h;
      out[i] += amp * env * v;
    }
  };
  brass(0.4, 523.25, 0.16, 0.14); // C5
  brass(0.54, 659.25, 0.16, 0.14); // E5
  brass(0.68, 783.99, 0.17, 0.14); // G5
  brass(0.82, 1046.5, 0.2, 0.55); // C6 held
  brass(0.82, 523.25, 0.1, 0.55); // octave below
  // cymbal splash on the top note
  for (let i = Math.floor(0.82 * SR); i < N; i++) {
    const t = i / SR - 0.82;
    out[i] += 0.07 * rnd() * Math.exp(-t * 4.5);
  }
  save('rush_last.wav', out);
}
