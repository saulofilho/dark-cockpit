// The Tomcat's glass and its needles: two green tubes, a sheet of glass with light on it, and a wall of small clocks.
import { C, rgb, clip, box, rim, line, thick, arc, at, disc, poly, text, tiny, dot, bayer } from '../gfx.js';
import * as P from './plane.js';
const { clamp, wrap, hdg360, RAD, FT, KT } = P;
export const GR = rgb(96, 255, 128), GD = rgb(34, 128, 62), GK = rgb(8, 30, 16), GB = rgb(16, 62, 32), INK = rgb(234, 236, 224), FACE = rgb(16, 18, 20), DIM = rgb(120, 126, 124), ORG = rgb(255, 128, 48);
export const HUD = [580, 24, 200, 188], EYE = [680, 64], DEG = 10, VDI = [598, 338, 164, 164], HSD = [598, 570, 164, 164], RANGES = [20, 40, 80, 160];
const three = v => String(Math.round(hdg360(v)) % 360).padStart(3, '0'), lerp = (t, v) => { for (let i = 1; i < t.length; i++) if (v <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * clamp((v - t[i - 1][0]) / (t[i][0] - t[i - 1][0]), 0, 1); return t.at(-1)[1]; };

// ---- the glass: everything on it floats over the world, at the true scale
export function hud(a) {
  const [X, Y, w, h] = HUD, [cx, cy] = EYE, cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD), rot = (u, v) => [cx + u * cs + v * sn, cy - u * sn + v * cs], m = a.mode, low = m === 'TO' || m === 'LDG', jx = a.buffet > .1 ? Math.sin(a.t * 60) * a.buffet : 0; clip(X + 6, Y + 6, w - 12, h - 10);
  for (let p = -90; p <= 90; p += 5) { const v = (a.pitch - p) * DEG; if (Math.abs(v) > 260) continue; if (p === 0) { const l = rot(-160, v), r = rot(160, v); line(l[0], l[1], r[0], r[1], GR); continue; } if (low && p % 10 || !low && p % 10) continue; for (const s of [-1, 1]) { const q = rot(s * 26, v), r = rot(s * 62, v), e = rot(s * 62, v + (p > 0 ? 5 : -5)); line(q[0], q[1], r[0], r[1], GD, p < 0 ? 5 : 0, 4); line(r[0], r[1], e[0], e[1], GD); if (s > 0) { const n = rot(72, v); tiny(Math.abs(p), n[0], n[1] - 2, GD, 1); } } }
  // your own wings, fixed
  for (const s of [-1, 1]) { line(cx + jx + s * 8, cy, cx + jx + s * 24, cy, GR); line(cx + jx + s * 8, cy, cx + jx + s * 8, cy + 5, GR); } dot(cx, cy, GR);
  for (let q = Math.ceil((a.hdg - 11) / 5) * 5; q <= a.hdg + 11; q += 5) { const x = cx + (q - a.hdg) * 5.4; line(x, 42, x, q % 10 ? 44 : 47, GR); if (q % 10 === 0) tiny(String(Math.round(hdg360(q) / 10) % 36).padStart(2, '0'), x, 34, GR, 1); } line(cx, 48, cx - 3, 53, GR); line(cx, 48, cx + 3, 53, GR);
  if (low) {
    const vs = clamp(P.vsFpm(a) / 1000, -2, 2), ay = v => cy + 26 - v * 22, r = P.ra(a); for (const v of [-2, -1, 0, 1, 2]) { box(604, ay(v), 3, 1, GR); tiny(v > 0 ? '+' + v : v, 600, ay(v) - 2, GR, 2); } line(609, ay(vs), 614, ay(vs) - 3, GR); line(609, ay(vs), 614, ay(vs) + 3, GR);
    if (r < 1500 && !(a.ground && !a.eng.length)) { const y = v => 150 - v * .062; for (let v = 0; v <= 1400; v += 200) box(752, y(v), v % 1000 ? 2 : 5, 1, GR); tiny('1', 764, y(1000) - 2, GR); tiny('0', 764, y(0) - 2, GR); line(750, y(r), 745, y(r) - 3, GR); line(750, y(r), 745, y(r) + 3, GR); }
  }
  if (m === 'LDG') {
    const g = P.groundVel(a), v = rot(clamp(wrap(g.trk - a.hdg), -9, 9) * DEG, (a.pitch - a.gamma) * DEG); if (!a.ground) { arc(v[0], v[1], 4, 0, 360, GR); line(v[0] - 10, v[1], v[0] - 5, v[1], GR); line(v[0] + 5, v[1], v[0] + 10, v[1], GR); line(v[0], v[1] - 8, v[0], v[1] - 5, GR);
      const ey = cy - clamp(P.units(a) - 15, -5, 5) * 7, ex = cx - 42; box(ex, ey - 13, 1, 27, GR); for (const d of [-13, 0, 13]) box(ex, ey + d, 6, 1, GR); }
    if (P.needles(a)) { const I = P.ils(a), x = cx - clamp(I.loc / 2, -1, 1) * 48, y = cy + clamp(I.gs / 2, -1, 1) * 48; line(x, cy - 34, x, cy + 34, GR); line(cx - 34, y, cx + 34, y, GR); }
  }
  if (m === 'A/A' || m === 'A/G') { const y = cy + (m === 'A/G' ? 50 : 0); line(cx - 12, y + 14, cx + 12, y + 14, GR); line(cx, y + 2, cx, y + 26, GR); arc(cx, y + 14, 18, 0, 360, GR, 1, 4); }
  if (a.wave && a.t * 4 % 1 < .6) { thick(cx - 30, cy + 16, cx + 30, cy + 76, GR); thick(cx + 30, cy + 16, cx - 30, cy + 76, GR); } clip();
}
// ---- vertical display: the same horizon, drawn on a tube
export function vdi(a) {
  const [X, Y, w, h] = VDI, cx = X + 82, cy = Y + 86, k = 2.6, cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD), rot = (u, v) => [cx + u * cs + v * sn, cy - u * sn + v * cs]; clip(X, Y, w, h);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const u = x - 82, v = y - 86, e = v * cs + u * sn - a.pitch * k, b = bayer(X + x >> 1, Y + y >> 1); let c = e < 0 ? (b < .16 ? GB : GK) : (b < .30 + Math.min(.35, e / 130) ? GB : GK); if (e > 2) { const z = 500 / e, lane = Math.floor((u * cs - v * sn) / e * 3 + 100); if (lane % 3 === 0 && (Math.floor(z * 2 + a.x / 90) & 1)) c = GB; } box(X + x, Y + y, 2, 2, c); }
  { const l = rot(-140, a.pitch * k), r = rot(140, a.pitch * k); thick(l[0], l[1], r[0], r[1], GR); } const st = a.mode === 'LDG' ? 5 : 10; for (let p = -90; p <= 90; p += st) { const v = (a.pitch - p) * k; if (!p || Math.abs(v) > 60) continue; const n = p % 10 ? 7 : 14, l = rot(-n, v), r = rot(n, v); line(l[0], l[1], r[0], r[1], GD); if (p % 10 === 0) { const t = rot(n + 8, v); tiny(Math.abs(p), t[0], t[1] - 2, GD, 1); } }
  box(X, Y, w, 21, GK); for (let q = Math.ceil((a.hdg - 34) / 5) * 5; q <= a.hdg + 34; q += 5) { const x = cx + (q - a.hdg) * 2.3; box(x, Y + 4, 1, q % 10 ? 3 : 5, GR); if (q % 10 === 0) tiny(String(Math.round(hdg360(q) / 10) % 36), x, Y + 12, GR, 1); } poly([[cx - 4, Y + 26], [cx + 4, Y + 26], [cx, Y + 20]], GR);
  const w1 = a.steer === 'MAN' ? a.crs : a.steer === 'DEST' ? P.toWp(a)?.brg : null; if (w1 !== null && w1 !== undefined) { const x = cx + clamp(wrap(w1 - a.hdg), -33, 33) * 2.3; poly([[x, Y + 18], [x + 4, Y + 22], [x, Y + 26], [x - 4, Y + 22]], GR); }
  for (const s of [-1, 1]) { box(s > 0 ? cx + 14 : cx - 34, cy, 21, 2, GR); box(cx + s * 14, cy, 2, 7, GR); box(s > 0 ? X + w - 20 : X + 4, cy, 16, 2, GD); } box(cx, cy, 2, 2, GR);
  for (const q of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const p = at(cx, cy, 74, 180 - q), r = at(cx, cy, q % 30 ? 70 : 66, 180 - q); line(p[0], p[1], r[0], r[1], GD); } const b = at(cx, cy, 64, 180 + clamp(a.bank, -65, 65)); if (Math.abs(a.bank) < 65) poly([[b[0] - 3, b[1] - 5], [b[0] + 3, b[1] - 5], [b[0], b[1] + 1]], GR);
  if (P.needles(a)) { const I = P.ils(a), x = cx - clamp(I.loc / 1.5, -1, 1) * 52, y = cy + clamp(I.gs / 1.5, -1, 1) * 46; thick(x, cy - 46, x, cy + 46, GR); thick(cx - 46, y, cx + 46, y, GR); }
  if (a.wave && a.t * 4 % 1 < .6) { thick(cx - 40, cy - 40, cx + 40, cy + 40, GR); thick(cx + 40, cy - 40, cx - 40, cy + 40, GR); } clip();
}
// ---- horizontal display: a compass seen from above
export function hsd(a) {
  const [X, Y, w, h] = HSD, cx = X + 82, cy = Y + 88, R = 58, T = P.tacan(a), W = P.toWp(a); box(X, Y, w, h, rgb(5, 14, 9)); clip(X, Y, w, h);
  for (let q = 0; q < 360; q += 5) { const t = q - a.hdg, p = at(cx, cy, R, t), r = at(cx, cy, q % 10 ? R - 3 : R - 6, t); line(p[0], p[1], r[0], r[1], GR); if (q % 30 === 0) { const n = at(cx, cy, R + 8, t), s = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[q]; s ? text(s, n[0] + 1, n[1] - 3, GR, 1) : tiny(q / 10, n[0], n[1] - 2, GR, 1); } } poly([[cx - 4, cy - R - 16], [cx + 4, cy - R - 16], [cx, cy - R - 10]], GR);
  line(cx - 9, cy, cx + 9, cy, GR); line(cx, cy - 7, cx, cy + 7, GR); line(cx - 4, cy + 6, cx + 4, cy + 6, GR);
  const head = (q, s) => { const t = q - a.hdg, p = at(cx, cy, R - 7, t), l = at(cx, cy, R - 15, t - 6), r = at(cx, cy, R - 15, t + 6); line(p[0], p[1], l[0], l[1], GR); line(p[0], p[1], r[0], r[1], GR); if (s) { const o = at(cx, cy, 26, t); line(l[0], l[1], o[0], o[1], GD); } }, bug = q => { const p = at(cx, cy, R + 2, q - a.hdg); rim(p[0] - 3, p[1] - 3, 7, 7, GR); };
  if (a.steer === 'TACAN' || a.steer === 'AWL') {
    text('RNG', X + 6, Y + 5, GR); text(T.nm.toFixed(T.nm < 99 ? 1 : 0), X + 6, Y + 15, GR); text('CRS', X + w - 6, Y + 5, GR, 2); text(three(a.crs), X + w - 6, Y + 15, GR, 2); head(T.brg, true); bug(a.hdgBug);
    const to = Math.abs(wrap(T.brg - a.crs)) < 90, d = clamp(wrap(to ? T.brg - a.crs : a.crs + 180 - T.brg) * (to ? 1 : -1), -6, 6) * 4, t = (a.crs - a.hdg) * RAD, r = (u, v) => [cx + u * Math.cos(t) + v * Math.sin(t), cy + u * Math.sin(t) - v * Math.cos(t)]; for (const q of [-24, -12, 12, 24]) { const p = r(q, 0); disc(p[0], p[1], 1, GD); } const p1 = r(d, -28), p2 = r(d, 28), s = to ? 1 : -1, t1 = r(d - 4, 20 * s), t2 = r(d + 4, 20 * s), tp = r(d, 28 * s); thick(p1[0], p1[1], p2[0], p2[1], GR); line(tp[0], tp[1], t1[0], t1[1], GR); line(tp[0], tp[1], t2[0], t2[1], GR);
  } else if (a.steer === 'DEST' && W) { head(W.brg, true); text('RNG', X + 6, Y + 5, GR); text(W.nm.toFixed(0), X + 6, Y + 15, GR); text('BRG', X + w - 6, Y + 5, GR, 2); text(three(W.brg), X + w - 6, Y + 15, GR, 2); text(a.t % 4 < 2 ? W.id : 'IN', cx, Y + h - 12, GR, 1); } else if (a.steer === 'MAN') { head(a.crs, true); text('CRS', X + w - 6, Y + 5, GR, 2); text(three(a.crs), X + w - 6, Y + 15, GR, 2); bug(a.hdgBug); } else text('NO LINK', cx, Y + h - 12, GD, 1);
  text('GS', X + 6, Y + h - 12, GD); text(Math.round(P.groundVel(a).gs), X + 20, Y + h - 12, GR); clip();
}
// ---- needles. A pointer is a white bar with a point
export const hand = (x, y, r, t, c = INK, tail = 0) => { const p = at(x, y, r, t), l = at(x, y, r * .72, t - 5), q = at(x, y, r * .72, t + 5), o = at(x, y, tail, t + 180); thick(o[0], o[1], p[0], p[1], c); poly([l, p, q], c); };
const tick = (x, y, r0, r1, t, c = INK) => { const p = at(x, y, r0, t), q = at(x, y, r1, t); line(p[0], p[1], q[0], q[1], c); };
export const KTS = [[60, 0], [80, 8], [100, 25], [120, 42], [150, 68], [200, 110], [300, 165], [400, 210], [500, 248], [600, 283], [700, 314], [850, 345]], RAS = [[0, 0], [100, 45], [200, 85], [300, 120], [400, 152], [600, 188], [800, 212], [1000, 232], [2000, 254], [3000, 275], [4000, 296], [5000, 318]], VVS = [[0, 0], [1000, 50], [2000, 90], [4000, 135], [6000, 168]];
export const DIALS = { vvi: [368, 392, 38], airspeed: [484, 392, 50], radalt: [364, 497, 47], altimeter: [484, 497, 49], stby: [874, 392, 42], bdhi: [872, 497, 48], gmeter: [992, 612, 42], clock: [992, 706, 40], oilL: [328, 592, 19], oilR: [378, 592, 19], nozL: [328, 644, 19], nozR: [378, 644, 19], hyd: [353, 712, 30], cabin: [634, 763, 15], brakep: [726, 763, 15] };
// the painted part of every dial, once
export function faces() {
  const [A, V, R, H, B, Q, K] = ['airspeed', 'vvi', 'radalt', 'altimeter', 'bdhi', 'gmeter', 'clock'].map(k => DIALS[k]);
  for (const [x, y, r] of Object.values(DIALS)) { disc(x, y, r + 3, rgb(4, 5, 6)); arc(x, y, r + 3, 200, 340, rgb(84, 90, 92)); disc(x, y, r, FACE); }
  for (let v = 80; v <= 200; v += 5) { const t = lerp(KTS, v); tick(A[0], A[1], 49, v % 10 ? 47 : 44, t); } for (const v of [8, 10, 12, 15, 20]) { const p = at(A[0], A[1], 37, lerp(KTS, v * 10)); tiny(v, p[0], p[1] - 2, INK, 1); } for (let v = 300; v <= 800; v += 100) { const p = at(A[0], A[1], 27, lerp(KTS, v)); tiny(v / 10, p[0], p[1] - 2, DIM, 1); tick(A[0], A[1], 35, 32, lerp(KTS, v), DIM); } tiny('KNOTS', A[0] - 13, A[1] - 26, INK, 1); tiny('X 10', A[0] - 13, A[1] - 20, INK, 1);
  for (const s of [-1, 1]) for (const v of [500, 1000, 1500, 2000, 3000, 4000, 5000, 6000]) { const t = 270 + s * lerp(VVS, v), big = v === 1000 || v === 2000 || v === 4000 || v === 6000; tick(V[0], V[1], 37, big ? 32 : 34, t); if (big) { const p = at(V[0], V[1], 26, t); tiny(v / 1000, p[0], p[1] - 2, INK, 1); } } tick(V[0], V[1], 37, 31, 270); tiny('0', V[0] - 25, V[1] - 2, INK, 1); tiny('CLIMB', V[0] + 4, V[1] - 13, DIM, 1); tiny('1000 FT/MIN', V[0] + 2, V[1] + 9, DIM, 1);
  for (let v = 0; v <= 400; v += 20) tick(R[0], R[1], 46, v % 100 ? 43 : 40, lerp(RAS, v)); for (const v of [500, 600, 700, 800, 900, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000]) tick(R[0], R[1], 46, v % 1000 && v % 200 ? 43 : 40, lerp(RAS, v)); for (const v of [100, 200, 300, 400, 600, 1000, 2000, 3000, 4000, 5000]) { const p = at(R[0], R[1], 32, lerp(RAS, v)); tiny(v, p[0], p[1] - 2, INK, 1); } tiny('RADAR ALT', R[0] + 1, R[1] - 16, INK, 1);
  for (let i = 0; i < 50; i++) tick(H[0], H[1], 48, i % 5 ? 45 : 42, i * 7.2); for (let i = 0; i < 10; i++) { const p = at(H[0], H[1], 36, i * 36); text(i, p[0] + 1, p[1] - 3, INK, 1); } tiny('ALT', H[0] + 13, H[1] - 17, INK, 1);
  for (let v = -5; v <= 10; v++) { const t = 270 + v * 20; tick(Q[0], Q[1], 41, v % 5 ? 37 : 34, t); if (v % 2 === 0) { const p = at(Q[0], Q[1], 29, t); tiny(Math.abs(v), p[0], p[1] - 2, INK, 1); } } tiny('G UNITS', Q[0] + 2, Q[1] + 11, DIM, 1);
  for (let i = 0; i < 60; i++) tick(K[0], K[1], 39, i % 5 ? 37 : 34, i * 6); for (let i = 1; i <= 12; i++) { const p = at(K[0], K[1], 28, i * 30); tiny(i, p[0], p[1] - 2, INK, 1); }
  for (const [k, n, top] of [['oilL', 'OIL', 10], ['oilR', 'OIL', 10], ['nozL', 'NOZ', 5], ['nozR', 'NOZ', 5]]) { const [x, y] = DIALS[k]; for (let i = 0; i <= top; i++) tick(x, y, 18, i % 5 ? 16 : 14, 220 + i / top * 280); tiny(n, x, y + 8, DIM, 1); if (n === 'OIL') arc(x, y, 17, 290, 402, GD); }
  { const [x, y] = DIALS.hyd; for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) { const t = 180 + s * (25 + i * 32); tick(x, y, 29, 25, t); if (i && i % 1 === 0) { const p = at(x, y, 20, t); tiny(i, p[0], p[1] - 2, INK, 1); } } tiny('COMB', x - 8, y + 16, DIM, 1); tiny('FLT', x + 9, y + 16, DIM, 1); tiny('HYD', x, y - 9, INK, 1); }
  for (const k of ['cabin', 'brakep']) { const [x, y] = DIALS[k]; for (let i = 0; i <= 10; i++) tick(x, y, 14, i % 5 ? 12 : 11, 210 + i * 30); }
}
const drum = (s, x, y, c = INK) => { box(x - 1, y - 1, s.length * 6 + 1, 9, C.black); text(s, x, y, c); };
export function needles(a) {
  const V = P.cas(a), M = P.mach(a), D = DIALS; let [x, y] = D.airspeed;
  // the Mach ring slides over the knots as the air gets thinner
  for (let m = 4; m <= 24; m += 1) { const k = P.casOf(m / 10 * P.isa(a.alt).a, a.alt) / KT; if (k < 215 || k > 840) continue; const t = lerp(KTS, k); tick(x, y, 49, m % 2 ? 46 : 43, t); if (m % 2 === 0) { const p = at(x, y, 38, t); tiny(m < 10 ? '.' + m : (m / 10).toFixed(1), p[0], p[1] - 2, INK, 1); } }
  { const p = at(x, y, 50, lerp(KTS, a.bug)); disc(p[0], p[1], 2, ORG); } hand(x, y, 44, lerp(KTS, Math.max(60, V))); disc(x, y, 16, FACE); arc(x, y, 16, 0, 360, rgb(50, 54, 56)); tiny('M', x - 9, y - 2, DIM, 1); tiny(M.toFixed(2).replace(/^0/, ''), x + 4, y - 2, INK, 1);
  [x, y] = D.vvi; const vs = P.vsFpm(a); hand(x, y, 33, 270 + Math.sign(vs) * lerp(VVS, Math.abs(vs))); disc(x, y, 3, rgb(60, 62, 62));
  [x, y] = D.radalt; const r = P.ra(a), off = r > 5000; box(x - 9, y + 13, 19, 9, off ? INK : C.black); if (off) tiny('OFF', x + 1, y + 15, C.black, 1); { const p = at(x, y, 47, lerp(RAS, a.low)); poly([at(x, y, 42, lerp(RAS, a.low)), at(x, y, 49, lerp(RAS, a.low) - 5), at(x, y, 49, lerp(RAS, a.low) + 5)], ORG); disc(p[0], p[1], 1, ORG); } disc(x - 17, y + 6, 3, !off && r < a.low ? C.red : rgb(70, 16, 12)); if (!off) hand(x, y, 40, lerp(RAS, r)); disc(x, y, 3, rgb(60, 62, 62));
  [x, y] = D.altimeter; const h = Math.max(0, P.altFt(a) + (a.qnh - 2992) * 10), hs = Math.floor(h / 100) % 10, d = [Math.floor(h / 10000) % 10, Math.floor(h / 1000) % 10]; box(x - 33, y - 7, 31, 13, INK); box(x - 32, y - 6, 29, 11, C.black); h < 10000 ? poly([[x - 32, y + 4], [x - 26, y - 6], [x - 32, y - 6]], INK) : text(d[0], x - 30, y - 4, INK); text(d[1], x - 21, y - 4, INK); box(x - 13, y - 6, 9, 11, INK); text(hs, x - 11, y - 4, C.black); drum((a.qnh / 100).toFixed(2), x + 6, y + 8); hand(x, y, 40, h % 1000 * .36); disc(x, y, 3, rgb(60, 62, 62));
  // standby horizon: a small ball
  [x, y] = D.stby; for (let j = -40; j <= 40; j++) for (let i = -40; i <= 40; i++) { if (i * i + j * j > 1600) continue; const e = j * Math.cos(a.bank * RAD) + i * Math.sin(a.bank * RAD) - clamp(a.pitch, -40, 40) * 1.1, u = i * Math.cos(a.bank * RAD) - j * Math.sin(a.bank * RAD), g = Math.round(e); dot(x + i, y + j, g === 0 ? INK : e < 0 ? (g % 11 === 0 && Math.abs(u) < 14 ? FACE : rgb(176, 184, 186)) : (g % 11 === 0 && Math.abs(u) < 14 ? INK : rgb(38, 42, 46))); } box(x - 26, y, 16, 2, ORG); box(x + 11, y, 16, 2, ORG); box(x, y, 2, 2, ORG); for (const q of [-60, -30, 0, 30, 60]) tick(x, y, 41, 37, q);
  // bearing and distance: the card turns, the top is where you go
  [x, y] = D.bdhi; const T = P.tacan(a); for (let q = 0; q < 360; q += 10) { tick(x, y, 47, q % 30 ? 44 : 41, q - a.hdg); if (q % 30 === 0) { const p = at(x, y, 34, q - a.hdg); tiny(q / 10, p[0], p[1] - 2, INK, 1); } } poly([[x - 4, y - 50], [x + 4, y - 50], [x, y - 44]], ORG); hand(x, y, 40, T.brg - a.hdg, INK, 30); { const p = at(x, y, 34, T.brg - a.hdg + 180); disc(p[0], p[1], 2, INK); } drum(String(Math.min(999, Math.round(T.nm))).padStart(3, '0'), x - 9, y + 10); disc(x, y, 2, rgb(60, 62, 62));
  [x, y] = D.gmeter; const gt = v => 270 + clamp(v, -5, 10) * 20; for (const v of [a.gMin, a.gMax]) { const p = at(x, y, 34, gt(v)); line(x, y, p[0], p[1], DIM); } hand(x, y, 36, gt(a.nz)); disc(x, y, 3, rgb(60, 62, 62));
  [x, y] = D.clock; const s = 8 * 3600 + 540 + a.t; hand(x, y, 20, s / 120); hand(x, y, 33, s / 10); const sp = at(x, y, 35, s % 60 * 6); line(x, y, sp[0], sp[1], ORG); disc(x, y, 2, INK);
  a.eng.forEach((e, i) => { const [ox, oy] = D[i ? 'oilR' : 'oilL'], [nx, ny] = D[i ? 'nozR' : 'nozL']; hand(ox, oy, 15, 220 + e.oil * 2.8); hand(nx, ny, 15, 220 + e.noz / 5 * 280); disc(ox, oy, 2, DIM); disc(nx, ny, 2, DIM); });
  [x, y] = D.hyd; const hy = i => a.eng[i].run ? 3 : a.eng[1 - i].run && !i ? 2.4 : 0; hand(x, y, 24, 180 + 25 + hy(0) * 32); hand(x, y, 24, 180 - 25 - hy(1) * 32); disc(x, y, 3, rgb(60, 62, 62));
  [x, y] = D.cabin; const ch = P.altFt(a) / 1000, ca = ch < 8 ? ch : ch < 23 ? 8 : 8 + (ch - 23) * .55; hand(x, y, 11, 210 + ca * 6); [x, y] = D.brakep; hand(x, y, 11, 210 + 270);
}
// ---- tapes: the scale is painted, the white bars grow
export const TAPES = { rpm: [412, 566, 44, 186], tit: [458, 566, 44, 186], ff: [504, 566, 44, 186], aoa: [506, 236, 42, 102], sweep: [812, 236, 42, 102] };
const SC = { rpm: [[0, 0], [60, 40], [70, 62], [80, 84], [90, 106], [100, 128], [110, 150]], tit: [[0, 0], [600, 20], [800, 52], [1000, 84], [1200, 116], [1400, 150]], ff: [[0, 0], [1000, 20], [2000, 40], [3000, 60], [4000, 80], [5000, 100], [9000, 125], [13000, 150]] };
const LBL = { rpm: [['0', 0], ['6', 60], ['7', 70], ['8', 80], ['9', 90], ['10', 100], ['11', 110]], tit: [['0', 0], ['6', 600], ['8', 800], ['10', 1000], ['12', 1200], ['14', 1400]], ff: [['0', 0], ['1', 1000], ['2', 2000], ['3', 3000], ['4', 4000], ['5', 5000], ['9', 9000], ['13', 13000]] };
export function tapeFaces() {
  for (const k in TAPES) { const [x, y, w, h] = TAPES[k]; box(x, y, w, h, rgb(4, 5, 6)); rim(x, y, w, h, rgb(66, 72, 74)); box(x + 2, y + 2, w - 4, h - 4, FACE); }
  for (const [k, n, u] of [['rpm', 'RPM', '% X10'], ['tit', 'TIT', '°C X100'], ['ff', 'FF', 'X1000']]) { const [x, y] = TAPES[k], b = y + 176; tiny(n, x + 22, y + 5, INK, 1); tiny(u.replace('°', ''), x + 22, y + 12, DIM, 1); const t = SC[k], top = t.at(-1)[0], st = k === 'rpm' ? 5 : k === 'tit' ? 100 : 500; for (let v = 0; v <= top; v += st) { if (k === 'rpm' && v < 60 && v % 20) continue; box(x + 13, b - lerp(t, v), 3, 1, INK); box(x + 29, b - lerp(t, v), 3, 1, INK); } for (const [s, v] of LBL[k]) tiny(s, x + 22, b - lerp(t, v) - 2, INK, 1); if (k !== 'ff') { const r = lerp(t, k === 'rpm' ? 107 : 1215); box(x + 4, b - 150, 2, 150 - r, C.red); box(x + 38, b - 150, 2, 150 - r, C.red); } }
  { const [x, y] = TAPES.aoa; tiny('AOA', x + 21, y + 5, INK, 1); for (let v = 0; v <= 30; v += 1) if (v % 5 === 0 || v % 1 === 0 && v % 2 === 0) box(x + 16, y + 97 - v * 2.8, v % 5 ? 4 : 6, 1, INK); for (const v of [0, 10, 20, 30]) tiny(v, x + 13, y + 95 - v * 2.8, INK, 2); for (const [v, c] of [[5, GR], [8.5, GR], [29, C.red]]) { const q = y + 97 - v * 2.8; poly([[x + 36, q - 2], [x + 36, q + 2], [x + 32, q]], c); } box(x + 31, y + 97 - 15 * 2.8 - 1, 8, 3, C.amber); }
  { const [x, y] = TAPES.sweep; tiny('SWEEP', x + 21, y + 5, INK, 1); for (let v = 20; v <= 68; v += 2) box(x + 16, sweepY(v), v % 10 ? 3 : 5, 1, INK); for (const v of [20, 30, 40, 50, 60, 68]) tiny(v, x + 24, sweepY(v) - 2, INK); }
}
export const sweepY = v => TAPES.sweep[1] + 15 + (v - 20) * 1.7;
export function tapes(a) {
  for (const k of ['rpm', 'tit', 'ff']) { const [x, y] = TAPES[k], b = y + 176; a.eng.forEach((e, i) => { const v = lerp(SC[k], { rpm: e.n, tit: e.tit, ff: e.ff }[k]); box(x + (i ? 34 : 7), b - v, 4, v, INK); }); }
  { const [x, y] = TAPES.aoa, v = P.units(a) * 2.8; box(x + 23, y + 97 - v, 4, v, INK); }
  { const [x, y] = TAPES.sweep, q = sweepY(P.program(P.mach(a))); poly([[x + 4, q - 3], [x + 4, q + 3], [x + 8, q]], ORG); box(x + 10, sweepY(P.sweepGoal(a)) - 1, 3, 95 + y - sweepY(P.sweepGoal(a)), DIM); box(x + 13, sweepY(a.sweep) - 1, 2, 95 + y - sweepY(a.sweep), INK); const w = { AUTO: 'A', MAN: 'M', BOMB: 'M' }[a.sweepMode]; box(x + 33, y + 38, 7, 34, C.black); tiny(w, x + 36.5, y + 42, INK, 1); [...(w === 'A' ? 'UTO' : 'AN')].forEach((c, i) => tiny(c, x + 36.5, y + 49 + i * 7, INK, 1)); }
}
