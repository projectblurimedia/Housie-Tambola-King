// Winner-celebration sounds: one per celebration, every hit on the animation's own events
// (app/src/data/celebrationTimeline.json). Run: node scripts/make-celebration-sounds.cjs → app/assets/sounds/cel_<kind>.wav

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


/* ---- extra instruments ---- */
/** Pitch glide from m0 to m1 (whistles, zaps, slides). */
function glide(b, t0, dur, m0, m1, { wave = 'sine', vol = 0.3, a = 0.01, rel = 0.05, curve = 1 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let ph = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const u = Math.pow(i / n, curve), f = hz(m0 + (m1 - m0) * u); ph = (ph + f / SR) % 1;
    const v = wave === 'saw' ? ph * 2 - 1 : wave === 'tri' ? 1 - 4 * Math.abs(ph - 0.5) : wave === 'square' ? (ph < 0.5 ? 1 : -1) : Math.sin(2 * Math.PI * ph);
    b[s0 + i] += vol * v * Math.min(1, i / SR / a) * Math.min(1, (n - i) / (rel * SR));
  }
}
/** Glockenspiel / chime: bright sine with inharmonic partials, ringing decay. */
const glock = (b, t, m, v = 0.25, d = 4) => { osc(b, t, 1.6, m, { vol: v, d }); osc(b, t, 0.7, m + 24, { vol: v * 0.3, d: d * 2.5 }); osc(b, t, 0.5, m + 31.2, { vol: v * 0.15, d: d * 3.5 }); };
/** Bell: rich inharmonic ring. */
const bell = (b, t, m, v = 0.3) => [[0, 1, 1.6], [12, 0.6, 2.2], [19.02, 0.35, 3], [24, 0.3, 3.5], [27.86, 0.2, 4.5], [-12, 0.25, 1.2]].forEach(([o, g, d]) => osc(b, t, 2.6, m + o, { vol: v * g, d }));
/** Brass: saws through a low-pass that opens with the attack. */
function brass(b, t0, dur, notes, vol = 0.3) {
  const raw = mk(dur + 0.1);
  for (const m of notes) for (const dt of [-0.05, 0.05]) osc(raw, 0, dur, m + dt, { wave: 'saw', vol: 0.25, a: 0.04, rel: 0.12, vib: 0.004 });
  add(b, lp(lp(raw, 2200), 2600), vol * 1.6, t0);
}
/** Flute: sine + breath, vibrato. */
function flute(b, t0, notes, vol = 0.25) {
  let t = t0;
  for (const [m, d] of notes) { osc(b, t, d + 0.02, m, { vol, a: 0.04, rel: 0.06, vib: 0.01 }); osc(b, t, d, m + 12, { vol: vol * 0.12, a: 0.05, rel: 0.06 }); noise(b, t, Math.min(0.12, d), { vol: vol * 0.25, d: 18, fc: hz(m) * 2, q: 3 }); t += d; }
}
/** Marimba / xylophone. */
const mallet = (b, t, m, v = 0.3, bright = false) => { osc(b, t, 0.8, m, { vol: v, d: 9 }); osc(b, t, 0.3, m + (bright ? 24 : 12), { vol: v * 0.35, d: 22 }); };
/** Noise through a band-pass that sweeps fc0 → fc1 (whooshes, rocket hiss, wind). */
function sweepNoise(b, t0, dur, fc0, fc1, { vol = 0.3, q = 1.5, a = 0.05, rel = 0.2 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && s0 + i < b.length; i++) {
    const fc = fc0 * Math.pow(fc1 / fc0, i / n), w = (2 * Math.PI * fc) / SR, al = Math.sin(w) / (2 * q);
    const a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al, x = R() * 2 - 1;
    const y = (al * x - al * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y;
    b[s0 + i] += vol * y * Math.min(1, i / SR / a) * Math.min(1, (n - i) / (rel * SR));
  }
}
/** Deep boom: falling sine + low noise. */
const boom = (b, t, v = 0.9) => { kick(b, t, v); const raw = mk(1.4); noise(raw, 0, 1.4, { vol: 1, d: 3.2, fc: 120, q: 0.6 }); add(b, lp(raw, 300), v * 1.2, t); };
/** Crackle: many tiny pops spread over a time. */
const crackle = (b, t0, dur, n, v = 0.25) => { for (let i = 0; i < n; i++) noise(b, t0 + R() * dur, 0.03, { vol: v * (0.4 + R() * 0.6), d: 160, fc: 2500 + R() * 4000, q: 1.2 }); };
/** Coin "ching": two bright metallic partials. */
const ching = (b, t, v = 0.2, m = 96) => { osc(b, t, 0.5, m, { vol: v, d: 9 }); osc(b, t, 0.45, m + 6.3, { vol: v * 0.7, d: 11 }); osc(b, t, 0.3, m + 17.5, { vol: v * 0.35, d: 16 }); };
/** Soft pad chord. */
const pad = (b, t, dur, notes, v = 0.08) => notes.forEach((m) => [-0.07, 0.07].forEach((dt) => osc(b, t, dur, m + dt, { wave: 'tri', vol: v, a: 0.4, rel: 0.8 })));
/** Dhol: low thump with a quick bend + a slap. */
const dhol = (b, t, v = 0.6, slap = false) => { osc(b, t, 0.35, 41, { vol: v, d: 10, bend: 4 }); if (slap) noise(b, t, 0.08, { vol: v * 0.5, d: 50, fc: 1800, q: 1 }); };
/** Simple room reverb (Schroeder): makes everything sound fuller. */
function reverb(b, mix = 0.22) {
  const out = Float32Array.from(b);
  const combs = [1116, 1188, 1277, 1356].map((d) => Math.round((d * SR) / 44100));
  const wet = new Float32Array(b.length);
  for (const d of combs) { const buf = new Float32Array(d); let p = 0, f = 0; for (let i = 0; i < b.length; i++) { const y = buf[p]; f = y * 0.8 + f * 0.2; buf[p] = b[i] + f * 0.78; p = (p + 1) % d; wet[i] += y / combs.length; } }
  for (const d of [556, 441].map((x) => Math.round((x * SR) / 44100))) { const buf = new Float32Array(d); let p = 0; for (let i = 0; i < b.length; i++) { const bo = buf[p], x = wet[i]; buf[p] = x + bo * 0.5; wet[i] = bo - x * 0.5; p = (p + 1) % d; } }
  for (let i = 0; i < b.length; i++) out[i] += wet[i] * mix * 2.2;
  return out;
}
const save = (name, b, mix = 0.22, fade = 0.4) => finish('cel_' + name, reverb(b, mix), fade);
const C = 60, D = 62, E = 64, F = 65, G = 67, A = 69, B = 71;


/* ---- the 16 celebrations: every hit placed on the animation's own events ---- */
// The times come from app/src/data/celebrationTimeline.json — the same file the animation reads —
// so a burst is heard exactly when it is seen. Each sound is exactly one play of its animation long.
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app', 'src', 'data', 'celebrationTimeline.json'), 'utf8'));
const scene = (k) => { const SEC = TL[k].dur / 1000; return { T: TL[k], SEC, b: mk(SEC), at: (f) => f * SEC }; };
const pentaHi = [C + 24, D + 24, E + 24, G + 24, A + 24, C + 36];

{ // Fireworks: each shell whistles up while it climbs, booms as it bursts (bigger for the finale),
  // then crackles as the glitter drifts; a bright bell on every burst, a warm pad under it all.
  const { T, SEC, b, at } = scene('fireworks');
  T.bursts.forEach((x, i) => {
    const big = i === T.bursts.length - 1;
    const t = at(x.t);
    glide(b, t - at(0.08), at(0.08), 82 + (i % 3) * 2, 95 + (i % 3) * 2, { vol: 0.1, curve: 0.7, rel: 0.02 });
    sweepNoise(b, t - at(0.08), at(0.08), 1500, 6000, { vol: 0.08, q: 2, a: 0.02, rel: 0.02 });
    boom(b, t, big ? 1 : 0.7);
    noise(b, t, 0.3, { vol: big ? 0.7 : 0.45, d: 12, fc: 900, q: 0.5 });
    crackle(b, t + at(0.1), at(0.3), big ? 70 : 35, 0.16);
    glock(b, t + 0.01, pentaHi[i % pentaHi.length] - 12, 0.12, 3);
    if (big) [C + 12, E + 12, G + 12, C + 24].forEach((m, k) => glock(b, t + 0.02 + k * 0.05, m, 0.1, 2.5));
  });
  pad(b, 0.2, SEC - 0.6, [C, G, C + 12, E + 12], 0.035);
  save('fireworks', b, 0.3);
}
{ // Rocket launch: a rising hiss and roar for each climb, a boom on the burst, crackles where the white
  // twinkles pop, a brass stab on every burst.
  const { T, SEC, b, at } = scene('rocketLaunch');
  T.rockets.forEach((r, i) => {
    const t0 = at(r.t), tb = at(r.t + T.climb);
    sweepNoise(b, t0, tb - t0, 300, 5000, { vol: 0.42, q: 1.1, a: 0.08, rel: 0.03 });
    glide(b, t0, tb - t0, 48, 72, { wave: 'saw', vol: 0.03, curve: 0.6, rel: 0.03 });
    boom(b, tb, 0.9);
    crackle(b, tb + at(0.08), at(0.14), 30, 0.22);
    brass(b, tb + 0.02, 0.5, [[C + 12, E + 12, G + 12], [D + 12, F + 12, A + 12], [E + 12, G + 12, B + 12], [C + 12, F + 12, A + 12]][i % 4], 0.16);
    glock(b, tb + 0.02, pentaHi[(i * 2) % pentaHi.length], 0.1, 3);
  });
  save('rocketLaunch', b, 0.26);
}
{ // Coin rain: a ching on every coin landing (the coins in the animation), a marimba run as they start
  // falling and a soft gold shimmer.
  const { T, SEC, b, at } = scene('coinRain');
  T.coins.forEach((c, i) => { ching(b, at(c.t), 0.13 + (i % 3) * 0.03, 90 + ((i * 7) % 12)); ching(b, at(c.t) + 0.07, 0.05, 98 + (i % 5)); });
  [C, E, G, C + 12, E + 12, G + 12, C + 24].forEach((m, i) => mallet(b, at(0.02) + i * 0.08, m, 0.16, true));
  [G + 12, E + 12, C + 24, G + 24].forEach((m, i) => mallet(b, at(0.9) + i * 0.08, m, 0.12, true));
  sweepNoise(b, 0, SEC - 0.3, 9000, 7000, { vol: 0.03, q: 1, a: 0.5, rel: 0.8 });
  pad(b, 0, SEC - 0.4, [C, E, G], 0.03);
  save('coinRain', b, 0.2);
}
{ // Rose petals: a soft wind whoosh and a harp sweep on each gust, a chime with every glint, a warm pad.
  const { T, SEC, b, at } = scene('rosePetals');
  T.gusts.forEach((g) => {
    sweepNoise(b, at(g.t), at(T.gust), 500, 2200, { vol: 0.14, q: 0.8, a: 0.4, rel: 0.6 });
    [C, D, E, G, A, C + 12, D + 12, E + 12, G + 12, A + 12, C + 24].forEach((m, i) => pluck(b, at(g.t) + i * 0.06, (g.dir > 0 ? m : C + 36 - (m - C)) + 12, 0.16, 2));
  });
  T.chimes.forEach((c, i) => glock(b, at(c.t), [E + 24, G + 24, A + 24, C + 36, D + 36][i % 5], 0.1, 3));
  pad(b, 0.1, SEC - 0.6, [F, A, C + 12, E + 12], 0.05);
  save('rosePetals', b, 0.36);
}
{ // Diya lights: a temple bell as each row starts, a rising bell tone for every diya that lights (with a
  // little flame "whff"), a slow sitar phrase between.
  const { T, SEC, b, at } = scene('diyaLights');
  T.bells.forEach((t, i) => bell(b, at(t), i ? 79 : 72, 0.22));
  T.row.forEach((t, i) => { glock(b, at(t), [C + 24, D + 24, E + 24, G + 24, A + 24, C + 36, D + 36][i], 0.14, 3); noise(b, at(t), 0.15, { vol: 0.12, d: 18, fc: 1200, q: 0.7 }); });
  T.hang.forEach((t, i) => { bell(b, at(t), [84, 86, 88, 91, 93][i], 0.09); noise(b, at(t), 0.15, { vol: 0.1, d: 18, fc: 1200, q: 0.7 }); });
  [[C, 0.3], [D, 0.3], [E, 0.3], [G, 0.45], [E, 0.6]].reduce((t, [m, d]) => (pluck(b, t, m + 12, 0.2, 1.4), t + d), at(0.06));
  pad(b, 0, SEC - 0.4, [C, G, C + 12], 0.045);
  save('diyaLights', b, 0.32);
}
{ // Confetti cannon: a deep cannon boom + pop and paper rush on each volley, a party horn, a brass fanfare
  // after each volley and paper rustling while it falls.
  const { T, SEC, b, at } = scene('confettiCannon');
  T.volleys.forEach((v, i) => {
    const t = at(v);
    kick(b, t, 0.9); boom(b, t, 0.6); noise(b, t, 0.3, { vol: 0.8, d: 16, fc: 900, q: 0.6 });
    sweepNoise(b, t, at(0.4), 6000, 2500, { vol: 0.12, q: 0.8, a: 0.02, rel: 0.6 });
    crackle(b, t + 0.1, at(0.38), 50, 0.07);
    brass(b, t + 0.15, 0.2, [C + 12 + i * 5, E + 12 + i * 5, G + 12 + i * 5], 0.24);
    brass(b, t + 0.38, 0.7, [F + 12 + i * 2, A + 12 + i * 2, C + 24 + i * 2], 0.26);
  });
  glide(b, at(T.horn), 0.45, 70, 79, { wave: 'square', vol: 0.1, curve: 0.5 });
  save('confettiCannon', b, 0.22);
}
{ // Lightning: rain all through; on every strike a sharp crack, an electric zap and then rolling thunder.
  const { T, SEC, b, at } = scene('lightning');
  const rainN = mk(SEC); for (let i = 0; i < rainN.length; i++) rainN[i] = (R() * 2 - 1) * 0.5; add(b, bp(rainN, 2500, 0.5), 0.1, 0);
  for (let i = 0; i < 90; i++) noise(b, R() * SEC, 0.02, { vol: 0.06, d: 200, fc: 3000 + R() * 3000, q: 1 });
  T.strikes.forEach((s, i) => {
    const t = at(s.t);
    noise(b, t, 0.16, { vol: 1, d: 22, fc: 3200, q: 0.45 });
    noise(b, t + 0.05, 0.1, { vol: 0.6, d: 30, fc: 4500, q: 0.6 });
    glide(b, t, 0.22, 100, 58, { wave: 'saw', vol: 0.08 });
    const th = mk(2.2); noise(th, 0, 2.2, { vol: 1, d: 1.6, fc: 80, q: 0.5 }); add(b, lp(th, 180), 1.1 - (i % 3) * 0.2, t + 0.12);
  });
  pad(b, 0.2, SEC - 0.6, [D, F, A, D + 12], 0.03);
  save('lightning', b, 0.26);
}
{ // Crown drop: a royal fanfare to open, a metal clang + bell on every crown landing (small ones on its
  // bounces), then timpani roll, a boom and the big final fanfare as the king's crown lands.
  const { T, SEC, b, at } = scene('crownDrop');
  brass(b, 0, 0.16, [G, C + 12], 0.24); brass(b, 0.18, 0.16, [G, C + 12], 0.24); brass(b, 0.36, 0.4, [C + 12, E + 12, G + 12], 0.26);
  T.crowns.forEach((c, i) => {
    const t = at(c.t);
    glide(b, t - at(T.fall), at(T.fall), 84, 72, { vol: 0.04, rel: 0.02 });
    bell(b, t, [79, 81, 83, 84, 86][i], 0.17); noise(b, t, 0.08, { vol: 0.4, d: 40, fc: 2500, q: 1.5 });
    osc(b, t + 0.21, 0.15, [91, 93, 95, 96, 98][i], { vol: 0.05, d: 20 });
  });
  const k = at(T.king);
  for (let i = 0; i < 14; i++) osc(b, k - 0.6 + i * 0.042, 0.3, 36, { vol: 0.12 + i * 0.015, d: 14, bend: 2 });
  boom(b, k, 0.8); bell(b, k, 84, 0.22);
  brass(b, k + 0.02, 0.25, [C + 12, E + 12, G + 12], 0.34); brass(b, k + 0.3, SEC - k - 0.5, [C + 12, E + 12, G + 12, C + 24], 0.36);
  save('crownDrop', b, 0.28);
}
{ // Peacock dance: a big whoosh as the tail fans open, a dhol hit on every beat (when the feathers shake),
  // a bansuri tune over it, a falling whoosh as the tail closes.
  const { T, SEC, b, at } = scene('peacockDance');
  sweepNoise(b, at(T.open[0]), at(T.open[1]), 400, 4000, { vol: 0.3, q: 1, a: 0.05, rel: 0.2 });
  [C, E, G, B, D + 12, G + 12].forEach((m, i) => pluck(b, at(T.open[0]) + i * 0.08, m + 12, 0.14, 1.6));
  T.beats.forEach((t, i) => { dhol(b, at(t), i % 4 === 0 ? 0.65 : 0.45, i % 2 === 1); glock(b, at(t), [A + 24, E + 24, G + 24][i % 3], 0.05, 6); });
  flute(b, at(0.27), [[E + 12, 0.36], [G + 12, 0.36], [A + 12, 0.54], [G + 12, 0.36], [E + 12, 0.36], [D + 12, 0.36], [E + 12, 0.9]], 0.2);
  sweepNoise(b, at(T.close[0]), at(T.close[1]), 4000, 400, { vol: 0.25, q: 1, a: 0.05, rel: 0.2 });
  pad(b, 0, SEC - 0.4, [A - 12, E, A], 0.04);
  save('peacockDance', b, 0.28);
}
{ // Balloon party: a squeaky balloon, a bouncy xylophone tune, and a POP + confetti rush exactly when each
  // balloon pops.
  const { T, SEC, b, at } = scene('balloonParty');
  glide(b, 0.05, 0.4, 74, 84, { wave: 'tri', vol: 0.1 });
  [[C + 12, 0.2], [E + 12, 0.2], [G + 12, 0.2], [E + 12, 0.2], [C + 24, 0.4], [G + 12, 0.2], [A + 12, 0.2], [C + 24, 0.6]].reduce((t, [m, d]) => (mallet(b, t, m, 0.2, true), t + d), 0.45);
  T.pops.forEach((p, i) => {
    const t = at(p.t);
    glide(b, t - at(T.rise), at(T.rise), 70 + i, 78 + i, { wave: 'tri', vol: 0.025 });
    noise(b, t, 0.1, { vol: 0.9, d: 55, fc: 1400, q: 0.6 }); kick(b, t, 0.35);
    sweepNoise(b, t + 0.02, 0.5, 6000, 3000, { vol: 0.07, q: 0.8, a: 0.01, rel: 0.3 });
    glock(b, t + 0.03, pentaHi[i % pentaHi.length], 0.08, 4);
  });
  save('balloonParty', b, 0.2);
}
{ // Star shower: a whoosh for every shooting star, a glass chime on every twinkle, a dreamy pad.
  const { T, SEC, b, at } = scene('starShower');
  T.meteors.forEach((m) => { sweepNoise(b, at(m.t), at(T.len), 7000, 1600, { vol: 0.16, q: 2, a: 0.05, rel: 0.25 }); glide(b, at(m.t), at(T.len) * 0.8, 100, 88, { vol: 0.02 }); });
  T.twinkles.forEach((tw, i) => glock(b, at(tw.t), [C + 36, G + 24, E + 36, A + 24, D + 36, G + 36][i % 6], 0.12, 3.2));
  pad(b, 0, SEC - 0.4, [C, E, G, B], 0.045);
  save('starShower', b, 0.4);
}
{ // Treasure chest: a wooden knock + rattle for each shake, then the lid bursts open — boom, magic chord —
  // and a long cascade of coins and gems.
  const { T, SEC, b, at } = scene('treasureChest');
  T.rattles.forEach((r) => { osc(b, at(r), 0.12, 45, { vol: 0.4, d: 25, bend: 3 }); noise(b, at(r), 0.08, { vol: 0.35, d: 40, fc: 900, q: 2 }); for (let k = 0; k < 4; k++) ching(b, at(r) + 0.01 + k * 0.015, 0.03, 92 + k); });
  const o = at(T.open);
  boom(b, o, 0.85); noise(b, o, 0.4, { vol: 0.5, d: 10, fc: 1500, q: 0.6 });
  sweepNoise(b, o, 0.8, 800, 8000, { vol: 0.12, q: 1.2, a: 0.02, rel: 0.4 });
  for (let i = 0; i < 40; i++) ching(b, o + 0.05 + R() * (SEC - o - 0.8), 0.05 + R() * 0.07, 89 + Math.floor(R() * 14));
  [C, E, G, B, D + 12, G + 12].forEach((m, i) => pluck(b, o + 0.04 + i * 0.05, m + 12, 0.16, 2));
  pad(b, o, SEC - o - 0.2, [C, E, G, B, D + 12], 0.05);
  save('treasureChest', b, 0.26);
}
{ // Love hearts: a deep lub-dub exactly on each beat of the big heart (with a whoosh as the ring of hearts
  // flies out), a music-box note for every little heart that pops, a warm pad.
  const { T, SEC, b, at } = scene('loveHearts');
  T.beats.forEach((t, i) => osc(b, at(t), 0.28, 33, { vol: i % 2 ? 0.5 : 0.7, d: 13, bend: 3 }));
  [T.beats[0], T.beats[2]].forEach((t) => sweepNoise(b, at(t), 0.6, 1200, 4000, { vol: 0.06, q: 1, a: 0.05, rel: 0.3 }));
  const tune = [G + 12, E + 24, D + 24, C + 24, E + 12, G + 12, C + 24, A + 12, G + 12, E + 24, D + 24, C + 24, G + 12, C + 24];
  T.pops.forEach((p, i) => glock(b, at(p.t), tune[i % tune.length], 0.14, 3));
  pad(b, 0.1, SEC - 0.4, [F, A, C + 12, E + 12], 0.06);
  save('loveHearts', b, 0.34);
}
{ // Holi colours: a dhol groove all through, a powder "phoom" + crowd-like cheer whistle on every throw, a
  // shehnai phrase over it.
  const { T, SEC, b, at } = scene('holiColours');
  for (let t = 0, i = 0; t < SEC - 0.3; t += 0.2, i++) dhol(b, t, i % 4 === 0 ? 0.55 : 0.32, i % 2 === 1);
  T.throws.forEach((th, i) => {
    const t = at(th.t);
    noise(b, t, 0.55, { vol: 0.55, d: 6, fc: 600, q: 0.5 }); osc(b, t, 0.3, 40, { vol: 0.4, d: 10, bend: 4 });
    glide(b, t + 0.05, 0.28, 86 + (i % 3) * 2, 92 + (i % 3) * 2, { vol: 0.07 });
  });
  reed(b, at(0.3), [[A, 0.25], [C + 12, 0.25], [D + 12, 0.35], [E + 12, 0.3], [D + 12, 0.25], [C + 12, 0.7]], 0.18);
  save('holiColours', b, 0.22);
}
{ // Golden rain: a constant shimmer of tiny chimes and an "aah" choir; a bright chime on every big glint.
  const { T, SEC, b, at } = scene('goldenRain');
  for (let i = 0; i < 50; i++) glock(b, R() * (SEC - 0.6), [84, 86, 88, 91, 93, 96, 98, 100][Math.floor(R() * 8)], 0.025 + R() * 0.03, 5);
  T.glints.forEach((g, i) => glock(b, at(g.t), [C + 36, G + 24, E + 36, A + 24, D + 36][i % 5], 0.13, 2.8));
  choir(b, 0.1, SEC - 0.5, [C + 12, E + 12, G + 12], 0.1);
  sweepNoise(b, 0, SEC - 0.3, 9000, 7000, { vol: 0.04, q: 1, a: 0.5, rel: 1 });
  save('goldenRain', b, 0.38);
}
{ // Butterflies: a soft wing flutter while each one crosses, a harp note as it comes in, a light flute tune.
  const { T, SEC, b, at } = scene('butterflies');
  T.flights.forEach((f, i) => {
    const t = at(f.t), len = at(T.len);
    const raw = mk(len); for (let k = 0; k < raw.length; k++) raw[k] = (R() * 2 - 1) * (0.5 + 0.5 * Math.sin((2 * Math.PI * 18 * k) / SR)) * Math.sin((Math.PI * k) / raw.length);
    add(b, bp(raw, 2800, 1.2), 0.035, t);
    pluck(b, t + 0.05, [C, E, G, A, C + 12, D + 12, E + 12, G + 12, A + 12, C + 24][i] + 12, 0.18, 1.6);
  });
  flute(b, at(0.1), [[G + 12, 0.3], [A + 12, 0.3], [G + 12, 0.3], [E + 12, 0.45], [D + 12, 0.3], [E + 12, 0.35], [C + 12, 1.0]], 0.16);
  pad(b, 0, SEC - 0.5, [F, A, C + 12], 0.035);
  save('butterflies', b, 0.32);
}
console.log('celebration sounds written (synced to celebrationTimeline.json)');
