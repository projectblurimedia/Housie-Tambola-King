// Round banner + Find the Spy word sounds (owner, 2026-12-30).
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
// ---- round start (owner 2026-12-30): a timpani roll swelling into a bright three-note brass call (G4 C5 E5 → G5)
//      with a bell on top and a soft cymbal, ~1.6 s — plays with the "Round N" banner in every party game.
{
  const N = Math.floor(SR * 1.7), out = new Float32Array(N);
  for (let k = 0; k < 14; k++) tone(out, k * 0.028, 98 + 4 * Math.abs(rnd()), 0.05 + k * 0.012, 9, [1, 0.5, 0.2]);
  const brass = [1, 0.7, 0.55, 0.35, 0.2, 0.1];
  tone(out, 0.42, 392.0, 0.3, 4.2, brass);
  tone(out, 0.62, 523.25, 0.3, 4.2, brass);
  tone(out, 0.82, 659.25, 0.3, 3.6, brass);
  tone(out, 1.02, 783.99, 0.36, 2.4, brass);
  tone(out, 1.02, 392.0, 0.18, 2.4, brass);
  tone(out, 1.02, 1567.98, 0.14, 3.0, [1, 0.3, 0.6]);
  for (let i = Math.floor(1.0 * SR); i < N; i++) { const t = i / SR - 1.0; out[i] += 0.03 * rnd() * Math.exp(-t * 4); }
  save('round_start.wav', out);
}
// ---- word said (Find the Spy, owner 2026-12-30): a soft two-note chime + pop when someone's word shows to all, ~0.6 s.
{
  const N = Math.floor(SR * 0.7), out = new Float32Array(N);
  tone(out, 0.0, 120, 0.25, 30, [1]);
  tone(out, 0.02, 1046.5, 0.3, 7, [1, 0.2, 0.4]);
  tone(out, 0.13, 1567.98, 0.32, 6, [1, 0.2, 0.4]);
  save('spy_word.wav', out);
}
// ---- round over (owner 2026-12-30): a short "ta-daa" — a soft drum hit, a rising pair of bells resolving onto
//      a warm chord with a shimmer, ~1.1 s — plays when a round's result and the next-round countdown show.
{
  const N = Math.floor(SR * 1.2), out = new Float32Array(N);
  tone(out, 0.0, 90, 0.35, 18, [1, 0.3]);
  for (let i = 0; i < Math.floor(0.08 * SR); i++) out[i] += 0.12 * rnd() * Math.exp(-i / SR * 40);
  const bell = [1, 0.25, 0.45, 0.12];
  tone(out, 0.02, 783.99, 0.28, 6, bell);
  tone(out, 0.16, 1046.5, 0.3, 5, bell);
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(out, 0.32, f, 0.16, 2.6, [1, 0.35, 0.2, 0.1]));
  for (let k = 0; k < 6; k++) tone(out, 0.36 + k * 0.05, 2093 + k * 260, 0.05, 9, [1]);
  save('round_over.wav', out);
}
