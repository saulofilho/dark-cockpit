// A Mirage IIIE, simplified: one big engine, a triangle for a wing, no tail, no flaps and no autopilot. The air is shared with the A320; the rest is not.
import { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf } from '../plane.js';
import * as Y from './systems.js';
export { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf };
export { ac, bus, gauges, nav, radarOn, genOn, altOn, running, alerts, fresh, gearHorn, coneFor, sparks, LIGHTS, RADAR, SIGHT, TANK } from './systems.js';

// ---- the field: the threshold is at zero, the runway points east
export const KG = .785, LEN = 3300, HALF = 23, TDZ = 350, SLOPE = 3, RWY = 90, SPOT = -160, LINE = 25, S = 34.85, EMPTY = 7250, MIL = 80, MAX = 110, ONSPEED = 10, RPM = 84;
export function make() {
  return {
    t: 0, x: 0, y: 0, alt: 4500, tas: 230, gamma: 0, bank: 0, hdg: 90, pitch: 2, alpha: 2, trim: 3, nz: 1, gMax: 1, gMin: 1, acc: 0, slip: 0, turn: 0, pitchRate: 0, buffet: 0, m: EMPTY, kt: 0, M: 0, ground: false, roll: 0, wind: { dir: 110, kt: 7 }, phase: 'CRUISE',
    lever: 50, twist: false, cut: false, shut: false, eng: [{ n: 85, egt: 550, ff: 2000, oil: 45, ab: 0, run: true, f: 0 }], fire: false, fireT: 0, surge: -99, fuel: [900, 1200],
    gearLever: 0, gear: 0, emerGear: false, spdSw: 0, spd: 0, chute: 0, park: false, brakePedal: 0, stick: { x: 0, y: 0 }, sys: Y.newSys(),
    hdgBug: 90, crs: RWY, qnh: 1013, bug: 300, ack: {}, call: '', callT: -99, said: {}, down: null, over: '', demo: 0,
  };
}

// ---- what the needles read
export const altFt = a => a.alt / FT, ra = a => Math.max(0, a.alt / FT), cas = a => casOf(a.tas, a.alt) / KT, mach = a => a.tas / isa(a.alt).a, vsFpm = a => a.ground ? 0 : a.tas * Math.sin(a.gamma * RAD) / FT * 60, total = a => a.fuel[0] + a.fuel[1];
export function groundVel(a) { if (a.ground) return { vx: a.roll, vy: 0, gs: a.roll / KT, trk: a.hdg }; const w = a.wind, v = a.tas * Math.cos(a.gamma * RAD), vx = v * Math.sin(a.hdg * RAD) - w.kt * KT * Math.sin(w.dir * RAD), vy = v * Math.cos(a.hdg * RAD) - w.kt * KT * Math.cos(w.dir * RAD); return { vx, vy, gs: Math.hypot(vx, vy) / KT, trk: hdg360(Math.atan2(vx, vy) / RAD) }; }
export const tacan = a => { const dx = -a.x, dy = -a.y; return { nm: Math.hypot(dx, dy, a.alt) / NM, brg: hdg360(Math.atan2(dx, dy) / RAD) }; };
export const toWp = tacan;
// degrees above the glide path, degrees right of the centre line: what the lamps beside the runway show
export function ils(a) { const d = TDZ - a.x, r = LEN - a.x; if (d < 5 || d > 18 * NM || Math.abs(a.y) > r * .45 || Math.abs(wrap(a.hdg - RWY)) > 100) return { valid: false, gs: 0, loc: 0, d }; return { valid: true, gs: Math.atan(a.alt / d) / RAD - SLOPE, loc: -Math.atan(a.y / r) / RAD, d }; }
// three lamps in the pilot's view. Green and amber together: the right angle to land
export const indexer = a => { if (!Y.bus(a) || a.gear < 1 || a.ground) return []; const u = a.alpha; return u > 12.4 ? ['red'] : u > 11.2 ? ['amber', 'red'] : u > 10.8 ? ['amber'] : u >= 9.2 ? ['green', 'amber'] : ['green']; };

