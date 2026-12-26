// The two radar tubes of the back seat, the small navigation tube, and a few clocks.
import { C, rgb, clip, box, rim, line, thick, arc, at, disc, poly, text, tiny, dot, bayer } from '../gfx.js';
import * as P from './plane.js';
import { INK, FACE, DIM } from '../f5/screens.js';
const { R, clamp, wrap, hdg360, RAD, NM, FT, KT } = P;
export { INK, FACE, DIM };
export const GR = rgb(112, 248, 120), GM = rgb(58, 164, 74), GD = rgb(28, 88, 42), GX = rgb(12, 40, 22), GB = rgb(4, 14, 9), HOTG = rgb(214, 255, 204);
export const DDD = [596, 134, 168, 166], TID = [680, 562, 138], ECMD = [1084, 452, 248, 178];
export const DIALS = { altimeter: [350, 424, 38], airspeed: [442, 424, 38], stby: [350, 512, 32], clock: [902, 404, 22], threat: [1008, 420, 38], bdhi: [1000, 512, 40] };
const p3 = v => String(Math.round(hdg360(v)) % 360).padStart(3, '0');

// ---- the wide panel's green window: sideways is angle; upwards is closing speed, or distance
export function ddd(a) {
  const [x, y, w, h] = DDD, r = a.rdr, on = P.tubes(a), X = az => x + w / 2 + az / 65 * (w / 2 - 12), Y = f => y + h - 18 - f * (h - 34); clip(x, y, w, h); for (let j = 0; j < h; j++) { const e = Math.max(0, Math.abs(j - h / 2) - 50) ** 1.5 * .22; box(x, y + j, w, 1, C.black); box(x + e, y + j, w - e * 2, 1, on ? GX : GB); }
  if (!on) { if (P.wcsOn(a) && a.t * 2 % 1 > .5) text('WAIT', x + w / 2, y + h / 2 - 3, GD, 1); return clip(); }
  const range = R.isPulse(r.mode) || a.t - r.chalT < 10, live = P.radarOn(a);
  for (const s of [-30, 30]) for (let k = 0; k <= 8; k++) { box(X(s) - (k % 2 ? 2 : 4), Y(k / 8), k % 2 ? 5 : 9, 1, GD); } line(X(-30), Y(0), X(-30), Y(1), GD); line(X(30), Y(0), X(30), Y(1), GD); line(X(-62), Y(0) + 3, X(62), Y(0) + 3, GD); for (let k = -6; k <= 6; k++) box(X(k * 10), Y(0) + 3, 1, k % 3 ? 3 : 5, GD);
  if (live) {
    // the sea: a carpet in pulse, a bright bar at zero speed when the filter is out
    if (R.isPulse(r.mode) && !r.stt && r.el < 1) { const near = a.alt / NM / Math.max(.03, Math.sin(Math.max(1.2, -r.el + 1.2) * RAD)); for (let i = 0; i < 260; i++) { const u = Math.sin(i * 91.7 + Math.floor(a.t * 3 + i * .01)) * 43758.5, f = (near + (u - Math.floor(u)) * (30 - r.el * 2)) / r.rng, v = Math.sin(i * 17.3) * 60; if (f < 1) box(X(v), Y(f), 2, 1, i % 3 ? GD : GM); } }
    if (R.flooded(a)) { const [lo, hi] = R.VCS[r.vc], f = (0 - lo) / (hi - lo); if (f > -.05 && f < 1.05) for (let i = 0; i < 700; i++) { const u = Math.sin(i * 12.99 + Math.floor(a.t * 6)) * 43758.5, v = u - Math.floor(u); dot(X(-62 + i % 125), Y(f) + (v - .5) * 26, v > .4 ? GR : GM); } }
    for (const e of r.echoes) { const f = R.frac(a, e), old = a.t - e.t; if (f < 0 || f > 1 || old > r.erase) continue; const c = old < 1 ? HOTG : old < r.erase * .5 ? GR : GM; box(X(e.az) - 4, Y(f), 9, 2, c); if (r.stt?.id === e.id) { rim(X(e.az) - 8, Y(f) - 6, 17, 14, GR); } }
    if (a.t - r.chalT < 10) for (const q of r.answers) { const f = q.nm / r.rng; if (f < 1) { box(X(q.az) - 6, Y(f) - 5, 13, 1, HOTG); box(X(q.az) - 6, Y(f) + 6, 13, 1, HOTG); } }
    const s = X(r.az); poly([[s - 3, y + h - 8], [s + 3, y + h - 8], [s, y + h - 13]], GR); if (r.stt) { const e = r.echoes.find(q => q.id === r.stt.id); if (e) { tiny('VC ' + Math.round(e.his), x + 14, y + 12, GR); } }
  } else tiny(a.ground ? 'NO TRANSMISSION' : P.warmUp(a) < 1 ? 'WARMING UP' : 'STANDBY', x + w / 2, y + h / 2, GM, 1);
  if (a.hcu.half && a.hcu.mode === 'RDR') { const gx = X(a.hcu.x * 65), gy = Y((a.hcu.y + 1) / 2); for (const s of [-1, 1]) { line(gx + s * 7, gy - 9, gx + s * 7, gy + 9, HOTG); box(gx + s * 7 - (s > 0 ? 3 : 0), gy - 9, 4, 1, HOTG); box(gx + s * 7 - (s > 0 ? 3 : 0), gy + 9, 4, 1, HOTG); } }
  if (range) { tiny(r.rng + ' NM', x + w - 14, y + 12, GM, 2); tiny('0', x + w - 14, Y(0) - 6, GM, 2); } else { const [lo, hi] = R.VCS[r.vc]; tiny('+' + hi, x + w - 14, y + 12, GM, 2); tiny(lo, x + w - 14, Y(0) - 6, GM, 2); const f = -lo / (hi - lo); for (let i = 0; i < 12; i++) box(X(-62 + i * 11), Y(f), 4, 1, GD); }
  clip();
}

