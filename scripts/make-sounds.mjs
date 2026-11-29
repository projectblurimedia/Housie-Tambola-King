// Generates the prize sound effects (app/assets/sounds/*.wav): small synthesized jingles,
// no third-party audio. Run: node scripts/make-sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'app', 'assets', 'sounds');
mkdirSync(out, { recursive: true });

const freq = (note) => 440 * Math.pow(2, (note - 69) / 12); // MIDI note → Hz

/** One bell-ish tone: a few harmonics with an exponential decay. */
function tone(buf, startSec, durSec, midi, { vol = 0.5, decay = 4, harmonics = [1, 0.5, 0.25], attack = 0.005 } = {}) {
  const f = freq(midi);
  const s0 = Math.floor(startSec * RATE);
  const n = Math.floor(durSec * RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / attack) * Math.exp(-decay * t);
    let v = 0;
    harmonics.forEach((h, k) => (v += h * Math.sin(2 * Math.PI * f * (k + 1) * t)));
    buf[s0 + i] += vol * env * v;
  }
}

function write(name, seconds, draw) {
  const buf = new Float32Array(Math.floor(seconds * RATE));
  draw(buf);
  let peak = 0;
  buf.forEach((v) => (peak = Math.max(peak, Math.abs(v))));
  const gain = peak > 0 ? 0.9 / peak : 1;
  const data = Buffer.alloc(buf.length * 2);
  buf.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * gain)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  writeFileSync(join(out, `${name}.wav`), Buffer.concat([header, data]));
  console.log(`${name}.wav ${((44 + data.length) / 1024).toFixed(0)} KB`);
}

// Fast 3/5/7: quick bright rising arpeggio ("ding-ding-ding-ding!").
write('fast', 1.1, (b) => {
  [76, 79, 83, 88].forEach((m, i) => tone(b, i * 0.08, 0.7, m, { vol: 0.5, decay: 6, harmonics: [1, 0.3] }));
});

// Lines: two-tone doorbell chime, warm.
write('line', 1.4, (b) => {
  tone(b, 0, 0.9, 79, { vol: 0.6, decay: 3.5, harmonics: [1, 0.4, 0.15] });
  tone(b, 0.32, 1.1, 74, { vol: 0.6, decay: 3, harmonics: [1, 0.4, 0.15] });
});

// Columns: three descending-then-up marimba hits.
write('column', 1.2, (b) => {
  [72, 67, 76].forEach((m, i) =>
    tone(b, i * 0.16, 0.6, m, { vol: 0.6, decay: 9, harmonics: [1, 0, 0.35, 0, 0.1] }),
  );
});

// Full Housie: fanfare — major arpeggio then a held chord.
write('fullhouse', 2.6, (b) => {
  const brass = { vol: 0.35, decay: 1.2, harmonics: [1, 0.7, 0.5, 0.3, 0.2], attack: 0.02 };
  [60, 64, 67].forEach((m, i) => tone(b, i * 0.14, 0.3, m + 12, { ...brass, decay: 4 }));
  [60, 64, 67, 72].forEach((m) => tone(b, 0.45, 2.1, m + 12, brass));
  [84, 88, 91, 96].forEach((m, i) => tone(b, 0.5 + i * 0.07, 1.2, m, { vol: 0.12, decay: 3, harmonics: [1] }));
});

// Strike: a soft, short "pop" for every number a player strikes.
write('strike', 0.18, (b) => {
  tone(b, 0, 0.18, 84, { vol: 0.5, decay: 28, harmonics: [1, 0.25], attack: 0.002 });
  tone(b, 0.01, 0.15, 91, { vol: 0.2, decay: 35, harmonics: [1], attack: 0.002 });
});

