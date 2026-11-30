// App sounds (owner, 2026-11-30) from the app sounds board — same code and seeds as the board page:
//   ui_tap.wav = L7 cork pop (every button), ui_error.wav = B13 Oops (no internet),
//   music_party.wav = N5 Bouncy party, made loop-seamless (the tail after 14 s is folded onto the start)
//   → resampled to 22.05 kHz with ffmpeg (WAV keeps the loop gapless; AAC adds silence).
// Run: node scripts/make-app-sounds.cjs   (writes app/assets/sounds)
const fs = require("fs");
const path = require("path");

// ===================== tiny synth (same code will make the app's sound files) =====================
const SR = 44100;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let MK_EXTRA = 0;
const mk = (sec) => new Float32Array(Math.ceil((sec + MK_EXTRA) * SR));
/** Modal hit: a sum of damped sine modes (how real solid objects ring), plus a tiny noise click for the contact. */
function hit(b, t0, modes, gain, R, click = 0.25) {
  const s0 = Math.floor(t0 * SR);
  for (const m of modes) {
    if (m.f >= SR / 2 - 200) continue;
    const n = Math.min(b.length - s0, Math.ceil((Math.log(1000) / m.d) * SR));
    const w = (2 * Math.PI * m.f) / SR, ph = R() * 6.28, a = m.a * gain;
    for (let i = 0; i < n; i++) b[s0 + i] += a * Math.sin(w * i + ph) * Math.exp((-m.d * i) / SR) * Math.min(1, i / 12);
  }
  if (click) { const n = Math.floor(0.004 * SR); for (let i = 0; i < n && s0 + i < b.length; i++) b[s0 + i] += (R() * 2 - 1) * click * gain * Math.exp(-i / (0.0006 * SR)); }
}
const jit = (R, x, p) => x * (1 + (R() * 2 - 1) * p);
// --- materials ---
const dieModes = (R, f0 = 2700, d = 90) => [1, 1.52, 2.03, 2.61, 3.18].map((r, i) => ({ f: jit(R, f0 * r, 0.04), d: d * (1 + i * 0.35), a: [1, 0.7, 0.5, 0.32, 0.2][i] }));
const woodModes = (R, s = 1) => [175, 310, 465, 690, 980].map((f, i) => ({ f: jit(R, f * s, 0.05), d: 28 + i * 9, a: [0.9, 0.65, 0.45, 0.3, 0.2][i] }));
const feltModes = (R) => [140, 260].map((f, i) => ({ f: jit(R, f, 0.06), d: 70 + i * 30, a: [0.7, 0.35][i] }));
const glassModes = (R) => [1180, 2350, 3900].map((f, i) => ({ f: jit(R, f, 0.03), d: 22 + i * 10, a: [0.4, 0.3, 0.2][i] }));
const metalModes = (R, f0 = 4200) => [1, 2.76, 5.4, 8.93].map((r, i) => ({ f: jit(R, f0 * r, 0.01), d: [7, 10, 15, 22][i], a: [1, 0.6, 0.4, 0.22][i] }));
const cupModes = (R) => [820, 1460, 2240].map((f, i) => ({ f: jit(R, f, 0.08), d: 70 + i * 25, a: [0.6, 0.4, 0.25][i] }));