// ---- the wing: a triangle. It never stalls like others, it only asks for more and more power
export const K = .042, stallA = 24;
export const lift = (a, al) => { const v = Math.abs(al); return Math.sign(al) * (v < stallA ? K * v : K * stallA - .03 * Math.min(12, v - stallA)); };
export const speedAt = (a, u) => Math.sqrt(a.m * G / (.5 * 1.225 * S * K * u)) / KT, stallKt = a => speedAt(a, stallA);
export const speeds = a => ({ vs: speedAt(a, 17), vapp: Math.round(speedAt(a, ONSPEED)), vr: 120, vle: 240, vchute: 180, vne: 750, start: 235, best: 300 });
export function drag(a, q, cl) { const M = mach(a), wave = .018 * clamp((M - .9) / .14, 0, 1) - .0085 * clamp((M - 1.1) / .8, 0, 1); return q * S * (.0165 + wave + (.34 + .1 * clamp((M - 1) / .6, 0, 1)) * cl * cl + a.gear * .024 + a.spd * .035 + (a.eng[0].run ? 0 : .004)); }
// ---- the engine, in newtons. 80 on the lever is all the dry power; beyond it, and only with the handle twisted, the afterburner
const thin = h => isa(h).rho / 1.225;
export const dry = (h, M) => 42000 * thin(h) ** .8 * (1 - .2 * M + .2 * M * M), wet = (h, M) => 60800 * thin(h) ** .72 * (1 - .1 * M + .5 * M * M) * clamp(1 - (M - 1.9) * .85, .3, 1), leverRpm = l => 35 + Math.min(l, MIL) / MIL * 65, frac = n => n < 32 ? 0 : .04 + .96 * clamp((n - 35) / 65, 0, 1) ** 2.1;
export const leverFor = (a, T) => { const M = mach(a), d = dry(a.alt, M), w = wet(a.alt, M); return T <= d ? clamp((clamp(T / d - .04, 0, .96) / .96) ** (1 / 2.1) * MIL, 0, MIL) : MIL + clamp((T - d) / (w - d), .1, 1) * (MAX - MIL); };

// ---- hands
const say = (a, s) => { a.call = s; a.callT = a.t; };
export function act(a, what, how) {
  if (a.over || Y.handle(a, what, how)) return; const air = !a.ground;
  if (what === 'lever') { a.lever = clamp(how, 0, a.twist ? MAX : MIL); if (a.lever < MIL) a.twist = false; } else if (what === 'twist') { if (a.twist) { a.twist = false; a.lever = Math.min(a.lever, MIL); } else if (a.lever >= MIL) { a.twist = true; a.lever = 84; } }
  else if (what === 'cut') { if (a.cut || a.lever < 5 || !a.eng[0].run || a.fire) { a.cut = !a.cut; if (a.cut) { a.twist = false; a.lever = 0; } } } else if (what === 'shut') a.shut = !a.shut;
  else if (what === 'gear') { if (how || air) a.gearLever = how; } else if (what === 'emergear') a.emerGear = !a.emerGear; else if (what === 'spdbrk') a.spdSw = how; else if (what === 'chute') a.chute = a.chute === 0 ? 1 : 2; else if (what === 'park') a.park = !a.park && a.ground;
  else if (what === 'trim') a.trim = clamp(a.trim + how * .5, -2, 16); else if (what === 'hdgbug') a.hdgBug = hdg360(a.hdgBug + how); else if (what === 'crs') a.crs = hdg360(a.crs + how); else if (what === 'qnh') a.qnh = how === 'STD' ? 1013 : clamp(a.qnh + how, 940, 1050); else if (what === 'bug') a.bug = clamp(a.bug + how, 100, 750); else if (what === 'gzero') a.gMax = a.gMin = a.nz;
}