// ─── Board games (Snakes & Ladders, Ashta Chamma) ─────────────────────────────────────
/** White noise through a band-pass filter (biquad), with an exponential decay. */
function band(buf, startSec, durSec, centerHz, { vol = 0.5, decay = 40, q = 4 } = {}) {
  const s0 = Math.floor(startSec * RATE);
  const n = Math.floor(durSec * RATE);
  const w0 = (2 * Math.PI * centerHz) / RATE;
  const alpha = Math.sin(w0) / (2 * q);
  const b0 = alpha, b2 = -alpha, a0 = 1 + alpha, a1 = -2 * Math.cos(w0), a2 = 1 - alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const x = Math.random() * 2 - 1;
    const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    buf[s0 + i] += vol * Math.exp((-decay * i) / RATE) * y;
  }
}
/** A sine whose frequency glides (Hz), with optional vibrato. */
function sweep(buf, startSec, durSec, fromHz, toHz, { vol = 0.4, decay = 2, vibrato = 0, attack = 0.01 } = {}) {
  const s0 = Math.floor(startSec * RATE);
  const n = Math.floor(durSec * RATE);
  let ph = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / RATE;
    const f = fromHz * Math.pow(toHz / fromHz, i / n) * (1 + vibrato * Math.sin(2 * Math.PI * 6 * t));
    ph += (2 * Math.PI * f) / RATE;
    buf[s0 + i] += vol * Math.min(1, t / attack) * Math.exp(-decay * t) * (Math.sin(ph) + 0.25 * Math.sin(2 * ph));
  }
}
/** A plucked-string note (harp-like): bright attack, warm fast decay. */
const pluck = (b, at, midi, vol = 0.4) => tone(b, at, 0.9, midi, { vol, decay: 5, harmonics: [1, 0.5, 0.3, 0.15, 0.08], attack: 0.003 });

// Dice: matches the die's tumble (Die3D, 1.3 s): it touches the board at 0, 0.43, 0.87 and 1.3 s —
// a wooden clack + body thud each time (softer every bounce), a few edge rattles after each hit,
// and a last soft settle as it lands flat.
write('dice', 1.55, (b) => {
  const hits = [
    { t: 0.0, v: 1.0, rattle: 4 },
    { t: 0.433, v: 0.82, rattle: 4 },
    { t: 0.867, v: 0.6, rattle: 3 },
    { t: 1.3, v: 0.42, rattle: 1 },
  ];
  hits.forEach(({ t, v, rattle }) => {
    band(b, t, 0.05, 2600 + Math.random() * 900, { vol: v, decay: 85, q: 3 });
    band(b, t, 0.1, 170 + Math.random() * 40, { vol: v * 0.95, decay: 38, q: 2 });
    for (let k = 1; k <= rattle; k++) {
      const at = t + k * (0.028 + Math.random() * 0.012);
      band(b, at, 0.03, 3200 + Math.random() * 1400, { vol: v * (0.5 - k * 0.09), decay: 140, q: 4 });
    }
  });
  // Settle: a short low knock as it lies flat.
  band(b, 1.36, 0.14, 140, { vol: 0.32, decay: 30, q: 2 });
});

// Step: a soft bubble pop for each square (pitch rises a little — friendly, not a click).
write('step', 0.16, (b) => {
  sweep(b, 0, 0.12, 520, 900, { vol: 0.55, decay: 26, attack: 0.004 });
  band(b, 0, 0.02, 3000, { vol: 0.08, decay: 200, q: 2 });
});

// Ladder: a harp run up the scale, then a bright chime.
write('ladder', 1.4, (b) => {
  [60, 62, 64, 67, 69, 72, 74, 76, 79].forEach((m, i) => pluck(b, i * 0.065, m + 7, 0.38));
  [91, 96].forEach((m, i) => tone(b, 0.62 + i * 0.08, 0.7, m, { vol: 0.12, decay: 4, harmonics: [1] }));
});

// Snake: a quick hiss, then a cartoon slide-whistle down.
write('snake', 1.3, (b) => {
  band(b, 0, 0.35, 6000, { vol: 0.25, decay: 6, q: 1.2 });
  sweep(b, 0.22, 1.0, 1100, 220, { vol: 0.42, decay: 1.4, vibrato: 0.03, attack: 0.02 });
});

// Seeds: four tamarind seeds tossed onto the floor — tiny clicks scattering, then landing taps.
write('seeds', 0.8, (b) => {
  for (let i = 0; i < 16; i++) band(b, Math.random() * 0.35, 0.03, 4500 + Math.random() * 2500, { vol: 0.35, decay: 140, q: 4 });
  [0.42, 0.5, 0.55, 0.61].forEach((t) => {
    band(b, t, 0.05, 3200, { vol: 0.6, decay: 80, q: 3 });
    band(b, t, 0.06, 400, { vol: 0.35, decay: 60, q: 2 });
  });
});

