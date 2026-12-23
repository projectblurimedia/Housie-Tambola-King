// Home Run "safe" chime: a coin lands on a safe square. A warm, rising bell pair (G5 → D6) with a soft
// shimmer and a low hum underneath, like a protective shield closing — ~1 s, 22.05 kHz mono WAV.
const fs = require('fs');
const path = require('path');
const SR = 22050, LEN = 1.05, N = Math.floor(SR * LEN);
const out = new Float32Array(N);
const bell = (t0, f, amp) => {
  for (let i = Math.floor(t0 * SR); i < N; i++) {
    const t = i / SR - t0;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 3.2);
    out[i] += amp * env * (Math.sin(2 * Math.PI * f * t) + 0.42 * Math.sin(2 * Math.PI * f * 2.01 * t) * Math.exp(-t * 5) + 0.18 * Math.sin(2 * Math.PI * f * 3.02 * t) * Math.exp(-t * 8));
  }
};
bell(0, 783.99, 0.38); // G5
bell(0.12, 1174.66, 0.34); // D6
// soft shimmer
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let k = 0; k < 14; k++) {
  const t0 = 0.14 + k * 0.035, f = 2200 + rnd() * 1800;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor((t0 + 0.25) * SR)); i++) {
    const t = i / SR - t0;
    out[i] += 0.035 * Math.exp(-t * 14) * Math.sin(2 * Math.PI * f * t);
  }
}
// low warm hum (the shield)
for (let i = 0; i < N; i++) {
  const t = i / SR;
  out[i] += 0.12 * Math.sin(2 * Math.PI * 196 * t) * Math.min(1, t / 0.08) * Math.exp(-t * 2.6);
}
// light room echo
for (let i = Math.floor(0.09 * SR); i < N; i++) out[i] += 0.22 * out[i - Math.floor(0.09 * SR)];
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const buf = Buffer.alloc(44 + N * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round((out[i] / peak) * 0.85 * 32767), 44 + i * 2);
fs.writeFileSync(path.join(__dirname, '..', 'app', 'assets', 'sounds', 'safe.wav'), buf);
console.log('safe.wav', buf.length);