// ---- one step
export function step(a, dt) {
  a.t += dt; if (a.over) { a.call = { FIELDS: 'INTO THE SCRUB', 'GEAR UP': 'WHEELS WERE UP', HARD: 'TOO HARD' }[a.over]; a.callT = a.t; return; }
  const V = a.kt = cas(a), M = a.M = mach(a), q = .5 * isa(a.alt).rho * a.tas * a.tas, W = a.m * G, mv = (x, t, r) => x < t ? Math.min(t, x + r * dt) : Math.max(t, x - r * dt), oil = a.sys.hyd[0] > 1.5; Y.tick(a, dt, M);
  if (a.emerGear) a.gear = mv(a.gear, 1, 1 / 12); else if (oil && Y.bus(a)) a.gear = mv(a.gear, a.gearLever, 1 / 6); if (oil) a.spd = mv(a.spd, a.spdSw, .6);
  const T = engine(a, dt, mv, V, M); a.m = EMPTY + total(a) * KG; if (a.chute === 1 && V > 195) a.chute = 2;
  const [d0, d1] = a.sys.damp; a.slip += ((d1 ? 0 : Math.sin(a.t * 3) * .7 * clamp(a.nz - .8, 0, 1)) - a.slip) * dt * 2; if (a.ground) return onGround(a, dt, { T, q, V, W, mv });
  const st = a.stick, perG = Math.max(.4, W / (Math.max(1, q) * S * K)), most = M > 1.6 ? 3 : 6.7, pull = Math.min(19, (most - 1) * perG); let want = a.trim + (st.y > 0 ? st.y * pull : st.y * Math.max(pull, 6) * .55) - clamp(a.pitchRate * (d0 ? .4 : .12), -4, 4), roll = st.x * 200 * clamp(V / 330, .35, 1) - a.slip * 1.5;
  if (Math.max(...a.sys.hyd) < .6) { want = a.trim; roll = 0; } a.alpha += (clamp(want, -3 * perG, 27) - a.alpha) * Math.min(1, dt * 3.5); const cl = lift(a, a.alpha), gone = clamp((a.alpha - stallA) / 3, 0, 1); a.buffet = clamp((a.alpha - 14) / 8, 0, 1); a.nz = clamp(q * S * cl / W, -3.5, 9); a.gMax = Math.max(a.gMax, a.nz); a.gMin = Math.min(a.gMin, a.nz); if (gone) roll += Math.sin(a.t * 2) * 55 * gone;
  a.bank = wrap(a.bank + roll * dt); const p0 = a.pitch; a.gamma = clamp(a.gamma + ((a.nz + T * Math.sin(a.alpha * RAD) / W) * Math.cos(a.bank * RAD) - Math.cos(a.gamma * RAD)) * G / a.tas / RAD * dt, -88, 88); a.turn = a.nz * Math.sin(a.bank * RAD) * G / (a.tas * Math.max(.2, Math.cos(a.gamma * RAD))) / RAD; a.hdg = hdg360(a.hdg + a.turn * dt); a.pitch = a.alpha * Math.cos(a.bank * RAD) + a.gamma; a.pitchRate += ((a.pitch - p0) / dt - a.pitchRate) * Math.min(1, dt * 5);
  a.acc = (T * Math.cos(a.alpha * RAD) - drag(a, q, cl) - (a.chute === 1 ? q * 13 : 0)) / a.m - G * Math.sin(a.gamma * RAD); a.tas = Math.max(30, a.tas + a.acc * dt); const g = groundVel(a); a.x += g.vx * dt; a.y += g.vy * dt; a.alt += a.tas * Math.sin(a.gamma * RAD) * dt;
  if (a.alt <= 0) touch(a, g); if (a.phase === 'TAKEOFF' && altFt(a) > 1000) a.phase = 'CLIMB';
}
function engine(a, dt, mv, V, M) {
  const q = a.sys, e = a.eng[0], fuelled = !a.cut && !a.shut && a.fuel[0] > 0;
  if (!fuelled) e.run = false; else if (!e.run && Y.sparks(a) && e.n >= 6 && (a.ground ? Y.turning(a) : altFt(a) < 25000 && V > 210 && V < 260)) { e.run = true; q.hot = a.ground && e.n < 11; }
  // the two ways to blow this engine out: close the throttle when very fast, or pull too hard where the air is thin
  if (e.run && !a.ground && (M > 1.4 && a.lever < MIL - 5 || a.alpha > 20 && altFt(a) > 25000)) { e.run = false; a.surge = a.t; }
  if (a.fire && !e.run) { a.fireT += dt * (a.shut ? 1 : .3); if (a.fireT > 7) a.fire = false; }
  const over = M > 1.4 && e.ab > .5, light = e.run && e.n < 34.5, to = e.run ? leverRpm(a.lever) + (over ? 3 : 0) : Y.turning(a) ? 14 : a.ground ? 0 : clamp(V / 13, 0, 26), ab = e.run && e.n > 97 && a.twist ? clamp((a.lever - MIL) / (MAX - MIL), 0, 1) : 0; e.n = mv(e.n, to, e.run ? (light ? 1.9 : 9) : to > e.n ? 1.8 : 5); e.ab = mv(e.ab, ab, .6);
  const f = e.run ? frac(e.n) : 0, D = dry(a.alt, M); e.f = (f * D + e.ab * (wet(a.alt, M) - D)) * (over ? 1.07 : 1) * (Y.coneBad(a, M) ? .8 : 1); const hot = e.run ? (light ? (q.hot ? 860 : 580) : 380 + 330 * f ** .6 + (a.fire ? 130 : 0)) : 20; e.egt = mv(e.egt, hot, e.run ? 80 : e.egt > 200 ? 20 : 5);
  e.ff = e.run ? (light ? 9 : (9 + 83 * f) * (.2 + .8 * thin(a.alt))) + e.ab * 200 * thin(a.alt) ** .7 * (1 + .25 * M) : 0; e.oil = mv(e.oil, e.run ? 20 + 30 * clamp((e.n - 33) / 60, 0, 1) : e.n * .3, 12); a.fuel[0] = Math.max(0, a.fuel[0] - e.ff * dt / 60); return e.f;
}
function touch(a, g) {
  a.alt = 0; const fpm = Math.abs(vsFpm(a)), on = a.x > -60 && a.x < LEN && Math.abs(a.y) < HALF + 6 && Math.abs(wrap(a.hdg - RWY)) < 25; if (!on || a.gear < 1 || fpm > 1000 || Math.abs(a.bank) > 12) { a.over = !on ? 'FIELDS' : a.gear < 1 ? 'GEAR UP' : 'HARD'; return; }
  a.down = { fpm, x: a.x, y: a.y, kt: cas(a) }; Object.assign(a, { ground: true, roll: g.gs * KT, gamma: 0, bank: 0, hdg: RWY, phase: 'LANDING', nz: 1, turn: 0, pitchRate: 0, buffet: 0 }); say(a, fpm < 300 ? 'SMOOTH' : fpm < 650 ? 'DOWN' : 'FIRM');
}
function onGround(a, dt, { T, q, V, W, mv }) {
  const cl = lift(a, a.alpha) * 1.15, hold = a.park || a.brakePedal, brake = a.park ? 4.5 : a.sys.hyd[0] > 1.2 ? 2.4 : 1.4; let acc = (T - drag(a, q, cl * .5) - (a.chute === 1 ? q * 13 : 0) - q * S * .07 * clamp(a.pitch / 10, 0, 1)) / a.m - .022 * G; if (hold) acc -= brake * (a.park ? 1 : a.grip ?? 1) * (a.pitch > 4 ? .5 : 1); if (a.roll < .15 && acc < 0) { acc = 0; a.roll = 0; }
  a.acc = acc; a.roll = Math.max(0, a.roll + acc * dt); a.x += a.roll * dt; a.y += -a.y * Math.min(1, dt * .4); a.hdg = RWY; a.tas = Math.max(0, a.roll + a.wind.kt * KT * Math.cos((a.wind.dir - RWY) * RAD)); a.nz = 1;
  // no tail: the wing itself must lift the nose, so nothing happens below 100 knots
  const from = a.phase === 'LANDING' ? 90 : 98, up = a.stick.y > 0 ? a.stick.y * 13 * clamp((V - from) / 22, 0, 1) : 0, to = Math.min(12.5, 1 + up); a.pitch = mv(a.pitch, to, to > a.pitch ? 4 : 2.2); a.alpha = a.pitch;
  if (q * S * cl + T * Math.sin(a.pitch * RAD) > W && (a.phase !== 'LANDING' || a.lever >= MIL)) Object.assign(a, { ground: false, phase: 'TAKEOFF', gamma: .3, trim: a.alpha - 2, said: {}, down: null });
  if (a.x > LEN + 60) { if (a.roll > 5) a.over = 'FIELDS'; else { a.roll = 0; a.x = LEN + 60; } }
}
export const lampsOf = a => Y.lamps(a);

