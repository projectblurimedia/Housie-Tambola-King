// round 3 winner sounds: 12 Diwali, 9 Deep Glow, 2 Peacock, 16 Thunder Storm (owner, 2026-12-24)
const path = require('path');
const { track, finish, mtof, biq, SR } = require('./sounds2.cjs');

// temple bell (ghanta): strongly inharmonic partials, long shimmering tail
const ghanta = (T, t0, f, vel, pan = 0) => { const P = [[1, 1, 1.2], [2.32, .6, 1.8], [4.25, .4, 2.6], [6.63, .25, 3.5], [9.38, .15, 5]]; const i0 = Math.round(t0 * SR), n = Math.round(3.5 * SR); for (let k = 0; k < n; k++) { const t = k / SR; let v = 0; for (const [m, a, d] of P) v += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-t * d) * (1 + .15 * Math.sin(2 * Math.PI * 3 * t)); T.add(i0 + k, v * vel * Math.min(1, t / .002), pan); } };
// santoor: two detuned strings hammered (bright, quick decay)
const santoor = (T, t0, m, vel, pan = 0) => { for (const d of [-.07, .07]) T.pluck(t0, m + d, vel, pan, .92, 0); };
// kalimba: sine with a metallic overtone and quick decay
const kalimba = (T, t0, m, vel, pan = 0) => { const f = mtof(m), i0 = Math.round(t0 * SR), n = Math.round(1.6 * SR); for (let k = 0; k < n; k++) { const t = k / SR; T.add(i0 + k, (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 3.2) + .35 * Math.sin(2 * Math.PI * f * 5.95 * t) * Math.exp(-t * 14) + .1 * Math.sin(2 * Math.PI * f * 2 * t) * Math.exp(-t * 6)) * vel * Math.min(1, t / .001), pan); } };
// a firework: whistle up, a deep boom, then glitter crackle falling across the stereo field
const firework = (T, t0, pan, size = 1) => { T.tone(t0, 700, .7, .05 * size, { glide: (x) => 700 + x * 2600, a: .03, d: .4, pan }); T.noise(t0, .7, .04, { hp: 3000, a: .1, d: 1, pan }); T.drum(t0 + .7, 70, 32, .7 * size, 3, pan * .6, .9, 12); T.noise(t0 + .7, 1.4, .16 * size, { lp: 1800, d: 2.6, pan }); for (let k = 0; k < 45; k++) T.noise(t0 + .8 + T.rnd() * 1.5, .01, .16 * size, { hp: 4000, d: 280, pan: pan + T.rnd() * 1.2 - .6 }); };
// thunder: a sharp crack, mid crackles, then a long rolling rumble made of overlapping rumble grains
const thunder = (T, t0, size, pan = 0, near = true) => {
  if (near) { T.noise(t0, .03, .8 * size, { hp: 900, d: 60, pan }); T.noise(t0 + .01, .25, .55 * size, { lp: 4000, hp: 300, d: 10, pan }); for (let k = 0; k < 18; k++) T.noise(t0 + T.rnd() * .45, .02, .4 * size, { bp: 700 + T.rnd() * 900, q: 1.2, d: 90, pan: pan + T.rnd() * .6 - .3 }); }
  const len = near ? 3.4 : 2.6, cut = near ? 220 : 130;
  for (let g = 0; g < 26; g++) { const tt = t0 + (near ? .08 : .3) + Math.pow(T.rnd(), 1.6) * len * .8, l = .5 + T.rnd() * 1.2; T.noise(tt, l, (near ? .5 : .4) * size * (1 - (tt - t0) / (len + 1)), { lp: cut + T.rnd() * 120, a: .04 + T.rnd() * .15, d: 1.6 + T.rnd() * 2, pan: pan + T.rnd() * .8 - .4 }); }
  T.drum(t0 + .05, 50, 28, .5 * size, 1.8, pan, .3, 6);
};

