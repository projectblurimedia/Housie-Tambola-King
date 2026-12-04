// Draw & Guess and Business sounds (owner, 2026-12-03: every game its own sounds).
// Uses the same synth helpers as make-win-sounds.cjs. Run: node scripts/make-draw-biz-sounds.cjs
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


// ---------------------------------------------------------------- Draw & Guess (its own sounds)
// Turn starts: a magic sweep up.
{ seed = 301; const b = mk(0.9); noise(b, 0, 0.6, { vol: 0.25, d: 4, fc: 2500, q: 0.8 }); [72, 76, 79, 84].forEach((m, i) => osc(b, 0.08 + i * 0.07, 0.5, m, { wave: 'tri', vol: 0.22, d: 6 })); finish('draw_turn', b, 0.3); }
// Word picked: a pencil scribble.
{ seed = 302; const b = mk(0.45); for (let i = 0; i < 9; i++) noise(b, i * 0.04, 0.05, { vol: 0.35, d: 70, fc: 4200 + (i % 3) * 600, q: 2 }); finish('draw_pick', b, 0.1); }
// You got it: a bright ding-ding up.
{ seed = 303; const b = mk(1.1); osc(b, 0, 0.8, 84, { vol: 0.35, d: 5 }); osc(b, 0, 0.8, 96, { vol: 0.12, d: 8 }); osc(b, 0.12, 0.9, 91, { vol: 0.35, d: 4.5 }); osc(b, 0.12, 0.9, 103, { vol: 0.12, d: 7 }); finish('draw_correct', b, 0.3); }
// Someone else got it: a small pluck.
{ seed = 304; const b = mk(0.6); pluck(b, 0, 79, 0.45, 0.5); pluck(b, 0.06, 86, 0.3, 0.5); finish('draw_ding', b, 0.2); }
// Very close: a wobbly "hmm" bloop down.
{ seed = 305; const b = mk(0.6); osc(b, 0, 0.5, 67, { wave: 'sine', vol: 0.35, d: 3, bend: 3, vib: 0.03 }); osc(b, 0.18, 0.35, 64, { wave: 'sine', vol: 0.3, d: 5, vib: 0.03 }); finish('draw_close', b, 0.15); }
// The word is shown: a short drum roll and a cymbal.
{ seed = 306; const b = mk(1.3); for (let t = 0; t < 0.6; t += 0.035) noise(b, t, 0.05, { vol: 0.18 + t * 0.4, d: 60, fc: 2400, q: 0.8 }); kick(b, 0.62, 0.7); noise(b, 0.62, 0.7, { vol: 0.25, d: 4, fc: 7000, q: 0.6 }); osc(b, 0.62, 0.6, 72, { wave: 'tri', vol: 0.2, d: 4 }); osc(b, 0.62, 0.6, 79, { wave: 'tri', vol: 0.18, d: 4 }); finish('draw_reveal', b, 0.3); }
// Draw & Guess winner: a playful marimba tune with claps.
{ seed = 307; const b = mk(2.4); const mar = (t, m, v = 0.32) => { osc(b, t, 0.5, m, { vol: v, d: 9 }); osc(b, t, 0.3, m + 24, { vol: v * 0.25, d: 18 }); }; [[0, 72], [0.15, 76], [0.3, 79], [0.45, 76], [0.6, 81], [0.75, 79], [0.9, 84], [1.2, 88]].forEach(([t, m]) => mar(t, m)); [0.3, 0.6, 0.9, 1.2].forEach((t) => clap(b, t, 0.3)); [72, 76, 79, 84].forEach((m) => mar(1.2, m, 0.22)); finish('win_draw', b, 0.5); }

