// How the aeroplanes fly over the map: a short model, the same for all, with each one's own speeds. The cockpits have the real thing.
import { floor, strip, kindAt, topAt, RUNWAYS, PLACES, K, X0, Y0, NX, NY, T } from './land.js';
export const RAD = Math.PI / 180, KT = .51444, G = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = d => ((d + 540) % 360 + 360) % 360 - 180;
// stall and top speed in knots, push in m/s², how fast it rolls, how far it leans
export const TYPES = { a320: ['Airbus A320', 108, 340, 3.4, 22, 35], b738: ['Boeing 737-800', 112, 340, 3.4, 22, 35], e190: ['Embraer E190', 104, 330, 3.5, 25, 38], a29: ['A-29 Super Tucano', 78, 300, 4, 60, 60], f14: ['F-14A Tomcat', 105, 560, 6.5, 70, 65], f5: ['F-5E Tiger II', 118, 540, 6, 90, 65], m3: ['Mirage III', 125, 560, 6.5, 90, 65] };
export const STARTS = ['bay', 'sdu', 'gig', 'final'];
export function make(id = 'a29', start = 'bay') {
  const [name, vs, vmax, push, roll, lean] = TYPES[id], a = { id, name, vs: vs * KT, vmax: vmax * KT, push, rollRate: roll, lean, t: 0, x: 0, y: 0, z: 0, v: 0, hdg: 0, pitch: 0, gamma: 0, bank: 0, thr: 0, stick: { x: 0, y: 0 }, brake: false, ground: false, over: '', gear: 1, told: null, start, tour: false, seen: [], edge: 0 };
  const put = (r, u) => { a.x = r.x + r.ux * u; a.y = r.y + r.uy * u; a.hdg = r.hdg; };
  if (start === 'sdu' || start === 'gig') { const r = RUNWAYS[start === 'sdu' ? 0 : 1]; put(r, -r.len / 2 + 60); a.z = 4; a.ground = true; } else if (start === 'final') { put(RUNWAYS[1], -RUNWAYS[1].len / 2 - 5200); a.z = 4 + 5500 * Math.tan(3 * RAD); a.v = a.vs * 1.32; a.gamma = -3; a.thr = .34; a.pitch = need(a) - 3; }
  else { a.x = 6500; a.y = -6900; a.z = 430; a.hdg = 306; a.v = Math.min(a.vs * 2.1, a.vmax * .62); a.thr = .52; a.gear = 0; a.pitch = need(a); } a.trim = a.thr; return a;
}
// the nose angle that just holds the height at this speed
export const need = a => clamp(10.5 * (a.vs / Math.max(a.v, 20)) ** 2 / Math.cos(clamp(a.bank, -70, 70) * RAD) - 1.5, -1, 16);
export const agl = a => a.z - floor(a.x, a.y), kt = a => a.v / KT, ft = a => a.z / .3048, climb = a => a.v * Math.sin(a.gamma * RAD) / .3048 * 60;
export const slow = a => !a.ground && a.v < a.vs * 1.12;
export function step(a, dt) {
  if (a.over) return; a.t += dt; const s = a.stick, h = agl(a); if (a.tour && !a.ground && !a.job) guide(a); if (a.tour && a.ground && !a.job) roll(a);
  const wantGear = a.ground || h < 320 && (a.v < a.vs * 1.75 || a.dead); a.gear = clamp(a.gear + (wantGear ? dt : -dt) / 3, 0, 1);
  const drag = a.push * (a.v / a.vmax) ** 2 + .55 * (a.vs / Math.max(a.v, 25)) ** 2 * (a.ground ? .1 : 1) + a.gear * .25 * (a.v / a.vs / 1.3) ** 2, acc = a.dead ? 0 : a.push * a.thr;
  if (a.ground) {
    const stop = a.brake ? 4.2 : .12; a.v = Math.max(0, a.v + (acc - drag - (a.v > .1 ? stop : 0)) * dt); if (a.v < .3 && (a.brake || a.thr < .05)) a.v = 0; a.hdg += s.x * clamp(a.v / 6, 0, 1) * clamp(22 - a.v * .3, 1.5, 20) * dt; a.pitch = clamp(a.pitch + (a.v > a.vs * .95 && s.y > .1 ? 5 * s.y : -4) * dt, 0, 12); a.bank *= Math.exp(-dt * 6); a.gamma = 0;
    a.x += Math.sin(a.hdg * RAD) * a.v * dt; a.y += Math.cos(a.hdg * RAD) * a.v * dt; const k = kindAt(a.x, a.y), on = strip(a.x, a.y, 30); if (!on && k !== K.APRON && k !== K.PARK && k !== K.STREET) { if (a.v > 9 || k === K.SEA || k === K.SHOAL) return end(a, k === K.SEA || k === K.SHOAL ? 'water' : 'field'); a.v = 0; } a.z = 4;
    if (a.pitch > need(a) + .4 && a.v > a.vs * 1.02) { a.ground = false; a.gamma = .8; a.z += .6; a.told = null; a.left = a.t; } if (a.told && a.v === 0) a.told.done = true; return;
  }
  const want = s.x * a.lean; a.bank += clamp((want - a.bank) * 2.2, -a.rollRate, a.rollRate) * dt;
  // let go of the stick and it keeps the climb you left it in
  if (Math.abs(s.y) > .04) { a.pitch = clamp(a.pitch + s.y * (a.lean > 50 ? 16 : 9) * dt, -40, 40); a.hold = null; } else { a.hold ??= a.gamma; a.pitch += clamp((need(a) + a.hold - a.pitch) * 1.6, -8, 8) * dt; }
  const st = a.v < a.vs; if (st) { a.pitch -= 9 * dt; a.hold = null; } let g = a.pitch - need(a); if (st) g = Math.min(g, -8 - (a.vs - a.v) * 1.5); if (h < 15 && g < 0 && !st) g *= .55 + h / 33; a.gamma += (g - a.gamma) * Math.min(1, dt * 1.5);
  a.v = clamp(a.v + (acc - drag - G * Math.sin(a.gamma * RAD)) * dt, 15, a.vmax * 1.15); a.hdg = (a.hdg + G * Math.tan(a.bank * RAD) / Math.max(a.v, 40) / RAD * dt + 360) % 360; const c = Math.cos(a.gamma * RAD) * a.v * dt; a.x += Math.sin(a.hdg * RAD) * c; a.y += Math.cos(a.hdg * RAD) * c; if (a.wind) { const k = 1 + Math.sin(a.t * .9) * .18 + Math.sin(a.t * 2.3) * .1; a.x += a.wind.x * k * dt; a.y += a.wind.y * k * dt; } a.z = Math.min(4200, a.z + Math.sin(a.gamma * RAD) * a.v * dt);
  // the sheet ends: it turns back by itself
  const m = 700, xa = X0 + m, xb = X0 + NX * T - m, ya = Y0 + m, yb = Y0 + NY * T - m; if (a.x < xa || a.x > xb || a.y < ya || a.y > yb) { a.edge = 3; a.x = clamp(a.x, xa, xb); a.y = clamp(a.y, ya, yb); const to = Math.atan2(-a.x, -a.y) / RAD; a.hdg = (a.hdg + clamp(wrap(to - a.hdg), -70 * dt, 70 * dt) + 360) % 360; } else a.edge = Math.max(0, a.edge - dt);
  for (const p of PLACES) if (!a.seen.includes(p.id) && Math.hypot(p.x - a.x, p.y - a.y) < 850 && a.z < topAt(p.x, p.y) + 900) { a.seen.push(p.id); a.found = { p, t: a.t }; }
  const f = floor(a.x, a.y); if (a.z <= f) { const on = strip(a.x, a.y), fpm = Math.abs(climb(a)), turn = on ? Math.min(Math.abs(wrap(a.hdg - on.r.hdg)), Math.abs(wrap(a.hdg - on.r.hdg - 180))) : 99; if (!on) { const k = kindAt(a.x, a.y); return end(a, k === K.SEA || k === K.SHOAL ? 'water' : f > 14 ? 'hill' : 'field'); } if (fpm > 1100 || Math.abs(a.bank) > 14 || turn > 28 || a.gear < .9) return end(a, 'hard'); a.told = { fpm: Math.round(fpm), side: Math.round(Math.abs(on.v)), name: on.r.name, t: a.t }; a.ground = true; a.z = 4; a.gamma = 0; a.hold = null; }
}
function end(a, why) { a.over = why; a.v = 0; a.z = Math.max(a.z, floor(a.x, a.y)); }
// ---- the sightseeing pilot: from one place to the next, always above what is ahead
export function fly(a, x, y, z, v) { const to = Math.atan2(x - a.x, y - a.y) / RAD; a.stick.x = clamp(wrap(to - a.hdg) * 1.3 / a.lean, -.75, .75); let up = 0; for (let d = 0; d < 26; d++) { const r = a.hdg * RAD, q = d * 110; for (const s of [-1, 0, 1]) up = Math.max(up, floor(a.x + Math.sin(r) * q + Math.cos(r) * s * 90, a.y + Math.cos(r) * q - Math.sin(r) * s * 90)); } const g = clamp((Math.max(z, up + 130) - a.z) * .06, -5, 11); a.hold = (a.hold ?? a.gamma) + clamp(g - (a.hold ?? a.gamma), -.12, .12); a.stick.y = 0; a.thr = clamp(.5 + (v - a.v) * .06 + a.hold * .05, .05, 1); }
export function next(a) { const left = PLACES.filter(p => !a.seen.includes(p.id)); if (!left.length) return null; if (!a.goal || a.seen.includes(a.goal)) a.goal = left.sort((p, q) => far(a, p) - far(a, q))[0].id; return PLACES.find(p => p.id === a.goal); }
const far = (a, p) => Math.hypot(p.x - a.x, p.y - a.y) * (1 + Math.abs(wrap(Math.atan2(p.x - a.x, p.y - a.y) / RAD - a.hdg)) / 180);
function guide(a) { const p = next(a) || PLACES[Math.floor(a.t / 90) % PLACES.length], d = Math.hypot(p.x - a.x, p.y - a.y), r = Math.atan2(p.x - a.x, p.y - a.y), off = d > 1500 ? 380 : 0, w = Math.abs(wrap(r / RAD - a.hdg)), v = a.vs * (a.lean < 50 ? 1.55 : 1.9), wide = v * v / G / Math.tan(a.lean * .7 * RAD);
  // too close to turn onto it: go straight on, then come back
  if (a.away ? d > wide * 2.6 : false) a.away = false; else if (!a.away && w > 35 && d < wide * 2 * Math.sin(Math.min(w, 90) * RAD)) a.away = true;
  if (a.away) { const q = a.hdg * RAD; fly(a, a.x + Math.sin(q) * 2000, a.y + Math.cos(q) * 2000, topAt(p.x, p.y) + 170, v); } else fly(a, p.x + Math.cos(r) * off, p.y - Math.sin(r) * off, topAt(p.x, p.y) + 170, v); }
