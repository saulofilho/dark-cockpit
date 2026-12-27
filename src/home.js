// The way in: a door at dusk, the vestibule behind it, and five aeroplanes to choose from.
import { saucer } from './ufo/view.js';
import { px, W, rgb, clip, box, rim, line, disc, poly, text, dot, bayer } from './gfx.js';
const VW = 1120, VH = 460, CX = 560, D = { x: 478, y: 92, w: 164, h: 318, r: 26 }, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const HULL = [[38, 48, 70], [60, 74, 100], [92, 108, 134], [132, 148, 170], [176, 190, 204], [214, 222, 226]].map(c => rgb(...c)), NAVY = rgb(24, 44, 92), RED = rgb(206, 52, 40), WARM = rgb(255, 206, 132), INK = rgb(20, 24, 34), STEEL = rgb(168, 178, 188), LOW = rgb(84, 96, 114), YEL = rgb(255, 214, 64);
const shade = (ramp, v, x, y) => ramp[clamp(Math.floor(v * (ramp.length - 1) + bayer(x, y)), 0, ramp.length - 1)];
// a rectangle with round corners, one pixel at a time
const inside = (x, y, w, h, r, i, j) => { const u = Math.max(r - i, i - (w - 1 - r), 0), v = Math.max(r - j, j - (h - 1 - r), 0); return u * u + v * v <= r * r; };
const round = (x, y, w, h, r, f) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inside(x, y, w, h, r, i, j)) { const c = typeof f === 'number' ? f : f(i, j); if (c !== undefined) dot(x + i, y + j, c); } };
const ring = (x, y, w, h, r, c, n = 1) => round(x, y, w, h, r, (i, j) => inside(0, 0, w - 2 * n, h - 2 * n, Math.max(1, r - n), i - n, j - n) && i >= n && j >= n && i < w - n && j < h - n ? undefined : c);
const light = y => { const t = (y - 58) / 402; return clamp(t < .28 ? .55 + t * 1.6 : 1 - (t - .28) * 1.15, .06, 1); };

