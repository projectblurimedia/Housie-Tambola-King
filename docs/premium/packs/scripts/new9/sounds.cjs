// A winner sound per new ultra pack (≈ 6 s, 32 kHz stereo WAV), synthesised from scratch.
const fs = require('fs'), path = require('path');
const SR = 32000;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function track(dur) {
  const N = Math.round(dur * SR), L = new Float32Array(N), R = new Float32Array(N);
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const add = (i, v, pan = 0) => { if (i < 0 || i >= N) return; L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); };
  const lp = (f) => { const a = Math.exp(-2 * Math.PI * f / SR); let y = 0; return (x) => (y = (1 - a) * x + a * y); };
  const hp = (f) => { const l = lp(f); return (x) => x - l(x); };
  const env = (t, a, d) => Math.min(1, t / a) * Math.exp(-t * d);
  const T = {
    N, L, R, rnd, add,
    // generic voice: wave(phase 0..1) with envelope
    note(t0, m, len, vel, { wave = 'sine', a = .005, d = 3, pan = 0, vib = 0, cut = 0, det = 0 } = {}) {
      const f = mtof(m), i0 = Math.round(t0 * SR), n = Math.round(len * SR); let ph = 0, ph2 = 0; const flt = cut ? lp(cut) : null;
      for (let k = 0; k < n; k++) {
        const t = k / SR, fv = f * (1 + vib * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t / .3));
        ph += fv / SR; ph -= Math.floor(ph); ph2 += fv * (1 + det) / SR; ph2 -= Math.floor(ph2);
        const w = (p) => wave === 'sine' ? Math.sin(2 * Math.PI * p) : wave === 'saw' ? 2 * p - 1 : wave === 'square' ? (p < .5 ? 1 : -1) : wave === 'tri' ? 1 - 4 * Math.abs(p - .5) : 0;
        let v = det ? (w(ph) + w(ph2)) * .5 : w(ph); if (flt) v = flt(v);
        const e = env(t, a, d) * Math.min(1, (len - t) / .05);
        add(i0 + k, v * e * vel, pan);
      }
    },
    bell(t0, m, vel, pan = 0, d = 2.4) { const f = mtof(m), i0 = Math.round(t0 * SR), n = Math.round(2.5 * SR); for (let k = 0; k < n; k++) { const t = k / SR; const e = env(t, .002, d); add(i0 + k, (Math.sin(2 * Math.PI * f * t) + .45 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 3) + .25 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t * 6)) * e * vel, pan); } },
    pluck(t0, m, vel, pan = 0, bright = .5, buzz = 0) { const f = mtof(m), p = Math.round(SR / f), buf = new Float32Array(p); for (let i = 0; i < p; i++) buf[i] = rnd() * 2 - 1; const i0 = Math.round(t0 * SR), n = Math.round(2 * SR); let j = 0, last = 0; for (let k = 0; k < n; k++) { const v = buf[j]; const nv = (v * (0.5 + bright * .5) + last * (0.5 - bright * .5)) * .996; last = v; buf[j] = nv; j = (j + 1) % p; let o = v; if (buzz) o = Math.tanh(o * (1 + buzz * 4)); add(i0 + k, o * vel * Math.min(1, (2 - k / SR) / .2), pan); } },
    noise(t0, len, vel, { f = 0, h = 0, a = .002, d = 20, pan = 0 } = {}) { const l = f ? lp(f) : null, hh = h ? hp(h) : null, i0 = Math.round(t0 * SR), n = Math.round(len * SR); for (let k = 0; k < n; k++) { const t = k / SR; let v = rnd() * 2 - 1; if (l) v = l(v); if (hh) v = hh(v); add(i0 + k, v * env(t, a, d) * vel, pan); } },
    drum(t0, f0, f1, vel, d = 10, pan = 0, noise = .2) { const i0 = Math.round(t0 * SR), n = Math.round(.8 * SR); let ph = 0; const l = lp(3000); for (let k = 0; k < n; k++) { const t = k / SR, f = f1 + (f0 - f1) * Math.exp(-t * 30); ph += f / SR; const v = Math.sin(2 * Math.PI * ph) * env(t, .001, d) + l(rnd() * 2 - 1) * noise * env(t, .001, d * 3); add(i0 + k, v * vel, pan); } },
    chord(t0, ms, len, vel, o) { ms.forEach((m, i) => T.note(t0, m, len, vel, { ...o, pan: ((i % 2) ? .3 : -.3) })); },
  };
  return T;
}
function finish(T, file) {
  const { N, L, R } = T;
  // small hall: 4 feedback combs per side
  const rev = (X, ds) => { const out = new Float32Array(N); for (const d of ds) { const D = Math.round(d * SR / 1000), buf = new Float32Array(D); let j = 0; for (let i = 0; i < N; i++) { const y = buf[j]; buf[j] = X[i] + y * .72; out[i] += y * .2; j = (j + 1) % D; } } return out; };
  const rl = rev(L, [29.7, 37.1, 41.1, 43.7]), rr = rev(R, [31.1, 35.3, 40.3, 45.1]);
  let peak = 0; for (let i = 0; i < N; i++) { L[i] += rl[i] * .55; R[i] += rr[i] * .55; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  const g = .9 / (peak || 1), fade = Math.round(.35 * SR);
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const f = i > N - fade ? (N - i) / fade : 1; buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g * f)) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g * f)) * 32767), 46 + i * 4); }
  fs.writeFileSync(file, buf);
}