// ---- the big round one: the map the computer keeps
const shape = (x, y, cls, up, c) => { const s = up ? -1 : 1; if (cls === 'FRIEND') arc(x, y, 6, up ? -90 : 90, up ? 90 : 270, c); else if (cls === 'HOST') { line(x - 6, y, x, y + s * 7, c); line(x + 6, y, x, y + s * 7, c); } else { line(x - 5, y, x - 5, y + s * 6, c); line(x + 5, y, x + 5, y + s * 6, c); line(x - 5, y + s * 6, x + 5, y + s * 6, c); } };
export function tid(a) {
  const [x, y, r] = TID, T = a.tid, on = P.tubes(a); disc(x, y, r, on ? GB : C.black); if (!on) { if (P.wcsOn(a)) text('WAIT', x, y - 3, a.t * 2 % 1 > .5 ? GD : GB, 1); return; } if (T.mode === 'TV') return tv(a);
  clip(x - r, y - r, r * 2, r * 2); const inside = (X, Y) => (X - x) ** 2 + (Y - y) ** 2 < (r - 5) ** 2, pt = p => [x + p[0] * r, y - p[1] * r], G = a.rdr, vec = (m, brg, d) => { const b = (brg - (T.mode === 'GND STAB' ? 0 : a.hdg)) * RAD; return [m[0] + Math.sin(b) * d, m[1] - Math.cos(b) * d]; }, L = (p, q, c, i, j) => { const n = 60; if (inside(...p) && inside(...q)) return line(...p, ...q, c, i, j); let s = null; for (let k = 0; k <= n; k++) { const m = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]; if (inside(...m)) { if (s) line(...s, ...m, !i || k % 4 < 2 ? c : GB); s = m; } else s = null; } };
  const nm = v => v * NM / (T.rng / 2 * NM) * r;
  if (T.mode === 'ATTK' || P.aligning(a) && a.ground) {
    // the attack picture: an artificial horizon and a steering dot
    const cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD), k = a.pitch * 3; L([x - 110 * cs + k * sn, y + k * cs + 110 * sn], [x + 110 * cs + k * sn, y + k * cs - 110 * sn], GM);
  }
  const know = P.knows(a), own = pt(R.ownAt(a));
  if (know && !P.aligning(a)) {
    if (inside(...own)) { arc(own[0], own[1], 3, 0, 360, GR); if (T.mode === 'GND STAB') L(own, vec(own, a.hdg, 12), GR); }
    if (P.radarOn(a)) { const v = R.volume(a), lim = G.stt ? null : R.limits(v), far = r * 2.4; if (lim) for (const z of lim) L(own, vec(own, a.hdg + z, far), GD, 1, 1); else { const q = R.target(a); if (q) L(own, pt(R.onTid(a, q)), GD, 1, 1); } }
    for (const s of R.symbols(a)) { const m = pt(s.at).map(Math.round); if (!inside(...m)) continue; const hk = T.hook?.k === s.k && T.hook.id === s.id, c = hk && a.t * 3 % 1 > .25 ? HOTG : hk ? GR : s.k === 'wp' ? GM : GR;
      if (s.k === 'wp') { if (s.id === 'HB') { arc(...m, 5, 0, 360, c); dot(...m, c); tiny('HB', m[0] + 8, m[1] - 2, c); } else { poly([[m[0] - 5, m[1] + 3], [m[0] + 5, m[1] + 3], [m[0], m[1] - 5]], GB); line(m[0] - 5, m[1] + 3, m[0] + 5, m[1] + 3, c); line(m[0] - 5, m[1] + 3, m[0], m[1] - 5, c); line(m[0] + 5, m[1] + 3, m[0], m[1] - 5, c); tiny(s.id, m[0] + 8, m[1] - 2, c); } if (hk) rim(m[0] - 9, m[1] - 9, 19, 19, c); continue; }
      shape(...m, s.cls, s.k === 'trk', c); dot(...m, c); if (hk) shape(...m, s.cls, s.k === 'trk', c), disc(...m, 2, c); if (s.old) { line(m[0] - 4, m[1] - 4, m[0] + 4, m[1] + 4, c); line(m[0] + 4, m[1] - 4, m[0] - 4, m[1] + 4, c); } if (s.mult) box(m[0] - 7, m[1] + 9, 15, 1, c); if (s.dna) box(m[0] - 9, m[1] + 2, 19, 2, c);
      if (T.show.VEC) L(m, vec(m, s.hdg, clamp(s.tas / KT * .04, 6, 26)), c); if (T.show.ALT && s.k === 'trk') tiny(Math.round(s.alt / FT / 10000), m[0] - 12, m[1] - 5, c); }
    if (R.tws(G) && P.radarOn(a) && !G.stt) { const k = G.tracks.filter(q => q.n > 1); if (k.length) { const c = pt(R.onTid(a, { x: k.reduce((s, q) => s + q.x, 0) / k.length, y: k.reduce((s, q) => s + q.y, 0) / k.length })); if (inside(...c) && k.length > 1) { line(c[0] - 2, c[1] - 2, c[0] + 2, c[1] + 2, GM); line(c[0] + 2, c[1] - 2, c[0] - 2, c[1] + 2, GM); } } }
    const g = P.toWp(a); if (g && T.mode !== 'ATTK' && inside(...own)) { const e = vec(own, g.brg, 16), f = vec(own, g.brg, 22); L(e, f, GR); }
  } else if (P.aligning(a) && a.ground) { const q = a.sys.align, w = 120, X = x - w / 2, Y = y + 24; line(X, Y, X + w, Y, GR); for (let i = 0; i <= 4; i++) box(X + i * w / 4, Y - 4, 1, 9, GR); poly([[X + w * .6, Y - 12], [X + w * .6 - 4, Y - 6], [X + w * .6 + 4, Y - 6]], GR); const c = X + w * q; line(c - 3, Y + 5, c, Y, HOTG); line(c + 3, Y + 5, c, Y, HOTG); line(c, Y, c, Y + 10, HOTG); text(P.link(a) || a.sys.nav !== 'CVA' ? a.sys.nav + ' ALIGN' : 'HS', x, y - 24, a.sys.nav === 'CVA' && !P.link(a) && a.t * 2 % 1 > .5 ? GD : GR, 1); text((a.alT = q * 4).toFixed(1), x, y - 8, GR, 1); }
  else if (!know) { text('NO POSITION', x, y - 4, GM, 1); }
  // words round the edge
  const [l, m] = R.readout(a), k = R.target(a), s = k && R.see(a, k); if (T.buf) text(R.PRE[Object.keys(R.PRE).find(q => R.PRE[q] === T.pre)] + ' ' + (T.sign < 0 ? '-' : '') + T.buf, x, y - r + 30, HOTG, 1); else { text(l, x - 8, y - r + 18, GR, 2); text(m, x + 8, y - r + 18, GR); }
  if (k && !T.buf) text((s.vc >= 0 ? 'VC +' : 'VC ') + Math.round(s.vc), x, y - r + 30, GM, 1); const v = R.volume(a), lay = R.layer(a, T.rng / 2); if (P.radarOn(a)) { tiny(lay[1], x - r + 14, y - 8, GR); text((v.el >= 0 ? '+' : '-') + Math.abs(v.el).toFixed(0).padStart(2, '0'), x - r + 14, y, GR); tiny(lay[0], x - r + 14, y + 10, GR); }
  text(P.insOk(a) ? 'IN' : a.sys.nav === 'AHRS' ? 'AH' : '--', x + r - 24, y + 14, GR, 1); text(p3(a.hdg), x + r - 22, y - 2, GR, 1); tiny(T.rng + ' NM', x, y + r - 16, GM, 1); if (T.hold) tiny('HOLD', x - 60, y + r - 40, GR, 1); if (P.testing(a)) { for (let i = 0; i < 6; i++) arc(x, y, 20 + i * 20, 0, 360, GR); }
  clip();
}
// a television camera with a very long lens
function tv(a) {
  const [x, y, r] = TID, c = R.camera(a), V = [[58, 92, 66], [86, 128, 92], [118, 164, 120], [150, 196, 148]].map(q => rgb(...q)), DK = rgb(18, 34, 24), MD = rgb(36, 62, 44); clip(x - r, y - r, r * 2, r * 2); if (!P.tvOn(a)) { text(P.wcsOn(a) && a.sys.tv === 'ON' ? 'WARMING' : 'TV OFF', x, y - 3, GM, 1); return clip(); }
  for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); for (let i = -w; i <= w; i++) dot(x + i, y + j, V[clamp(Math.floor(2.6 - j / r * .9 + Math.sin(i * .02 + a.t * .1) * .3 + bayer(i + 200, j + 200) - .5), 0, 3)]); }
  if (c && !c.off) { const S = c.size * r * 2, jx = Math.sin(a.t * 1.7) * 3, jy = Math.cos(a.t * 1.3) * 2, X = x + jx, Y = y + jy, kind = c.w.kind, b = c.w.bankTo || 0, W = S / 2; if (S < 10) { box(X - 1, Y, Math.max(2, S), 2, DK); } else {
    const wing = (z, k, t) => { for (const s of [-1, 1]) poly([[X, Y + z], [X + s * W, Y + z - k * W], [X + s * W, Y + z - k * W + Math.max(1, t * .3)], [X, Y + z + t]], DK); }, bx = (i, j, w, h, q = DK) => box(X + i * W, Y + j * W, Math.max(1, w * W), Math.max(1, h * W), q), ball = (i, j, k, q = DK) => disc(X + i * W, Y + j * W, Math.max(1, k * W), q);
    if (kind === 'airliner') { wing(W * .04, .1, W * .05); ball(0, 0, .11); bx(-.012, -.4, .024, .34); bx(-.3, -.05, .6, .015); for (const s of [-1, 1]) ball(s * .32, .06, .06); ball(0, .02, .07, MD); if (S > 90) { bx(-.012, -.4, .024, .14, V[3]); for (const s of [-1, 1]) ball(s * .32, .06, .03, V[1]); } }
    else if (kind === 'cargo') { wing(-W * .1, 0, W * .05); ball(0, 0, .13); bx(-.015, -.5, .03, .4); bx(-.32, -.5, .64, .025); for (const s of [-1, 1]) for (const k of [.28, .56]) { ball(s * k, -.05, .04); arc(X + s * k * W, Y - .05 * W, W * .1, 0, 360, MD); } }
    else if (kind === 'tomcat') { wing(0, 0, W * .06); bx(-.2, -.04, .4, .1); ball(0, -.07, .08); for (const s of [-1, 1]) { bx(s * .16 - .015, -.32, .03, .28); ball(s * .13, .03, .07); ball(s * .13, .03, .04, MD); } }
    else { wing(W * .03, -.06, W * .07); ball(0, 0, .13); ball(0, 0, .07, MD); bx(-.02, -.5, .04, .4); bx(-.4, .04, .8, .03); } } tiny((c.s.nm).toFixed(1) + ' NM', x, y + r - 22, DK, 1); }
  else text(c ? 'OUT OF VIEW' : a.sys.slave ? 'HOOK OR LOCK ONE' : 'NOT SLAVED', x, y - 24, DK, 1);
  for (const s of [-1, 1]) { line(x + s * 6, y, x + s * 20, y, DK); line(x, y + s * 6, x, y + s * 20, DK); } tiny(a.sys.fov === 'NAR' ? '10X' : '4X', x - 70, y - 90, DK, 1); clip();
}