/** Timing of a die thrown onto a board: bounces (each quicker and softer), edge rolls, then a settling rock. Fits `total` seconds. */
function dieEvents(R, total = 1.3, { bounces = 4, rolls = 6, rock = 4 } = {}) {
  const ev = []; let t = 0, gap = 0.2, s = 1;
  for (let i = 0; i < bounces; i++) { ev.push({ t, s }); t += gap; gap *= 0.62; s *= 0.72; }
  for (let i = 0; i < rolls; i++) { ev.push({ t, s: s * (0.9 - i * 0.07), roll: true }); t += 0.045 + R() * 0.03; }
  let g = 0.06; s *= 0.5;
  for (let i = 0; i < rock; i++) { ev.push({ t, s: s * (1 - i * 0.18), roll: true }); t += g; g *= 0.62; }
  const k = (total - 0.05) / t; // stretch so the last tick lands at the end of the tumble
  return ev.map((e) => ({ ...e, t: e.t * k }));
}
function dieOn(b, R, ev, surface, f0 = 2700, offset = 0) {
  for (const e of ev) {
    const g = e.s * (e.roll ? 0.55 : 1);
    hit(b, e.t + offset, dieModes(R, f0, e.roll ? 120 : 90), g * 0.55, R, e.roll ? 0.35 : 0.25);
    if (surface === 'wood') hit(b, e.t + offset, woodModes(R), g * (e.roll ? 0.25 : 0.8), R, 0);
    if (surface === 'felt') hit(b, e.t + offset, feltModes(R), g * 0.9, R, 0);
    if (surface === 'glass') hit(b, e.t + offset, glassModes(R), g * 0.5, R, 0);
    if (surface === 'carrom') hit(b, e.t + offset, woodModes(R, 1.45), g * 0.7, R, 0);
  }
}
function lowpass(b, fc) { const a = Math.exp((-2 * Math.PI * fc) / SR); let y = 0; for (let i = 0; i < b.length; i++) { y = (1 - a) * b[i] + a * y; b[i] = y; } }
/** Plucked string (Karplus–Strong): a real-sounding harp / string note. */
function pluck(b, t0, f, gain = 0.5, dur = 1.2, bright = 0.5, R = Math.random) {
  const N = Math.round(SR / f), line = new Float32Array(N); for (let i = 0; i < N; i++) line[i] = R() * 2 - 1;
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let p = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) { const nx = (p + 1) % N; const v = line[p]; line[p] = 0.996 * (bright * v + (1 - bright) * line[nx]) * 1 + 0.004 * 0; b[s0 + i] += gain * v; p = nx; }
}
/** Mallet note (marimba / xylophone): a fundamental plus its 4th partial. */
function mallet(b, t0, f, gain = 0.5, { d = 6, over = 4, oa = 0.3, od = 14 } = {}) {
  hit(b, t0, [{ f, d, a: 1 }, { f: f * over, d: od, a: oa }], gain, Math.random, 0.05);
}
function glide(b, t0, dur, f1, f2, gain = 0.4, { vib = 0, wave = 'sine', decay = 0 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let ph = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const x = i / n, f = f1 * Math.pow(f2 / f1, x) * (1 + vib * Math.sin(2 * Math.PI * 6 * i / SR)); ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / 400) * Math.min(1, (n - i) / 800) * (decay ? Math.exp(-decay * i / SR) : 1);
    const v = wave === 'saw' ? ((ph / (2 * Math.PI)) % 1) * 2 - 1 : Math.sin(ph);
    b[s0 + i] += gain * env * v;
  }
}
function noiseBand(b, t0, dur, f1, f2, gain, R, q = 4) { // band-passed noise sweeping f1 → f2 (whoosh / hiss)
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const f = f1 * Math.pow(f2 / f1, i / n), w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w);
    const b0 = al, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; const x = R() * 2 - 1;
    const y = (b0 * x - b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y;
    b[s0 + i] += gain * y * Math.sin(Math.PI * i / n);
  }
}
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);


