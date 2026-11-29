// Renders the Snakes & Ladders die as a sprite sheet (assets/dice/die-sheet.png): a ray-marched
// ivory cube with rounded edges, dimpled pips, soft key + fill light, specular gloss and ambient
// occlusion. Rows: sequence 0 = a seamless tumble loop (waiting for the server), sequences 1–6 =
// a roll that slows down, wobbles and lands with that number facing the player.
// Run: node scripts/make-die.mjs  (from app/), then convert the PNG to WebP (the app ships
// assets/dice/die-sheet.webp, ~0.5 MB): sharp(png).webp({ quality: 88, alphaQuality: 90 }).
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const FRAME = 176; // px per frame
const FRAMES = 32; // frames per sequence
const COLS = 15; // square sheet: drawn under 4096 px on 3x phones (GPU texture limit)
const SS = 3; // supersampling per axis

// ---- vector / matrix helpers (3×3 row-major) ----
const mul = (A, B) => {
  const C = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[i * 3 + j] += A[i * 3 + k] * B[k * 3 + j];
  return C;
};
const tr = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
const app = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const Rx = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const Ry = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const Rz = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
const axisAngle = ([x, y, z], a) => {
  const m = Math.hypot(x, y, z);
  x /= m; y /= m; z /= m;
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v) => { const m = Math.hypot(...v) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };

// ---- the die (object space, y up). Opposite faces add up to 7. ----
const FACES = [
  { n: 1, c: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: 6, c: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  { n: 2, c: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: 5, c: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: 3, c: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: 4, c: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
];
const G = 0.5;
const PIPS = {
  1: [[0, 0]],
  2: [[-G, G], [G, -G]],
  3: [[-G, G], [0, 0], [G, -G]],
  4: [[-G, G], [G, G], [-G, -G], [G, -G]],
  5: [[-G, G], [G, G], [0, 0], [-G, -G], [G, -G]],
  6: [[-G, G], [-G, 0], [-G, -G], [G, G], [G, 0], [G, -G]],
};
// Pip spheres: centre just outside the face so they cut a shallow round dimple.
const pipList = {}; // keyed by face normal axis index + sign
for (const f of FACES) {
  const big = f.n === 1;
  const R = big ? 0.32 : 0.23;
  const out = big ? 0.13 : 0.1;
  const list = PIPS[f.n].map(([a, b]) => ({
    c: [f.c[0] * (1 + out) + f.u[0] * a + f.v[0] * b, f.c[1] * (1 + out) + f.u[1] * a + f.v[1] * b, f.c[2] * (1 + out) + f.u[2] * a + f.v[2] * b],
    R,
    red: big,
  }));
  const ax = f.c.findIndex((x) => x !== 0);
  pipList[ax * 2 + (f.c[ax] > 0 ? 1 : 0)] = list;
}
const RAD = 0.2;
function boxSdf(q) {
  const dx = Math.abs(q[0]) - (1 - RAD), dy = Math.abs(q[1]) - (1 - RAD), dz = Math.abs(q[2]) - (1 - RAD);
  const ox = Math.max(dx, 0), oy = Math.max(dy, 0), oz = Math.max(dz, 0);
  return Math.hypot(ox, oy, oz) + Math.min(Math.max(dx, dy, dz), 0) - RAD;
}
function facePips(q) {
  const ax = Math.abs(q[0]) > Math.abs(q[1]) ? (Math.abs(q[0]) > Math.abs(q[2]) ? 0 : 2) : Math.abs(q[1]) > Math.abs(q[2]) ? 1 : 2;
  return pipList[ax * 2 + (q[ax] > 0 ? 1 : 0)];
}
function sdf(q) {
  let d = boxSdf(q);
  if (d > 0.2) return d;
  for (const p of facePips(q)) {
    const s = Math.hypot(q[0] - p.c[0], q[1] - p.c[1], q[2] - p.c[2]) - p.R;
    if (-s > d) d = -s;
  }
  return d;
}
function pipAt(q) {
  for (const p of facePips(q)) if (Math.hypot(q[0] - p.c[0], q[1] - p.c[1], q[2] - p.c[2]) < p.R + 0.012) return p;
  return null;
}

// ---- camera + lights (world space: x right, y up, camera on +z) ----
const CAM = [0, 0, 6];
const TAN = 0.29;
const KEY = norm([-0.55, 0.75, 0.75]);
const FILL = norm([0.7, -0.2, 0.6]);
const srgb = (x) => Math.round(255 * Math.pow(Math.min(1, Math.max(0, x)), 1 / 2.2));

function render(M) {
  const Mi = tr(M); // world → object
  const out = new Float32Array(FRAME * FRAME * 4);
  const N = FRAME * SS;
  for (let py = 0; py < N; py++) {
    for (let px = 0; px < N; px++) {
      const sx = ((px + 0.5) / N) * 2 - 1, sy = 1 - ((py + 0.5) / N) * 2;
      const dirW = norm([sx * TAN, sy * TAN, -1]);
      // bounding sphere r = 1.75
      const b = dot(CAM, dirW), c = dot(CAM, CAM) - 1.75 * 1.75, disc = b * b - c;
      let r = 0, g = 0, bl = 0, a = 0;
      if (disc > 0) {
        let t = -b - Math.sqrt(disc);
        const ro = app(Mi, CAM), rd = app(Mi, dirW);
        let hit = false;
        for (let i = 0; i < 90 && t < 9; i++) {
          const q = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
          const d = sdf(q);
          if (d < 0.0008) { hit = true; break; }
          t += d * 0.9;
        }
        if (hit) {
          const q = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
          const e = 0.0015;
          const nO = norm([sdf([q[0] + e, q[1], q[2]]) - sdf([q[0] - e, q[1], q[2]]), sdf([q[0], q[1] + e, q[2]]) - sdf([q[0], q[1] - e, q[2]]), sdf([q[0], q[1], q[2] + e]) - sdf([q[0], q[1], q[2] - e])]);
          const n = app(M, nO);
          const v = [-dirW[0], -dirW[1], -dirW[2]];
          // ambient occlusion (pips + edges)
          let occ = 0, w = 1;
          for (let k = 1; k <= 5; k++) {
            const h = 0.03 * k;
            occ += w * (h - sdf([q[0] + nO[0] * h, q[1] + nO[1] * h, q[2] + nO[2] * h]));
            w *= 0.6;
          }
          const ao = Math.max(0, 1 - 6 * occ);
          const pip = pipAt(q);
          const alb = pip ? (pip.red ? [0.55, 0.03, 0.04] : [0.012, 0.014, 0.02]) : [0.86, 0.84, 0.78];
          const dk = Math.max(0, dot(n, KEY)), df = Math.max(0, dot(n, FILL));
          const sky = 0.5 + 0.5 * n[1];
          const hk = norm([KEY[0] + v[0], KEY[1] + v[1], KEY[2] + v[2]]);
          const spec = Math.pow(Math.max(0, dot(n, hk)), pip ? 60 : 32) * (pip ? 0.9 : 0.45);
          const fres = Math.pow(1 - Math.max(0, dot(n, v)), 4) * 0.25;
          const lit = (ch) => alb[ch] * (0.95 * dk + 0.22 * df + (0.22 + 0.14 * sky) * ao) + (spec + fres) * (0.6 + 0.4 * ao);
          r = lit(0); g = lit(1); bl = lit(2); a = 1;
        }
      }
      const o = ((Math.floor(py / SS) * FRAME) + Math.floor(px / SS)) * 4;
      out[o] += r; out[o + 1] += g; out[o + 2] += bl; out[o + 3] += a;
    }
  }
  return out;
}

// Final pose: value v faces the player, tipped so the top and right side show a little.
const FRONT = { 1: [0, 0, 0], 6: [0, Math.PI, 0], 2: [Math.PI / 2, 0, 0], 5: [-Math.PI / 2, 0, 0], 3: [0, -Math.PI / 2, 0], 4: [0, Math.PI / 2, 0] };
const TILT = mul(Ry(-0.1), Rx(0.1));
const faceFront = (v) => { const [a, b, c] = FRONT[v]; return mul(Rz(c), mul(Ry(b), Rx(a))); };
const AXES = { 1: [1, 0.7, 0.2], 2: [0.8, -1, 0.3], 3: [-1, 0.6, 0.4], 4: [0.6, 1, -0.3], 5: [1, -0.4, 0.5], 6: [-0.7, -1, 0.2] };

const seqs = [];
// 0: seamless loop
seqs.push(Array.from({ length: FRAMES }, (_, i) => mul(TILT, mul(axisAngle([1, 0.8, 0.35], (2 * Math.PI * i) / FRAMES), faceFront(5)))));
for (let v = 1; v <= 6; v++) {
  seqs.push(
    Array.from({ length: FRAMES }, (_, i) => {
      const p = i / (FRAMES - 1);
      const e = 1 - Math.pow(1 - p, 2);
      const wob = p > 0.78 ? -0.12 * Math.sin(((p - 0.78) / 0.22) * Math.PI) : 0;
      const th = 5 * Math.PI * (1 - e) + wob;
      return mul(TILT, mul(faceFront(v), axisAngle(AXES[v], th)));
    }),
  );
}

const ROWS = Math.ceil((seqs.length * FRAMES) / COLS);
const png = new PNG({ width: FRAME * COLS, height: FRAME * ROWS });
const inv = 1 / (SS * SS);
seqs.forEach((seq, si) => {
  seq.forEach((M, fi) => {
    const k = si * FRAMES + fi;
    const ox = (k % COLS) * FRAME, oy = Math.floor(k / COLS) * FRAME;
    const img = render(M);
    for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) {
      const i = (y * FRAME + x) * 4;
      const a = img[i + 3] * inv;
      const o = ((oy + y) * png.width + ox + x) * 4;
      const un = a > 0 ? 1 / (img[i + 3]) : 0; // un-premultiply
      png.data[o] = srgb(img[i] * un);
      png.data[o + 1] = srgb(img[i + 1] * un);
      png.data[o + 2] = srgb(img[i + 2] * un);
      png.data[o + 3] = Math.round(a * 255);
    }
  });
  process.stdout.write(`seq ${si} `);
});
const dir = path.join('assets', 'dice');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'die-sheet.png'), PNG.sync.write(png, { colorType: 6 }));
console.log('\nwrote', path.join(dir, 'die-sheet.png'), png.width, 'x', png.height);