const R = {
  // Masquerade: a grand ballroom waltz — strings, harpsichord, glockenspiel run, cymbal swell
  18(T) {
    const bt = .42, prog = [[50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [50, 57, 62, 66]];
    prog.forEach((c, i) => { const t0 = i * bt * 3; T.chord(t0, c.map((m) => m + 12), bt * 3 + .3, .05, { wave: 'saw', a: .25, d: .2, cut: 2200, det: .004 }); T.note(t0, c[0] - 12, bt, .3, { d: 4 }); for (const b of [1, 2]) T.chord(t0 + b * bt, c.slice(1).map((m) => m + 12), bt * .6, .05, { wave: 'square', a: .002, d: 9, cut: 3500 }); });
    [74, 76, 78, 79, 81, 83, 85, 86].forEach((m, i) => T.bell(.1 + i * .09, m + 12, .07, (i % 2) - .5, 3));
    [86, 83, 81, 78, 81, 86, 90].forEach((m, i) => T.bell(1.4 + i * .42, m, .09, 0));
    T.noise(4.2, 1.8, .06, { h: 5000, a: .9, d: 1 }); T.chord(4.6, [62, 66, 69, 74, 78], 1.4, .06, { wave: 'saw', a: .05, d: .8, cut: 2600, det: .005 });
  },
  // Sakura Night: koto in a Japanese scale over soft taiko, wind chimes and a shakuhachi-like breath
  14(T) {
    const sc = [62, 63, 67, 69, 70, 74, 75, 79, 81, 82];
    [0, 2, 4, 5, 7, 5, 4, 6, 8, 9, 7, 5].forEach((k, i) => T.pluck(.15 + i * .26, sc[k], .5, (i % 2 ? .4 : -.4), .7));
    [0, 1.04, 2.08, 3.12].forEach((t) => { T.drum(t, 120, 55, .5, 6, 0, .1); T.drum(t + .52, 140, 70, .25, 8); });
    T.note(1.2, 74, 2.4, .1, { a: .4, d: .5, vib: .006 }); T.noise(1.2, 2.4, .03, { f: 2500, a: .4, d: .6 });
    for (let i = 0; i < 14; i++) T.bell(3.4 + i * .13, [86, 89, 91, 93, 94, 98][i % 6], .05, Math.sin(i) * .7, 2);
    T.pluck(4.6, 50, .6, 0, .3); T.pluck(4.6, 57, .4, 0, .4); T.pluck(4.62, 62, .4, 0, .5);
  },
  // Rose Gold Luxe: velvet jazz — maj9 piano, walking bass, brushes, a muted horn line, champagne pop
  15(T) {
    const bt = .38, ch = [[53, 57, 60, 64, 67], [50, 53, 57, 60, 64], [55, 58, 62, 65, 69], [48, 52, 55, 58, 62]];
    ch.forEach((c, i) => { const t0 = i * bt * 4; T.chord(t0, c, bt * 3.6, .05, { wave: 'tri', a: .004, d: 1.6 }); [0, 2, 4, 3].forEach((k, j) => T.note(t0 + j * bt, c[0] - 12 + [0, 7, 12, 5][j], bt * .9, .22, { d: 5 })); for (let j = 0; j < 4; j++) T.noise(t0 + j * bt + bt / 2, .12, .05, { h: 4000, d: 30 }); });
    [72, 76, 79, 81, 79, 76, 74, 77, 81, 84].forEach((m, i) => T.note(.4 + i * .45, m, .5, .07, { wave: 'saw', a: .04, d: 2, cut: 1600, vib: .004 }));
    T.noise(5.1, .05, .5, { f: 6000, d: 60 }); for (let i = 0; i < 20; i++) T.bell(5.15 + T.rnd() * .7, 96 + Math.floor(T.rnd() * 8), .02, T.rnd() * 2 - 1, 8);
  },
  // Diwali Rangoli: shehnai melody over dhol and a firecracker finale
  12(T) {
    const bt = .32;
    for (let i = 0; i < 16; i++) { T.drum(i * bt, 90, 60, i % 4 === 0 ? .55 : .3, 7, -.2, .3); if (i % 2) T.drum(i * bt + bt / 2, 300, 180, .2, 18, .3, .5); }
    [74, 76, 77, 79, 81, 79, 77, 76, 74, 72, 74, 81, 79, 77, 76, 74].forEach((m, i) => T.note(.1 + i * bt, m, bt * 1.1, .09, { wave: 'square', a: .02, d: .5, cut: 2400, vib: .012 }));
    T.note(0, 50, 5.2, .05, { wave: 'saw', a: .3, d: .1, cut: 600 }); T.note(0, 57, 5.2, .04, { wave: 'saw', a: .3, d: .1, cut: 600 });
    for (let i = 0; i < 9; i++) { const t = 4.4 + i * .17 + T.rnd() * .05; T.noise(t, .25, .45, { f: 3500, d: 22, pan: T.rnd() * 1.6 - .8 }); for (let k = 0; k < 6; k++) T.noise(t + .05 + T.rnd() * .3, .02, .12, { h: 3000, d: 120, pan: T.rnd() * 2 - 1 }); }
  },
  // Molten Lava: volcanic rumble, war drums, a huge brass stab and sizzling sparks
  8(T) {
    T.noise(0, 2.4, .5, { f: 140, a: .8, d: .6 });
    for (let i = 0; i < 8; i++) T.drum(.3 + i * .3, 70, 40, .6 + i * .04, 5, 0, .35);
    [[1.2, [41, 48, 53, 56, 60]], [2.6, [43, 50, 55, 58, 62]], [3.6, [41, 48, 53, 57, 60, 65]]].forEach(([t, c]) => T.chord(t, c, t > 3 ? 2.2 : .8, .08, { wave: 'saw', a: .02, d: t > 3 ? .7 : 2.5, cut: 1500, det: .006 }));
    T.drum(3.6, 60, 30, 1, 2.5, 0, .5); T.noise(3.6, 2, .12, { h: 3500, a: .01, d: 1.6 });
    for (let i = 0; i < 40; i++) T.noise(3.7 + T.rnd() * 1.8, .015, .1, { h: 5000, d: 200, pan: T.rnd() * 2 - 1 });
  },
  // Deep Glow: underwater shimmer — warm pad, rising bubbles, glass bells
  9(T) {
    T.chord(0, [50, 57, 62, 66, 69], 6, .045, { wave: 'saw', a: 1.2, d: .15, cut: 900, det: .006 });
    for (let i = 0; i < 26; i++) { const t0 = T.rnd() * 5, f0 = 300 + T.rnd() * 500, i0 = Math.round(t0 * SR), n = Math.round(.12 * SR), pan = T.rnd() * 2 - 1; let ph = 0; for (let k = 0; k < n; k++) { const t = k / SR; ph += (f0 * (1 + t * 14)) / SR; T.add(i0 + k, Math.sin(2 * Math.PI * ph) * Math.exp(-t * 30) * .12, pan); } }
    [81, 86, 88, 93, 90, 86, 93, 98].forEach((m, i) => T.bell(.6 + i * .55, m, .08, Math.sin(i * 1.7) * .7, 1.2));
    T.chord(4.3, [74, 78, 81, 86], 1.8, .05, { wave: 'sine', a: .3, d: .6 });
  },
  // Neon Cyber: synthwave arp, 808 kick, gated snare and laser zaps into a power chord
  6(T) {
    const bt = .3, roots = [45, 41, 43, 40];
    for (let i = 0; i < 16; i++) { T.drum(i * bt, 150, 45, .6, 6); if (i % 2) T.noise(i * bt, .18, .25, { h: 1500, d: 14 }); T.noise(i * bt + bt / 2, .05, .06, { h: 7000, d: 60 }); }
    for (let i = 0; i < 32; i++) { const r = roots[Math.floor(i / 8)]; T.note(i * bt / 2, r + 24 + [0, 7, 12, 15][i % 4], bt / 2, .06, { wave: 'square', a: .002, d: 8, cut: 3200, pan: i % 2 ? .4 : -.4 }); }
    roots.forEach((r, i) => T.note(i * bt * 4, r, bt * 4, .2, { wave: 'saw', a: .01, d: .8, cut: 500 }));
    for (const t of [1.1, 2.3, 3.5]) { const i0 = Math.round(t * SR), n = Math.round(.3 * SR); let ph = 0; for (let k = 0; k < n; k++) { const tt = k / SR; ph += (2400 * Math.exp(-tt * 12) + 200) / SR; T.add(i0 + k, Math.sin(2 * Math.PI * ph) * Math.exp(-tt * 9) * .14, .5); } }
    T.chord(4.8, [45, 52, 57, 61, 64, 69], 1.2, .08, { wave: 'saw', a: .01, d: 1.2, cut: 3000, det: .008 });
  },
  // Peacock Royale: bansuri flute over sitar and tabla, a gold shimmer to finish
  2(T) {
    T.note(0, 50, 6, .04, { wave: 'saw', a: .5, d: .08, cut: 700 }); T.note(0, 57, 6, .03, { wave: 'saw', a: .5, d: .08, cut: 700 });
    const bt = .36; for (let i = 0; i < 14; i++) { T.drum(i * bt, 220, 160, .25, 16, -.2, .2); if (i % 2) T.drum(i * bt + bt / 2, 90, 70, .3, 8, .2, .1); }
    [62, 64, 66, 69, 71, 69, 66, 64, 62, 69].forEach((m, i) => T.pluck(.2 + i * .36, m, .35, .35, .6, .6));
    [74, 76, 78, 81, 78, 76, 74, 71, 74].forEach((m, i) => { T.note(.4 + i * .52, m, .6, .1, { a: .05, d: 1.5, vib: .008 }); T.noise(.4 + i * .52, .3, .02, { f: 3000, a: .05, d: 4 }); });
    for (let i = 0; i < 12; i++) T.bell(4.8 + i * .07, 86 + (i % 6) * 2, .05, Math.sin(i) * .6, 3);
  },
  // Thunder Storm: thunder crack, timpani, tremolo strings rising into a brass hit
  16(T) {
    T.noise(0, .08, .7, { h: 1000, d: 40 }); T.noise(.02, 3, .5, { f: 220, a: .02, d: .9 });
    for (let i = 0; i < 12; i++) T.drum(.5 + i * .14, 90, 60, .25 + i * .04, 9, 0, .2);
    for (let i = 0; i < 48; i++) T.chord(.6 + i * .06, [57 + Math.floor(i / 12) * 2, 64 + Math.floor(i / 12) * 2], .06, .03, { wave: 'saw', a: .005, d: 20, cut: 2500 });
    T.noise(3.4, .06, .6, { h: 800, d: 40 }); T.drum(3.4, 70, 35, 1, 2.2, 0, .6);
    T.chord(3.42, [45, 52, 57, 61, 64, 69], 2.3, .08, { wave: 'saw', a: .02, d: .7, cut: 1900, det: .006 });
    T.noise(3.5, 2.4, .25, { f: 180, a: .1, d: .9 });
  },
};

const OUT = path.join(__dirname, 'packs');
fs.mkdirSync(OUT, { recursive: true });
for (const [no, fn] of Object.entries(R)) { const T = track(6.2); fn(T); finish(T, path.join(OUT, `n${no}_win.wav`)); }
console.log('ok', Object.keys(R).length);