// ===================== the choices =====================
// Extra helpers for buttons and music.
function band(b, t0, dur, fc, { vol = 0.5, decay = 40, q = 4 } = {}, R = Math.random) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR), w0 = (2 * Math.PI * fc) / SR, al = Math.sin(w0) / (2 * q);
  const b0 = al, b2 = -al, a0 = 1 + al, a1 = -2 * Math.cos(w0), a2 = 1 - al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) { const x = R() * 2 - 1; const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; b[s0 + i] += vol * Math.exp((-decay * i) / SR) * y; }
}
/** A plain note: sine (or a few harmonics) with attack and decay. */
function note(b, t0, f, dur, { vol = 0.3, d = 6, a = 0.004, harm = [1], vib = 0, trem = 0 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const t = i / SR, env = Math.min(1, t / a) * Math.exp(-d * t) * Math.min(1, (n - i) / 300) * (1 + trem * Math.sin(2 * Math.PI * 5 * t));
    const ff = f * (1 + vib * Math.sin(2 * Math.PI * 5.5 * t));
    let v = 0; harm.forEach((h, k) => (v += h * Math.sin(2 * Math.PI * ff * (k + 1) * t)));
    b[s0 + i] += vol * env * v;
  }
}
/** Pitch-bending drum hit (kick, tabla, tom). */
function drum(b, t0, f1, f2, dur, vol = 0.6, bendRate = 30) {
  const s0 = Math.floor(t0 * SR); let ph = 0;
  for (let i = 0; i < dur * SR && s0 + i < b.length; i++) { const t = i / SR, f = f2 + (f1 - f2) * Math.exp(-t * bendRate); ph += (2 * Math.PI * f) / SR; b[s0 + i] += vol * Math.sin(ph) * Math.exp(-t * (6 / dur)); }
}
const hat = (b, t, v = 0.12, R) => band(b, t, 0.05, 8000, { vol: v, decay: 120, q: 0.8 }, R);
const snare = (b, t, v = 0.3, R) => { band(b, t, 0.18, 2500, { vol: v, decay: 28, q: 0.7 }, R); drum(b, t, 260, 180, 0.12, v * 0.5, 40); };
/** Soft pad: detuned saws, slow attack, low-passed. */
function pad(b, t0, dur, notes, vol = 0.08) {
  const n = Math.floor(dur * SR), tmp = new Float32Array(n);
  for (const m of notes) for (const dt of [-0.07, 0.07]) {
    const f = midi(m + dt); let ph = 0;
    for (let i = 0; i < n; i++) { ph = (ph + f / SR) % 1; const t = i / SR; tmp[i] += (ph * 2 - 1) * Math.min(1, t / 0.6) * Math.min(1, (n - i) / (0.5 * SR)); }
  }
  lowpass(tmp, 900); lowpass(tmp, 1400);
  const s0 = Math.floor(t0 * SR); for (let i = 0; i < n && s0 + i < b.length; i++) b[s0 + i] += tmp[i] * vol;
}
/** Electric piano (Rhodes-like): sine + bell partial with a soft tremolo. */
const epiano = (b, t, notes, len = 1.6, vol = 0.12) => notes.forEach((m) => note(b, t, midi(m), len, { vol, d: 1.8, harm: [1, 0.25, 0, 0.12], trem: 0.15 }));
/** Sitar-like pluck: bright Karplus-Strong with a little buzz. */
const sitar = (b, t, m, vol = 0.32, R = Math.random) => { pluck(b, t, midi(m), vol, 1.4, 0.65, R); note(b, t, midi(m) * 2, 0.6, { vol: vol * 0.15, d: 5, harm: [1, 0.5, 0.4, 0.3] }); };
/** Tanpura drone: Sa – Pa – Sa' – Sa, softly swelling. */
function tanpura(b, t0, dur, base = 48, vol = 0.07) { [base + 7, base + 12, base + 12, base].forEach((m, i) => { for (let t = t0 + i * 0.5; t < t0 + dur; t += 2) note(b, t, midi(m), 2.2, { vol, d: 0.9, a: 0.08, harm: [1, 0.6, 0.45, 0.3, 0.2, 0.12] }); }); }
const tablaNa = (b, t, v = 0.35) => { drum(b, t, 520, 440, 0.25, v, 60); note(b, t, 1300, 0.08, { vol: v * 0.3, d: 40 }); };
const tablaGe = (b, t, v = 0.45) => drum(b, t, 140, 85, 0.45, v, 8);