export function roll(a) { a.brake = false; if (a.told && a.v > 1) { a.thr = 0; a.brake = true; return; } a.thr = 1; const on = strip(a.x, a.y, 60); a.stick.x = on ? clamp((wrap(on.r.hdg - a.hdg) - on.v * .1) * .2, -1, 1) : 0; a.stick.y = a.v > a.vs * 1.12 ? .8 : 0; }
// an automatic landing, straight in: for the demonstrations and the test. `back` lands the other way
export const aim = (id, back) => { const r = RUNWAYS.find(q => q.id === id), s = back ? -1 : 1; return { ...r, ux: r.ux * s, uy: r.uy * s, hdg: (r.hdg + (back ? 180 : 0)) % 360 }; };
export const place = (a, r) => { const p = a.x - r.x, q = a.y - r.y; return { left: -r.len / 2 - (p * r.ux + q * r.uy), side: p * r.uy - q * r.ux }; };
export function comeIn(a, r = aim('gig')) {
  const { left, side } = place(a, r), h = agl(a), d = left + Math.min(350, r.len * .16), short = r.len < 2000; if (a.ground) { a.thr = 0; a.brake = true; a.stick.x = clamp((wrap(r.hdg - a.hdg) - side * .1) * .2, -1, 1); a.stick.y = 0; return; }
  const cross = a.wind ? a.wind.x * r.uy - a.wind.y * r.ux : 0, crab = Math.asin(clamp(cross / a.v, -.5, .5)) / RAD; a.stick.y = 0; a.stick.x = clamp(wrap(r.hdg - crab - clamp(side * .12, -25, 25) - a.hdg) * 1.6 / a.lean, -.5, .5);
  a.hold = h < 14 ? -.9 : a.dead ? clamp(-Math.atan2(a.z - 4, Math.max(d, 60)) / RAD, -12, -1) : clamp(-3 + (4 + d * Math.tan(3 * RAD) - a.z) * .06, -6, 1); a.thr = h < 14 && short ? 0 : clamp(.3 + (a.vs * (short ? 1.2 : 1.3) - a.v) * .12, 0, 1);
}
