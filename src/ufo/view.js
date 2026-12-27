// What you see from a saucer: the farm at night, the oval window, the living panel, and the classic disc from outside.
import { px, W, rgb, box, dot, line, disc, poly, clip, arc, at, bayer } from '../gfx.js';
import { clamp, wrap, signs, speed, near, BARN, TOP } from './craft.js';
export const VW = 640, VH = 400;
const RAD = Math.PI / 180, F = 300, EYE = [320, 112, 308, 106], ink = rgb(8, 7, 16), LIME = rgb(178, 255, 92), LIME2 = rgb(86, 170, 60), PINK = rgb(255, 112, 178), ICE = rgb(150, 240, 255), GOLD = rgb(255, 204, 92), DIMV = rgb(74, 62, 108), MOON = rgb(248, 240, 208);
const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
// colours in steps, with a dither between them
const cook = (c, x, y) => { const d = (bayer(x, y) - .5) * 14; return rgb(...c.map(v => clamp(Math.round((v + d) / 14) * 14, 4, 255))); };
const CROPS = [[38, 74, 78], [54, 92, 74], [74, 98, 66], [30, 60, 72], [88, 96, 70], [44, 82, 88]], ROAD = [86, 84, 110];
function field(x, z, far, a) {
  for (const c of a.circles) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d < 74) { const g = Math.atan2(dz, dx); if (d < 12 || d > 22 && d < 30 || d > 46 && d < 54 || d > 30 && d < 46 && Math.abs(Math.sin(g * 3)) < .16 || d > 60 && Math.hypot(((g / RAD + 390) % 60 - 30) * RAD * 64, d - 64) < 7) return [198, 214, 118]; } }
  if (Math.abs(x + 90) < 7) return Math.abs(x + 90) < .7 && (z % 24 + 24) % 24 < 12 ? [220, 210, 150] : ROAD; if (Math.abs(z - 1040) < 5) return ROAD;
  const i = Math.floor(x / 230), j = Math.floor(z / 310), c = CROPS[Math.floor(hash(i, j) * 6)], u = (x % 230 + 230) % 230, v = (z % 310 + 310) % 310; if (u < 5 || v < 5) return [22, 44, 56];
  if (far > 900) return c; const s = hash(j, i) < .5 ? u : v, k = (s % 14) < 7 ? 1 : .84; return [c[0] * k, c[1] * k, c[2] * k];
}
const COW = ['.............HH.', '..WWWWWWWW..WWWH', 'W.WKKWWWKWWWWKWW', 'W.WKKKWWWWWWWWPP', '..WWKWWWKKWW.PP.', '..WWWWWWKKWW....', '..WWWWWWWWWW....', '..W.W...W.W.....', '..W.W...W.W.....', '..K.K...K.K.....'];
const COWT = ['....W.......', '.WWWWWWW.H..', 'WWKKWWWWWWW.', 'WWKKKWWKWWPP', 'WWWKWWKKWWPP', '.WWWWWWW.H..', '....W.......'], PAINT = { W: rgb(240, 236, 226), K: rgb(52, 44, 60), P: rgb(255, 160, 176), H: rgb(196, 168, 120) };
function stamp(rows, cx, by, w, spin = 0) { const cw = rows[0].length, ch = rows.length, k = w / cw; if (w < 2) return dot(cx, by - 1, PAINT.W); const R = Math.ceil(w * .75), c = Math.cos(spin), s = Math.sin(spin), my = by - ch * k / 2; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = Math.floor((x * c + y * s) / k + cw / 2), v = Math.floor((-x * s + y * c) / k + ch / 2), p = rows[v]?.[u]; if (p && p !== '.') dot(cx + x, my + y, PAINT[p]); } }