const GROUPS = [
  { key: 'B', title: 'Button sounds', sub: 'a short sound when you tap a button', items: [
    { n: 'Soft tap', d: 'A tiny gentle blip.', make: (R) => { const b = mk(0.12); note(b, 0, 1180, 0.08, { vol: 0.5, d: 55 }); return b; } },
    { n: 'Bubble pop', d: 'A light pop, rising a little.', make: (R) => { const b = mk(0.15); glide(b, 0, 0.09, 500, 950, 0.5, { decay: 30 }); return b; } },
    { n: 'Wood click', d: 'A small wooden knock.', make: (R) => { const b = mk(0.12); hit(b, 0, [{ f: 1150, d: 80, a: 1 }, { f: 2600, d: 140, a: 0.35 }], 0.6, R, 0.3); return b; } },
    { n: 'Glass tick', d: 'A clear little tick.', make: (R) => { const b = mk(0.25); hit(b, 0, [{ f: 2900, d: 40, a: 1 }, { f: 5100, d: 70, a: 0.3 }], 0.45, R, 0.15); return b; } },
    { n: 'Crisp click', d: 'A dry, modern click.', make: (R) => { const b = mk(0.06); band(b, 0, 0.03, 4200, { vol: 0.8, decay: 300, q: 1.2 }, R); return b; } },
    { n: 'String pluck', d: 'A short plucked string.', make: (R) => { const b = mk(0.4); pluck(b, 0, midi(79), 0.5, 0.35, 0.5, R); return b; } },
    { n: 'Marimba tap', d: 'One soft wooden note.', make: (R) => { const b = mk(0.4); mallet(b, 0, midi(76), 0.5, { d: 14 }); return b; } },
    { n: 'Chime tap', d: 'Two quick little chimes.', make: (R) => { const b = mk(0.5); note(b, 0, midi(88), 0.4, { vol: 0.3, d: 10 }); note(b, 0.05, midi(91), 0.4, { vol: 0.25, d: 10 }); return b; } },
    { n: 'Switch on', d: 'Two notes going up (for turning something on).', make: (R) => { const b = mk(0.3); note(b, 0, midi(76), 0.12, { vol: 0.4, d: 25 }); note(b, 0.07, midi(83), 0.18, { vol: 0.4, d: 20 }); return b; } },
    { n: 'Switch off', d: 'Two notes going down (for turning something off).', make: (R) => { const b = mk(0.3); note(b, 0, midi(83), 0.12, { vol: 0.4, d: 25 }); note(b, 0.07, midi(76), 0.18, { vol: 0.4, d: 20 }); return b; } },
    { n: 'Swish', d: 'A quick soft whoosh (opening a page).', make: (R) => { const b = mk(0.3); noiseBand(b, 0, 0.22, 900, 3200, 0.5, R, 1.5); return b; } },
    { n: 'Success', d: 'Three bright notes up (done!).', make: (R) => { const b = mk(0.7); [72, 76, 79].forEach((m, i) => mallet(b, i * 0.07, midi(m + 7), 0.4, { d: 8 })); return b; } },
    { n: 'Oops', d: 'A soft low double tone (something went wrong).', make: (R) => { const b = mk(0.4); note(b, 0, 220, 0.12, { vol: 0.4, d: 18, harm: [1, 0.3] }); note(b, 0.14, 196, 0.16, { vol: 0.4, d: 16, harm: [1, 0.3] }); return b; } },
    { n: 'Notification ding', d: 'A friendly ding (a message, your turn).', make: (R) => { const b = mk(1); hit(b, 0, [{ f: 1318, d: 4, a: 1 }, { f: 1318 * 2.76, d: 9, a: 0.25 }], 0.4, R, 0); return b; } },
    { n: 'Coin tap', d: 'A short coin clink.', make: (R) => { const b = mk(0.35); hit(b, 0, [1, 1.58, 2.24, 2.92].map((r, i) => ({ f: 2700 * r, d: [32, 40, 52, 66][i], a: [1, 0.7, 0.5, 0.3][i] })), 0.35, R, 0.2); return b; } },
    { n: 'Card flip', d: 'A playing card flicked over.', make: (R) => { const b = mk(0.15); band(b, 0, 0.07, 2600, { vol: 0.6, decay: 70, q: 0.9 }, R); band(b, 0.045, 0.03, 1500, { vol: 0.4, decay: 200, q: 1.2 }, R); return b; } },
    { n: 'Sparkle', d: 'A quick twinkle up.', make: (R) => { const b = mk(0.6); [84, 88, 91, 96].forEach((m, i) => note(b, i * 0.035, midi(m), 0.35, { vol: 0.2, d: 12 })); return b; } },
    { n: 'Water drop', d: 'A single drop.', make: (R) => { const b = mk(0.25); glide(b, 0, 0.12, 700, 1600, 0.5, { decay: 22 }); return b; } },
    { n: 'Kalimba', d: 'A thumb-piano note, warm and soft.', make: (R) => { const b = mk(0.8); note(b, 0, midi(74), 0.7, { vol: 0.4, d: 7, harm: [1, 0, 0.2, 0, 0, 0.1] }); return b; } },
    { n: 'Temple bell tap', d: 'A small Indian brass bell.', make: (R) => { const b = mk(1.4); hit(b, 0, [{ f: 1560, d: 3, a: 1 }, { f: 1560 * 2.4, d: 5, a: 0.4 }, { f: 1560 * 3.9, d: 8, a: 0.2 }], 0.35, R, 0.05); return b; } },
  ] },
  { key: 'M', title: 'Background music', sub: 'soft music that loops on Home and while you wait (about 14 s shown here)', items: [
    { n: 'Calm lobby', d: 'Soft chords with a gentle marimba: relaxed, for Home.', make: (R) => { const b = mk(14); const ch = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]]; ch.forEach((c, i) => { pad(b, i * 3.4, 3.8, c.map((m) => m - 12), 0.06); [0, 1, 2, 3, 2, 1].forEach((k, j) => mallet(b, i * 3.4 + j * 0.56, midi(c[k] + 12), 0.18, { d: 5 })); }); return b; } },
    { n: 'Indian festival', d: 'Tanpura drone, tabla rhythm and a sitar tune.', make: (R) => { const b = mk(14); tanpura(b, 0, 14, 48, 0.05); for (let bar = 0; bar < 7; bar++) { const t = bar * 2; tablaGe(b, t); tablaNa(b, t + 0.5); tablaNa(b, t + 0.75, 0.25); tablaGe(b, t + 1, 0.35); tablaNa(b, t + 1.5); } const tune = [[67, 0.5], [69, 0.25], [71, 0.25], [72, 1], [71, 0.5], [69, 0.5], [67, 1], [64, 0.5], [67, 0.5], [69, 1.5], [67, 0.5], [64, 0.5], [62, 0.5], [60, 2]]; let t = 1; for (const [m, d] of tune) { sitar(b, t, m, 0.3, R); t += d; } return b; } },
    { n: 'Game show', d: 'Upbeat bass, drums and bright stabs: exciting.', make: (R) => { const b = mk(14); const bass = [36, 36, 43, 41]; for (let bar = 0; bar < 7; bar++) { const t = bar * 2; for (let k = 0; k < 4; k++) { drum(b, t + k * 0.5, 130, 50, 0.3, 0.55, 25); hat(b, t + k * 0.5 + 0.25, 0.1, R); } snare(b, t + 0.5, 0.25, R); snare(b, t + 1.5, 0.25, R); for (let k = 0; k < 8; k++) note(b, t + k * 0.25, midi(bass[bar % 4]), 0.22, { vol: 0.3, d: 6, harm: [1, 0.5, 0.25] }); [0.75, 1.75].forEach((o) => [60, 64, 67].forEach((m) => note(b, t + o, midi(m + (bar % 4 === 2 ? 7 : bar % 4 === 3 ? 5 : 0)), 0.18, { vol: 0.08, d: 12, harm: [1, 0.6, 0.4, 0.3] }))); } return b; } },
    { n: 'Lo-fi chill', d: 'Warm electric piano, soft beat, a little vinyl crackle.', make: (R) => { const b = mk(14); const ch = [[62, 65, 69, 72], [67, 71, 74, 77], [60, 64, 67, 71], [57, 60, 64, 67]]; for (let bar = 0; bar < 7; bar++) { const t = bar * 2; epiano(b, t, ch[bar % 4], 2.1, 0.09); drum(b, t, 110, 48, 0.35, 0.45, 22); drum(b, t + 1.1, 110, 48, 0.35, 0.3, 22); band(b, t + 0.55, 0.12, 2200, { vol: 0.12, decay: 35, q: 0.8 }, R); band(b, t + 1.55, 0.12, 2200, { vol: 0.12, decay: 35, q: 0.8 }, R); for (let k = 0; k < 4; k++) hat(b, t + k * 0.5 + 0.25, 0.05, R); } for (let i = 0; i < 260; i++) band(b, R() * 14, 0.01, 3000 + R() * 3000, { vol: 0.03, decay: 400, q: 1 }, R); lowpass(b, 6000); return b; } },
    { n: 'Playful board game', d: 'Bouncy plucks and a xylophone tune: fun, for party games.', make: (R) => { const b = mk(14); const bass = [48, 55, 53, 55]; const tune = [72, 76, 79, 76, 77, 74, 72, 71, 72, 76, 79, 84, 83, 79, 77, 76]; for (let bar = 0; bar < 7; bar++) { const t = bar * 2; [0, 0.5, 1, 1.5].forEach((o, k) => pluck(b, t + o, midi(bass[bar % 4] + (k % 2 ? 7 : 0)), 0.3, 0.6, 0.5, R)); for (let k = 0; k < 4; k++) mallet(b, t + k * 0.5 + 0.25, midi(tune[(bar * 4 + k) % tune.length]), 0.22, { d: 9, over: 3, oa: 0.4, od: 18 }); } return b; } },
    { n: 'Royal palace', d: 'Slow harp and strings: grand and calm.', make: (R) => { const b = mk(14); const ch = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]]; ch.forEach((c, i) => { pad(b, i * 3.4, 3.9, c.map((m) => m + 12), 0.07); c.concat(c.map((m) => m + 12)).forEach((m, j) => pluck(b, i * 3.4 + j * 0.12, midi(m + 12), 0.2, 1.6, 0.5, R)); }); return b; } },
  ] },
];

