// The sky all the cockpits share: the hour, the weather, the lamps outside, and the light that falls on the panel.
// It only changes what you see. The aeroplane flies the same at noon and in a storm.
import { W, C, rgb, box, dot, disc, line, bayer } from './gfx.js';
export const HOURS = ['dawn', 'day', 'dusk', 'night'], WEATHER = ['fair', 'cloudy', 'rain', 'storm', 'fog'];
export const sky = { hour: 'day', weather: 'fair', calm: false };
const RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hash = (x, y) => { let n = Math.imul(x * 374761393 + y * 668265263, 1274126177); n ^= n >>> 13; return ((Math.imul(n, 1103515245) >>> 16) & 1023) / 1023; }, wrap = v => ((v + 540) % 360 + 360) % 360 - 180;
const PAL = { dawn: [[36, 52, 104], [74, 84, 140], [136, 122, 160], [206, 150, 150], [244, 186, 146], [255, 222, 176]], dusk: [[24, 28, 66], [58, 44, 96], [120, 60, 110], [190, 84, 92], [240, 134, 76], [255, 196, 112]], night: [[5, 7, 18], [8, 11, 27], [12, 17, 38], [17, 25, 50], [25, 35, 62], [36, 47, 76]] };
const LIGHT = { dawn: [.86, .74, .76], day: [1, 1, 1], dusk: [.78, .56, .56], night: [.13, .17, .3] }, GREY = { fair: 1, cloudy: .95, rain: .74, storm: .55, fog: .9 };
export const SUN = { dawn: [84, 6], day: [222, 46], dusk: [268, 4], night: [66, 13] };
// where the cloud sheet hangs (metres), how much of the sky it covers, and how far you see under it
const SHEET = { fair: [1700, .72, 1e9], cloudy: [1500, .47, 7e4], rain: [900, .02, 11000], storm: [900, .02, 6500], fog: [230, 0, 1100] };

