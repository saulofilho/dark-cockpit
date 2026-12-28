// Looking over the shoulder: the same world as through the front glass, seen past the canopy rail and over the wing.
import { W, H, px, C, rgb, onto, clip, box, rim, line, disc, poly, text, dot, bayer } from '../gfx.js';
import * as S from '../world.js';
import { lens, sunlight, render, pack, wing as sheet } from '../solid.js';
import { seed } from '../panel.js';
const RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, FO = 8 * 57.2958;
export const TURN = 80, EY = 330;          // degrees away from the nose, and the row of the eye when the head is level
// the direction of the eyes as if it were an aeroplane of its own: heading, pitch and bank
export function gaze(a, side) {
  const h = a.hdg * RAD, p = a.pitch * RAD, b = a.bank * RAD, t = side * TURN * RAD, sh = Math.sin(h), ch = Math.cos(h), sp = Math.sin(p), cp = Math.cos(p), sb = Math.sin(b), cb = Math.cos(b);
  const fw = [sh * cp, ch * cp, sp], r0 = [ch, -sh, 0], u0 = [-sh * sp, -ch * sp, cp], rt = r0.map((v, i) => v * cb - u0[i] * sb), g = fw.map((v, i) => v * Math.cos(t) + rt[i] * Math.sin(t)), r = fw.map((v, i) => -v * Math.sin(t) + rt[i] * Math.cos(t));
  const pitch = Math.asin(clamp(g[2], -1, 1)), hdg = Math.atan2(g[0], g[1]), c = Math.max(.02, Math.cos(pitch)); return { hdg: (hdg / RAD + 360) % 360, pitch: pitch / RAD, bank: Math.atan2(-r[2] / c, r[0] * Math.cos(hdg) - r[1] * Math.sin(hdg)) / RAD };
}
const BL = [[36, 42, 50], [58, 66, 76], [80, 90, 102], [98, 109, 122], [116, 128, 141], [138, 150, 162], [168, 178, 187]].map(c => rgb(...c)), DK = [[8, 9, 11], [16, 18, 20], [26, 28, 31], [38, 41, 45], [54, 58, 63], [78, 83, 88]].map(c => rgb(...c)), LG = [[96, 102, 108], [128, 135, 141], [160, 167, 172], [186, 192, 196]].map(c => rgb(...c)), INK = rgb(200, 206, 204), YEL = rgb(240, 200, 40);
const sill = x => 811 - x * .15;      // the rail, going away towards the nose
// the wing of the solid aeroplane (fleet3d.js), with the seams you only see from this close, from where the pilot's head is
const G = [98, 124, 92], G2 = [66, 88, 78], SEAM = [48, 62, 54], RIB = [1.5, 2.35, 3.2, 4.75], lead = y => 1.75 - (y - .3) * .077, chord = y => 2.4 - (y - .3) * .221;
const skin = p => {
  const y = Math.abs(p[1]), u = (lead(y) - p[0]) / chord(y), d = Math.hypot(p[0] - .7, y - 3.9); if (d < .42) return { c: d < .22 ? [48, 104, 190] : [246, 206, 70], shine: .16 };
  if (u > .74 && u < .755 || u > .755 && (Math.abs(y - 3.3) < .014 || Math.abs(y - 5.3) < .014) || u < .74 && RIB.some(v => Math.abs(y - v) < .01) || Math.abs(u - .3) < .004) return { c: SEAM }; if (u < .05) return { c: [120, 128, 124], shine: .3 };
  if (y < 1.95 && u > .12 && u < .7) return { c: [58, 62, 64], shine: .02 }; const q = Math.sin(p[0] * 1.1 + p[2] * 1.7) + Math.sin(p[1] * 1.3 - p[0] * .7 + 1.2) + Math.sin(p[0] * .5 + 2); return { c: q > .35 ? G : G2, shine: .16 };
};
function wing(out) {
  const t = TURN * RAD, w = W / 2, h = 420, parts = [sheet([[1.75, .3, 1.53, 2.4, .32], [1.35, 5.5, 1.93, 1.25, .14]], skin)], cam = { ...lens({ eye: [1.75, 0, 2.9], fw: [Math.cos(t), Math.sin(t), 0], rt: [Math.sin(t), -Math.cos(t), 0], up: [0, 0, 1], f: FO / 2, w, h, cx: w / 2, cy: EY / 2 }), w, h };
  const pic = render(parts, cam, { shade: [78, 88, 128], mid: [178, 176, 176], sun: [255, 250, 232], amb: .26, ...sunlight(parts, [.3, .4, .85], 180) });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = pic.out[y * w + x]; if (c) { const p = (y * W + x) * 2, v = pack(c); out[p] = out[p + 1] = out[p + W] = out[p + W + 1] = v; } }
}
// everything that moves with the aeroplane, for the left side; the right side is its mirror, with its own words
const made = {};
function layer(side) {
  if (made[side]) return made[side]; const o = new Uint32Array(W * H); wing(o); onto(o); clip();
  // the arch in front, where the windshield begins
  const A = [[1160, 640], [1174, 520], [1192, 410], [1207, 330], [1236, 262], [1276, 200], [1333, 137], [1420, 50]]; for (let y = 0; y < 660; y++) { let i = 0; while (i < A.length - 2 && A[i + 1][1] > y) i++; const [p, q] = [A[i], A[i + 1]], x = p[0] + (q[0] - p[0]) * (p[1] - y) / (p[1] - q[1]); for (let k = -20; k < 22; k++) dot(x + k, y, k < -17 ? DK[1] : LG[clamp(Math.floor(3.4 - Math.abs(k + 6) * .16 + bayer(x + k, y) * .8), 0, 3)]); if (y % 60 === 24) { disc(x, y, 3, LG[0]); dot(x, y - 1, LG[3]); } }
  for (let x = 0; x < W; x++) { const y0 = Math.round(sill(x)); for (let y = y0; y < H; y++) { const d = y - y0; dot(x, y, d < 7 ? DK[d < 2 ? 3 : 1] : d < 36 ? LG[clamp(Math.floor(3.6 - (d - 7) / 9 + bayer(x, y)), 0, 3)] : d < 41 ? DK[0] : BL[clamp(Math.floor(3 - (d - 41) / 130 + bayer(x, y) * .9 + (seed(x, y) > .988 ? .6 : 0)), 0, 6)]); } if (x % 74 === 30) { disc(x, y0 + 21, 3, LG[0]); dot(x, y0 + 20, LG[3]); line(x - 2, y0 + 22, x + 2, y0 + 20, DK[0]); } }
  // the handle that pulls the canopy down, and a pocket for the map
  const q = (x, d) => [x, sill(x) + d]; poly([q(905, 10), q(1065, 10), q(1065, 28), q(905, 28)], DK[1]); for (let x = 910; x < 1060; x++) for (let d = 13; d < 25; d++) dot(x, sill(x) + d, (x + d) % 22 < 11 ? YEL : DK[0]);
  poly([q(190, 78), q(560, 78), q(546, 230), q(204, 230)], DK[2]); poly([q(190, 78), q(560, 78), q(560, 84), q(190, 84)], DK[5]); poly([q(236, 58), q(470, 58), q(470, 78), q(236, 78)], rgb(226, 218, 188)); for (let x = 250; x < 460; x += 7) dot(x, sill(x) + 64 + (x * 7 % 9), rgb(120, 140, 150)); for (let x = 206; x < 548; x += 4) dot(x, sill(x) + 92, DK[4]);
  const P0 = [700, 70, 330, 150]; for (let y = 0; y < P0[3]; y++) for (let x = 0; x < P0[2]; x++) dot(P0[0] + x, sill(P0[0] + x) + P0[1] + y, DK[y < 2 ? 5 : y > P0[3] - 3 ? 0 : clamp(Math.floor(1.5 + bayer(x, y)), 0, 5)]);
  const knobs = [[770, 150], [865, 150], [960, 150]]; for (const [x, d] of knobs) { const y = sill(x) + d; disc(x, y + 2, 17, DK[0]); disc(x, y, 14, DK[4]); disc(x, y - 1, 11, DK[3]); line(x, y - 2, x + 6, y - 11, INK); }
  let r = o; if (side > 0) { r = new Uint32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) r[y * W + x] = o[y * W + W - 1 - x]; }
  onto(r); const X = x => side > 0 ? W - 1 - x : x; for (const [i, n] of (side < 0 ? ['MIC', 'VOL', 'LAMP'] : ['O2', 'FLOW', 'LAMP']).entries()) text(n, X(knobs[i][0]), sill(knobs[i][0]) + 114, INK, 1); text('CANOPY', X(985), sill(985) + 46, INK, 1); text('MAPS', X(375), sill(375) + 104, INK, 1); { const x = X(564), y = 413; disc(x, y, 5, DK[0]); disc(x, y, 4, side < 0 ? C.red : C.green); dot(x - 1, y - 1, C.white); } onto(); return made[side] = r;
}
const cur = new Uint32Array(W * H); let head = 0, was = null, last = 0;
// lean the head up when the wing on that side goes down, so that what you circle stays in sight
export const lift = g => clamp(-g.pitch * 8 * .75, 0, 250);
export function side(a, s, outside) {
  const g = gaze(a, s), want = lift(g); if (was?.a !== a || was.s !== s || a.t < last || a.t - last > 1) head = want; else head += (want - head) * Math.min(1, (a.t - last) * 4); was = { a, s }; last = a.t; const up = Math.round(head / 2) * 2, L = layer(s);
  for (let y = 0; y < up; y++) cur.set(L.subarray(0, W), y * W); cur.set(L.subarray(0, (H - up) * W), up * W);
  const seen = [], rows = Math.min(H - 1, Math.ceil(sill(0)) + up + 2) & ~1; for (let y = 0; y < rows; y += 2) for (let x = 0; x < W; x += 2) { const p = y * W + x; if (!(cur[p] && cur[p + 1] && cur[p + W] && cur[p + W + 1])) seen.push(p); }
  outside({ ...a, ...g }, { ex: W / 2, ey: EY + up, rows, seen, side: s }); for (let p = 0; p < rows * W; p++) { const c = cur[p]; if (c) px[p] = c; } px.set(cur.subarray(rows * W), rows * W);
  S.cabin(px, 0, W * H, { lit: false, base: cur });
}