const V = {
  // Diwali — temple bells and a santoor melody over dhol, then a sky full of fireworks
  12(T) {
    ghanta(T, 0, 520, .14, -.4); ghanta(T, .02, 780, .08, .4);
    const bt = .3;
    for (let i = 0; i < 12; i++) { const t = .3 + i * bt; T.drum(t, 115, 55, i % 2 ? .45 : .8, 6, -.1, .2, 18); T.drum(t + bt / 2, 430, 280, .3, 26, .3, .55); if (i % 4 === 3) T.drum(t + bt * .75, 430, 280, .2, 26, .3, .55); T.noise(t, .1, .05, { hp: 7500, d: 30, pan: .6 }); T.noise(t + bt / 2, .1, .04, { hp: 7500, d: 30, pan: .6 }); }
    [[.35, 74], [.5, 76], [.65, 78], [.8, 81], [1.1, 79], [1.25, 78], [1.4, 76], [1.55, 78], [1.85, 81], [2.0, 83], [2.15, 86], [2.45, 83], [2.6, 81], [2.75, 79], [2.9, 81], [3.2, 86]].forEach(([t, m], i) => { santoor(T, t, m, .32, (i % 2 ? .25 : -.25)); santoor(T, t + .075, m, .12, 0); });
    T.tone(.3, mtof(50), 3.8, .05, { wave: 'saw', a: .5, d: .05, cut: 600 }); T.tone(.3, mtof(57), 3.8, .04, { wave: 'saw', a: .5, d: .05, cut: 600 });
    firework(T, 3.0, -.5, 1); firework(T, 3.55, .5, .9); firework(T, 4.05, 0, 1.1);
    ghanta(T, 4.8, 520, .1, 0);
  },
  // Deep Glow — a kalimba melody that echoes through the water, a warm swell, sonar pings and bubbles
  9(T) {
    [50, 57, 62, 66].forEach((m, i) => T.tone(0, mtof(m), 6, .05, { wave: 'tri', a: 1.2 + i * .2, d: .1, pan: (i % 2) - .5 }));
    T.tone(0, mtof(38), 6, .14, { a: 1.5, d: .1 });
    for (const [t, p] of [[.2, -.6], [2.6, .6]]) { T.tone(t, 1300, 1.4, .06, { a: .002, d: 2.4, pan: p }); T.tone(t + .45, 1300, 1, .02, { a: .002, d: 3, pan: -p }); }
    const mel = [[.4, 74], [.62, 78], [.84, 81], [1.06, 86], [1.5, 85], [1.72, 81], [1.94, 83], [2.16, 78], [2.6, 81], [2.82, 85], [3.04, 88], [3.26, 90], [3.7, 93]];
    mel.forEach(([t, m], i) => { kalimba(T, t, m, .2, (i % 2 ? .3 : -.3)); kalimba(T, t + .33, m, .07, (i % 2 ? -.5 : .5)); kalimba(T, t + .66, m, .03, 0); });
    for (let i = 0; i < 40; i++) { const t0 = .1 + T.rnd() * 5.3, f0 = 300 + T.rnd() * 700, p = T.rnd() * 2 - 1; T.tone(t0, f0, .08, .05, { glide: (x) => f0 * (1 + x * 18), a: .002, d: 35, pan: p }); }
    [74, 78, 81, 86, 90, 93].forEach((m, i) => kalimba(T, 4.3 + i * .05, m, .12, (i % 2) - .5));
    T.tone(4.3, mtof(62), 1.8, .06, { wave: 'tri', a: .2, d: .6 });
  },
  // Peacock Royale — santoor and tabla over a tanpura, swelling to a bright raga finish with bells
  2(T) {
    [[0, 57], [1, 62], [2, 62], [3, 50], [4, 57]].forEach(([t, m]) => T.pluck(t, m, .26, -.3, .45, .9));
    const bt = .3;
    for (let i = 0; i < 16; i++) { const t = .2 + i * bt; T.drum(t, 330, 300, i % 4 === 0 ? .35 : .2, 10, .25, .2, 4); if (i % 4 === 0 || i % 4 === 3) T.drum(t, 80, 115, .45, 4.5, -.2, .1, -7); if (i % 2) T.drum(t + bt / 2, 360, 330, .12, 14, .3, .2, 4); }
    const mel = [[.2, 69], [.35, 71], [.5, 73], [.65, 74], [.95, 76], [1.25, 78], [1.4, 76], [1.55, 74], [1.85, 73], [2.15, 74], [2.3, 76], [2.45, 78], [2.6, 81], [2.9, 83], [3.05, 81], [3.2, 78], [3.5, 81], [3.8, 86]];
    mel.forEach(([t, m], i) => { santoor(T, t, m, .3, (i % 2 ? .3 : -.3)); santoor(T, t + .075, m, .1, 0); });
    for (let i = 0; i < 10; i++) santoor(T, 4.2 + i * .05, 74 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i], .14, i / 5 - 1);
    for (let i = 0; i < 8; i++) T.bell(4.75 + i * .09, 93 + (i % 4) * 2, .05, Math.sin(i) * .8, 3);
  },
  // Thunder Storm — distant rolls, a close crack right overhead, another roll; steady rain under it
  16(T) {
    // pidugulu: thunderbolts strike one after another — a tearing crack, a huge boom, a long roll; wind + light rain under it
    const bolt = (t0, size, pan) => {
      T.noise(t0, .02, 1.1 * size, { hp: 600, d: 120, pan });                                   // the strike itself
      for (let k = 0; k < 40; k++) { const tt = t0 + Math.pow(T.rnd(), .7) * .55; T.noise(tt, .015 + T.rnd() * .02, (.7 - (tt - t0)) * size, { bp: 500 + T.rnd() * 2500, q: 1.5, d: 70, pan: pan + T.rnd() * .7 - .35 }); } // ripping crackle
      T.noise(t0 + .02, .5, .9 * size, { lp: 3000, hp: 120, d: 7, pan });                       // the blast
      T.drum(t0 + .03, 62, 24, 1.1 * size, 1.1, pan * .5, .2, 4);                              // the boom you feel
      T.drum(t0 + .25, 45, 22, .8 * size, .9, pan * .3, .1, 3);
      for (let g = 0; g < 34; g++) { const tt = t0 + .1 + Math.pow(T.rnd(), 1.4) * 2.6, l = .5 + T.rnd() * 1.1; T.noise(tt, l, .75 * size * (1 - (tt - t0) / 3.6), { lp: 180 + T.rnd() * 200, a: .03 + T.rnd() * .12, d: 1.4 + T.rnd() * 1.8, pan: pan + T.rnd() * .9 - .45 }); } // the roll
    };
    T.noise(0, 6.2, .018, { lp: 5000, hp: 900, a: .6, d: 0 });                                   // light rain
    T.noise(0, 6.2, .09, { bp: 380, q: .7, a: .8, d: 0, am: (t) => .4 + .6 * Math.abs(Math.sin(t * .9) * Math.sin(t * .37 + 1)) }); // storm wind
    bolt(.05, .8, -.4);
    bolt(1.35, 1, .35);
    bolt(2.55, .75, -.15);
    bolt(3.6, 1, .1);
    bolt(4.7, .6, .45);
  },
  21(T) {
    // Pure Black: a dark grand-piano reveal — deep octave bass, rich minor-major chords, a cello swell and one diamond shimmer
    const piano = (t, m, v, p = 0) => { const f = mtof(m); T.tone(t, f, 2.6, v, { a: .004, d: 1.6, r: .4, pan: p }); T.tone(t, f * 2, 1.4, v * .28, { a: .003, d: 2.6, pan: p }); T.tone(t, f * 3, .8, v * .1, { a: .003, d: 4, pan: p }); };
    piano(0, 33, .5); piano(0, 45, .35);
    [[.05, [57, 60, 64]], [.9, [55, 59, 62]], [1.75, [53, 57, 60, 64]], [2.6, [52, 56, 59, 62]]].forEach(([t, ch]) => ch.forEach((m, i) => piano(t + i * .03, m, .16, i % 2 ? .25 : -.25)));
    piano(.9, 31, .4); piano(1.75, 29, .4); piano(2.6, 28, .45);
    T.tone(1.7, mtof(45), 3.2, .09, { wave: 'saw', a: 1.2, d: .2, cut: 900, vib: .004, pan: -.3 });
    T.tone(1.7, mtof(52), 3.2, .07, { wave: 'saw', a: 1.4, d: .2, cut: 1100, vib: .004, pan: .3 });
    [[3.5, [57, 61, 64, 69]]].forEach(([t, ch]) => ch.forEach((m, i) => piano(t + i * .06, m, .2, i / 2 - .75)));
    piano(3.5, 33, .55); piano(3.5, 45, .4);
    [81, 85, 88, 93, 97].forEach((m, i) => T.bell(3.7 + i * .09, m, .07, i / 2 - 1, 2.6));
    T.noise(3.6, 2.4, .02, { hp: 7000, a: .3, d: 1.2 });
  },
};
const OUT = path.join(__dirname, 'packs');
for (const [no, fn] of Object.entries(V)) { if (process.argv[2] && process.argv[2] !== no) continue; const T = track(6.2); fn(T); finish(T, path.join(OUT, `n${no}_win.wav`), no === '16' ? .5 : .5); }
console.log('ok', Object.keys(V).join(' '));
