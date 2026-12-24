// round 11 winner sounds (owner, 2026-12-24): 21 Pure Black (more premium), 16 Thunder Storm (totally new)
const path = require('path');
const { track, finish, mtof } = require('./sounds2.cjs');

const V = {
  // Pure Black — "black tie" reveal: timpani roll, harp glissando, a warm string + horn swell,
  // a celesta melody, then a grand chord with low brass, a cymbal bloom and a diamond sparkle
  21(T) {
    const strings = (t, ms, len, v, a = .8) => ms.forEach((m, i) => { T.supersaw(t, m, len, v, { a, d: .05, r: .6, cut: 1400 + i * 200, vib: .005 }); });
    const horn = (t, m, len, v, p = 0) => { T.tone(t, mtof(m), len, v, { wave: 'saw', a: .35, d: .1, r: .5, cut: 900, vib: .004, pan: p }); T.tone(t, mtof(m) * 1.003, len, v * .7, { wave: 'saw', a: .4, d: .1, r: .5, cut: 700, pan: -p }); };
    const celesta = (t, m, v, p) => { T.bell(t, m, v, p, 2.6); T.bell(t, m + 12, v * .35, -p, 4); };
    // timpani roll that grows, then a hit
    for (let i = 0; i < 22; i++) { const t = i * .045; T.drum(t, 88, 62, .1 + i * .02, 3.5, (i % 2 ? .2 : -.2), .05, 6); }
    T.drum(1.0, 92, 58, .9, 2.4, 0, .1, 5);
    T.noise(0, 1.1, .05, { hp: 5000, a: .9, d: .5 });                                      // cymbal swell into the hit
    // harp glissando up a D minor 9 chord
    [50, 53, 57, 60, 62, 64, 65, 69, 72, 74, 76, 77, 81].forEach((m, i) => T.pluck(1.0 + i * .035, m, .2, i / 6 - 1, .75));
    // strings + horns swell under the melody
    strings(1.0, [38, 50, 57, 62, 65], 3.2, .05, 1.2);
    horn(1.6, 57, 2.4, .07, -.3); horn(1.6, 62, 2.4, .06, .3);
    // celesta melody
    [[1.6, 81], [1.9, 84], [2.2, 88], [2.5, 86], [2.95, 84], [3.25, 88], [3.55, 93]].forEach(([t, m], i) => celesta(t, m, .09, i % 2 ? .35 : -.35));
    // the grand chord: D major (a dark-to-light turn), low brass, timpani, cymbal bloom
    T.drum(4.0, 90, 55, 1, 2, 0, .12, 5); T.drum(4.0, 60, 40, .7, 1.4, 0, .1, 4);
    strings(4.0, [38, 50, 57, 62, 66, 69], 2.2, .07, .08);
    horn(4.0, 50, 2.2, .09, -.2); horn(4.0, 57, 2.2, .08, .2); horn(4.0, 62, 2.2, .06, 0);
    T.tone(4.0, mtof(26), 2.2, .25, { a: .02, d: .6 });
    T.noise(4.0, 2.2, .14, { hp: 4000, a: .004, d: 1.4 });
    [86, 90, 93, 98, 102].forEach((m, i) => T.bell(4.2 + i * .07, m, .05, i / 2 - 1, 3));  // diamond sparkle
  },
  // Thunder Storm — an epic storm anthem: war drums and a heartbeat, a rising string tremolo with lightning zaps,
  // a power chord + brass on a huge thunder crack, then a deep choir pad and rolling thunder fading away
  16(T) {
    const zap = (t, p) => { T.tone(t, 3200, .35, .09, { wave: 'saw', glide: (x) => 3200 * Math.exp(-x * 9) + 120, a: .002, d: 7, cut: 6000, pan: p }); T.noise(t, .12, .3, { hp: 2500, d: 30, pan: p }); };
    const crack = (t, size, p) => { T.noise(t, .02, 1.2 * size, { hp: 500, d: 140, pan: p }); for (let k = 0; k < 30; k++) { const tt = t + Math.pow(T.rnd(), .7) * .4; T.noise(tt, .015, .6 * size, { bp: 600 + T.rnd() * 2400, q: 1.4, d: 80, pan: p + T.rnd() * .6 - .3 }); } T.noise(t + .02, .5, .8 * size, { lp: 2500, hp: 100, d: 7, pan: p }); T.drum(t + .02, 60, 24, 1.1 * size, 1, p * .5, .2, 4); };
    const roll = (t, len, size, p) => { for (let g = 0; g < 22; g++) { const tt = t + Math.pow(T.rnd(), 1.4) * len, l = .5 + T.rnd(); T.noise(tt, l, .5 * size * (1 - (tt - t) / (len + 1)), { lp: 160 + T.rnd() * 180, a: .05 + T.rnd() * .1, d: 1.5 + T.rnd() * 1.5, pan: p + T.rnd() * .8 - .4 }); } };
    // war drums (taiko) in a 6/8 gallop, getting louder
    const bt = .25;
    for (let i = 0; i < 12; i++) { const t = i * bt, v = .35 + i * .05; T.drum(t, 75, 48, v, 3.2, -.15, .25, 6); if (i % 3 === 2) T.drum(t + bt * .5, 75, 48, v * .6, 3.2, .15, .25, 6); T.drum(t, 220, 160, .12, 18, .3, .5, 10); }
    // rising string tremolo (the storm gathering)
    [45, 52, 57].forEach((m, i) => T.tone(0, mtof(m), 3.05, .06, { wave: 'saw', a: 2.4, d: 0, r: .1, cut: 1200 + i * 300, glide: (x) => mtof(m) * (1 + x * .02), pan: i - 1 }));
    for (let k = 0; k < 60; k++) { const t = k * .05; T.noise(t, .045, .02 + k * .0008, { bp: 1800, q: 2, d: 40, pan: Math.sin(k) * .5 }); }
    zap(.75, -.6); zap(1.6, .6); zap(2.3, -.2);
    T.noise(0, 3.0, .05, { bp: 400, q: .6, a: 2.5, d: 0, am: (t) => .5 + .5 * Math.sin(t * 2.3) });   // wind rising
    // THE CRACK + power chord + brass on beat 3.0
    crack(3.0, 1.1, 0);
    [33, 40, 45, 52].forEach((m, i) => T.supersaw(3.0, m, 2.6, .09, { a: .01, d: .5, r: .8, cut: 1600 }));
    [57, 61, 64].forEach((m, i) => T.tone(3.02, mtof(m), 2.4, .07, { wave: 'saw', a: .03, d: .4, r: .6, cut: 1100, vib: .004, pan: i - 1 }));
    T.drum(3.0, 70, 40, 1, 2, 0, .3, 5); T.drum(3.5, 70, 40, .7, 2, -.2, .3, 5); T.drum(3.75, 70, 40, .6, 2, .2, .3, 5);
    // choir pad ("aah") — soft detuned triangles through the reverb
    [57, 61, 64, 69].forEach((m, i) => T.tone(3.4, mtof(m), 2.8, .05, { wave: 'tri', det: .006, a: .8, d: .1, r: .9, vib: .006, pan: i / 1.5 - 1 }));
    roll(3.1, 2.6, 1, -.2);
    crack(4.7, .5, .6); roll(4.75, 1.3, .5, .5);
    T.noise(2.9, 3.3, .02, { lp: 5000, hp: 1200, a: .4, d: 0 });                             // rain begins after the crack
  },
};
const OUT = path.join(__dirname, 'packs');
for (const [no, fn] of Object.entries(V)) { if (process.argv[2] && process.argv[2] !== no) continue; const T = track(6.2); fn(T); finish(T, path.join(OUT, `n${no}_win.wav`), .5); }
console.log('ok', Object.keys(V).join(' '));
