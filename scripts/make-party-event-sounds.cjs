// Party game event sounds (owner, 2027-01-02): Business starts, someone goes bankrupt / is voted out, a player leaves.
const fs = require('fs');
const path = require('path');
const SR = 22050;
let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
function save(name, out) {
  const d = Math.floor(0.06 * SR);
  for (let i = d; i < out.length; i++) out[i] += 0.16 * out[i - d];
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const b = Buffer.alloc(44 + out.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + out.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(out.length * 2, 40);
  out.forEach((v, i) => b.writeInt16LE(Math.round((v / peak) * 0.88 * 32767), 44 + i * 2));
  fs.writeFileSync(path.join(__dirname, '..', 'app', 'assets', 'sounds', name), b);
  console.log(name, b.length);
}
const tone = (out, t0, f0, a, dec, harm, { f1 = f0, len = 9, att = 0.005, vib = 0 } = {}) => {
  let ph = 0;
  const end = Math.min(out.length, Math.floor((t0 + len) * SR));
  for (let i = Math.floor(t0 * SR); i < end; i++) {
    const t = i / SR - t0;
    const f = f0 + (f1 - f0) * Math.min(1, t / Math.min(len, 1)) + vib * Math.sin(2 * Math.PI * 5.5 * t);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, t / att) * Math.exp(-t * dec) * Math.min(1, (end / SR - t0 - t) / 0.03);
    let v = 0;
    harm.forEach((h, k) => (v += h * Math.sin(ph * (k + 1))));
    out[i] += a * env * v;
  }
};
const noise = (out, t0, a, dec) => { for (let i = Math.floor(t0 * SR); i < out.length; i++) out[i] += a * rnd() * Math.exp(-(i / SR - t0) * dec); };
const brass = [1, 0.7, 0.5, 0.3, 0.18, 0.1];
const bell = [1, 0.25, 0.5, 0.1];
// start: cash-register ring, a run of coins, then a bright three-chord call
{
  const out = new Float32Array(Math.floor(SR * 1.9));
  noise(out, 0, 0.2, 60); tone(out, 0.02, 2093, 0.3, 9, bell); tone(out, 0.1, 2637, 0.3, 8, bell);
  for (let k = 0; k < 7; k++) tone(out, 0.28 + k * 0.055, 2400 + 170 * k, 0.1, 22, bell);
  [[0.55, [261.6, 329.6, 392]], [0.78, [293.7, 370, 440]], [1.0, [392, 493.9, 587.3, 784]]].forEach(([t, c], i) => c.forEach((f) => tone(out, t, f, 0.16, i === 2 ? 2.4 : 6, brass)));
  tone(out, 1.0, 98, 0.35, 6, [1, 0.4]); noise(out, 1.0, 0.05, 5);
  save('biz_start.wav', out);
}
// bankrupt: a falling sad brass line with a wobble, coins spilling, a heavy door thud
{
  const out = new Float32Array(Math.floor(SR * 2.1));
  [[0, 392], [0.28, 370], [0.56, 349.2]].forEach(([t, f]) => tone(out, t, f, 0.3, 2.2, brass, { f1: f * 0.985, len: 0.27, att: 0.02 }));
  tone(out, 0.84, 329.6, 0.36, 1.6, brass, { f1: 246.9, len: 0.85, att: 0.02, vib: 9 });
  for (let k = 0; k < 9; k++) tone(out, 0.9 + k * 0.07 + 0.02 * Math.abs(rnd()), 3100 - 190 * k, 0.07, 26, bell);
  tone(out, 1.62, 70, 0.9, 11, [1, 0.5, 0.2], { f1: 45, len: 0.45 }); noise(out, 1.62, 0.3, 30);
  save('biz_bust.wav', out);
}
// a player leaves: two soft falling notes, then a door closing
{
  const out = new Float32Array(Math.floor(SR * 0.95));
  tone(out, 0, 659.3, 0.3, 7, bell); tone(out, 0.15, 493.9, 0.32, 6, bell); tone(out, 0.3, 392, 0.3, 6, bell);
  tone(out, 0.52, 120, 0.6, 20, [1, 0.5, 0.25], { f1: 80, len: 0.35 }); noise(out, 0.52, 0.22, 55);
  save('player_left.wav', out);
}