const PICK_B13 = GROUPS[0].items[12];

// ===================== Mobile-game styles: battle game (BGMI-like) and board game (Ludo-like) =====================
// Original sounds made in those styles — not the games' own sounds.
/** A filtered saw / square voice (brass, strings, synth). */
function synth(b, t0, m, dur, { vol = 0.15, wave = 'saw', lp = 2200, a = 0.01, d = 0, rel = 0.08, detune = 0.08 } = {}) {
  const n = Math.floor(dur * SR), tmp = new Float32Array(n);
  for (const dt of [-detune, detune]) {
    const f = midi(m + dt); let ph = 0;
    for (let i = 0; i < n; i++) { ph = (ph + f / SR) % 1; const t = i / SR; const v = wave === 'square' ? (ph < 0.5 ? 1 : -1) : ph * 2 - 1; tmp[i] += v * Math.min(1, t / a) * (d ? Math.exp(-d * t) : 1) * Math.min(1, (n - i) / (rel * SR)); }
  }
  lowpass(tmp, lp); lowpass(tmp, lp * 1.3);
  const s0 = Math.floor(t0 * SR); for (let i = 0; i < n && s0 + i < b.length; i++) b[s0 + i] += tmp[i] * vol;
}
/** Big cinematic drum (taiko-like) with a little room. */
const taiko = (b, t, v = 0.8, R = Math.random) => { drum(b, t, 95, 42, 0.7, v, 10); band(b, t, 0.15, 400, { vol: v * 0.3, decay: 25, q: 1 }, R); };
const clap = (b, t, v = 0.3, R = Math.random) => [0, 0.011, 0.022].forEach((o) => band(b, t + o, 0.09, 1400, { vol: v, decay: 65, q: 0.9 }, R));
const glock = (b, t, m, v = 0.25) => note(b, t, midi(m), 1, { vol: v, d: 3.5, harm: [1, 0, 0, 0.25] });
const uke = (b, t, m, v = 0.3, R = Math.random) => pluck(b, t, midi(m), v, 0.8, 0.55, R);
const shaker = (b, t, v = 0.08, R = Math.random) => band(b, t, 0.06, 7000, { vol: v, decay: 60, q: 0.7 }, R);