function outside() {
  const SKY = [[22, 26, 62], [46, 42, 92], [96, 62, 118], [176, 88, 112], [240, 140, 96]].map(c => rgb(...c));
  for (let y = 0; y < 62; y++) for (let x = 0; x < VW; x++) dot(x, y, shade(SKY, y / 62, x, y)); for (let i = 0; i < 60; i++) dot(i * 197 % VW, i * 31 % 30, rgb(220, 220, 240));
  for (let y = 56; y < VH; y++) for (let x = 0; x < VW; x++) dot(x, y, shade(HULL, light(y), x, y)); box(0, 56, VW, 1, rgb(250, 190, 150));
  // paint, seams and rivets
  for (let y = 268; y < 292; y++) for (let x = 0; x < VW; x++) dot(x, y, y > 283 && y < 287 ? RED : bayer(x, y) < .25 ? rgb(38, 62, 116) : NAVY);
  for (const x of [70, 226, 382, 738, 894, 1050]) { for (let y = 60; y < VH; y++) { dot(x, y, shade(HULL, light(y) - .22, x, y)); if (y % 7 === 0) { dot(x - 4, y, LOW); dot(x + 4, y, LOW); } } } for (const y of [98, 342]) for (let x = 0; x < VW; x++) { dot(x, y, shade(HULL, light(y) - .2, x, y)); if (x % 7 === 0) dot(x, y + 4, LOW); }
  for (let x = CX - 540; x < VW; x += 52) if (Math.abs(x + 14 - CX) > 128) { ring(x - 4, 184, 36, 52, 14, HULL[4], 2); round(x, 188, 28, 44, 11, (i, j) => (x / 52 | 0) % 4 === 1 && j < 20 ? rgb(206, 200, 184) : bayer(i, j) < .5 - j / 90 ? rgb(255, 226, 164) : WARM); ring(x, 188, 28, 44, 11, INK); }
  text('PR-DRK', 1000, 312, NAVY, 0, 3); text('PR-DRK', 60, 312, NAVY, 0, 3);
  // the frame of the door
  ring(D.x - 9, D.y - 9, D.w + 18, D.h + 18, D.r + 8, HULL[2], 7); ring(D.x - 2, D.y - 2, D.w + 4, D.h + 4, D.r + 2, INK, 2);
}
function stairs() {
  box(0, 412, VW, VH - 412, rgb(28, 32, 42)); for (let x = 0; x < VW; x++) for (let y = 418; y < VH; y++) if ((x + y * 2) % 12 === 0 && y % 3 === 0) dot(x, y, rgb(52, 58, 72)); box(0, 412, VW, 2, rgb(90, 100, 116)); for (let x = CX - 110; x < CX + 110; x++) for (let y = 414; y < 419; y++) dot(x, y, (x + y) % 16 < 8 ? YEL : INK);
}
function leaf() {
  round(D.x, D.y, D.w, D.h, D.r, (i, j) => { const y = D.y + j, x = D.x + i; if (y > 267 && y < 292) return y > 283 && y < 287 ? RED : NAVY; return shade(HULL, light(y) + (i < 4 ? .12 : i > D.w - 5 ? -.2 : 0), x, y); }); ring(D.x + 7, D.y + 7, D.w - 14, D.h - 14, D.r - 6, HULL[2]);
  for (let j = 24; j < D.h - 20; j += 9) for (const x of [D.x + 12, D.x + D.w - 13]) dot(x, D.y + j, LOW);
  ring(CX - 20, 132, 40, 52, 16, HULL[4], 3); round(CX - 16, 136, 32, 44, 12, (i, j) => i + j > 26 && i + j < 32 ? rgb(255, 240, 208) : bayer(i, j) < .5 - j / 90 ? rgb(255, 226, 164) : WARM); ring(CX - 16, 136, 32, 44, 12, INK);
}
const lever = t => { const x = CX + 8, y = 226, an = -t * 1.05; round(CX - 34, 206, 68, 40, 7, rgb(58, 68, 86)); ring(CX - 34, 206, 68, 40, 7, INK); for (let k = -4; k < 5; k++) { const p = (u, v) => [x + Math.cos(an) * u - Math.sin(an) * v, y + Math.sin(an) * u + Math.cos(an) * v], a = p(0, k), b = p(-36, k); line(a[0], a[1], b[0], b[1], k < -2 ? rgb(255, 255, 255) : k > 2 ? LOW : STEEL); } disc(x, y, 7, LOW); disc(x, y, 5, STEEL); disc(x, y, 2, INK); };
const signs = L => { const s = [['LIFT TO OPEN', 'LEVANTE PARA ABRIR'][L]]; text(s[0], CX, 252, RED, 1); poly([[CX - 48, 206], [CX - 42, 216], [CX - 54, 216]], RED); box(CX - 49, 216, 3, 18, RED); };
// what waits behind it: a warm vestibule, and at the end of it a dark cockpit
function vestibule(t) {
  const { x, y, w, h, r } = D, P = (u, v, k) => [CX + u * k, 238 + v * k], WALL = [[96, 72, 62], [150, 116, 92], [206, 170, 130], [240, 214, 172]].map(c => rgb(...c)), CARPET = [[16, 26, 52], [30, 48, 88], [48, 72, 120]].map(c => rgb(...c));
  round(x, y, w, h, r, (i, j) => { const u = x + i - CX, v = y + j - 238, k = Math.max(Math.abs(u) / 82, v < 0 ? -v / 146 : v / 172, .5), d = (k - .5) / .5, X = x + i, Y = y + j; if (k <= .5) return shade(WALL, .52 - v / 500, X, Y); if (v < 0 && k === -v / 146) return shade([WALL[1], WALL[2], WALL[3], rgb(255, 246, 220)], .45 + d * .5, X, Y); if (v > 0 && k === v / 172) return Math.abs(Math.abs(u) / k - 62) < 3 && (d * 20 | 0) % 2 ? rgb(140, 255, 170) : shade(CARPET, .25 + d * .6, X, Y); return shade(WALL, .3 + d * .55, X, Y); });
  const q = P(-21, -48, 1), hh = 134; box(q[0] - 3, q[1] - 3, 48, hh + 3, rgb(120, 90, 72)); box(q[0], q[1], 42, hh, rgb(8, 10, 16));
  // the windshield, the glareshield, and small lights that are alive
  for (let j = 0; j < 26; j++) for (let i = 0; i < 38; i++) if (Math.abs(i - 19) > 0 && i > 5 - j / 5) dot(q[0] + 2 + i, q[1] + 18 + j, shade([rgb(26, 28, 66), rgb(110, 66, 118), rgb(240, 140, 96)], j / 26, i, j)); box(q[0], q[1] + 44, 42, 5, INK);
  const g = [rgb(64, 232, 72), rgb(56, 208, 248), rgb(248, 104, 240), YEL]; for (const [i, sx] of [2, 11, 23, 32].entries()) { box(q[0] + sx, q[1] + 52, 8, 9, rgb(18, 34, 48)); box(q[0] + sx + 1, q[1] + 53 + i % 2, 6, 3, i % 2 ? rgb(20, 30, 40) : rgb(46, 130, 210)); dot(q[0] + sx + 2, q[1] + 58, g[i]); dot(q[0] + sx + 5, q[1] + 58, g[(i + 1) % 4]); } for (let i = 0; i < 26; i++) if ((i * 7 + Math.floor(t * 1.5 + i)) % 5) dot(q[0] + 4 + i * 13 % 35, q[1] + 66 + i * 5 % 40, g[i % 4]); round(q[0] + 2, q[1] + 72, 13, 62, 4, rgb(24, 28, 38)); round(q[0] + 27, q[1] + 72, 13, 62, 4, rgb(24, 28, 38));
}
let hull, door;
export function paint() { clip(0, 0, VW, VH); outside(); stairs(); hull = px.slice(0, W * VH); box(0, 0, VW, VH, 0); leaf(); door = px.slice(0, W * VH); }
// p: 0 shut, 1 lever up, 2 pushed out, 3 slid away
export function doorway(p, t, L) {
  px.set(hull); clip(0, 0, VW, VH); const up = ease(p), out = ease(p - 1), off = ease(p - 2), dx = Math.round(-out * 5 - off * 170), dy = Math.round(out * 3); if (p > 1) vestibule(t);
  if (p <= 1) { round(D.x, D.y, D.w, D.h, D.r, (i, j) => door[(D.y + j) * W + D.x + i]); lever(up); signs(L); return; }
  const n = Math.round(out * 7); round(D.x + dx + n, D.y + dy + n, D.w, D.h, D.r, (i, j) => (i + j) % 2 ? INK : undefined); round(D.x + dx, D.y + dy, D.w, D.h, D.r, (i, j) => door[(D.y + j) * W + D.x + i]);
  const keep = px.slice(200 * W, 265 * W); lever(1); signs(L); const s = px.slice(200 * W, 265 * W); px.set(keep, 200 * W); round(CX - 34 + dx, 206 + dy, 68, 40, 7, (i, j) => s[(6 + j) * W + CX - 34 + i]);
}

