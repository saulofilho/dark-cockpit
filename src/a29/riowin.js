// Rio through the canopy. The map in relief is drawn level, with the nose already put up or down, and then turned by the bank.
import { W, px } from '../gfx.js';
import { sky } from '../world.js';
import * as D from '../chart/draw.js';
import { ENDS, along } from './rio.js';
import { pack } from '../solid.js';
const RAD = Math.PI / 180, R = 380, N = R * 2, buf = new Uint32Array(N * N), lo = new Int16Array(N), hi = new Int16Array(N), FAR = { fair: 9500, cloudy: 9500, rain: 6000, storm: 3800, fog: 700 }, RED = pack([236, 60, 44]), WHITE = pack([255, 252, 236]), WARM = pack([255, 214, 130]), GREEN = pack([70, 220, 120]);
export function rio(a, { ex, ey, deg, rows, seen }) {
  const b = a.bank * RAD, cs = Math.cos(b), sn = Math.sin(b), f = deg * 57.2958 / 2, dark = sky.hour === 'night' || sky.hour === 'dusk', l = D.look(dark ? 'night' : 'paper');
  // only the part of the level picture that ends up in the glass
  lo.fill(N); hi.fill(0); const C = [[0, 0], [W, 0], [W, rows], [0, rows]].map(([x, y]) => { const i = (x - ex) / 2, j = (y - ey) / 2; return [R + i * cs + j * sn, R - i * sn + j * cs]; }); C.forEach((p, k) => { let [x0, y0] = p, [x1, y1] = C[(k + 1) % 4]; if (x0 > x1) [x0, y0, x1, y1] = [x1, y1, x0, y0]; for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(N - 1, Math.ceil(x1)); x++) { const t = x1 - x0 < 1e-6 ? 0 : Math.min(1, Math.max(0, (x - x0) / (x1 - x0))), y = y0 + (y1 - y0) * t, w = Math.abs((y1 - y0) / (x1 - x0 || 1)) + 2; for (const q of x1 - x0 < 1 ? [y0, y1] : [y]) { lo[x] = Math.max(0, Math.min(lo[x], Math.floor(q - w))); hi[x] = Math.min(N, Math.max(hi[x], Math.ceil(q + w))); } } });
  const cam = { x: a.x, y: a.y, z: a.alt + 6.6, hdg: a.hdg, pit: 0, roll: 0, f, hz: R + a.pitch * deg / 2, lo, hi, far: FAR[sky.weather] }; D.scene(buf, N, N, cam, l, a.t); D.things(buf, N, N, cam, l, a.t); if (a.goal) goal(a, cam, l); lamps(a, cam, dark || sky.weather !== 'fair' && sky.weather !== 'cloudy');
  for (const p of seen) { const x = p % W, i = (x - ex) / 2, j = ((p - x) / W - ey) / 2; const c = buf[(R - i * sn + j * cs | 0) * N + (R + i * cs + j * sn | 0)]; px[p] = px[p + 1] = px[p + W] = px[p + W + 1] = c; }
}
// what a mission asks for: the next two rings, or a pointer above the place
function goal(a, cam, l) {
  const { rings: q, i } = a.goal; if (q) { const up = p => ({ ...p, z: p.z + 4 }), way = k => { const f = q[k - 1] || q[k], n = q[k + 1] || q[k]; return Math.atan2(n.x - f.x, n.y - f.y) / RAD; }; if (q[i + 1]) D.ring(buf, N, N, cam, l, up(q[i + 1]), way(i + 1), false); if (q[i]) D.ring(buf, N, N, cam, l, up(q[i]), way(i), true); return; }
  const p = D.to(cam, N, N, a.goal.x, a.goal.y, a.goal.z + 4); if (!p || p[2] < 400) return; const x = Math.round(p[0]), y = Math.round(p[1]) - 6; for (let j = 0; j < 11; j++) for (let k = -j - 1; k <= j + 1; k++) { const X = x + k, Y = y - j; if (X >= 0 && Y >= 0 && X < N && Y < N) buf[Y * N + X] = j > 9 || Math.abs(k) > j - 1 ? WHITE : RED; }
}
// lamps on the four runway ends, and the red and white ones that show the way down
function lamps(a, cam, poor) {
  const put = (e, u, v, c, big) => { const p = D.to(cam, N, N, e.x + e.ux * u - e.uy * v, e.y + e.uy * u + e.ux * v, 5); if (!p || p[2] > cam.far * 1.6 || !D.clear(N, p, 60)) return; const n = big && p[2] < 2500 ? 2 : 1, x = Math.round(p[0]), y = Math.round(p[1]); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (x + i < N && y + j < N) buf[(y + j) * N + x + i] = c; };
  for (const e of ENDS) { const s = along(a, e); if (poor && e.hdg < 180) for (let u = 0; u <= e.len; u += 60) for (const v of [-1, 1]) put(e, u, v * (e.half + 2), WARM); if (poor && s < e.len) for (let v = -e.half; v <= e.half; v += 10) put(e, 0, v, GREEN); if (!a.ground && s < e.tdz - 30 && e === a.field) { const g = Math.atan2(a.alt + 2.6, e.tdz - s) / RAD; for (let i = 0; i < 4; i++) put(e, e.tdz, e.half + 34 - i * 9, g > 2.5 + i * .33 ? WHITE : RED, true); } }
}