// ---- places to start from
export const SCENES = {
  cold: { on: 'cold', x: SPOT }, ready: { on: 'ready', x: SPOT }, running: { on: 'running', x: SPOT }, lineup: { on: 'lineup', x: LINE }, landed: { on: 'landed', x: 2000 },
  climb: { alt: 6000, kt: 400, x: 5, y: 1, hdg: 70, gamma: 10, lever: 80, phase: 'CLIMB', fuel: [900, 1800] }, cruise: { alt: 25000, kt: 350, x: -45, y: 20, hdg: 120, fuel: [900, 1100] }, fast: { alt: 36000, kt: 310, x: -90, y: 10, hdg: 90, lever: 80, fuel: [900, 1700] },
  hand: { alt: 15000, kt: 400, x: -25, y: 14, hdg: 120, fuel: [900, 700] }, slow: { alt: 8000, kt: 0, x: -20, y: 6, hdg: 90, dirty: true, fuel: [800, 0] }, home: { alt: 6000, kt: 320, x: -16, y: 9, hdg: 150, fuel: [820, 0] },
  approach: { alt: 1700, kt: 200, x: -7, y: .3, hdg: 94, dirty: true, fuel: [650, 0], phase: 'APPROACH' }, final: { alt: 0, kt: 0, x: -2.2, y: 0, hdg: 91, dirty: true, gamma: -3, fuel: [600, 0], phase: 'APPROACH' },
  dry: { alt: 20000, kt: 340, x: -30, y: 16, hdg: 110, fuel: [390, 1400], noTrans: true }, gen: { alt: 18000, kt: 340, x: -24, y: 12, hdg: 110, alter: true, fuel: [900, 500] }, flame: { alt: 24000, kt: 270, x: -34, y: 10, hdg: 95, out: true, fuel: [900, 400] }, fire: { alt: 11000, kt: 280, x: -7.6, y: .2, hdg: 91, fire: true, fuel: [800, 200] },
};
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = make(), e = a.eng[0]; a.id = id; if (s.crs) a.crs = s.crs; a.fuel = [...(s.fuel || Y.TANK)]; a.m = EMPTY + total(a) * KG;
  if (s.on) {
    Object.assign(a, { ground: true, alt: 0, x: s.x, y: 0, hdg: RWY, phase: s.on === 'landed' ? 'LANDING' : 'GROUND', gear: 1, gearLever: 1, lever: 0, park: s.on !== 'landed', pitch: 1, alpha: 1, trim: 8, roll: 0, tas: 5 }); Object.assign(e, { n: 35, egt: 400, ff: 9, oil: 22 }); if (s.on === 'landed') { a.fuel = [520, 0]; a.down = { fpm: 250, x: 450, y: 0, kt: 160 }; a.chute = 1; }
    Y.state(a, s.on); for (let k = 0; k < 40; k++) step(a, .05); a.t = 0; for (const w of Y.alerts(a)) a.ack[w.id] = 1; return a;
  }
  Object.assign(a, { x: s.x * NM, y: s.y * NM, hdg: s.hdg, hdgBug: s.hdg, alt: s.alt * FT, phase: s.phase || 'CRUISE', gamma: s.gamma || 0 }); if (s.dirty) Object.assign(a, { gear: 1, gearLever: 1 }); if (s.gamma === -3) a.alt = (TDZ - a.x) * Math.tan(SLOPE * RAD);
  a.tas = tasOf((s.kt || speedAt(a, ONSPEED)) * KT, a.alt); const q = .5 * isa(a.alt).rho * a.tas ** 2; let cl = a.m * G * Math.cos(a.gamma * RAD) / (q * S); if (s.out) { Object.assign(e, { run: false, n: 21, egt: 200, ff: 0, oil: 6, f: 0 }); a.sys.hyd = [2.6, 2.6]; }
  const T = drag(a, q, cl) + a.m * G * Math.sin(a.gamma * RAD); a.lever = s.lever ?? leverFor(a, T); const push = e.run ? s.lever ? dry(a.alt, mach(a)) : Math.max(0, T) : 0; cl -= push * Math.sin(cl / K * RAD) / (q * S); a.trim = a.alpha = cl / K; a.pitch = a.alpha + a.gamma; if (e.run) { e.n = leverRpm(a.lever); const f = frac(e.n); e.egt = 380 + 330 * f ** .6; e.oil = 20 + 30 * clamp((e.n - 33) / 60, 0, 1); }
  if (s.dirty) a.sys.lt.ldg = true; if (s.noTrans) a.sys.trans = false; if (s.fire) a.fire = true; if (s.alter) a.sys.altFail = true; step(a, .02); a.t = 0; if (!s.alter && !s.out && !s.noTrans) for (const w of Y.alerts(a)) a.ack[w.id] = 1; a.gMax = a.gMin = 1; return a;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