const STARS = Array.from({ length: 420 }, (_, i) => [hash(i, 1) * 360, hash(i, 2) ** 1.4 * 210, hash(i, 3)]);
const TREES = Array.from({ length: 90 }, (_, i) => { const x = Math.round((hash(i, 7) - .5) * 3600), z = Math.round((hash(i, 8) - .35) * 3600); return Math.abs(x + 90) < 30 || Math.hypot(x - BARN.x, z - BARN.z) < 150 ? null : [x, z, 9 + hash(i, 9) * 9]; }).filter(Boolean);
function outside(a, now, [x0, y0, w, h], cam) {
  const { x, z, y: hc, hdg, hor, cx } = cam, s = Math.sin(hdg * RAD), c = Math.cos(hdg * RAD), high = clamp(a.h / TOP, 0, 1), top = mix([16, 14, 42], [6, 5, 14], high), low = mix([92, 66, 122], [40, 60, 120], high), haze = mix([78, 74, 116], [44, 66, 118], high);
  for (let y = y0; y < y0 + h; y++) { const up = hor - y; if (up > 0) { const m = mix(low, top, clamp(up / (120 - 80 * high), 0, 1) ** .7); for (let q = x0; q < x0 + w; q++) px[y * W + q] = cook(m, q, y); } else { const d = Math.min(3e5, hc * F / (.5 - up)), fog = clamp((d - hc * 1.2) / (2600 + hc * 5), 0, 1) ** .6; for (let q = x0; q < x0 + w; q++) { const r = (q - cx) / F * d; px[y * W + q] = cook(d > 40000 ? haze : mix(field(x + s * d + c * r, z + c * d - s * r, d, a), haze, fog), q, y); } } }
  clip(x0, y0, w, h);
  for (const [b, e, m] of STARS) { const q = wrap(b - hdg); if (Math.abs(q) > 60) continue; const X = cx + Math.tan(q * RAD) * F, Y = hor - 6 - e * 1.1; if (m > .2 + high * -.2) dot(X, Y, Math.sin(now * 2 + m * 60) > .7 ? rgb(255, 255, 255) : m > .8 ? rgb(214, 214, 255) : rgb(134, 128, 190)); }
  { const q = wrap(38 - hdg); if (Math.abs(q) < 60) { const X = cx + Math.tan(q * RAD) * F, Y = hor - 74; disc(X, Y, 15, MOON); disc(X - 5, Y - 3, 3, rgb(220, 206, 176)); disc(X + 5, Y + 5, 2, rgb(220, 206, 176)); disc(X + 3, Y - 7, 2, rgb(226, 214, 186)); } }
  const see = (X, Z, Y = 0) => { const dx = X - x, dz = Z - z, d = dx * s + dz * c, r = dx * c - dz * s; return d < 6 ? null : [cx + r / d * F, hor + (hc - Y) * F / d, F / d, d]; }, list = [];
  for (const [X, Z, t] of TREES) { const p = see(X, Z); if (p && p[3] < 2600) list.push([p, () => { const r = t * p[2] * .5; box(p[0] - r * .16, p[1] - r * .8, Math.max(1, r * .32), r * .8, rgb(40, 32, 48)); disc(p[0], p[1] - r * 1.5, r, rgb(24, 52, 60)); if (r > 3) disc(p[0] - r * .3, p[1] - r * 1.8, r * .5, rgb(40, 76, 74)); }]); }
  for (const q of a.cows) if (!q.aboard) { const p = see(q.x, q.z, q.y); if (p && p[3] < 1600) list.push([p, () => stamp(COW, p[0], p[1] + 1, 11 * p[2], q.y ? Math.sin(q.spin) * .6 : 0)]); }
  { const p = see(BARN.x, BARN.z); if (p) list.push([p, () => { const k = p[2], X = p[0], Y = p[1], RED = rgb(150, 50, 62), D = rgb(98, 34, 54); box(X - 17 * k, Y - 17 * k, 34 * k, 17 * k, RED); poly([[X - 20 * k, Y - 16 * k], [X - 12 * k, Y - 27 * k], [X, Y - 31 * k], [X + 12 * k, Y - 27 * k], [X + 20 * k, Y - 16 * k]], D); box(X - 6 * k, Y - 11 * k, 12 * k, 11 * k, D); if (k > .3) { box(X - 2.5 * k, Y - 23 * k, 5 * k, 4 * k, GOLD); line(X - 6 * k, Y - 11 * k, X + 6 * k, Y, rgb(222, 200, 190)); line(X + 6 * k, Y - 11 * k, X - 6 * k, Y, rgb(222, 200, 190)); } box(X + 25 * k, Y - 30 * k, 11 * k, 30 * k, rgb(140, 144, 172)); disc(X + 30.5 * k, Y - 30 * k, 5.5 * k, rgb(176, 180, 206)); const f = X - 28 * k; box(f - 1.4 * k, Y - 5 * k, 2.8 * k, 5 * k, rgb(70, 90, 160)); disc(f, Y - 6.4 * k, 1.6 * k, rgb(236, 180, 150)); box(f - 2.6 * k, Y - 8.2 * k, 5.2 * k, Math.max(1, k), GOLD); if (a.snap && a.t - a.snap < .25) disc(f, Y - 5 * k, 9 * k + 4, rgb(255, 255, 255)); }]); }
  list.sort((p, q) => q[0][3] - p[0][3]).forEach(q => q[1]()); clip();
}
// ---- the disc everybody draws, seen from a little above
export function saucer(cx, cy, k, now, a = {}) {
  const t = (a.tilt || 0) * RAD, pt = (x, y) => [cx + (x * Math.cos(t) - y * Math.sin(t)) * k, cy + (x * Math.sin(t) + y * Math.cos(t)) * k], oval = (x, y, rx, ry, c, from = 0, to = 360) => { const p = []; for (let i = from; i <= to; i += 10) p.push(pt(x + Math.cos(i * RAD) * rx, y + Math.sin(i * RAD) * ry)); poly(p, c); }, live = a.warm >= 1, G = [rgb(58, 60, 92), rgb(98, 104, 138), rgb(148, 158, 186), rgb(206, 216, 230)];
  oval(0, 13, 30, 9, live ? LIME2 : rgb(40, 38, 62)); if (live) oval(0, 14, 22, 6, LIME); oval(0, 5, 76, 15, G[0]); oval(0, 1, 82, 14, G[1]); oval(0, -2, 80, 12, G[2]); oval(-6, -5, 62, 7, G[3]); oval(0, -7, 42, 8, G[1]);
  oval(0, -9, 33, 7, rgb(44, 70, 104)); oval(0, -9, 33, 27, rgb(74, 150, 176), 180, 360); oval(-3, -10, 26, 21, rgb(112, 198, 210), 180, 360); disc(...pt(4, -17), 6.5 * k, LIME2); disc(...pt(4, -18), 5.5 * k, LIME); box(...pt(1, -19), 2 * k, 3 * k, ink); box(...pt(6, -19), 2 * k, 3 * k, ink); oval(-14, -24, 7, 4, rgb(224, 250, 250)); oval(0, -8, 34, 5, G[1], 0, 180);
  for (let i = 0; i < 11; i++) { const g = (18 + i * 14.4) * RAD, on = live && (i + Math.floor(now * 9)) % 3 === 0; disc(...pt(Math.cos(g) * 71, 2 + Math.sin(g) * 11), 2.6 * k, on ? [PINK, GOLD, ICE][i % 3] : DIMV); }
}
function beamCone(cx, y0, y1, r0, r1, now) { for (let y = Math.round(y0); y < y1; y++) { const f = (y - y0) / Math.max(1, y1 - y0), r = r0 + (r1 - r0) * f; for (let x = Math.round(cx - r); x < cx + r; x++) { const b = bayer(x, y), ring = Math.sin(y * .32 - now * 9) * .16; if (b < .42 + ring - Math.abs(x - cx) / r * .2) dot(x, y, b < .14 ? rgb(236, 255, 190) : LIME); } } }