// ---- one sheet of soft noise, flattened so that a threshold is a share of the sky
const N = 512, TEX = new Float32Array(N * N);
{ const v = new Float32Array(N * N); for (const [k, w] of [[8, 1], [16, .62], [32, .4], [64, .24], [128, .13]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = x * k / N, q = y * k / N, i = Math.floor(p), j = Math.floor(q), s = (t => t * t * (3 - 2 * t))(p - i), t = (r => r * r * (3 - 2 * r))(q - j), h = (a, b) => hash((a % k) + k * 7, (b % k) + k * 13); v[y * N + x] += w * ((h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t); }
  const o = Uint32Array.from(v.keys()).sort((a, b) => v[a] - v[b]); o.forEach((p, i) => { TEX[p] = i / (N * N); }); }
export function soft(x, y) { const i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, a = i & 511, b = a + 1 & 511, c = (j & 511) * N, d = (j + 1 & 511) * N; return (TEX[c + a] * (1 - s) + TEX[c + b] * s) * (1 - t) + (TEX[d + a] * (1 - s) + TEX[d + b] * s) * t; }

// ---- colours, worked out once for each hour and weather
const FOG = 12, LUT = new Uint32Array(FOG * 2 << 15), DIM = new Uint32Array(1 << 15), SUNNY = new Uint32Array(1 << 15); let made = '', pal, hazeC, cl, plain;
const mul = (c, m, k = 1) => c.map((v, i) => clamp(v * m[i] * k, 0, 255)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), key = c => (c >> 3 & 31) | (c >> 6 & 0x3e0) | (c >> 9 & 0x7c00), split = c => [c & 255, c >> 8 & 255, c >> 16 & 255];
function make(day) {
  const id = sky.hour + sky.weather + day[0]; if (id === made) return; made = id; const h = sky.hour, w = sky.weather, solid = SHEET[w][1] < .1, L = LIGHT[h], raw = h === 'day' ? day.map(split) : PAL[h], grey = mul([176, 186, 194], h === 'night' ? [.13, .16, .24] : L, w === 'storm' ? .62 : w === 'rain' ? .84 : 1.06);
  pal = raw.map(c => rgb(...c)); hazeC = solid ? grey : mix(raw[4], raw[5], .4); plain = h === 'day' && (w === 'fair' || w === 'cloudy');
  const lit = h === 'day' ? [[158, 180, 200], [196, 212, 222], [228, 234, 234], [248, 248, 240]] : h === 'dawn' ? [[128, 104, 134], [186, 132, 142], [238, 176, 150], [255, 224, 190]] : h === 'dusk' ? [[74, 46, 84], [132, 62, 92], [206, 98, 84], [255, 170, 100]] : [[14, 18, 34], [22, 28, 48], [34, 42, 66], [54, 64, 92]];
  cl = (solid ? [.72, .84, .96, 1.08].map(k => mul(grey, [1, 1, 1], k)) : lit).map(c => rgb(...c)); cl.top = lit.map(c => rgb(...c));
  for (let s = 0; s < 2; s++) for (let f = 0; f < FOG; f++) for (let k = 0; k < 32768; k++) { const c = [(k & 31) * 8 + 4, (k >> 5 & 31) * 8 + 4, (k >> 10 & 31) * 8 + 4]; LUT[(s * FOG + f) << 15 | k] = rgb(...mix(mul(c, L, GREY[w] * (s ? .74 : 1)), hazeC, f / (FOG - 1)).map(Math.round)); }
}

// ---- one look outside
let A, V, cs, sn, kc, ks, tilt, dip, hi, steep, sheet, cover, vis, under, inside, flash, SX, SY, sunAz, sunEl, T; const SN = new Float32Array(3601), CS = new Float32Array(3601); for (let i = 0; i <= 3600; i++) { SN[i] = Math.sin(i / 10 * RAD); CS[i] = Math.cos(i / 10 * RAD); }
const az = u => { let i = Math.round(u * 10) % 3600; return i < 0 ? i + 3600 : i; };
// v: ex, ey the centre; deg pixels in a degree; eye metres above the ground; day the six colours of a clear day; water; far
export function look(a, v) {
  A = a; V = v; make(v.day); T = a.t; cs = Math.cos(a.bank * RAD); sn = Math.sin(a.bank * RAD); kc = cs / v.deg; ks = sn / v.deg; dip = Math.acos(6371000 / (6371000 + Math.max(1, a.alt))) / RAD; tilt = a.pitch + dip; hi = clamp(a.alt / 12000, 0, 1); steep = .1 + hi * .15; [sheet, cover, vis] = SHEET[sky.weather]; under = a.alt < sheet; if (!under && cover < .1) vis = 1e9; inside = cover < .1 && Math.abs(a.alt - sheet) < (sky.weather === 'fog' ? 25 : 130); if (inside) vis = 60;
  [sunAz, sunEl] = SUN[sky.hour]; SX = SN[az(sunAz)] * 700; SY = CS[az(sunAz)] * 700; const k = Math.floor(T / 9); flash = sky.weather === 'storm' && under && !sky.calm && hash(k, 5) > .35 && T % 9 < .17; return { dip, tilt, kc, ks };
}
export const flashing = () => flash;
const puff = (d, u, b, top) => { const i = az(u), X = A.x + d * SN[i] + T * 6, Y = A.y + d * CS[i], n = soft(X / 90, Y / 90), th = cover + (d > 5e4 ? (d - 5e4) / 4e5 : 0); if (n + (b - .5) * .05 < th) return 0; const m = soft((X + SX) / 90, (Y + SY) / 90), thick = (n - th) / (1 - th), q = top ? 1.9 + (n - m) * 5 + thick * .7 : cover < .1 ? n * 3 + (n - m) * 2 : 3 - thick * 2.2 + (n - m) * 4; return (top ? cl.top : cl)[clamp(Math.floor(q + b - .2 + (flash ? 2 : 0)), 0, 3)]; };
// a pixel above the horizon
export const above = (u, e, b) => air(u, e, b) & 0xfeffffff;      // the mark of the sky: one step less opaque
export const distant = (c, b) => inside ? LUT[(FOG - 1) << 15] : vis > 1e8 && plain ? c : LUT[clamp(Math.floor((vis > 1e8 ? .25 : 1 - Math.exp(-6e4 / vis)) * (FOG - 1) + b), 0, FOG - 1) << 15 | key(c)];
function air(u, e, b) {
  if (inside) return LUT[(FOG - 1) << 15] + 0; const t = e - dip; if (under) { if (sky.weather === 'fog') return b + e * .02 > 1 ? cl[2] : cl[1]; if (t > .15) { const d = (sheet - A.alt) / Math.tan(t * RAD); if (d < 1.4e5) { const c = puff(d, u, b); if (c) return cover > .1 && d > 6e4 && b > 1.75 - d / 8e4 ? pal[5] : c; } if (cover < .1) return cl[1]; } else if (cover < .1) return LUT[(FOG - 1) << 15]; } else if (t < -.05) { const d = (A.alt - sheet) / Math.tan(-t * RAD); if (d < 2.2e5) { const c = puff(d, u, b, true); if (c) return c; } }
  let v = 4.7 - e * steep - hi * 1.1; const du = wrap(u - sunAz), g = CS[az(du)]; if (sky.hour !== 'day' && sky.hour !== 'night') v += g * .9 - .6 - (1 - g) * .25; const r = Math.hypot(du * Math.cos(e * RAD), t - sunEl);
  if (sky.hour === 'night') { if (r < .75) return r < .7 && Math.hypot(du + .32, t - sunEl - .1) > .55 ? MOON : MOON2; if (r < 6) v += (6 - r) * .22; } else { if (r < (sky.hour === 'day' ? .8 : 1.1)) return SUNC; if (r < 9) v += (9 - r) * .3; }
  return pal[clamp(Math.floor(v + b), 0, 5)];
}
const MOON = rgb(240, 238, 220), MOON2 = rgb(150, 156, 160), SUNC = rgb(255, 250, 222), LAMP = [rgb(255, 196, 110), rgb(255, 226, 170), rgb(255, 150, 72)];
// a second look at everything below it: distance, dark, shade of clouds, towns that light up
export function below(list, buf, from = 0) {
  const { ex, ey, eye, water } = V, night = sky.hour === 'night', dark = night || sky.hour === 'dusk', shadow = plain && under && sky.weather !== 'fog'; if (plain && under && !shadow && vis > 1e8) return;
  for (const p of list) { const x = p % W, y = (p - x) / W, i = x - ex, j = y - ey, e = i * ks - j * kc + tilt; if (e > 0) { let k = vis > 1e8 ? 0 : Math.floor((1 - Math.exp(-(V.near || 2500) / vis)) * (FOG - 1)); k <<= 15; for (const q of [p, p + 1, p + W, p + W + 1]) if (buf[q] >>> 24 === 255) { if (!V.done) buf[q] = LUT[k | key(buf[q])]; } continue; } const b = bayer(x >> 1, y >> 1), u = i * kc + j * ks + A.hdg, t = e - dip; let c = buf[p];
    if (inside) c = LUT[(FOG - 1) << 15]; else { const d = t > -.02 ? 2e5 : Math.min(2e5, eye / Math.tan(Math.min(80, -t) * RAD)); if (!under && t < -.02) { const k = (A.alt - sheet) / Math.tan(Math.min(85, -t) * RAD), q = puff(k, u, b, true); if (q) { buf[p] = buf[p + 1] = buf[p + W] = buf[p + W + 1] = q; continue; } }
      const f = vis > 1e8 ? 0 : clamp(Math.floor((1 - Math.exp(-d / vis)) * (FOG - 1) + b), 0, FOG - 1); let s = 0; const k0 = az(u), X = A.x + d * SN[k0], Y = A.y + d * CS[k0];
      if (shadow && d < 3e4 && soft((X + T * 6) / 90, (Y) / 90) > cover + .04) s = FOG;
      if (dark && !water && d > 500 && d < 7e4 && f < FOG - 2 && soft(X / 34 + 90, Y / 34) > .87) { const k = 2 ** Math.max(4, Math.ceil(Math.log2(d / 34))); if (X / k - Math.floor(X / k) < .5 && Y / k - Math.floor(Y / k) < .3 && hash(Math.floor(X / k), Math.floor(Y / k)) > (night ? .45 : .7)) { const l = LAMP[Math.floor(hash(Math.floor(Y / k), Math.floor(X / k)) * 3)]; buf[p] = buf[p + 1] = l; if (d < 6000) buf[p + W] = buf[p + W + 1] = l; else { buf[p + W] = buf[p + W + 1] = LUT[(s + f) << 15 | key(buf[p + W])]; } continue; } }
      if (water && sunEl < 20 && cover > .1) { const g = Math.abs(wrap(u - sunAz)); if (g < 2.5 - t * .7 && hash(x + Math.floor(T * 5) * 7, y) > .62 + g * .05) { buf[p] = buf[p + 1] = night ? MOON2 : pal[5]; buf[p + W] = buf[p + W + 1] = LUT[(s + f) << 15 | key(buf[p + W])]; continue; } }
      if (!f && !s && plain) continue; const k = (s + f) << 15; buf[p] = LUT[k | key(c)]; buf[p + 1] = LUT[k | key(buf[p + 1])]; buf[p + W] = LUT[k | key(buf[p + W])]; buf[p + W + 1] = LUT[k | key(buf[p + W + 1])]; continue; } buf[p] = buf[p + 1] = buf[p + W] = buf[p + W + 1] = c; }
}
// ---- points of light, in front of everything outside
const STARS = [...Array(520)].map((_, i) => [hash(i, 1) * 360, 1 + hash(i, 2) ** 1.6 * 70, hash(i, 3)]);
const spot = (du, de) => [V.ex + V.deg * (du * cs + de * sn), V.ey + V.deg * (du * sn - de * cs)];
export function stars(buf) { if (sky.hour !== 'night' || under && cover < .1 || inside) return; for (const [u, e, m] of STARS) { const du = wrap(u - A.hdg); if (Math.abs(du) > 75) continue; if (under && cover < .9) { const d = (sheet - A.alt) / Math.tan(e * RAD), i = az(u); if (soft((A.x + d * SN[i] + T * 6) / 90, (A.y + d * CS[i]) / 90) > cover) continue; } const [x, y] = spot(du, e - A.pitch); if (x < 0 || y < 0 || x >= W || y >= V.rows) continue; if (buf[(y | 0) * W + (x | 0)] >>> 24 === 255) continue; const on = m > .3 || hash(Math.floor(T * 5), Math.floor(m * 999)) > .2; if (on) { const c = m > .85 ? rgb(236, 238, 255) : m > .5 ? rgb(170, 180, 214) : rgb(96, 108, 146); dot(x, y, c); if (m > .93) { dot(x + 1, y, c); dot(x, y + 1, c); dot(x + 1, y + 1, c); } } } }
const cam = (X, Y, Z) => { const dx = X - A.x, dy = Y - A.y, h = A.hdg * RAD, p = A.pitch * RAD, f = dx * Math.sin(h) + dy * Math.cos(h), r = dx * Math.cos(h) - dy * Math.sin(h), z = Z - V.eye; return [f * Math.cos(p) + z * Math.sin(p), r, z * Math.cos(p) - f * Math.sin(p)]; }, FO = () => V.deg / RAD;
export const poor = () => sky.hour !== 'day' || sky.weather === 'rain' || sky.weather === 'storm' || sky.weather === 'fog';
export function lamp(X, Y, Z, c, k = 1) { const q = cam(X, Y, Z); if (q[0] < 4) return; const far = Math.hypot(q[0], q[1]); if (far > vis * 2.2 || inside && far > 500) return; const F = FO(), u = q[1] / q[0] * F, v = q[2] / q[0] * F, x = V.ex + u * cs + v * sn, y = V.ey - v * cs + u * sn; if (x < -9 || y < -9 || x > W + 9 || y > V.rows + 9) return; const r = clamp(420 * k / q[0], 0, 4); if (r < 1) { if (far > 9000 && hash(Math.round(X), Math.round(Y)) > 9000 / far) return; box(x, y, 2, 2, c); } else { if (sky.hour === 'night' || vis < 2e4) for (let j = -r * 3; j <= r * 3; j += 2) for (let i = -r * 3; i <= r * 3; i += 2) if (i * i + j * j < r * r * 9 && bayer(x + i >> 1, y + j >> 1) > .78) box(x + i, y + j, 1, 1, c); disc(x, y, r, c); } }
// a runway from 0 to len, pointing east
export function runway({ len, half, z = 0, papi = true }) {
  if (!V || Math.hypot(A.x - len / 2, A.y) > 34000 || !under && cover < .1) return; const w = C.white, warm = rgb(255, 226, 160);
  if (poor()) { const step = A.x < -6000 ? 180 : 60; for (let x = 0; x <= len; x += step) for (const s of [-1, 1]) lamp(x, s * (half + 1.5), z + .4, x > len - 600 ? C.amber : warm); for (let i = -8; i <= 8; i++) { lamp(-2, i / 8 * half, z + .3, C.green); lamp(len + 2, i / 8 * half, z + .3, C.red); } if (A.x < 0) { const n = 15 - Math.floor(T * 15 % 22); for (let i = 1; i <= 15; i++) for (let k = -2; k <= 2; k++) lamp(-i * 60, k * 1.6, z + .6, w, i === n ? 2.4 : .8); for (let k = -6; k <= 6; k++) lamp(-300, k * 4, z + .6, w, .8); } for (let x = 0; x < len; x += 90) lamp(x, half + 90, z + .3, rgb(70, 110, 255), .7); }
  if (papi && !A.ground && A.x < 250) { const g = Math.atan2(V.eye - z, 300 - A.x) / RAD; for (let i = 0; i < 4; i++) lamp(300, half + 24 - i * 6 + (i - 1.5) * -clamp(-A.x / 420, 0, 22), z + .5, g > 2.5 + i * .33 ? w : C.red, 1.5); }
}
// the ship: a white line down the middle, red at the end, a string of amber along the edges, and the mast
export function deck(z, len) { if (inside) return; for (let x = 0; x <= len; x += 12) { lamp(x, 0, z + .2, C.white, .4); for (const s of [-1, 1]) lamp(x, s * 13.4, z + .2, C.white, .35); } for (let x = 0; x <= len; x += 24) for (const s of [-1, 1]) lamp(x, s * 34, z + .3, C.amber, .4); for (let i = -4; i <= 4; i++) lamp(1, i * 3.2, z + .2, C.green, .4); for (let i = 1; i < 7; i++) lamp(-1, 0, z - i * 3, C.red, .5); lamp(109, -27, z + 34, C.red, .8); for (let i = 0; i < 4; i++) lamp(98 + i * 7, -23, z + 16, rgb(255, 214, 140), .4); }
// drops on the glass, streaks in the air, one flash now and then
export function glass(buf) {
  if (flash) { const k = Math.floor(T / 9); let [x, y] = spot(wrap(A.hdg + hash(k, 7) * 70 - 35 - A.hdg), 16 - A.pitch); for (let i = 0; i < 26; i++) { const n = x + (hash(k, i) - .5) * 26, m = y + 7; line(x, y, n, m, C.white); line(x + 1, y, n + 1, m, C.white); x = n; y = m; if (y > V.ey + V.deg * A.pitch) break; } }
  if (sky.weather !== 'rain' && sky.weather !== 'storm' || !under) return; const wet = (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= V.rows) return; const p = y * W + x, c = buf[p]; buf[p] = rgb((c & 255) + 200 >> 1, (c >> 8 & 255) + 214 >> 1, (c >> 16 & 255) + 226 >> 1); }, n = sky.weather === 'storm' ? 210 : 130, fast = clamp((A.roll || A.tas) / 90, 0, 1);
  for (let i = 0; i < n; i++) { const s = T * (1.6 + hash(i, 3)) + hash(i, 4) * 9, k = Math.floor(s), f = s - k, th = hash(i, k) * 6.283, r0 = (90 + 900 * f * f), x = V.side ? (V.side < 0 ? 1.1 - f * 1.2 : f * 1.2 - .1) * W : fast > .15 ? V.ex + Math.cos(th) * r0 : hash(i, k) * W, y = V.side ? (hash(i, k) + f * .12) * V.rows : fast > .15 ? V.ey + Math.sin(th) * r0 * .7 : f * V.rows, L = 5 + 12 * f; for (let q = 0; q < L; q++) V.side ? wet(x + q * V.side, y + q * .15) : fast > .15 ? wet(x + Math.cos(th) * q, y + Math.sin(th) * q) : wet(x, y + q); }
  for (let i = 0; i < 150; i++) { const s = T * (.25 + fast * .5) + hash(i, 9) * 7, k = Math.floor(s), f = s - k, x = hash(i, k + 40) * W, y = hash(k + 7, i) * V.rows - f * fast * 26; wet(x, y); wet(x + 1, y); wet(x, y + 1); if (hash(i, 2) > .7) { wet(x + 1, y + 1); wet(x + 2, y); wet(x, y + 2); } }
}
// ---- the light inside. lit: is there electricity for the labels; glow: their colour; high: how bright a pixel must be to be a label or a lamp
let tinted = '';
export const level = () => sky.hour === 'day' && !(sky.weather === 'storm' || sky.weather === 'rain') ? 1 : { night: .3, dusk: .6, dawn: .74, day: sky.weather === 'storm' ? .7 : .84 }[sky.hour];
export function cabin(buf, from, to, { lit = true, glow = [1, .93, .78], high = 176, base = null } = {}) {
  const v = level(), id = sky.hour + sky.weather + lit + glow + high; if (v < 1) { if (id !== tinted) { tinted = id; const cool = sky.hour === 'night' ? [.86, .95, 1.2] : sky.hour === 'day' ? [.96, 1, 1.04] : [1.12, .94, .92]; for (let k = 0; k < 32768; k++) { const c = [(k & 31) * 8.23, (k >> 5 & 31) * 8.23, (k >> 10 & 31) * 8.23], M = Math.max(...c), m = Math.min(...c), grey = M - m < 52; const o = grey ? M > high ? lit ? mul(c, glow, sky.hour === 'night' ? .92 : 1) : mul(c, cool, Math.max(v, .52)) : mul(c, cool, v) : M > 214 ? c : mul(c, cool, (1 + v * 2) / 3); DIM[k] = rgb(...o.map(Math.round)); } }
    let was = -1, now = 0; if (base) for (let p = from; p < to; p++) { if (base[p] === 0) continue; const c = buf[p]; if (c !== was) { was = c; now = DIM[(c >> 3 & 31) | (c >> 6 & 0x3e0) | (c >> 9 & 0x7c00)]; } buf[p] = now; } else for (let p = from; p < to; p++) { const c = buf[p]; if (c !== was) { was = c; now = DIM[(c >> 3 & 31) | (c >> 6 & 0x3e0) | (c >> 9 & 0x7c00)]; } buf[p] = now; } }
}
// a patch of sunlight that walks over the metal when you turn
export function sunbeam(a, buf, y0, y1, base = null) {
  if (sky.weather !== 'fair' && sky.weather !== 'cloudy' || sky.hour === 'night' || a.alt < SHEET[sky.weather][0] && soft((a.x + a.t * 6) / 90, a.y / 90) > SHEET[sky.weather][1] + .04) return; const rel = wrap(SUN[sky.hour][0] - a.hdg); if (Math.abs(rel) < 62) return;
  if (SUNNY[1] === 0) for (let k = 0; k < 32768; k++) { const c = [(k & 31) * 8.23, (k >> 5 & 31) * 8.23, (k >> 10 & 31) * 8.23], M = Math.max(...c); SUNNY[k] = M - Math.min(...c) < 60 && M > 26 && M < 214 ? rgb(...c.map((q, i) => Math.round(Math.min(238, q * [1.3, 1.24, 1.1][i] + [16, 13, 6][i])))) : 1; }
  const mid = 680 - Math.sin(rel * RAD) * 520 + a.bank * 9, lean = -Math.sin(rel * RAD) * .75;
  for (let y = y0; y < y1; y++) { const q = mid + (y - y0) * lean; for (const [o, w] of [[-190, 150], [30, 96]]) { const x0 = Math.max(0, q + o | 0), x1 = Math.min(W, q + o + w | 0); for (let x = x0; x < x1; x++) { const edge = Math.min(x - q - o, q + o + w - x) / 16, p = y * W + x; if (edge < 1 && bayer(x, y) > edge || base && !base[p]) continue; const c = SUNNY[key(buf[p])]; if (c !== 1) buf[p] = c; } } }
}
// how much the seat shakes, in pixels
export function shake(a, t) { const n = (k, f) => (soft(t * f * 3 + k * 40, k * 17.3) - .5) * 2, roll = a.ground ? clamp((a.roll || a.tas || 0) / 60, 0, 1) : 0, air = a.ground ? 0 : { fair: .25, cloudy: .8, rain: 1.6, storm: 4.2, fog: .1 }[sky.weather] * (a.alt < SHEET[sky.weather][0] + 700 ? 1 : .25); return [n(1, 1.1) * air * .5 + n(2, 9) * roll * .5, n(3, 1.6) * air + n(4, 5) * air * .35 + n(5, 11) * roll * 1.5]; }