// Move (Ashta Chamma step): a soft wooden tap.
write('move', 0.14, (b) => {
  band(b, 0, 0.08, 900, { vol: 0.6, decay: 70, q: 5 });
  tone(b, 0, 0.12, 67, { vol: 0.25, decay: 40, harmonics: [1, 0.3], attack: 0.003 });
});

// Cut: a pawn knocked home — a thump, a whoosh, a falling tone.
write('cut', 0.9, (b) => {
  band(b, 0, 0.15, 120, { vol: 0.9, decay: 25, q: 1.5 });
  band(b, 0.02, 0.3, 2500, { vol: 0.35, decay: 12, q: 0.8 });
  sweep(b, 0.08, 0.7, 700, 180, { vol: 0.35, decay: 3 });
});

// Home: a pawn reaches the centre — two bright rising chimes.
write('home', 0.9, (b) => {
  pluck(b, 0, 84, 0.45);
  pluck(b, 0.12, 91, 0.45);
  tone(b, 0.24, 0.6, 96, { vol: 0.15, decay: 4, harmonics: [1] });
});

// ── Find Seeta ──
// deal: roles handed out — a quick card shuffle (soft riffle of paper flicks).
write('deal', 0.7, (b) => {
  for (let i = 0; i < 9; i++) band(b, i * 0.055, 0.06, 2600 + (i % 3) * 500, { vol: 0.35, decay: 70, q: 2.5 });
});
// reveal: the roles are shown — a mystic rising shimmer that lands on a soft chord.
write('reveal', 1.4, (b) => {
  sweep(b, 0, 0.6, 420, 1260, { vol: 0.18, decay: 1.2, vibrato: 6 });
  [72, 76, 79].forEach((m, i) => tone(b, 0.5 + i * 0.05, 0.9, m, { vol: 0.32, decay: 3, harmonics: [1, 0.35, 0.12] }));
});
// right: Ram found Seeta — a short bright fanfare.
write('right', 1.2, (b) => {
  [67, 72, 76].forEach((m, i) => tone(b, i * 0.1, 0.35, m, { vol: 0.45, decay: 7, harmonics: [1, 0.5, 0.2] }));
  tone(b, 0.32, 0.85, 79, { vol: 0.5, decay: 3, harmonics: [1, 0.5, 0.25, 0.1] });
  tone(b, 0.32, 0.85, 84, { vol: 0.25, decay: 3, harmonics: [1, 0.3] });
});
// wrong: Ram missed — a playful falling "wah-wah".
write('wrong', 1.0, (b) => {
  sweep(b, 0, 0.32, 392, 330, { vol: 0.42, decay: 2, vibrato: 7 });
  sweep(b, 0.34, 0.6, 311, 233, { vol: 0.42, decay: 2.2, vibrato: 7 });
});

// ── Show ──
// pass: a card slides to the next player — a quick paper swish.
write('pass', 0.35, (b) => {
  band(b, 0, 0.12, 1800, { vol: 0.3, decay: 22, q: 1.6 });
  band(b, 0.05, 0.16, 3200, { vol: 0.22, decay: 26, q: 1.4 });
});
// pick: choosing a card — a soft wooden click.
write('pick', 0.2, (b) => {
  band(b, 0, 0.06, 1400, { vol: 0.5, decay: 90, q: 5 });
  tone(b, 0, 0.12, 88, { vol: 0.12, decay: 30, harmonics: [1] });
});
// show: SHOW! — a big bright gong with a shimmering tail.
write('show', 1.8, (b) => {
  tone(b, 0, 1.7, 50, { vol: 0.6, decay: 1.6, harmonics: [1, 0.6, 0.45, 0.3, 0.2, 0.12] });
  tone(b, 0, 1.2, 62, { vol: 0.25, decay: 2.4, harmonics: [1, 0.4] });
  band(b, 0, 0.08, 4200, { vol: 0.25, decay: 30, q: 1.2 });
});