// ---- the panel
const B = (id, name, b, o = {}) => ({ id, name, b, ...o });
export const BUTTONS = [
  B('core', ['The orb: wakes the craft', 'O orbe: acorda a nave'], [288, 270, 64, 64]),
  B('up', ['Up', 'Subir'], [20, 236, 40, 62], { hold: ['lift', 1] }), B('down', ['Down', 'Descer'], [20, 312, 40, 62], { hold: ['lift', -1] }),
  B('left', ['Turn left', 'Virar à esquerda'], [230, 278, 40, 48], { hold: ['turn', -1] }), B('right', ['Turn right', 'Virar à direita'], [370, 278, 40, 48], { hold: ['turn', 1] }),
  ...[0, 1, 2, 3].map(i => B('g' + i, [['Stop', 'Parar'], ['Slow', 'Devagar'], ['Fast', 'Rápido'], ['Very fast', 'Muito rápido']][i], [578, 342 - i * 36, 44, 32], { gear: i })),
  B('square', ['Turn 90° at once', 'Curva de 90° na hora'], [384, 236, 40, 34]), B('home', ['The star: go home', 'A estrela: voltar para casa'], [216, 236, 40, 34]),
  B('beam', ['The cone: tractor beam', 'O cone: raio trator'], [222, 344, 42, 40]), B('crop', ['The rings: draw in the crops', 'Os anéis: desenhar na plantação'], [274, 352, 42, 40]), B('blur', ['The misty eye: spoil every photo', 'O olho embaçado: estraga qualquer foto'], [324, 352, 42, 40]), B('hide', ['The empty oval: be invisible', 'O oval vazio: ficar invisível'], [376, 344, 42, 40]),
];
export const SPOTS = { lift: [16, 232, 48, 146], signs: [266, 232, 108, 32], gear: [574, 230, 52, 148], map: [96, 252, 112, 112] };
export const hit = (x, y) => BUTTONS.find(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]), boxOf = id => SPOTS[id] || BUTTONS.find(b => b.id === id)?.b;
export function sign(v, x, y, c) { arc(x, y, 9, 0, 360, DIMV); if (!v) return line(x - 3, y, x + 3, y, c); for (let i = 0; i < v; i++) { const [p, q] = v === 1 ? [x, y] : at(x, y, 5, i * 360 / v); disc(p, q, 1.6, c); } }
let HULL = null;
function hull() {
  HULL = new Uint32Array(VW * VH); const [ex, ey, rx, ry] = EYE;
  for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
    const e = Math.hypot((x - ex) / rx, (y - ey) / ry); if (e < 1) continue; const p = Math.hypot((x - 320) / 324, (y - 318) / 104); let c = mix([44, 34, 70], [20, 16, 36], clamp(y / 240, 0, 1)); const rib = Math.abs(((Math.atan2(y - ey, x - ex) / RAD + 360) % 15) - 7.5); if (rib < .7) c = [14, 11, 26]; if (e < 1.035) c = [150, 140, 196]; else if (e < 1.07) c = [84, 72, 128];
    if (p < 1) { c = mix([70, 54, 108], [30, 24, 54], clamp((y - 220) / 170, 0, 1)); if (p > .975) c = [142, 126, 190]; else if (p > .95) c = [24, 18, 42]; } HULL[y * VW + x] = cook(c, x, y);
  }
}
const glow = (x, y, r, c, on) => { disc(x, y, r + 2, ink); disc(x, y, r, on ? c : DIMV); if (on) disc(x - r * .3, y - r * .35, r * .3, rgb(255, 255, 255)); };
function round(a, x, y, r, f) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) px[(y + j) * W + x + i] = f(i, j, x + i, y + j); arc(x, y, r + 1, 0, 360, rgb(142, 126, 190)); arc(x, y, r + 2, 0, 360, ink); }
function panel(a, now, ui) {
  const live = a.core && a.warm >= 1, I = live ? LIME : DIMV, pulse = .5 + .5 * Math.sin(now * 3);
  // height, in sixes
  box(266, 234, 108, 28, ink); signs(a).forEach((v, i) => live ? sign(v, 281 + i * 26, 248, LIME) : arc(281 + i * 26, 248, 9, 0, 360, DIMV));
  { const r = 25; disc(320, 302, r + 5, ink); arc(320, 302, r + 4, 0, 360 * a.warm, LIME); disc(320, 302, r, live ? rgb(62, 128, 60) : rgb(54, 44, 84)); disc(320, 302, r - 4 - pulse * 3, live ? LIME2 : rgb(66, 54, 100)); if (live) disc(320, 302, 11 + pulse * 3, LIME); for (const g of [-32, 0, 32]) { const [p, q] = at(320, 302, 16, g); disc(p, q, 3, live ? rgb(240, 255, 210) : rgb(100, 86, 140)); } }
  for (const [id, s] of [['up', -1], ['down', 1]]) { const b = boxOf(id), X = b[0] + 20, Y = b[1] + 31, on = live && a.lift === -s; poly([[X - 16, Y - s * 18], [X + 16, Y - s * 18], [X, Y + s * 22]], ink); poly([[X - 12, Y - s * 15], [X + 12, Y - s * 15], [X, Y + s * 16]], on ? rgb(240, 255, 210) : I); }
  for (const [id, s] of [['left', -1], ['right', 1]]) { const b = boxOf(id), X = b[0] + 20, Y = b[1] + 24, c = live && a.turn === s ? rgb(240, 255, 210) : I; for (let k = 0; k < 4; k++) arc(X - s * 6, Y + 8, 13 + k, s > 0 ? 0 : -80, s > 0 ? 80 : 0, c); poly([[X + s * 2, Y + 7], [X + s * 18, Y + 7], [X + s * 10, Y + 17]], c); }
  for (let i = 0; i < 4; i++) { const b = boxOf('g' + i), X = b[0] + 22, Y = b[1] + 16; glow(X, Y, 11, [ICE, LIME, GOLD, PINK][i], live && a.gear === i); for (let k = 0; k < i; k++) line(X - 5 + k * 5, Y - 4, X - 5 + k * 5, Y + 4, ink); if (!i) box(X - 2, Y - 2, 5, 5, ink); }
  const pad = (id, on, f) => { const b = boxOf(id), X = b[0] + b[2] / 2, Y = b[1] + b[3] / 2; disc(X, Y, 16, ink); arc(X, Y, 16, 0, 360, on ? LIME : rgb(142, 126, 190)); f(X, Y, on ? rgb(240, 255, 210) : I); };
  pad('square', a.square > 0, (x, y, c) => { box(x - 7, y - 7, 3, 14, c); box(x - 7, y - 7, 12, 3, c); poly([[x + 4, y - 11], [x + 4, y], [x + 10, y - 5]], c); });
  pad('home', live && a.h > TOP * .66, (x, y, c) => { const p = []; for (let i = 0; i < 10; i++) p.push(at(x, y, i % 2 ? 4 : 11, i * 36)); poly(p, live && a.h > TOP * .66 ? GOLD : c); });
  pad('beam', a.beam, (x, y, c) => { box(x - 5, y - 9, 10, 3, c); poly([[x - 3, y - 5], [x + 3, y - 5], [x + 9, y + 9], [x - 9, y + 9]], c); });
  pad('crop', a.circles.length && a.t - a.circles.at(-1).t < 1, (x, y, c) => { arc(x, y, 10, 0, 360, c); arc(x, y, 6, 0, 360, c); disc(x, y, 2, c); });
  pad('blur', a.blur, (x, y, c) => { for (let i = -10; i <= 10; i++) { const k = Math.round(Math.sqrt(100 - i * i) * .6); for (const j of [-k, k]) if ((i + j) & 1) dot(x + i, y + j, c); } for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 18 && (i + j) & 1) dot(x + i, y + j, c); });
  pad('hide', a.hide, (x, y, c) => { for (let g = 0; g < 360; g += 30) { const p = [x + Math.cos(g * RAD) * 11, y + Math.sin(g * RAD) * 6]; box(p[0], p[1], 2, 2, c); } });
  // the round map: you in the middle, the nose up
  const s = Math.sin(a.hdg * RAD), c = Math.cos(a.hdg * RAD), R = 48, k = R / 1000;
  round(a, 152, 308, R, (i, j, x, y) => { if (!live) return ink; const d = Math.hypot(i, j), sweep = (Math.atan2(i, -j) / RAD - now * 120 % 360 + 720) % 360; return cook(Math.abs(d - 16) < .6 || Math.abs(d - 32) < .6 ? [52, 92, 84] : sweep > 320 ? [28, 78, 62] : [14, 36, 44], x, y); });
  if (live) { const put = (X, Z, f) => { const dx = X - a.x, dz = Z - a.z, q = [(dx * c - dz * s) * k, -(dx * s + dz * c) * k], d = Math.hypot(...q); if (d > R - 4) { q[0] *= (R - 4) / d; q[1] *= (R - 4) / d; } f(152 + q[0], 308 + q[1]); }; put(BARN.x, BARN.z, (x, y) => box(x - 2, y - 2, 5, 5, GOLD)); for (const q of a.circles) put(q.x, q.z, (x, y) => arc(x, y, 3, 0, 360, rgb(198, 214, 118))); for (const q of a.cows) if (!q.aboard) put(q.x, q.z, (x, y) => disc(x, y, 1.8, PINK)); poly([[152, 302], [148, 312], [156, 312]], rgb(240, 255, 210)); }
  // the belly eye: straight down
  const reach = Math.max(34, a.h * .55 + 20) / R;
  round(a, 488, 308, R, (i, j, x, y) => { if (!live) return ink; const u = i * reach, v = -j * reach, q = field(a.x + u * c + v * s, a.z - u * s + v * c, reach * 220, a), lit = a.beam && Math.hypot(u, v) < 26 ? 1.7 : 1.05; return cook(q.map(t => t * lit), x, y); });
  if (live) { clip(441, 261, 95, 95); for (const q of a.cows) { if (q.aboard) continue; const dx = q.x - a.x, dz = q.z - a.z, X = 488 + (dx * c - dz * s) / reach, Y = 308 - (dx * s + dz * c) / reach; if (Math.hypot(X - 488, Y - 308) > R - 5) continue; const w = Math.min(44, 13 / reach / Math.max(.2, 1 - q.y / (a.h + 8))); stamp(COWT, X, Y + w * .3, Math.max(5, w), q.spin || q.i); } clip(); const q = near(a); arc(488, 308, 26 / reach + 2, 0, 360, q && q.d < 45 ? LIME : rgb(142, 126, 190), 3, 3); }
  if (a.aboard !== null) { box(476, 366, 24, 17, ink); stamp(COW, 488, 381, 18); }
  if (a.watched && Math.sin(now * 12) > 0) { disc(554, 268, 7, PINK); box(551, 266, 6, 5, ink); disc(554, 268, 1.5, rgb(255, 255, 255)); }
  if (ui.mark) { const b = boxOf(ui.mark); if (b) for (const o of [2, 3]) { const [x, y, w, h] = [b[0] - o, b[1] - o, b[2] + o * 2, b[3] + o * 2], q = Math.sin(now * 5) > -.3 ? rgb(255, 232, 48) : rgb(140, 120, 40); line(x, y, x + w, y, q); line(x, y + h, x + w, y + h, q); line(x, y, x, y + h, q); line(x + w, y, x + w, y + h, q); } }
}
export function draw(a, ui) {
  if (!HULL) hull(); const now = ui.now, high = clamp(a.h / TOP, 0, 1), box0 = [0, 0, VW, 236];
  if (a.gone) { const g = a.gone; for (let y = 0; y < 236; y++) for (let x = 0; x < VW; x++) px[y * W + x] = cook([8, 7, 20], x, y); clip(...box0); for (let i = 0; i < 260; i++) { const [p] = [hash(i, 4) * 360], r = (hash(i, 5) + g * (.4 + hash(i, 6))) % 1 * 380, q = at(320, 112, r, p), u = at(320, 112, r + 4 + g * 26, p); line(q[0], q[1], u[0], u[1], i % 5 ? rgb(196, 190, 255) : LIME); } clip(); }
  else if (ui.out) { outside(a, now, box0, { x: a.x - Math.sin(a.hdg * RAD) * 130, z: a.z - Math.cos(a.hdg * RAD) * 130, y: a.h + 34, hdg: a.hdg, hor: 92 - high * 50, cx: 320 }); }
  else outside(a, now, box0, { x: a.x, z: a.z, y: a.h + 4, hdg: a.hdg, hor: 104 - high * 46, cx: 320 + (a.square > 0 ? Math.sin(a.square * 40) * a.square * 14 : 0) });
  if (ui.out && !a.gone) { const y = 130 + Math.sin(now * 1.7) * 2 - (a.warm < 1 ? 0 : 6), ground = Math.min(236, 92 - high * 50 + (a.h + 34) * F / 130); clip(...box0); if (a.h < 70) for (let i = -70; i <= 70; i++) for (let j = -9; j <= 9; j++) if ((i / 70) ** 2 + (j / 9) ** 2 < 1 && bayer(i & 3, j & 3) < .6) dot(320 + i, Math.min(228, ground) + j, ink); if (a.beam) beamCone(320, y + 16, Math.max(y + 30, ground), 20, 58, now); for (const q of a.cows) if (a.beam && q.y > 0 && !q.aboard) stamp(COW, 320, Math.max(y + 34, ground - (ground - y - 24) * q.y / a.h), 26, Math.sin(q.spin) * .6); if (a.hide) { for (let g = 0; g < 360; g += 6) dot(320 + Math.cos(g * RAD) * 82, y + Math.sin(g * RAD) * 15, ICE); } else saucer(320, y, 1, now, a); clip(); }
  // the hull goes over everything that is not window
  for (let y = ui.out ? 222 : 0; y < VH; y++) for (let x = 0; x < VW; x++) { const v = HULL[y * VW + x]; if (v) px[y * W + x] = v; } if (ui.out) box(0, 220, VW, 3, rgb(142, 126, 190));
  if (!ui.out && !a.gone && a.beam) { clip(0, 150, VW, 70); for (let x = 60; x < 580; x++) for (let y = 188; y < 219; y++) if (Math.hypot((x - 320) / 308, (y - 112) / 106) < 1 && bayer(x, y) < (y - 186) / 60) dot(x, y, LIME); clip(); }
  if (a.snap && a.t - a.snap < .12 && !a.gone) { clip(0, 0, VW, 220); for (let y = 0; y < 220; y++) for (let x = 0; x < VW; x++) if (bayer(x, y) < .5 && (ui.out || Math.hypot((x - 320) / 308, (y - 112) / 106) < 1)) dot(x, y, rgb(255, 255, 255)); clip(); }
  panel(a, now, ui);
}
// the photograph the farmer sends to the newspaper
export function photo(blurry) { for (let y = 0; y < 90; y++) for (let x = 0; x < 150; x++) px[y * W + x] = cook(mix([40, 34, 80], [120, 92, 140], y / 90), x, y); clip(0, 0, 150, 90); disc(118, 20, 7, MOON); saucer(72, 44, .62, 1, { warm: 1, tilt: 9 }); box(0, 78, 150, 12, rgb(24, 40, 48)); clip(); const o = new Uint32Array(150 * 90); for (let y = 0; y < 90; y++) for (let x = 0; x < 150; x++) { if (!blurry) { o[y * 150 + x] = px[y * W + x]; continue; } const s = [0, 0, 0]; let n = 0; for (let j = -5; j <= 5; j += 2) for (let i = -9; i <= 9; i += 2) { const v = px[clamp(y + j, 0, 89) * W + clamp(x + i, 0, 149)]; s[0] += v & 255; s[1] += v >> 8 & 255; s[2] += v >> 16 & 255; n++; } o[y * 150 + x] = cook(s.map(v => v / n), x, y); } return o; }
