// The cartridge case standing on a dark table: node tools/box3d.mjs (needs ffmpeg, and media/box.png from tools/box.mjs)
import { spawnSync } from 'node:child_process';
import { px, W, rgb, clip, box, rim, text, tiny, poly } from '../src/gfx.js';
import { words, develop, canvas, seal, GOLD, ICE, BLACK, GRID, SILVER, STEEL, BLUE, WHITE } from './box.mjs';
const media = new URL('../media/', import.meta.url).pathname, dir = process.argv[2] || media;
const run = (args, input) => { const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { input, maxBuffer: 1e9 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
const { sin, cos, abs, max, min, floor, hypot, exp, PI } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const FW = 320, FH = 448, SW = 46, front = run(['-i', media + 'box.png', '-vf', `scale=${FW}:${FH}:flags=neighbor`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
// the spine is drawn lying down and read from top to bottom
const spine = (() => { const P = canvas(FH, SW, 1); for (let y = 0; y < SW * 2; y++) for (let x = 0; x < FH * 2; x++) { const g = (x >> 1) % 16 === 6 || (y >> 1) % 16 === 7 ? 73 : 0; P.d.fill(g, (y * FH * 2 + x) * 3, (y * FH * 2 + x) * 3 + 3); }
  const at = words(P, 'LEARN TO', 124, 12, 21, .92, .2, { fill: ICE, edge: [10, 16, 70], rim: [10, 16, 70], e1: 1.6, e2: 2.2 }); words(P, 'FLY', at + 4, 9, 28, 1.08, .22, { fill: GOLD, edge: [70, 6, 30], rim: [255, 255, 255], e1: 2, e2: 3 }); clip(); develop(P); clip(0, 0, FH, SW);
  const p = o => [[14 + o, 10 + o * .4], [104 - o, 10 + o * .4], [113 - o, 23], [104 - o, 36 - o * .4], [14 + o, 36 - o * .4], [5 + o, 23]]; poly(p(0), SILVER); poly(p(2), STEEL); poly(p(3), BLACK); text('PIXEL DRIVE', 59, 20, WHITE, 1); seal(FH - 25, 23);
  const o = new Uint32Array(FH * SW); for (let y = 0; y < SW; y++) o.set(px.subarray(y * W, y * W + FH), y * FH); clip(); return o; })();
// the case: half sizes, the paper behind clear plastic on the front and on the spine
const X = 170, Y = 235, Z = 32, OUT = [480, 600];
function skin(p, n, v, sweep) { let c, u, w, paper = false;
  if (n[2] > .5) { u = p[0] + FW / 2; w = FH / 2 - p[1]; if (u >= 0 && w >= 0 && u < FW && w < FH) { const a = (floor(w) * FW + floor(u)) * 4; c = [front[a], front[a + 1], front[a + 2]]; paper = true; } }
  else if (n[0] < -.5) { u = p[2] + SW / 2; w = FH / 2 - p[1]; if (u >= 0 && w >= 0 && u < SW && w < FH) { const q = spine[floor(SW - 1 - u + .999) * FH + floor(w)]; c = [q & 255, q >> 8 & 255, q >> 16 & 255]; paper = true; } }
  if (!c) c = [30, 30, 40]; const key = n[2] > .5 ? 1.04 : n[0] < -.5 ? .74 : n[1] > .5 ? 1.5 : .6; c = c.map(q => q * key);
  // the rounded edges of the plastic catch the lamp
  const e = [X - abs(p[0]), Y - abs(p[1]), Z - abs(p[2])], q = [0, 1, 2].filter(i => abs(n[i]) < .5).map(i => e[i]), d = min(...q); if (d < 3) { const k = (1 - d / 3) ** 1.5 * (n[1] > .5 || p[1] > 0 ? .75 : .4); c = c.map((s, i) => mix(s, [214, 206, 236][i], k)); } else if (!paper) c = c.map(s => s * (d < 5 ? .8 : 1.15));
  if (n[0] > .5 && abs(p[2]) < 1.2) c = [6, 6, 10]; // where it opens
  if (n[2] > .5) { const s = p[0] * .8 + p[1] * .55 - sweep, g = exp(-((s / 46) ** 2)) * .26 + exp(-(((s - 84) / 13) ** 2)) * .17; c = c.map((t, i) => mix(t, [255, 246, 255][i], g)); }
  if (n[0] < -.5) { const g = exp(-(((p[2] - 9) / 5) ** 2)) * .16; c = c.map(t => mix(t, 255, g)); } return c; }
function shot(yaw, ss) { const [w, h] = OUT, d = 1500, tilt = .085, S = sin(yaw), C = cos(yaw), st = sin(tilt), ct = cos(tilt), eye = [0, d * st + 6, d * ct], loc = v => [v[0] * C - v[2] * S, v[1], v[0] * S + v[2] * C], O = loc(eye), H = [X, Y, Z], sweep = yaw * 620 - 250;
  const hit = (o, v) => { let a = -1e9, b = 1e9, k = 0; for (let i = 0; i < 3; i++) { const p = (-H[i] - o[i]) / v[i], q = (H[i] - o[i]) / v[i], n = min(p, q); if (n > a) { a = n; k = i; } b = min(b, max(p, q)); } if (a > b || a < .01) return null; const p = o.map((q, i) => q + v[i] * a), n = [0, 0, 0]; n[k] = v[k] > 0 ? -1 : 1; return skin(p, n, v, sweep); };
  const o = new Uint32Array(w * h), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = [0, 0, 0]; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const sx = x + (i + .5) / ss - w / 2, sy = h / 2 + 4 - y - (j + .5) / ss, r = [sx, sy * ct - d * st, -sy * st - d * ct], v = loc(r); let q = hit(O, v);
      if (!q) { const t = (-Y - eye[1]) / r[1]; if (t > 0 && t < 2.2) { const p = [r[0] * t, -Y, eye[2] + r[2] * t], P = loc(p), a = max(0, abs(P[0]) - X), b = max(0, abs(P[2]) - Z), s = hypot(a, b), lamp = exp(-(hypot(p[0] / 300, (p[2] - 40) / 420) ** 2)); q = [mix(10, 92, lamp), mix(8, 46, lamp), mix(28, 108, lamp)]; const m = hit(P, [v[0], -v[1], v[2]]); if (m) { const f = .34 * exp(-s / 60); q = q.map((k, n) => mix(k, m[n], f)); } const sh = .72 * exp(-s / 26); q = q.map(k => k * (1 - sh)); }
        else { const g = exp(-(hypot(sx / 230, (sy - 40) / 250) ** 2)); q = [mix(10, 128, g), mix(8, 44, g), mix(28, 112, g)]; } }
      for (let k = 0; k < 3; k++) c[k] += q[k]; } const b = (B[(y & 3) * 4 + (x & 3)] + .5) / 16 - .5; o[y * w + x] = rgb(...c.map(k => Math.round(cl(Math.round(cl(k / ss / ss, 0, 255) / 36.43 + b * .8), 0, 7) * 36.43))); }
  return Buffer.from(o.buffer); }
const raw = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', OUT.join('x')];
run([...raw, '-i', '-', '-frames:v', '1', '-vf', 'scale=iw*2:-1:flags=neighbor', dir + 'box-3d.png'], shot(.56, 4));
if (!process.argv.includes('still')) { const N = 40, f = []; for (let i = 0; i < N; i++) f.push(shot(.2 + .5 * sin(i / N * 2 * PI), 2)); run([...raw, '-r', '14', '-i', '-', '-vf', 'split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none', '-loop', '0', dir + 'box-3d.gif'], Buffer.concat(f)); }