GROUPS.length = 0;
GROUPS.push(
  { key: 'G', title: 'Button sounds: battle game style', sub: 'like BGMI menus: sharp, metallic, punchy', items: [
    { n: 'Tactical click', d: 'A short, hard metallic click.', make: (R) => { const b = mk(0.12); band(b, 0, 0.03, 3800, { vol: 0.9, decay: 260, q: 2 }, R); hit(b, 0, [{ f: 1900, d: 120, a: 1 }], 0.3, R, 0); return b; } },
    { n: 'Metal latch', d: 'A gun-latch style clack.', make: (R) => { const b = mk(0.2); band(b, 0, 0.04, 2600, { vol: 0.8, decay: 160, q: 1.5 }, R); band(b, 0.06, 0.04, 3400, { vol: 0.7, decay: 200, q: 1.8 }, R); drum(b, 0.06, 300, 160, 0.08, 0.3, 50); return b; } },
    { n: 'Deep UI thud', d: 'A heavy, bassy tap.', make: (R) => { const b = mk(0.3); drum(b, 0, 160, 55, 0.25, 0.8, 30); band(b, 0, 0.02, 3000, { vol: 0.3, decay: 300, q: 1.5 }, R); return b; } },
    { n: 'Confirm beep', d: 'A clean two-tone digital confirm.', make: (R) => { const b = mk(0.25); synth(b, 0, 84, 0.07, { wave: 'square', vol: 0.12, lp: 5000, rel: 0.01 }); synth(b, 0.08, 91, 0.1, { wave: 'square', vol: 0.12, lp: 5000, rel: 0.02 }); return b; } },
    { n: 'Lock in', d: 'A punchy lock-in with a short ring.', make: (R) => { const b = mk(0.5); drum(b, 0, 220, 70, 0.2, 0.7, 35); hit(b, 0, [{ f: 1480, d: 12, a: 1 }, { f: 2960, d: 18, a: 0.4 }], 0.25, R, 0.2); return b; } },
    { n: 'Whoosh hit', d: 'A fast swish that lands on a thump (opening a page).', make: (R) => { const b = mk(0.5); noiseBand(b, 0, 0.22, 600, 4000, 0.45, R, 1.4); drum(b, 0.2, 140, 50, 0.25, 0.7, 30); return b; } },
    { n: 'Radar ping', d: 'A sonar-like ping (a notification).', make: (R) => { const b = mk(1.1); note(b, 0, 1760, 1, { vol: 0.35, d: 4, harm: [1, 0.2] }); note(b, 0.18, 1760, 0.8, { vol: 0.12, d: 5 }); return b; } },
    { n: 'Power up', d: 'A quick rising sweep (a reward, a level up).', make: (R) => { const b = mk(0.6); glide(b, 0, 0.45, 300, 1800, 0.35, { decay: 2 }); synth(b, 0.38, 91, 0.2, { wave: 'square', vol: 0.08, lp: 6000, d: 8 }); return b; } },
    { n: 'Crate open', d: 'A heavy lid clunk with a shimmer (a reward).', make: (R) => { const b = mk(1.2); drum(b, 0, 120, 45, 0.4, 0.8, 20); band(b, 0, 0.06, 1800, { vol: 0.5, decay: 90, q: 1.2 }, R); [84, 88, 91, 96].forEach((m, i) => note(b, 0.12 + i * 0.05, midi(m), 0.7, { vol: 0.12, d: 4 })); return b; } },
    { n: 'Error buzz', d: 'A low digital buzz (not allowed).', make: (R) => { const b = mk(0.35); synth(b, 0, 40, 0.25, { wave: 'square', vol: 0.2, lp: 900, rel: 0.03 }); return b; } },
  ] },
  { key: 'L', title: 'Button sounds: board game style', sub: 'like Ludo: bubbly, cheerful, toy-like', items: [
    { n: 'Bubbly pop', d: 'A round, happy pop.', make: (R) => { const b = mk(0.15); glide(b, 0, 0.1, 380, 900, 0.55, { decay: 28 }); return b; } },
    { n: 'Toy click', d: 'A plastic toy click.', make: (R) => { const b = mk(0.12); hit(b, 0, [{ f: 2200, d: 120, a: 1 }, { f: 3700, d: 180, a: 0.5 }], 0.5, R, 0.5); return b; } },
    { n: 'Jelly tap', d: 'A soft, wobbly tap.', make: (R) => { const b = mk(0.25); glide(b, 0, 0.18, 600, 420, 0.45, { decay: 14 }); return b; } },
    { n: 'Boing', d: 'A cartoon spring.', make: (R) => { const b = mk(0.45); const s0 = 0; let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const t = i / SR, f = 300 + 180 * Math.sin(2 * Math.PI * 14 * t) * Math.exp(-t * 6) + 120 * t; ph += (2 * Math.PI * f) / SR; b[s0 + i] += 0.45 * Math.sin(ph) * Math.exp(-t * 6); } return b; } },
    { n: 'Happy ding', d: 'A bright two-note ding.', make: (R) => { const b = mk(0.7); glock(b, 0, 84, 0.3); glock(b, 0.09, 91, 0.3); return b; } },
    { n: 'Ukulele pluck', d: 'A short cheerful string.', make: (R) => { const b = mk(0.6); uke(b, 0, 76, 0.45, R); return b; } },
    { n: 'Cork pop', d: 'A bottle-cork pop.', make: (R) => { const b = mk(0.2); band(b, 0, 0.04, 900, { vol: 0.8, decay: 120, q: 3 }, R); glide(b, 0, 0.06, 700, 1100, 0.3, { decay: 40 }); return b; } },
    { n: 'Coin pling', d: 'A game coin collected.', make: (R) => { const b = mk(0.5); note(b, 0, midi(88), 0.12, { vol: 0.3, d: 10, harm: [1, 0, 0.3] }); note(b, 0.07, midi(95), 0.4, { vol: 0.3, d: 7, harm: [1, 0, 0.3] }); return b; } },
    { n: 'Slide up', d: 'A quick happy whistle up (opening).', make: (R) => { const b = mk(0.3); glide(b, 0, 0.18, 900, 1900, 0.3); return b; } },
    { n: 'Star reward', d: 'A sparkly arpeggio (well done!).', make: (R) => { const b = mk(0.9); [79, 84, 88, 91, 96].forEach((m, i) => glock(b, i * 0.05, m, 0.2)); return b; } },
  ] },
  { key: 'N', title: 'Background music', sub: 'battle-game lobby and board-game styles (about 14 s shown here; it loops in the app)', items: [
    { n: 'Battle lobby', d: 'Cinematic: big drums, low strings, brass hits.', make: (R) => { const b = mk(14); const roots = [38, 38, 34, 36]; for (let bar = 0; bar < 7; bar++) { const t = bar * 2; taiko(b, t, 0.8, R); taiko(b, t + 0.75, 0.45, R); taiko(b, t + 1, 0.6, R); taiko(b, t + 1.5, 0.4, R); for (let k = 0; k < 8; k++) synth(b, t + k * 0.25, roots[bar % 4] + (k % 2 ? 12 : 0), 0.2, { vol: 0.09, lp: 1200, rel: 0.05 }); if (bar % 2 === 1) [50, 57, 62].forEach((m) => synth(b, t + 1.5, m, 0.5, { vol: 0.08, lp: 2600, a: 0.02, d: 3 })); } pad(b, 0, 14, [50, 57, 62], 0.04); return b; } },
    { n: 'Battle countdown', d: 'Tense electronic pulse with hats and a riser.', make: (R) => { const b = mk(14); for (let k = 0; k < 56; k++) { const t = k * 0.25; synth(b, t, k % 8 < 6 ? 38 : 41, 0.2, { wave: 'square', vol: 0.07, lp: 700, rel: 0.04 }); hat(b, t + 0.125, 0.06, R); if (k % 4 === 0) drum(b, t, 120, 45, 0.3, 0.6, 25); if (k % 8 === 4) snare(b, t, 0.2, R); } noiseBand(b, 10, 4, 300, 6000, 0.25, R, 1); return b; } },
    { n: 'Victory anthem', d: 'Epic chords with drums: a heroic lobby theme.', make: (R) => { const b = mk(14); const ch = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]; ch.forEach((c, i) => { const t = i * 3.5; c.forEach((m) => synth(b, t, m + 12, 3.4, { vol: 0.05, lp: 2000, a: 0.3, rel: 0.4 })); taiko(b, t, 0.8, R); taiko(b, t + 1.75, 0.6, R); [0, 0.875, 1.75, 2.625].forEach((o) => synth(b, t + o, c[3] + 24, 0.4, { vol: 0.06, lp: 3000, d: 4 })); }); return b; } },
    { n: 'Board game fun', d: 'Cheerful ukulele, glockenspiel and claps (Ludo-like).', make: (R) => { const b = mk(14); const ch = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]]; const tune = [76, 79, 81, 79, 76, 74, 72, 74]; for (let bar = 0; bar < 7; bar++) { const t = bar * 2, c = ch[bar % 4]; [0, 0.5, 1, 1.5].forEach((o) => c.forEach((m, j) => uke(b, t + o + j * 0.012, m, 0.14, R))); note(b, t, midi(c[0] - 24), 0.45, { vol: 0.3, d: 4, harm: [1, 0.3] }); note(b, t + 1, midi(c[0] - 17), 0.45, { vol: 0.3, d: 4, harm: [1, 0.3] }); clap(b, t + 0.5, 0.18, R); clap(b, t + 1.5, 0.18, R); for (let k = 0; k < 4; k++) glock(b, t + k * 0.5 + 0.25, tune[(bar * 4 + k) % 8], 0.16); } return b; } },
    { n: 'Bouncy party', d: 'Marimba, whistle tune and a bouncy beat.', make: (R) => { const b = mk(14); const bass = [48, 53, 55, 48]; const tune = [[79, 0.5], [77, 0.25], [76, 0.25], [74, 0.5], [76, 0.5], [79, 1], [72, 1]]; for (let bar = 0; bar < 7; bar++) { const t = bar * 2; [0, 0.5, 1, 1.5].forEach((o, k) => { mallet(b, t + o, midi(bass[bar % 4] + (k % 2 ? 12 : 0)), 0.3, { d: 7 }); shaker(b, t + o + 0.25, 0.08, R); }); drum(b, t, 120, 50, 0.3, 0.45, 25); drum(b, t + 1, 120, 50, 0.3, 0.45, 25); } let t = 1; for (const [m, d] of tune.concat(tune)) { glide(b, t, d * 0.9, midi(m), midi(m), 0.12); t += d; } return b; } },
    { n: 'Cozy cafe', d: 'Soft picked guitar and a shaker: relaxed, for waiting.', make: (R) => { const b = mk(14); const ch = [[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]]; for (let bar = 0; bar < 7; bar++) { const t = bar * 2, c = ch[bar % 4]; [0, 2, 3, 4, 3, 2, 1, 3].forEach((k, j) => pluck(b, t + j * 0.25, midi(c[k]), 0.2, 1.2, 0.45, R)); for (let k = 0; k < 8; k++) shaker(b, t + k * 0.25, 0.04, R); } return b; } },
  ] },
);

const PICK_L7 = GROUPS[1].items[6];
const PICK_N5 = GROUPS[2].items[4];
const seedOf = (code) => [...code].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
const OUT = path.join(__dirname, '..', 'app', 'assets', 'sounds');
function save(name, raw) {
  let peak = 0; for (const v of raw) peak = Math.max(peak, Math.abs(v));
  const g = peak ? 0.85 / peak : 1;
  const n = raw.length, data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(Math.tanh(raw[i] * g * 1.1) * 0.92 * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(OUT, name + '.wav'), Buffer.concat([h, data]));
  console.log(name + '.wav', (data.length / 1024).toFixed(0) + ' KB');
}
save('ui_tap', PICK_L7.make(rng(seedOf('L7'))));
save('ui_error', PICK_B13.make(rng(seedOf('B13'))));
// Music: render 2 s longer, then fold that tail onto the start so the loop is seamless.
MK_EXTRA = 2;
const long = PICK_N5.make(rng(seedOf('N5')));
MK_EXTRA = 0;
const LOOP = 14 * SR, music = long.slice(0, LOOP);
for (let i = LOOP; i < long.length; i++) music[i - LOOP] += long[i];
save('music_party', music);