// ---- the square tube on the right: compass, and the letters from the ship
export function ecmd(a) {
  const [x, y, w, h] = ECMD, q = a.sys; clip(x, y, w, h); box(x, y, w, h, GB); if (!q.pw) { box(x, y, w, h, C.black); return clip(); } const X = x + 84, Y = y + 92, r = 62; arc(X, Y, r, 0, 360, GM);
  for (let k = 0; k < 36; k++) { const t = k * 10 - a.hdg; line(...at(X, Y, r, t), ...at(X, Y, r - (k % 3 ? 4 : 7), t), GM); if (k % 3 === 0) { const p = at(X, Y, r - 13, t); tiny({ 0: 'N', 9: 'E', 18: 'S', 27: 'W' }[k] || k, p[0] + .5, p[1] - 2, GR, 1); } }
  line(X, Y - r - 5, X, Y - r + 3, HOTG); line(X, Y - 7, X, Y + 8, GR); line(X - 8, Y, X + 8, Y, GR); line(X - 3, Y + 7, X + 3, Y + 7, GR); const g = P.toWp(a), on = P.knows(a); if (g && on) { const t = g.brg - a.hdg, p = at(X, Y, r + 6, t); poly([p, at(X, Y, r - 1, t - 5), at(X, Y, r - 1, t + 5)], HOTG); }
  text('HDG ' + p3(a.hdg), x + 162, y + 12, GR); text(on && g ? 'TO  ' + g.id : 'TO  ---', x + 162, y + 28, GR); text(on && g ? 'BRG ' + p3(g.brg) : 'BRG ---', x + 162, y + 40, GR); text(on && g ? 'NM  ' + Math.round(g.nm) : 'NM  ---', x + 162, y + 52, GR); text('GS  ' + Math.round(P.F.groundVel(a.jet).gs), x + 162, y + 64, GR);
  rim(x + 158, y + 84, 84, 60, GD); tiny('FROM THE SHIP', x + 200, y + 89, GM, 1); if (!P.link(a)) tiny('NO LINK', x + 200, y + 112, GM, 1); else if (a.order) { const s = a.order.msg.split(' '); s.forEach((v, i) => text(v, x + 200, y + 100 + i * 11, HOTG, 1)); if (a.order.id) { const l = a.links[a.order.id]; if (l && on) { const d = Math.hypot(l.x - a.x, l.y - a.y) / NM; tiny(p3(Math.atan2(l.x - a.x, l.y - a.y) / RAD) + '° ' + Math.round(d) + ' NM', x + 200, y + 126, GR, 1); } } if (a.order.ans) tiny(a.order.ans, x + 200, y + 136, GR, 1); } else tiny('NOTHING NEW', x + 200, y + 112, GM, 1);
  text(a.pilot === 'FOLLOW' ? 'PILOT: STEERING' : a.pilot === 'JOIN' ? 'PILOT: JOINING' : a.pilot === 'BOAT' ? 'PILOT: LANDING' : a.pilot === 'HDG' ? `PILOT: ${p3(a.want.hdg)}° ${Math.round(a.want.alt / FT / 1000)}K ${a.want.kt}KT` : 'PILOT: ON DECK', x + 12, y + h - 13, GR); clip();
}

