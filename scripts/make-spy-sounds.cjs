// Find the Spy: new reveal + spy escaped sounds (owner, 2026-12-09: the old ones "not at all nice").
// Three options each are drawn; the chosen one is written as app/assets/sounds/reveal.wav / wrong.wav.
// Run: node scripts/make-spy-sounds.cjs [optionsDir]   (optionsDir also gets every option, for the sound list)
const fs = require('fs');
const path = require('path');

const SR = 22050;
const assets = path.join(__dirname, '..', 'app', 'assets', 'sounds');
const optDir = process.argv[2];
const CHOSEN = { reveal: 'R1', wrong: 'E2' };

let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const mk = (sec) => new Float32Array(Math.ceil(sec * SR));

/** Tone with harmonics, attack + exponential decay, optional pitch bend (semitones over its length). */
function tone(b, at, dur, midi, { vol = 0.4, decay = 3, harm = [1, 0.5, 0.25], attack = 0.005, bend = 0, vib = 0 } = {}) {
  const s0 = Math.floor(at * SR), n = Math.floor(dur * SR);
  let ph = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const t = i / SR;
    const f = hz(midi + (bend * i) / n) * (1 + vib * Math.sin(2 * Math.PI * 5.5 * t));
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, t / attack) * Math.exp(-decay * t) * Math.min(1, (n - i) / (0.02 * SR));
    let v = 0;
    harm.forEach((h, k) => (v += h * Math.sin(ph * (k + 1))));
    b[s0 + i] += vol * env * v;
  }
}
/** Band-passed noise (biquad), with decay or a rising envelope (grow > 0). */
function noise(b, at, dur, center, { vol = 0.4, decay = 20, q = 2, grow = 0, toCenter = center } = {}) {
  const s0 = Math.floor(at * SR), n = Math.floor(dur * SR);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const c = center * Math.pow(toCenter / center, i / n);
    const w0 = (2 * Math.PI * c) / SR, al = Math.sin(w0) / (2 * q);
    const a0 = 1 + al, a1 = -2 * Math.cos(w0), a2 = 1 - al;
    const x = rnd() * 2 - 1;
    const y = (al * x - al * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    const env = grow ? Math.pow(i / n, grow) : Math.exp((-decay * i) / SR);
    b[s0 + i] += vol * env * y;
  }
}
/** Small-hall echo so hits sound like a stage, not a beep. */
function hall(b, amount = 0.35) {
  const src = Float32Array.from(b);
  for (const [d, g] of [[0.029, 0.6], [0.043, 0.5], [0.061, 0.42], [0.083, 0.34], [0.11, 0.27], [0.15, 0.2], [0.2, 0.14], [0.27, 0.09]]) {
    const o = Math.floor(d * SR);
    for (let i = o; i < b.length; i++) b[i] += src[i - o] * g * amount;
  }
}
function save(file, b) {
  let peak = 0;
  for (const v of b) peak = Math.max(peak, Math.abs(v));
  const g = peak ? 0.9 / peak : 1;
  const fade = Math.floor(0.08 * SR);
  const data = Buffer.alloc(b.length * 2);
  b.forEach((v, i) => {
    const f = i > b.length - fade ? (b.length - i) / fade : 1;
    data.writeInt16LE(Math.round(Math.tanh(v * g * 1.05) * f * 32767 * 0.95), i * 2);
  });
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}
const brass = { harm: [1, 0.8, 0.6, 0.45, 0.3, 0.2], attack: 0.03 };

