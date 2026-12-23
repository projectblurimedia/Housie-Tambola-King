// v2 winner sounds for 15, 12, 9, 6, 2, 16 (owner, 2026-12-24: the first versions were not nice).
const fs = require('fs'), path = require('path');
const SR = 32000, mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function biq(type, f, q) { const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q); let b0, b1, b2; if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = a; b1 = 0; b2 = -a; } const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; }
function track(dur) {
  const N = Math.round(dur * SR), L = new Float32Array(N), R = new Float32Array(N);
  let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const add = (i, v, p = 0) => { if (i < 0 || i >= N) return; L[i] += v * (1 - Math.max(0, p)); R[i] += v * (1 + Math.min(0, p)); };
  const T = { N, L, R, rnd, add };
  T.tone = (t0, f0, len, vel, { wave = 'sine', a = .005, d = 2, r = .08, pan = 0, vib = 0, vr = 5.5, cut = 0, det = 0, glide = null } = {}) => {
    const i0 = Math.round(t0 * SR), n = Math.round(len * SR); let p1 = 0, p2 = rnd(); const f1 = cut ? biq('lp', cut, .8) : null;
    for (let k = 0; k < n; k++) { const t = k / SR; let f = glide ? glide(t) : f0; f *= 1 + vib * Math.sin(2 * Math.PI * vr * t) * Math.min(1, t / .25);
      p1 += f / SR; p1 -= Math.floor(p1); p2 += f * (1 + det) / SR; p2 -= Math.floor(p2);
      const W = (p) => wave === 'sine' ? Math.sin(2 * Math.PI * p) : wave === 'saw' ? 2 * p - 1 : wave === 'square' ? (p < .5 ? .8 : -.8) : 1 - 4 * Math.abs(p - .5);
      let v = det ? (W(p1) + W(p2)) / 2 : W(p1); if (f1) v = f1(v);
      const e = Math.min(1, t / a) * Math.exp(-t * d) * Math.min(1, (len - t) / r); add(i0 + k, v * Math.max(0, e) * vel, pan); }
  };
  T.supersaw = (t0, m, len, vel, o = {}) => { for (const dd of [-.012, -.005, 0, .006, .013]) T.tone(t0, mtof(m) * (1 + dd), len, vel / 3, { wave: 'saw', ...o, pan: dd * 40 }); };
  T.bell = (t0, m, vel, pan = 0, d = 2.2) => { const f = mtof(m), i0 = Math.round(t0 * SR), n = Math.round(3 * SR); for (let k = 0; k < n; k++) { const t = k / SR, e = Math.min(1, t / .002) * Math.exp(-t * d); add(i0 + k, (Math.sin(2 * Math.PI * f * t) + .5 * Math.sin(2 * Math.PI * f * 3.01 * t) * Math.exp(-t * 4) + .2 * Math.sin(2 * Math.PI * f * 5.43 * t) * Math.exp(-t * 7)) * e * vel, pan); } };
  T.pluck = (t0, m, vel, pan = 0, bright = .6, buzz = 0, bend = 0) => { const f = mtof(m); let p = SR / f; const buf = new Float32Array(Math.ceil(p) + 2); for (let i = 0; i < buf.length; i++) buf[i] = rnd() * 2 - 1; const i0 = Math.round(t0 * SR), n = Math.round(2.2 * SR); let j = 0, last = 0; const len = Math.round(p);
    for (let k = 0; k < n; k++) { const v = buf[j % len]; const nv = (v * (.5 + bright * .5) + last * (.5 - bright * .5)) * .997; last = v; buf[j % len] = nv; j++; let o = v; if (buzz) o = Math.tanh(o * (1 + buzz * 5)) * .7 + v * .3; add(i0 + k, o * vel * Math.min(1, (2.2 - k / SR) / .3), pan); } };
  T.noise = (t0, len, vel, { lp = 0, hp = 0, bp = 0, q = 1, a = .002, d = 20, pan = 0, am = null } = {}) => { const fl = lp ? biq('lp', lp, .7) : null, fh = hp ? biq('hp', hp, .7) : null, fb = bp ? biq('bp', bp, q) : null, i0 = Math.round(t0 * SR), n = Math.round(len * SR);
    for (let k = 0; k < n; k++) { const t = k / SR; let v = rnd() * 2 - 1; if (fl) v = fl(v); if (fh) v = fh(v); if (fb) v = fb(v); const e = Math.min(1, t / a) * Math.exp(-t * d) * (am ? am(t) : 1) * Math.min(1, (len - t) / .05); add(i0 + k, v * e * vel, pan); } };
  T.drum = (t0, f0, f1, vel, d = 10, pan = 0, nz = .2, sweep = 30) => { const i0 = Math.round(t0 * SR), n = Math.round(.9 * SR); let ph = 0; const fl = biq('lp', 3500, .7); for (let k = 0; k < n; k++) { const t = k / SR, f = f1 + (f0 - f1) * Math.exp(-t * sweep); ph += f / SR; const e = Math.min(1, t / .001) * Math.exp(-t * d); add(i0 + k, (Math.sin(2 * Math.PI * ph) * e + fl(rnd() * 2 - 1) * nz * Math.exp(-t * d * 3)) * vel, pan); } };
  // a reed / flute line that glides between notes (portamento) through two formant filters
  T.line = (notes, vel, { kind = 'reed', pan = 0, vib = .012, glide = .06 } = {}) => {
    const t0 = notes[0][0], t1 = notes[notes.length - 1][0] + notes[notes.length - 1][2], i0 = Math.round(t0 * SR), n = Math.round((t1 - t0 + .3) * SR);
    const fA = biq('bp', kind === 'reed' ? 1150 : 900, 2.2), fB = biq('bp', kind === 'reed' ? 2600 : 1900, 3), br = biq('bp', 2400, .9);
    let ph = 0, cur = mtof(notes[0][1]);
    for (let k = 0; k < n; k++) { const t = t0 + k / SR; let ni = 0; for (let j = 0; j < notes.length; j++) if (t >= notes[j][0]) ni = j; const [nt, nm, nl] = notes[ni], tgt = mtof(nm); cur += (tgt - cur) * Math.min(1, 1 / (glide * SR)); const local = t - nt;
      const f = cur * (1 + vib * Math.sin(2 * Math.PI * 5.8 * t) * Math.min(1, local / .2)); ph += f / SR; ph -= Math.floor(ph);
      const on = local < nl ? Math.min(1, local / .03) : Math.max(0, 1 - (local - nl) / .08);
      let v; if (kind === 'reed') { const p = ph < .3 ? 1 : -.45; v = fA(p) * 1.4 + fB(p) * .8; } else { v = Math.sin(2 * Math.PI * ph) + .18 * Math.sin(4 * Math.PI * ph) + br(rnd() * 2 - 1) * .35; }
      add(i0 + k, v * on * vel, pan); }
  };
  return T;
}
function finish(T, file, wet = .55) {
  const { N, L, R } = T;
  const rev = (X, ds, fb) => { const out = new Float32Array(N); for (const d of ds) { const D = Math.round(d * SR / 1000), buf = new Float32Array(D); let j = 0, lpv = 0; for (let i = 0; i < N; i++) { const y = buf[j]; lpv = lpv * .3 + y * .7; buf[j] = X[i] + lpv * fb; out[i] += y * .22; j = (j + 1) % D; } } return out; };
  const rl = rev(L, [29.7, 37.1, 41.1, 43.7, 53.3], .76), rr = rev(R, [31.1, 35.3, 40.3, 45.1, 51.7], .76);
  let pk = 0; for (let i = 0; i < N; i++) { L[i] += rl[i] * wet; R[i] += rr[i] * wet; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
  const g = .92 / (pk || 1), fade = Math.round(.4 * SR), buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const f = i > N - fade ? (N - i) / fade : 1; buf.writeInt16LE(Math.round(Math.tanh(L[i] * g * 1.1) * f * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * g * 1.1) * f * 32000), 46 + i * 4); }
  fs.writeFileSync(file, buf);
}
const V = {
  // Rose Gold Luxe — champagne celebration: cork pop, fizz, harp glissando, strings and celesta
  15(T) {
    T.drum(0, 900, 300, .25, 40, 0, .6, 60); T.noise(.02, 2.6, .05, { hp: 5000, a: .05, d: 1.1 });
    for (let i = 0; i < 70; i++) T.noise(.05 + T.rnd() * 2.4, .01, .06, { hp: 6000, d: 300, pan: T.rnd() * 2 - 1 });
    const harp = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93]; harp.forEach((m, i) => T.pluck(.25 + i * .05, m, .5, (i / harp.length) * 1.4 - .7, .85));
    [[62, 66, 69, 73, 76], [59, 62, 66, 69, 74], [55, 59, 62, 66, 71], [57, 61, 64, 69, 76]].forEach((c, i) => c.forEach((m) => T.tone(.9 + i * 1.15, mtof(m), 1.5, .06, { wave: 'saw', a: .35, d: .3, cut: 2000, det: .004, pan: (m % 3) * .3 - .3 })));
    [[1.0, 78], [1.3, 81], [1.6, 86], [2.15, 85], [2.45, 81], [2.75, 83], [3.3, 86], [3.6, 88], [3.9, 90]].forEach(([t, m]) => T.bell(t, m, .16, 0, 2));
    [62, 66, 69, 74, 78, 81].forEach((m) => T.tone(4.4, mtof(m), 1.8, .07, { wave: 'tri', a: .02, d: .8, pan: (m % 2) - .5 }));
    for (let i = 0; i < 10; i++) T.bell(4.45 + i * .08, 93 + (i % 4) * 2, .04, Math.sin(i) * .8, 4);
  },
  // Diwali Rangoli — bhangra dhol, a gliding shehnai melody, ghungroo bells and a rocket finale
  12(T) {
    const bt = .3;
    for (let i = 0; i < 14; i++) { const t = i * bt; if (i % 2 === 0) T.drum(t, 110, 52, .75, 6, -.15, .25, 18); else T.drum(t, 95, 60, .4, 8, -.15, .2); T.drum(t + bt / 2, 420, 260, .28, 25, .25, .6); T.drum(t + bt * .75, 420, 260, .16, 25, .25, .6); T.noise(t, .12, .06, { hp: 7000, d: 25, pan: .5 }); }
    T.tone(0, mtof(50), 4.4, .05, { wave: 'saw', a: .4, d: .05, cut: 700 }); T.tone(0, mtof(57), 4.4, .04, { wave: 'saw', a: .4, d: .05, cut: 700 });
    T.line([[.1, 74, .25], [.38, 76, .2], [.6, 78, .5], [1.15, 76, .2], [1.38, 74, .2], [1.6, 71, .5], [2.15, 74, .2], [2.38, 78, .25], [2.66, 81, .6], [3.3, 79, .2], [3.52, 78, .2], [3.74, 76, .25], [4.02, 74, .6]], .14, { kind: 'reed', vib: .014 });
    // rockets: whistle up, boom, crackle
    for (const [t, p] of [[3.9, -.4], [4.5, .4]]) { T.tone(t, 900, .55, .06, { glide: (x) => 900 + x * 2800, a: .02, d: .3, pan: p }); T.drum(t + .55, 80, 35, .9, 3.5, p * .5, .8); T.noise(t + .55, 1.2, .18, { lp: 2500, d: 3, pan: p }); for (let k = 0; k < 30; k++) T.noise(t + .65 + T.rnd() * 1.1, .012, .2, { hp: 3500, d: 250, pan: p + T.rnd() * .8 - .4 }); }
  },
  // Deep Glow — a whale song, celesta arpeggios that echo, bubbles and a glass shimmer
  9(T) {
    T.tone(0, mtof(38), 6, .16, { a: 1.4, d: .1 }); T.tone(0, mtof(45), 6, .08, { a: 1.6, d: .1 });
    T.tone(.2, 220, 2.2, .1, { glide: (x) => 220 + Math.sin(x * 1.4) * 140, a: .4, d: .3, vib: .02, vr: 3 });
    T.tone(1.9, 260, 1.8, .07, { glide: (x) => 260 + Math.sin(x * 1.8 + 1) * 120, a: .3, d: .5, vib: .02, vr: 3, pan: .4 });
    const arp = [[.6, 81], [.85, 86], [1.1, 90], [1.35, 88], [1.6, 86], [1.85, 81], [2.1, 83], [2.35, 85], [2.6, 86], [3.2, 90], [3.45, 93], [3.7, 98]];
    arp.forEach(([t, m], i) => { T.bell(t, m, .1, (i % 2) - .5, 2.2); T.bell(t + .37, m, .035, .5 - (i % 2), 2.2); });
    for (let i = 0; i < 34; i++) { const t0 = T.rnd() * 5.4, f0 = 250 + T.rnd() * 600, p = T.rnd() * 2 - 1; T.tone(t0, f0, .1, .07, { glide: (x) => f0 * (1 + x * 16), a: .002, d: 30, pan: p }); }
    [74, 78, 81, 86, 90].forEach((m, i) => T.tone(4.2, mtof(m), 1.9, .035, { wave: 'tri', a: .5 - i * .05, d: .5, pan: (i % 2) - .5 }));
  },
  // Neon Cyber — riser, then a four-on-the-floor drop with a supersaw hook and pumping bass
  6(T) {
    T.noise(0, 1.1, .2, { hp: 800, a: 1.0, d: .1 }); T.tone(0, 200, 1.1, .05, { wave: 'saw', glide: (x) => 200 + x * 1600, a: .9, d: .1, cut: 4000 });
    const bt = .25, t0 = 1.1;
    for (let i = 0; i < 18; i++) { const t = t0 + i * bt; T.drum(t, 160, 42, .9, 7, 0, .15, 35); if (i % 2) T.noise(t, .2, .3, { bp: 1800, q: .6, d: 12 }); T.noise(t + bt / 2, .04, .09, { hp: 8000, d: 70 }); }
    const roots = [45, 45, 41, 43]; for (let i = 0; i < 18; i++) T.tone(t0 + i * bt + bt * .5, mtof(roots[Math.floor(i / 4.5) % 4]), bt * .45, .25, { wave: 'saw', a: .005, d: 4, cut: 700 });
    [[0, 81], [.25, 84], [.5, 88], [.75, 86], [1.0, 84], [1.25, 83], [1.5, 79], [1.75, 81], [2.25, 88], [2.5, 91], [2.75, 93]].forEach(([t, m]) => T.supersaw(t0 + t, m, .28, .1, { a: .005, d: 3, cut: 5000 }));
    for (let i = 0; i < 6; i++) T.tone(4.6 + i * .06, mtof(93), .05, .05, { wave: 'square', d: 20, pan: (i % 2) - .5 });
    [57, 64, 69, 72, 76].forEach((m) => T.supersaw(5.0, m, 1.1, .08, { a: .01, d: 1.4, cut: 3500 }));
  },
  // Peacock Royale — tanpura, tabla, a gliding bansuri and sitar, then the peacock's call
  2(T) {
    [[0, 57], [.9, 62], [1.8, 62], [2.7, 50], [3.6, 57], [4.5, 62]].forEach(([t, m]) => T.pluck(t, m, .28, -.3, .4, .9));
    const bt = .34; for (let i = 0; i < 13; i++) { const t = i * bt; T.drum(t, 330, 300, .25, 9, .25, .25, 4); if (i % 4 === 0 || i % 4 === 3) T.drum(t, 85, 110, .4, 5, -.2, .1, -8); }
    T.line([[.2, 74, .5], [.75, 76, .25], [1.05, 78, .6], [1.75, 81, .35], [2.15, 78, .25], [2.45, 76, .5], [3.05, 74, .3], [3.4, 71, .3], [3.75, 74, .8]], .17, { kind: 'flute', vib: .01, glide: .09 });
    [[.4, 62], [1.3, 66], [2.2, 69], [3.0, 66]].forEach(([t, m]) => T.pluck(t, m, .26, .35, .75, .7));
    for (const t of [4.55, 5.2]) { T.tone(t, 520, .55, .14, { wave: 'saw', glide: (x) => x < .12 ? 520 + x * 3500 : 940 - (x - .12) * 700, a: .01, d: 2.4, cut: 3000, vib: .02 }); T.noise(t, .5, .03, { bp: 2500, q: 2, d: 3 }); }
    for (let i = 0; i < 12; i++) T.bell(4.6 + i * .07, 86 + (i % 6) * 2, .04, Math.sin(i) * .7, 3);
  },
  // Thunder Storm — rain and wind, a distant roll, a close thunder crack and a heroic chord under it
  16(T) {
    T.noise(0, 6.2, .3, { lp: 5000, hp: 400, a: .3, d: 0 }); for (let i = 0; i < 600; i++) T.noise(T.rnd() * 6, .006, .2 + T.rnd() * .15, { hp: 2500, d: 500, pan: T.rnd() * 2 - 1 });
    T.noise(0, 6.2, .35, { bp: 500, q: .7, a: 1, d: 0, am: (t) => .5 + .5 * Math.sin(t * 1.3) * Math.sin(t * .7 + 1) });
    T.noise(.7, 2.4, .5, { lp: 160, a: .3, d: .9, am: (t) => .6 + .4 * Math.sin(t * 9) * Math.sin(t * 3.7) });
    T.noise(2.55, .05, .45, { hp: 600, d: 30 }); T.noise(2.58, .35, .35, { lp: 3500, d: 9 });
    for (let i = 0; i < 26; i++) T.noise(2.6 + T.rnd() * .5, .01, .35, { hp: 1500, d: 200, pan: T.rnd() * 1.4 - .7 });
    T.noise(2.62, 3.4, .75, { lp: 140, a: .03, d: .7, am: (t) => .55 + .45 * Math.sin(t * 7) * Math.sin(t * 2.3 + .4) });
    T.drum(2.6, 60, 30, .45, 2, 0, .3, 10);
    [38, 45, 50, 57, 62, 66].forEach((m, i) => T.tone(2.8, mtof(m), 3.3, i < 2 ? .16 : .07, { wave: i < 2 ? 'sine' : 'saw', a: .6, d: .25, cut: 1400, det: .005, pan: (i % 2) - .5 }));
  },
};
module.exports = { track, finish, mtof, biq, SR };
const OUT = path.join(__dirname, 'packs');
if (require.main === module) for (const [no, fn] of Object.entries(V)) { const T = track(6.2); fn(T); finish(T, path.join(OUT, `n${no}_win.wav`), no === '16' ? .35 : .55); }
if (require.main === module) console.log('ok', Object.keys(V).join(' '));