// ---- clocks
const tick = (x, y, r0, r1, t, c = INK) => line(...at(x, y, r0, t), ...at(x, y, r1, t), c), num = (s, x, y, r, t, c = INK) => { const p = at(x, y, r, t); tiny(s, p[0] + .5, p[1] - 2, c, 1); }, hand = (x, y, r, t, c = INK) => { thick(...at(x, y, -5, t), ...at(x, y, r, t), c); disc(x, y, 3, rgb(40, 44, 48)); };
const AS = v => clamp((v - 80) / 620, 0, 1) * 320 + 10;
export function faces() {
  for (const [x, y, r] of Object.values(DIALS)) { disc(x, y, r + 3, rgb(4, 5, 6)); arc(x, y, r + 3, 200, 340, rgb(84, 88, 90)); disc(x, y, r, FACE); } let [x, y, r] = DIALS.altimeter; for (let i = 0; i < 50; i++) tick(x, y, r - 1, i % 5 ? r - 3 : r - 6, i * 7.2); for (let i = 0; i < 10; i++) num(i, x, y, r - 11, i * 36); tiny('ALT', x, y - 14, DIM, 1);
  [x, y, r] = DIALS.airspeed; for (let v = 100; v <= 700; v += 20) tick(x, y, r - 1, r - (v % 100 ? 3 : 6), AS(v)); for (let v = 1; v <= 7; v++) num(v, x, y, r - 11, AS(v * 100)); tiny('KT X100', x, y + 14, DIM, 1); [x, y, r] = DIALS.clock; for (let i = 0; i < 12; i++) tick(x, y, r - 1, r - 4, i * 30); [x, y, r] = DIALS.bdhi; tiny('TACAN', x, y - 14, DIM, 1);
}
export function needles(a) {
  const pw = a.sys.pw; let [x, y, r] = DIALS.altimeter; const h = P.altFt(a); box(x - 16, y + 7, 33, 11, C.black); text(String(Math.round(h / 100) * 100).padStart(5, '0'), x + .5, y + 9, INK, 1); hand(x, y, r - 8, h % 1000 / 1000 * 360);
  [x, y, r] = DIALS.airspeed; hand(x, y, r - 8, AS(Math.max(80, P.cas(a)))); box(x - 11, y - 18, 23, 9, C.black); tiny('M' + P.mach(a).toFixed(2).slice(1), x + .5, y - 16, INK, 1);
  [x, y, r] = DIALS.stby; if (a.sys.caged || !pw) { disc(x, y, r - 2, rgb(60, 60, 60)); box(x - 12, y - 4, 25, 9, C.red); tiny('OFF', x + .5, y - 2, C.white, 1); } else { const cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD); for (let j = -r + 2; j < r - 1; j++) for (let i = -r + 2; i < r - 1; i++) if (i * i + j * j < (r - 3) ** 2) { const e = -(j * cs - i * sn) + a.pitch * 1.1; dot(x + i, y + j, Math.abs(e) < .7 ? C.white : e > 0 ? rgb(136, 144, 148) : rgb(30, 32, 34)); } } for (const s of [-1, 1]) box(x + (s > 0 ? 6 : -17), y, 12, 2, C.amber); dot(x, y, C.amber);
  [x, y, r] = DIALS.clock; const t = 9 * 3600 + a.t; hand(x, y, r - 11, t / 120); hand(x, y, r - 5, t / 10); line(x, y, ...at(x, y, r - 4, t * 6), C.red);
  [x, y, r] = DIALS.threat; disc(x, y, r - 1, GB); if (pw && a.sys.rwr) { arc(x, y, r - 4, 0, 360, GD); arc(x, y, 14, 0, 360, GD); const d = P.tacan(a); if (d.nm < 120 && !a.ground) { const p = at(x, y, clamp(d.nm / 120, .3, .85) * r, d.brg - a.hdg); arc(p[0], p[1], 6, 0, 360, GR); tiny('S', p[0] + .5, p[1] - 2, HOTG, 1); } line(x - 3, y, x + 3, y, GM); line(x, y - 3, x, y + 3, GM); }
  [x, y, r] = DIALS.bdhi; for (let k = 0; k < 36; k++) { const q = k * 10 - a.hdg; tick(x, y, r - 1, r - (k % 3 ? 3 : 6), q); if (k % 3 === 0) num({ 0: 'N', 9: 'E', 18: 'S', 27: 'W' }[k] || k, x, y, r - 11, q); } if (P.tacanOn(a)) { const d = P.tacan(a), q = d.brg - a.hdg; thick(...at(x, y, 17, q), ...at(x, y, r - 2, q), C.yel); thick(...at(x, y, 17, q + 180), ...at(x, y, r - 8, q + 180), C.yel); } box(x - 12, y - 5, 25, 11, C.black); text(P.tacanOn(a) ? String(Math.round(P.tacan(a).nm)).padStart(3, '0') : '---', x + .5, y - 3, INK, 1); poly([[x, y - r + 3], [x - 3, y - r - 2], [x + 3, y - r - 2]], C.white);
}