// ── Ashta Chamma, re-made (owner, 2026-11-29) — these replace the earlier seeds / move / cut / home ──
// seeds: four tamarind seeds landing on a wooden board — distinct woody clicks, a little scattered.
write('seeds', 0.6, (b) => {
  [0, 0.07, 0.12, 0.21].forEach((t, i) => {
    band(b, t, 0.05, 900 + i * 180, { vol: 0.55, decay: 75, q: 6 });
    band(b, t + 0.004, 0.03, 2400 + i * 250, { vol: 0.2, decay: 120, q: 3 });
  });
  band(b, 0.3, 0.04, 1100, { vol: 0.25, decay: 90, q: 6 });
});
// move: a pawn set down on the board — a soft round wooden "tok".
write('move', 0.22, (b) => {
  tone(b, 0, 0.18, 74, { vol: 0.35, decay: 28, harmonics: [1, 0.25] });
  band(b, 0, 0.04, 1600, { vol: 0.3, decay: 100, q: 4 });
});
// cut: a pawn knocked off — a punchy hit, a falling whoosh and a low thud.
write('cut', 0.9, (b) => {
  band(b, 0, 0.06, 2200, { vol: 0.6, decay: 60, q: 1.5 });
  sweep(b, 0.02, 0.35, 900, 180, { vol: 0.45, decay: 4 });
  tone(b, 0.05, 0.6, 38, { vol: 0.7, decay: 6, harmonics: [1, 0.5, 0.2] });
});
// home: a pawn reaches the centre — a bright little bell trio.
write('home', 1.1, (b) => {
  [84, 88, 91].forEach((m, i) => tone(b, i * 0.09, 0.8, m, { vol: 0.4, decay: 4.5, harmonics: [1, 0.4, 0.15] }));
});
// lucky: a 4 (Chamma) or an 8 (Ashta) — a quick rising sparkle with a chime on top.
write('lucky', 1.0, (b) => {
  [72, 76, 79, 84, 88].forEach((m, i) => tone(b, i * 0.06, 0.45, m, { vol: 0.32, decay: 7, harmonics: [1, 0.3] }));
  tone(b, 0.32, 0.65, 91, { vol: 0.35, decay: 4, harmonics: [1, 0.5, 0.2] });
});

