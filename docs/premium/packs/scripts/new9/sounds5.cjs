// Thunder Storm winner sound: three new options for the owner to pick (2026-12-24)
const path = require('path');
const { track, finish, mtof } = require('./sounds2.cjs');

const crack = (T, t, size, p) => { T.noise(t, .02, 1.1 * size, { hp: 500, d: 140, pan: p }); for (let k = 0; k < 26; k++) { const tt = t + Math.pow(T.rnd(), .7) * .35; T.noise(tt, .015, .5 * size, { bp: 600 + T.rnd() * 2400, q: 1.4, d: 80, pan: p + T.rnd() * .6 - .3 }); } T.noise(t + .02, .45, .7 * size, { lp: 2500, hp: 100, d: 8, pan: p }); T.drum(t + .02, 60, 26, 1 * size, 1.1, p * .5, .2, 4); };
const roll = (T, t, len, size, p) => { for (let g = 0; g < 20; g++) { const tt = t + Math.pow(T.rnd(), 1.4) * len, l = .5 + T.rnd(); T.noise(tt, l, .45 * size * (1 - (tt - t) / (len + 1)), { lp: 160 + T.rnd() * 180, a: .05 + T.rnd() * .1, d: 1.5 + T.rnd() * 1.5, pan: p + T.rnd() * .8 - .4 }); } };
const brass = (T, t, m, len, v, p = 0) => { T.supersaw(t, m, len, v, { a: .04, d: .3, r: .3, cut: 1800, vib: .004 }); T.tone(t, mtof(m) / 2, len, v * .5, { wave: 'saw', a: .04, d: .3, r: .3, cut: 700, pan: p }); };

const V = {
  // A — Thunder fanfare: a bright heroic victory fanfare; each big brass hit lands with a thunder crack
  '16a'(T) {
    T.noise(0, 6.2, .02, { lp: 5000, hp: 1200, a: .5, d: 0 });                                     // rain all through
    crack(T, 0, .9, -.3);
    [[.1, [55, 62, 67]], [.55, [55, 62, 67]], [.75, [55, 62, 67]], [1.0, [60, 64, 67, 72]]].forEach(([t, ch], i) => ch.forEach((m) => brass(T, t, m, i === 3 ? .9 : .3, .05)));
    T.drum(1.0, 80, 45, .9, 2.4, 0, .2, 5);
    [[2.0, [57, 60, 65]], [2.25, [59, 62, 67]], [2.5, [60, 64, 69, 72]]].forEach(([t, ch], i) => ch.forEach((m) => brass(T, t, m, i === 2 ? .7 : .22, .05)));
    crack(T, 2.5, .8, .4);
    for (let i = 0; i < 8; i++) T.drum(3.3 + i * .07, 90, 60, .15 + i * .05, 4, (i % 2) - .5, .05, 6);  // timpani roll
    [60, 64, 67, 72, 76].forEach((m) => brass(T, 3.9, m, 2.1, .06));                                // the final big chord
    T.tone(3.9, mtof(36), 2.2, .22, { a: .02, d: .7 });
    T.drum(3.9, 85, 45, 1, 2, 0, .2, 5); crack(T, 3.9, 1.1, 0); roll(T, 4.0, 2.0, .7, 0);
    T.noise(3.9, 2.2, .12, { hp: 4500, a: .004, d: 1.3 });
  },
  // B — Electric storm: a rock riff on an electric guitar with drums, lightning zaps, a thunder clap finish
  '16b'(T) {
    const gtr = (t, ms, v) => ms.forEach((m, i) => T.pluck(t + i * .008, m, v, i % 2 ? .25 : -.25, .55, .9));
    const zap = (t, p) => { T.tone(t, 3400, .3, .08, { wave: 'saw', glide: (x) => 3400 * Math.exp(-x * 10) + 150, a: .002, d: 8, cut: 6000, pan: p }); T.noise(t, .1, .25, { hp: 2500, d: 30, pan: p }); };
    const bt = .2;
    for (let i = 0; i < 20; i++) { const t = .1 + i * bt; T.drum(t, i % 2 ? 190 : 70, i % 2 ? 150 : 45, i % 2 ? .45 : .8, i % 2 ? 14 : 6, 0, i % 2 ? .8 : .2, 10); T.noise(t, .05, .08, { hp: 8000, d: 40, pan: .3 }); }
    const riff = [[.1, [40, 47, 52]], [.3, [40, 47, 52]], [.5, [43, 50, 55]], [.8, [45, 52, 57]], [1.1, [40, 47, 52]], [1.3, [40, 47, 52]], [1.5, [48, 55, 60]], [1.8, [47, 54, 59]],
      [2.1, [40, 47, 52]], [2.3, [40, 47, 52]], [2.5, [43, 50, 55]], [2.8, [45, 52, 57]], [3.1, [48, 55, 60]], [3.4, [50, 57, 62]], [3.7, [52, 59, 64]]];
    riff.forEach(([t, ch]) => gtr(t, ch, .32));
    zap(.9, -.6); zap(1.9, .6); zap(2.9, -.3);
    // lead guitar squeal up, then the finish
    T.tone(3.3, mtof(76), .7, .06, { wave: 'saw', glide: (x) => mtof(76) * (1 + x * .5), a: .01, d: .5, cut: 3500, vib: .01 });
    crack(T, 4.0, 1.1, 0); roll(T, 4.1, 1.9, .7, .2);
    gtr(4.0, [40, 47, 52, 59, 64], .45); T.drum(4.0, 70, 40, 1, 2, 0, .3, 5);
    T.noise(4.0, 2.0, .13, { hp: 4500, a: .004, d: 1.2 });
  },
  // C — Calm after the storm: soft rain and far thunder, a warm piano and harp melody, a bright bell finish
  '16c'(T) {
    const piano = (t, m, v, p = 0) => { const f = mtof(m); T.tone(t, f, 2.4, v, { a: .004, d: 1.4, r: .4, pan: p }); T.tone(t, f * 2, 1.4, v * .25, { a: .003, d: 2.6, pan: p }); };
    T.noise(0, 6.2, .035, { lp: 6000, hp: 900, a: .8, d: 0 });                                       // rain
    for (let k = 0; k < 90; k++) T.noise(T.rnd() * 6, .01, .05 + T.rnd() * .06, { bp: 2500 + T.rnd() * 3000, q: 3, d: 200, pan: T.rnd() * 2 - 1 }); // drops
    roll(T, .1, 2.2, .6, -.5);                                                                     // far thunder
    [[0, [45, 57, 64]], [1.4, [41, 53, 60]], [2.8, [43, 55, 62]], [4.0, [48, 60, 64, 67]]].forEach(([t, ch]) => ch.forEach((m, i) => piano(t + i * .04, m, .12, i - 1)));
    [[.4, 76], [.7, 79], [1.0, 81], [1.4, 84], [1.8, 81], [2.1, 79], [2.5, 76], [2.8, 79], [3.2, 83], [3.6, 84], [4.0, 88]].forEach(([t, m], i) => { piano(t, m, .14, i % 2 ? .3 : -.3); T.pluck(t + .01, m - 12, .12, i % 2 ? -.3 : .3, .8); });
    [84, 88, 91, 96].forEach((m, i) => T.bell(4.3 + i * .12, m, .06, i / 1.5 - 1, 2.2));
    crack(T, 4.0, .35, .7);
  },
};
const OUT = path.join(__dirname, 'packs');
for (const [no, fn] of Object.entries(V)) { const T = track(6.2); fn(T); finish(T, path.join(OUT, `n${no}_win.wav`), .5); }
console.log('ok', Object.keys(V).join(' '));