// ---- every one of them, from the side. Every picture is 300 by 100
const WHITE = rgb(226, 232, 232), GREY = rgb(150, 162, 172), DARK = rgb(70, 80, 92), GLASS = rgb(30, 44, 66), GROUND = rgb(30, 38, 46);
const tube = (x0, x1, y, r, nose, tail, c, lo) => { for (let x = x0; x <= x1; x++) { const a = clamp((x - x0) / nose, 0, 1), b = clamp((x1 - x) / tail, 0, 1), up = r * Math.sqrt(1 - (1 - a) ** 2), dn = up * b, top = b < 1 ? up * (.55 + .45 * b) : up; for (let j = -Math.round(top); j <= dn * (b < 1 ? 1.4 * b - .4 * b * b : 1); j++) dot(x, y + j, j > r * .35 + bayer(x, j) * 3 ? lo : c); } };
const wheel = (x, y) => { box(x - 1, y - 8, 2, 8, GREY); disc(x, y, 3, INK); dot(x, y, GREY); }, windows = (x0, x1, y, st = 5) => { for (let x = x0; x < x1; x += st) box(x, y, 2, 3, GLASS); }, pod = (x, y, w, h) => { round(x, y, w, h, 4, (i, j) => j > h * .6 ? DARK : i < 3 ? STEEL : GREY); };
const liner = ({ x0, x1, r, tail, wing, eng, stripe, fin, n = 5 }) => { const y = 52; poly([[x1 - 44, y - r + 2], [x1 - 16, y - r - tail], [x1 - 2, y - r - tail], [x1 - 10, y - r + 6]], fin); tube(x0, x1, y, r, 20, 74, WHITE, GREY); if (stripe) box(x0 + 8, y + 4, x1 - x0 - 48, 2, stripe); windows(x0 + 30, x1 - 52, y - 4, n); poly([[x0 + 5, y - 5], [x0 + 12, y - 9], [x0 + 15, y - 9], [x0 + 15, y - 5]], GLASS); poly([[x1 - 30, y - 3], [x1 + 6, y - 9], [x1 + 8, y - 6], [x1 - 12, y + 1]], GREY); poly([[wing, y + 6], [wing + 30, y + 6], [wing + 72, y + 1], [wing + 66, y - 1], [wing + 34, y + 2]], DARK); wheel(x0 + 26, 82); wheel(wing + 36, 82); wheel(wing + 43, 82); eng(y); };
export const PICTURES = {
  a320: () => liner({ x0: 34, x1: 262, r: 12, tail: 26, wing: 122, fin: rgb(32, 88, 170), stripe: 0, eng: y => pod(118, y + 9, 32, 14) }),
  b738: () => { liner({ x0: 28, x1: 268, r: 12, tail: 27, wing: 126, fin: rgb(196, 54, 44), stripe: rgb(196, 54, 44), eng: y => { pod(112, y + 10, 36, 13); box(115, y + 22, 28, 1, DARK); } }); poly([[222, 42], [238, 34], [244, 34], [236, 44]], rgb(196, 54, 44)); poly([[196, 52], [199, 38], [202, 38], [201, 52]], rgb(196, 54, 44)); },
  e190: () => liner({ x0: 48, x1: 250, r: 10, tail: 24, wing: 126, n: 6, fin: rgb(34, 132, 92), stripe: rgb(34, 132, 92), eng: y => pod(122, y + 8, 28, 13) }),
  f14: () => {
    poly([[214, 40], [226, 14], [240, 14], [246, 42]], GREY); poly([[222, 40], [232, 18], [238, 18], [240, 40]], DARK); poly([[24, 55], [60, 46], [84, 38], [118, 37], [160, 42], [250, 44], [262, 50], [262, 58], [240, 62], [124, 66], [70, 61], [40, 58]], GREY); poly([[124, 56], [240, 55], [262, 58], [240, 62], [124, 66]], DARK); poly([[70, 44], [82, 35], [106, 33], [126, 38], [128, 42]], GLASS); line(82, 36, 104, 34, WHITE); line(97, 34, 97, 42, GREY); poly([[134, 46], [216, 50], [210, 54], [150, 52]], rgb(186, 196, 200)); poly([[212, 54], [270, 58], [266, 61], [226, 60]], GREY); box(262, 50, 7, 8, INK); wheel(84, 82); box(83, 62, 3, 18, GREY); wheel(186, 82); box(185, 62, 3, 18, GREY); disc(228, 26, 3, RED);
  },
  rio: () => { PICTURES.f14(); poly([[104, 35], [106, 33], [126, 38], [128, 42], [104, 42]], rgb(74, 214, 120)); for (const r of [7, 13, 19]) for (let k = -r; k <= r; k++) if (Math.abs(k) < r * .7) dot(Math.round(23 - Math.sqrt(r * r - k * k)), 55 + k, rgb(74, 214, 120)); },
  a29: () => {
    const G1 = rgb(92, 112, 84), G2 = rgb(58, 76, 66); poly([[206, 44], [222, 18], [236, 18], [242, 46]], G2); tube(56, 246, 50, 11, 26, 104, G1, G2); poly([[50, 46], [58, 42], [58, 58], [50, 54]], RED); poly([[104, 41], [116, 29], [142, 27], [160, 32], [172, 42]], GLASS); line(116, 30, 142, 28, WHITE); line(132, 28, 132, 41, G2); poly([[214, 44], [252, 41], [254, 44], [230, 48]], G2); poly([[108, 58], [158, 57], [172, 60], [116, 63]], G2); box(74, 52, 12, 4, INK); for (let j = 18; j < 82; j++) if (bayer(54, j) < .6) box(52, j, 2, 1, STEEL); wheel(82, 82); box(81, 60, 3, 20, GREY); wheel(142, 82); box(141, 62, 3, 18, GREY); disc(190, 50, 4, rgb(240, 200, 60)); disc(190, 50, 2, rgb(40, 90, 170));
  },
  f5: () => {
    const G1 = rgb(118, 136, 140), G2 = rgb(74, 92, 98), G3 = rgb(150, 168, 168); poly([[208, 46], [226, 16], [242, 16], [246, 46]], G1); poly([[232, 46], [238, 18], [242, 16], [246, 46]], G2); line(14, 54, 40, 53, G3); poly([[34, 54], [62, 48], [92, 43], [200, 42], [262, 48], [264, 58], [200, 63], [96, 62], [58, 58]], G1); poly([[58, 57], [264, 55], [264, 58], [200, 63], [96, 62]], G2); poly([[78, 44], [90, 36], [106, 34], [124, 38], [134, 43]], GLASS); line(90, 36, 106, 34, WHITE); line(98, 35, 98, 43, G2); poly([[118, 49], [126, 48], [126, 58], [118, 57]], INK); poly([[136, 54], [212, 53], [204, 57], [150, 57]], G3); poly([[220, 56], [258, 57], [254, 60], [232, 59]], G3); box(262, 49, 8, 8, INK); box(116, 53, 2, 1, INK); wheel(84, 82); box(83, 60, 3, 20, GREY); wheel(172, 82); box(171, 61, 3, 19, GREY); disc(190, 49, 4, rgb(240, 200, 60)); disc(190, 49, 2, rgb(40, 90, 170)); box(100, 47, 12, 2, RED);
  },
  m3: () => {
    const G1 = rgb(140, 152, 160), G2 = rgb(88, 100, 112), G3 = rgb(176, 188, 192); poly([[176, 44], [222, 12], [238, 12], [246, 46]], G1); poly([[230, 45], [234, 14], [238, 12], [246, 46]], G2); line(18, 53, 44, 52, G3); poly([[36, 53], [66, 46], [96, 41], [200, 41], [258, 45], [264, 49], [264, 57], [200, 62], [96, 61], [60, 58]], G1); poly([[60, 57], [264, 54], [264, 57], [200, 62], [96, 61]], G2); poly([[78, 44], [90, 35], [106, 33], [122, 37], [130, 41]], GLASS); line(90, 35, 106, 33, WHITE); line(100, 34, 100, 42, G2);
    poly([[122, 46], [132, 45], [132, 60], [122, 58]], INK); poly([[114, 52], [124, 47], [124, 57]], G3); poly([[134, 55], [240, 53], [244, 57], [160, 60]], G3); box(240, 53, 5, 4, G2); box(262, 48, 8, 10, INK); wheel(92, 82); box(91, 60, 3, 20, GREY); wheel(184, 82); box(183, 61, 3, 19, GREY); disc(152, 48, 4, rgb(240, 200, 60)); disc(152, 48, 2, rgb(40, 90, 170)); poly([[204, 25], [222, 12], [238, 12], [240, 25]], rgb(40, 132, 84));
  },
  ufo: () => { for (let y = 58; y < 92; y++) { const r = 14 + (y - 58) * .9; for (let x = Math.round(150 - r); x < 150 + r; x++) if ((x + y) % 2 === 0) dot(x, y, rgb(178, 255, 92)); } saucer(150, 46, 1, 1, { warm: 1, tilt: -5 }); },
};
export function side(id) { clip(0, 0, 300, 100); for (let y = 0; y < 100; y++) for (let x = 0; x < 300; x++) dot(x, y, y < 85 ? shade([rgb(20, 28, 54), rgb(46, 46, 92), rgb(104, 68, 116), rgb(206, 112, 104)], y / 110, x, y) : y === 85 ? rgb(90, 100, 110) : GROUND); for (let x = 4; x < 300; x += 40) box(x, 92, 22, 2, rgb(200, 200, 190)); PICTURES[id](); const o = new Uint32Array(30000); for (let y = 0; y < 100; y++) o.set(px.subarray(y * W, y * W + 300), y * 300); clip(); return o; }
export { VW, VH };