// ─── 2026-11-29: the owner's picks from the Snakes & Ladders sound board ─────────────────────
// D22 (dice), S3 (step), L2 (ladder), N2 (snake) — same recipes and seeds as the board, so the app
// plays exactly what was chosen. (W0, the winner, is the Full Housie fanfare = fullhouse.wav.)
// These overwrite the earlier dice / step / ladder / snake above.
{
  /** Writes a float buffer as a WAV at `rate`, normalised like the board (peak 0.85, soft limit). */
  const writeAt = (name, rate, buf, { peak = 0.85, drive = 1.1, out = 0.92, fadeSec = 0 } = {}) => {
    const n = buf.length;
    const fade = Math.floor(fadeSec * rate);
    for (let i = 0; i < fade; i++) buf[n - 1 - i] *= i / fade;
    let p = 0;
    buf.forEach((v) => (p = Math.max(p, Math.abs(v))));
    const g = p ? peak / p : 1;
    const data = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(Math.tanh(buf[i] * g * drive) * out * 32767), i * 2);
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
    h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
    writeFileSync(join(out_dir, `${name}.wav`), Buffer.concat([h, data]));
    console.log(`${name}.wav ${((44 + data.length) / 1024).toFixed(0)} KB (board pick)`);
  };
  const out_dir = out;

  // --- the sound board's synth (44.1 kHz) ---
  const SR = 44100;
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seedOf = (code) => [...code].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
  const mk = (sec) => new Float32Array(Math.ceil(sec * SR));
  const hit = (b, t0, modes, gain, R, click = 0.25) => {
    const s0 = Math.floor(t0 * SR);
    for (const m of modes) {
      if (m.f >= SR / 2 - 200) continue;
      const n = Math.min(b.length - s0, Math.ceil((Math.log(1000) / m.d) * SR));
      const w = (2 * Math.PI * m.f) / SR, ph = R() * 6.28, a = m.a * gain;
      for (let i = 0; i < n; i++) b[s0 + i] += a * Math.sin(w * i + ph) * Math.exp((-m.d * i) / SR) * Math.min(1, i / 12);
    }
    if (click) { const n = Math.floor(0.004 * SR); for (let i = 0; i < n && s0 + i < b.length; i++) b[s0 + i] += (R() * 2 - 1) * click * gain * Math.exp(-i / (0.0006 * SR)); }
  };
  const mallet = (b, t0, f, gain, d, R) => hit(b, t0, [{ f, d, a: 1 }, { f: f * 4, d: 14, a: 0.3 }], gain, R, 0.05);
  const glide = (b, t0, dur, f1, f2, gain, { decay = 0 } = {}) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let ph = 0;
    for (let i = 0; i < n && s0 + i < b.length; i++) {
      const f = f1 * Math.pow(f2 / f1, i / n); ph += (2 * Math.PI * f) / SR;
      const env = Math.min(1, i / 400) * Math.min(1, (n - i) / 800) * (decay ? Math.exp((-decay * i) / SR) : 1);
      b[s0 + i] += gain * env * Math.sin(ph);
    }
  };
  const noiseBand = (b, t0, dur, f1, f2, gain, R, q) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < n && s0 + i < b.length; i++) {
      const f = f1 * Math.pow(f2 / f1, i / n), w = (2 * Math.PI * f) / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w);
      const b0 = al, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; const x = R() * 2 - 1;
      const y = (b0 * x - b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y;
      b[s0 + i] += gain * y * Math.sin((Math.PI * i) / n);
    }
  };
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // S3 — step: a soft, friendly pop.
  { const b = mk(0.18); glide(b, 0, 0.12, 420, 820, 0.5, { decay: 25 }); writeAt('step', SR, b); }
  // L2 — ladder: wooden marimba notes climbing up.
  { const R = rng(seedOf('L2')); const b = mk(1.4); [60, 64, 67, 72, 76, 79].forEach((m, i) => mallet(b, i * 0.08, midi(m), 0.45, 6, R)); writeAt('ladder', SR, b); }
  // N2 — snake: a hiss, then a falling tone.
  { const R = rng(seedOf('N2')); const b = mk(1.4); noiseBand(b, 0, 0.45, 6000, 5200, 0.6, R, 2); glide(b, 0.35, 0.9, 900, 180, 0.4); writeAt('snake', SR, b); }

  // D22 — dice: the old game clack (D9) with a little room echo (22.05 kHz, as the board made it).
  {
    const DR = 22050;
    let seed = 21;
    const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const b = new Float32Array(Math.ceil(1.5 * DR));
    const bandR = (startSec, durSec, centerHz, vol, decay, q) => {
      const s0 = Math.floor(startSec * DR), n = Math.floor(durSec * DR), w0 = (2 * Math.PI * centerHz) / DR, alpha = Math.sin(w0) / (2 * q);
      const b0 = alpha, b2 = -alpha, a0 = 1 + alpha, a1 = -2 * Math.cos(w0), a2 = 1 - alpha; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < n && s0 + i < b.length; i++) { const x = R() * 2 - 1; const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; b[s0 + i] += vol * Math.exp((-decay * i) / DR) * y; }
    };
    [0, 0.11, 0.2, 0.27, 0.33, 0.38, 0.42, 0.45].forEach((t, i) => {
      const v = 0.9 - i * 0.08;
      bandR(t, 0.05, 2800 + R() * 1200, v, 90, 3);
      bandR(t, 0.08, 180 + R() * 60, v * 0.9, 45, 2);
    });
    bandR(0.52, 0.12, 2200, 0.5, 60, 3);
    bandR(0.52, 0.18, 150, 0.7, 30, 2);
    const src = Float32Array.from(b);
    for (const [d, g] of [[0.019, 0.5], [0.031, 0.38], [0.047, 0.28], [0.067, 0.2], [0.089, 0.13]]) {
      const o = Math.floor(d * DR);
      for (let i = o; i < b.length; i++) b[i] += src[i - o] * g * 0.45;
    }
    writeAt('dice', DR, b, { peak: 0.95, drive: 1.1, out: 0.93, fadeSec: 0.15 });
  }
}