const OPTIONS = {
  // ── Reveal: the spy is unmasked ──
  // R1 — drum roll that builds, then a big "DUN-DUN-DUNNN" brass hit with a cymbal crash.
  R1: () => {
    const b = mk(2.4);
    for (let i = 0; i < 26; i++) noise(b, i * 0.032, 0.05, 220 + rnd() * 60, { vol: 0.15 + i * 0.018, decay: 45, q: 1.2 });
    [[0.9, 0.18, 55], [1.12, 0.18, 55], [1.34, 1.0, 51]].forEach(([at, d, m], k) => {
      [m - 12, m, m + 3, m + 7].forEach((n) => tone(b, at, d + 0.1, n, { vol: k === 2 ? 0.32 : 0.26, decay: k === 2 ? 1.6 : 5, ...brass }));
      noise(b, at, 0.25, 90, { vol: 0.9, decay: 14, q: 1.5 });
    });
    noise(b, 1.34, 1.0, 6500, { vol: 0.5, decay: 3.5, q: 0.7 });
    hall(b, 0.4);
    return b;
  },
  // R2 — detective piano sting: low minor "dun… dun… DUNNN" with a deep thud and a shimmer.
  R2: () => {
    const b = mk(2.2);
    const piano = { harm: [1, 0.6, 0.35, 0.2, 0.1], attack: 0.004 };
    [[0, 45], [0.32, 44], [0.7, 43]].forEach(([at, m], k) => {
      [m, m + 12, m + 15].forEach((n) => tone(b, at, k === 2 ? 1.5 : 0.4, n, { vol: k === 2 ? 0.4 : 0.32, decay: k === 2 ? 1.4 : 4, ...piano }));
      noise(b, at, 0.2, 70, { vol: 0.7, decay: 18, q: 1.4 });
    });
    [79, 82, 86, 91].forEach((n, i) => tone(b, 0.75 + i * 0.06, 1.0, n, { vol: 0.07, decay: 2.5, harm: [1] }));
    hall(b, 0.45);
    return b;
  },
  // R3 — spotlight: rising whoosh, gong + bright "ta-daa" chord.
  R3: () => {
    const b = mk(2.4);
    noise(b, 0, 0.7, 400, { vol: 0.45, grow: 2, q: 1.2, toCenter: 3200 });
    tone(b, 0.68, 1.7, 40, { vol: 0.35, decay: 1.4, harm: [1, 0.7, 0.5, 0.42, 0.3, 0.25, 0.2], attack: 0.01, vib: 0.004 });
    [60, 64, 67, 72].forEach((n, i) => tone(b, 0.7 + i * 0.03, 1.3, n + 12, { vol: 0.2, decay: 1.8, ...brass }));
    hall(b, 0.35);
    return b;
  },
  // ── Spy escaped ──
  // E1 — sneaky tiptoe: pizzicato steps creeping away, then a "poof" whoosh.
  E1: () => {
    const b = mk(1.8);
    const pizz = { harm: [1, 0.4, 0.15], attack: 0.003, decay: 14 };
    [55, 58, 55, 58, 53, 56, 51].forEach((m, i) => tone(b, i * 0.13, 0.25, m + (i % 2 ? 12 : 0), { vol: 0.42 - i * 0.03, ...pizz }));
    noise(b, 0.95, 0.55, 2400, { vol: 0.55, decay: 5, q: 0.9, toCenter: 600 });
    tone(b, 0.95, 0.5, 84, { vol: 0.12, decay: 5, harm: [1], bend: -14 });
    hall(b, 0.3);
    return b;
  },
  // E2 — villain sting: a low, sly muted-trombone "bwa-bwaaa" bending down, with a tom thud.
  E2: () => {
    const b = mk(1.6);
    const trom = { harm: [1, 0.7, 0.45, 0.25, 0.12], attack: 0.04, vib: 0.012 };
    tone(b, 0, 0.32, 50, { vol: 0.42, decay: 2, ...trom });
    tone(b, 0.36, 1.0, 49, { vol: 0.45, decay: 1.6, bend: -3, ...trom });
    noise(b, 0, 0.25, 110, { vol: 0.6, decay: 16, q: 1.5 });
    noise(b, 0.36, 0.3, 95, { vol: 0.6, decay: 12, q: 1.5 });
    hall(b, 0.3);
    return b;
  },
  // E3 — vanishing: a minor arpeggio flying away (falling pitch, fading) into a soft swish.
  E3: () => {
    const b = mk(1.7);
    [76, 72, 69, 64, 60].forEach((m, i) => tone(b, i * 0.09, 0.5, m, { vol: 0.3, decay: 6, harm: [1, 0.3, 0.1], bend: -2 }));
    noise(b, 0.4, 0.9, 3000, { vol: 0.35, decay: 3, q: 0.8, toCenter: 400 });
    tone(b, 0.5, 0.9, 45, { vol: 0.25, decay: 3, harm: [1, 0.5] });
    hall(b, 0.4);
    return b;
  },
};

if (optDir) fs.mkdirSync(optDir, { recursive: true });
for (const [id, draw] of Object.entries(OPTIONS)) {
  seed = id.charCodeAt(0) * 31 + id.charCodeAt(1);
  const b = draw();
  if (optDir) save(path.join(optDir, `spy_${id}.wav`), b);
  for (const [name, pick] of Object.entries(CHOSEN)) if (pick === id) save(path.join(assets, `${name}.wav`), b);
}
console.log('spy sounds written', CHOSEN);
