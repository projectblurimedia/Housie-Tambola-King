// Turn timer sounds (owner, 2026-12-23): tick.wav = one crisp clock tick for each of the last 5 seconds,
// missed.wav = a soft falling two-tone "turn missed" buzz with a thud. 22.05 kHz mono WAV.
const fs = require('fs');
const path = require('path');
const SR = 22050;
const save = (name, out) => {
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const N = out.length;
  const buf = Buffer.alloc(44 + N * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round((out[i] / peak) * 0.8 * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(__dirname, '..', 'app', 'assets', 'sounds', name), buf);
};
// tick: a short woodblock click (two resonances) with a tiny noise transient
{
  const N = Math.floor(SR * 0.12), out = new Float32Array(N);
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    out[i] = Math.exp(-t * 70) * (0.8 * Math.sin(2 * Math.PI * 1850 * t) + 0.45 * Math.sin(2 * Math.PI * 3100 * t)) + 0.35 * rnd() * Math.exp(-t * 600);
  }
  save('tick.wav', out);
}
// missed: two falling tones (E4 → B3) with a soft square edge, and a low thud
{
  const N = Math.floor(SR * 0.75), out = new Float32Array(N);
  const tone = (t0, f0, f1, d, a) => {
    let ph = 0;
    for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor((t0 + d) * SR)); i++) {
      const t = i / SR - t0, f = f0 + (f1 - f0) * (t / d);
      ph += (2 * Math.PI * f) / SR;
      const env = Math.min(1, t / 0.01) * Math.min(1, (d - t) / 0.06);
      out[i] += a * env * (Math.sin(ph) + 0.3 * Math.sin(3 * ph) + 0.12 * Math.sin(5 * ph));
    }
  };
  tone(0, 330, 310, 0.22, 0.5);
  tone(0.24, 247, 200, 0.42, 0.55);
  for (let i = Math.floor(0.24 * SR); i < N; i++) { const t = i / SR - 0.24; out[i] += 0.5 * Math.sin(2 * Math.PI * 70 * t) * Math.exp(-t * 14); }
  save('missed.wav', out);
}
console.log('ok');