// ---------------------------------------------------------------- Business (its own sounds)
// Dice: shaken in a cup, then a double clatter on the board.
{ seed = 401; const b = mk(1.0); for (let t = 0; t < 0.4; t += 0.045) noise(b, t, 0.04, { vol: 0.25, d: 90, fc: 3200 + R() * 1500, q: 3 }); [0.48, 0.56, 0.66, 0.78].forEach((t, i) => { noise(b, t, 0.06, { vol: 0.5 - i * 0.09, d: 70, fc: 2200, q: 2.5 }); osc(b, t, 0.04, 88 - i * 2, { vol: 0.12, d: 80 }); }); finish('biz_dice', b, 0.15); }
// Buy: a cash register — bell + drawer.
{ seed = 402; const b = mk(1.0); noise(b, 0, 0.12, { vol: 0.35, d: 40, fc: 1800, q: 1.5 }); osc(b, 0.1, 0.8, 93, { vol: 0.3, d: 4 }); osc(b, 0.1, 0.8, 100, { vol: 0.18, d: 5 }); osc(b, 0.1, 0.8, 105, { vol: 0.08, d: 7 }); noise(b, 0.3, 0.25, { vol: 0.2, d: 14, fc: 900, q: 1 }); finish('biz_buy', b, 0.25); }
// Rent / money: coins dropping.
{ seed = 403; const b = mk(0.9); [0, 0.07, 0.15, 0.22, 0.32].forEach((t, i) => { osc(b, t, 0.25, 96 + (i % 3) * 2, { vol: 0.22, d: 18 }); osc(b, t, 0.2, 103 + (i % 2) * 3, { vol: 0.1, d: 25 }); }); finish('biz_coins', b, 0.2); }
// Treasure / surprise card: a card flip and a sparkle.
{ seed = 404; const b = mk(1.0); noise(b, 0, 0.08, { vol: 0.4, d: 60, fc: 3000, q: 1 }); noise(b, 0.06, 0.06, { vol: 0.3, d: 70, fc: 4500, q: 1 }); [88, 91, 95, 100].forEach((m, i) => osc(b, 0.16 + i * 0.06, 0.4, m, { vol: 0.16, d: 9 })); finish('biz_card', b, 0.25); }
// Prison: a heavy metal door clang.
{ seed = 405; const b = mk(1.3); [41, 48, 53.3, 58.7].forEach((m, i) => osc(b, 0, 1.1, m, { wave: 'saw', vol: 0.18 / (i + 1), d: 3.2 })); noise(b, 0, 0.2, { vol: 0.5, d: 25, fc: 600, q: 0.8 }); lp(b, 2400); finish('biz_jail', b, 0.4); }
// Build: two hammer knocks and a tiny chime.
{ seed = 406; const b = mk(0.8); [0, 0.16].forEach((t) => { noise(b, t, 0.08, { vol: 0.55, d: 55, fc: 700, q: 1.5 }); osc(b, t, 0.08, 45, { vol: 0.35, d: 40 }); }); osc(b, 0.34, 0.4, 88, { vol: 0.2, d: 8 }); finish('biz_build', b, 0.2); }
// Trade: a two-tone deal chime.
{ seed = 407; const b = mk(1.0); osc(b, 0, 0.6, 76, { wave: 'tri', vol: 0.3, d: 4 }); osc(b, 0.14, 0.7, 83, { wave: 'tri', vol: 0.3, d: 3.5 }); osc(b, 0.14, 0.7, 88, { wave: 'sine', vol: 0.12, d: 4 }); finish('biz_trade', b, 0.25); }
// Your turn: a soft double pop.
{ seed = 408; const b = mk(0.5); osc(b, 0, 0.15, 79, { vol: 0.3, d: 20, bend: -2 }); osc(b, 0.1, 0.2, 86, { vol: 0.3, d: 16, bend: -2 }); finish('biz_turn', b, 0.1); }
// Business winner: a brass fanfare.
{ seed = 409; const b = mk(2.6); const brass = (t, m, len, v = 0.12) => { osc(b, t, len, m, { wave: 'saw', vol: v, a: 0.03, d: len > 0.6 ? 1.2 : 2.5, vib: 0.004 }); osc(b, t, len, m + 0.07, { wave: 'saw', vol: v * 0.7, a: 0.03, d: len > 0.6 ? 1.2 : 2.5 }); }; [[0, 67, 0.15], [0.17, 67, 0.15], [0.34, 67, 0.15], [0.52, 72, 1.6]].forEach(([t, m, l]) => { brass(t, m, l); brass(t, m - 5, l, 0.08); }); [72, 76, 79].forEach((m) => brass(0.52, m, 1.6, 0.07)); lp(b, 3000); kick(b, 0.52, 0.6); noise(b, 0.52, 1.5, { vol: 0.12, d: 2, fc: 7000, q: 0.6 }); finish('win_biz', b, 0.6); }
// Whole country bought (owner, 2026-12-04): a bright rising fanfare with coin sparkle.
{ seed = 410; const b = mk(1.6); [72, 76, 79, 84].forEach((m, i) => { osc(b, i * 0.11, 0.5, m, { wave: 'saw', vol: 0.1, a: 0.01, d: 3 }); osc(b, i * 0.11, 0.5, m + 12, { vol: 0.14, d: 4 }); }); osc(b, 0.46, 1.0, 84, { wave: 'saw', vol: 0.12, a: 0.02, d: 1.6, vib: 0.005 }); osc(b, 0.46, 1.0, 88, { vol: 0.12, d: 1.6 }); osc(b, 0.46, 1.0, 91, { vol: 0.1, d: 1.6 }); [0.5, 0.62, 0.74, 0.86].forEach((t, i) => osc(b, t, 0.3, 96 + i * 2, { vol: 0.08, d: 12 })); kick(b, 0.46, 0.5); finish('biz_set', b, 0.3); }
console.log('draw + business sounds written');
