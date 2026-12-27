// An F-5E Tiger II, simplified: two small engines with afterburner, a thin wing and no autopilot at all. The air is shared with the A320; the rest is not.
import { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf } from '../plane.js';
import * as Y from './systems.js';
export { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf };
export { ac, bus, gauges, nav, radarOn, genOn, running, alerts, fresh, gearHorn, LIGHTS, SIDE, RADAR, SIGHT, THUMB, FLAPS, BAL, TANK } from './systems.js';

// ---- the field: the threshold is at zero, the runway points east
export const LB = .45359, LEN = 2750, HALF = 23, TDZ = 300, SLOPE = 3, RWY = 90, SPOT = -160, LINE = 25, S = 17.28, EMPTY = 4853, MIL = 80, MAX = 110, UNIT = 1.55, ONSPEED = 15.8;
export function make() {
  return {
    t: 0, x: 0, y: 0, alt: 4500, tas: 230, gamma: 0, bank: 0, hdg: 90, pitch: 2, alpha: 2, trim: 3, nz: 1, gMax: 1, gMin: 1, acc: 0, slip: 0, turn: 0, pitchRate: 0, buffet: 0, m: EMPTY, kt: 0, ground: false, roll: 0, wind: { dir: 110, kt: 7 }, phase: 'CRUISE',
    lever: 50, cut: [false, false], shut: [false, false], eng: [0, 1].map(() => ({ n: 85, egt: 550, ff: 2000, oil: 35, noz: 20, ab: 0, run: true })), fire: [false, false], fireT: [0, 0], fuel: [1500, 1700],
    thumb: 'AUTO', flapLever: 'THUMB SW', flap: 0, sched: 0, gearLever: 0, gear: 0, emerGear: false, spdSw: 0, spd: 0, hook: 0, chute: 0, park: false, brakePedal: 0, stick: { x: 0, y: 0 }, sys: Y.newSys(),
    hdgBug: 90, crs: RWY, qnh: 2992, bug: 300, ack: {}, call: '', callT: -99, said: {}, down: null, over: '', demo: 0,
  };
}

// ---- what the needles read
export const altFt = a => a.alt / FT, ra = a => Math.max(0, a.alt / FT), cas = a => casOf(a.tas, a.alt) / KT, mach = a => a.tas / isa(a.alt).a, vsFpm = a => a.ground ? 0 : a.tas * Math.sin(a.gamma * RAD) / FT * 60, units = a => clamp(a.alpha * UNIT, 0, 30), total = a => a.fuel[0] + a.fuel[1];
export function groundVel(a) { if (a.ground) return { vx: a.roll, vy: 0, gs: a.roll / KT, trk: a.hdg }; const w = a.wind, v = a.tas * Math.cos(a.gamma * RAD), vx = v * Math.sin(a.hdg * RAD) - w.kt * KT * Math.sin(w.dir * RAD), vy = v * Math.cos(a.hdg * RAD) - w.kt * KT * Math.cos(w.dir * RAD); return { vx, vy, gs: Math.hypot(vx, vy) / KT, trk: hdg360(Math.atan2(vx, vy) / RAD) }; }
export const tacan = a => { const dx = -a.x, dy = -a.y; return { nm: Math.hypot(dx, dy, a.alt) / NM, brg: hdg360(Math.atan2(dx, dy) / RAD) }; };
export const toWp = tacan;
// degrees above the glide path, degrees right of the centre line: what the lamps beside the runway show
export function ils(a) { const d = TDZ - a.x, r = LEN - a.x; if (d < 5 || d > 18 * NM || Math.abs(a.y) > r * .45 || Math.abs(wrap(a.hdg - RWY)) > 100) return { valid: false, gs: 0, loc: 0, d }; return { valid: true, gs: Math.atan(a.alt / d) / RAD - SLOPE, loc: -Math.atan(a.y / r) / RAD, d }; }
export const indexer = a => { if (!Y.ac(a) || a.gear < 1 || a.ground) return []; const u = units(a); return u > 17.4 ? ['slow'] : u > 16.4 ? ['slow', 'on'] : u >= 15.2 ? ['on'] : u >= 14.2 ? ['on', 'fast'] : ['fast']; };

// ---- the wing: thin and small. It lifts until 28 units, and it drags hard long before
export const K = .0576, stallA = 18.06, zero = a => -.3 - 4.85 * a.flap;
export function lift(a, al) { const top = K * (stallA - zero(a)); return al < stallA ? K * (al - zero(a)) : top - (top - .75) * clamp((al - stallA) / 7, 0, 1); }
export const speedAt = (a, u, flap = 1) => Math.sqrt(a.m * G / (.5 * 1.225 * S * K * (u / UNIT + .3 + 4.85 * flap))) / KT, stallKt = (a, flap = a.flap) => speedAt(a, 28, flap);
export const speeds = a => ({ vs: stallKt(a), vapp: Math.round(145 + Math.max(0, total(a) - 1000) / 200), vr: 135, vle: 260, vchute: 180, vne: 710, vse: 190, start: 245 });
export function drag(a, q, cl) { const M = mach(a), wave = .0205 * clamp((M - .87) / .16, 0, 1) - .003 * clamp((M - 1.1) / .5, 0, 1), over = Math.max(0, a.alpha - 13) * RAD, dead = a.eng.filter(e => !e.run).length; return q * S * (.0195 + wave + (.112 + .1 * clamp((M - .95) / .3, 0, 1)) * cl * cl + a.gear * .026 + a.flap * .017 + a.spd * .05 + dead * .003 + 3 * over * over); }
// ---- engines: newtons for one. 80 on the lever is military power; beyond it the afterburner lights
const thin = h => isa(h).rho / 1.225;
export const dry = (h, M) => 15500 * thin(h) ** .8 * (1 - .22 * M + .2 * M * M), wet = (h, M) => 22200 * thin(h) ** .72 * (1 - .08 * M + .24 * M * M), leverRpm = l => 50 + Math.min(l, MIL) / MIL * 51, frac = n => n < 45 ? 0 : .035 + .965 * clamp((n - 50) / 51, 0, 1) ** 2.1;
export const leverFor = (a, T) => { const M = mach(a), n = a.eng.filter(e => e.run).length || 1, one = T / n, d = dry(a.alt, M), w = wet(a.alt, M); return one <= d ? clamp((clamp(one / d - .035, 0, .965) / .965) ** (1 / 2.1) * MIL, 0, MIL) : MIL + clamp((one - d) / (w - d), .05, 1) * (MAX - MIL); };

// ---- hands
const say = (a, s) => { a.call = s; a.callT = a.t; };
export function act(a, what, how) {
  if (a.over || Y.handle(a, what, how)) return; const air = !a.ground;
  if (what === 'lever') a.lever = clamp(how, 0, MAX); else if (what === 'cut') { const i = how, v = !a.cut[i]; if (!v || a.lever < 5 || !a.eng[i].run || a.fire[i]) { a.cut[i] = v; } }
  else if (what === 'shut') a.shut[how] = !a.shut[how]; else if (what === 'thumb') a.thumb = how; else if (what === 'flaps') a.flapLever = how; else if (what === 'gear') { if (how || air) a.gearLever = how; } else if (what === 'emergear') a.emerGear = !a.emerGear; else if (what === 'spdbrk') a.spdSw = how;
  else if (what === 'chute') { a.chute = a.chute === 0 ? (cas(a) > 5 || a.ground ? 1 : 0) : a.chute === 1 ? 2 : 2; } else if (what === 'hook') a.hook = 1 - a.hook; else if (what === 'park') a.park = !a.park && a.ground;
  else if (what === 'trim') a.trim = clamp(a.trim + how, -2, 21); else if (what === 'hdgbug') a.hdgBug = hdg360(a.hdgBug + how); else if (what === 'crs') a.crs = hdg360(a.crs + how); else if (what === 'qnh') a.qnh = how === 'STD' ? 2992 : clamp(a.qnh + how, 2810, 3100); else if (what === 'bug') a.bug = clamp(a.bug + how, 80, 700); else if (what === 'gzero') a.gMax = a.gMin = a.nz;
}

// ---- one step
export function step(a, dt) {
  a.t += dt; if (a.over) { a.call = { FIELDS: 'INTO THE FIELDS', 'GEAR UP': 'WHEELS WERE UP', HARD: 'TOO HARD' }[a.over]; a.callT = a.t; return; }
  const V = a.kt = cas(a), M = mach(a), q = .5 * isa(a.alt).rho * a.tas * a.tas, W = a.m * G, mv = (x, t, r) => x < t ? Math.min(t, x + r * dt) : Math.max(t, x - r * dt), util = a.sys.hyd[0] > 1.5; Y.tick(a, dt);
  // AUTO: the flaps come out by themselves when the wing works hard, and all the way with the wheels
  { const u = (a.alpha - zero(a) - .3) * UNIT; let s = a.sched; if (V > 550 || M > .95 || u < 7.5) s = 0; else if (V > 330) s = u > 10.1 || s ? .4 : 0; else s = u > 13.6 ? 1 : u > 10.1 ? (s === 1 && u > 12 ? 1 : .75) : s ? .75 : 0; a.sched = s; const to = a.flapLever === 'FULL' ? 1 : a.flapLever === 'EMER UP' || a.thumb === 'UP' ? 0 : a.thumb === 'FXD' ? (V > 550 || M > .95 ? 0 : a.alt > 9750 ? .25 : .4) : a.ground || a.gear > .9 ? 1 : a.sched; if (Y.ac(a)) a.flap = mv(a.flap, to, .3); }
  if (a.emerGear) a.gear = mv(a.gear, 1, 1 / 18); else if (util && Y.bus(a)) a.gear = mv(a.gear, a.gearLever, a.gearLever ? 1 / 6 : a.sys.strut > .1 ? 1 / 9 : 1 / 6); if (util) a.spd = mv(a.spd, a.spdSw, .5);
  const T = engine(a, dt, mv, V, M); a.m = EMPTY + total(a) * LB; if (a.chute === 1 && V > 190) a.chute = 2;
  const [d0, d1] = a.sys.damp, yaw = (a.eng[1].f - a.eng[0].f) / 22000; a.slip += (clamp(-yaw * 14 * clamp(200 / Math.max(80, V), .3, 1.6), -4, 4) + (d1 ? 0 : Math.sin(a.t * 3) * .5 * clamp(a.nz - 1, 0, 1)) - a.slip) * dt * 2;
  if (a.ground) return onGround(a, dt, { T, q, V, W, mv });
  const st = a.stick, perG = Math.max(.6, W / (Math.max(1, q) * S * K)), pull = Math.min(17, 6 * perG); let want = a.trim + (st.y > 0 ? st.y * pull : st.y * Math.max(pull, 7) * .55) - clamp(a.pitchRate * (d0 ? .5 : .16), -4, 4), roll = st.x * 170 * clamp(V / 320, .3, 1) - a.slip * .12;
  if (Math.max(...a.sys.hyd) < .6) { want = a.trim; roll = 0; } a.alpha += (clamp(want + zero(a), zero(a) - 3 * perG, 24) - a.alpha) * Math.min(1, dt * 3.5); const cl = lift(a, a.alpha), gone = clamp((a.alpha - stallA) / 4, 0, 1); a.buffet = clamp((a.alpha - 12.5) / 6, 0, 1); a.nz = clamp(q * S * cl / W, -4, 9); a.gMax = Math.max(a.gMax, a.nz); a.gMin = Math.min(a.gMin, a.nz); if (gone) roll += Math.sin(a.t * 3) * 38 * gone;
  a.bank = wrap(a.bank + roll * dt); const p0 = a.pitch; a.gamma = clamp(a.gamma + (a.nz * Math.cos(a.bank * RAD) - Math.cos(a.gamma * RAD)) * G / a.tas / RAD * dt, -88, 88); a.turn = a.nz * Math.sin(a.bank * RAD) * G / (a.tas * Math.max(.2, Math.cos(a.gamma * RAD))) / RAD; a.hdg = hdg360(a.hdg + a.turn * dt); a.pitch = a.alpha * Math.cos(a.bank * RAD) + a.gamma; a.pitchRate += ((a.pitch - p0) / dt - a.pitchRate) * Math.min(1, dt * 5);
  a.acc = (T - drag(a, q, cl) - (a.chute === 1 ? q * 9 : 0)) / a.m - G * Math.sin(a.gamma * RAD); a.tas = Math.max(30, a.tas + a.acc * dt); const g = groundVel(a); a.x += g.vx * dt; a.y += g.vy * dt; a.alt += a.tas * Math.sin(a.gamma * RAD) * dt;
  if (a.alt <= 0) touch(a, g); if (a.phase === 'TAKEOFF' && altFt(a) > 1000) a.phase = 'CLIMB';
}
function engine(a, dt, mv, V, M) {
  let T = 0; const q = a.sys;
  a.eng.forEach((e, i) => {
    const tank = Y.feeds(a, i), fuelled = !a.cut[i] && !a.shut[i] && a.fuel[tank] > 0; if (!fuelled) e.run = false; else if (!e.run && Y.sparks(a, i) && e.n >= 4 && (a.ground ? Y.turning(a, i) : altFt(a) < 25000 && V > 200 && V < 320)) { e.run = true; q.hot[i] = a.ground && e.n < 9; }
    if (a.fire[i] && !e.run && (a.cut[i] || a.shut[i])) { a.fireT[i] += dt * (a.shut[i] ? 1 : .35); if (a.fireT[i] > 7) a.fire[i] = false; }
    const to = e.run ? leverRpm(a.lever) : Y.turning(a, i) ? 15 : a.ground ? 0 : clamp(V / 14, 0, 32), light = e.run && e.n < 49, ab = e.run && e.n > 99 ? clamp((a.lever - MIL) / (MAX - MIL), 0, 1) : 0; e.n = mv(e.n, to, e.run ? (light ? 2.4 : 13) : to > e.n ? 2.6 : 7); e.ab = mv(e.ab, ab, .7);
    const f = e.run ? frac(e.n) : 0, D = dry(a.alt, M); e.f = f * D + e.ab * (wet(a.alt, M) - D); T += e.f; const hot = e.run ? (light ? (q.hot[i] ? 880 : 560) : 430 + 240 * f ** .5 + (a.fire[i] ? 110 : 0)) : 20; e.egt = mv(e.egt, hot, e.run ? 90 : e.egt > 200 ? 25 : 6);
    e.ff = e.run ? (light ? 380 : (400 + 3000 * f) * (.25 + .75 * thin(a.alt)) + e.ab * 7300 * thin(a.alt) ** .7 * (1 + .3 * M)) : 0; e.oil = mv(e.oil, e.run ? 12 + 33 * clamp((e.n - 48) / 50, 0, 1) : e.n * .3, 12); e.noz = mv(e.noz, e.ab > .02 ? 25 + 55 * e.ab : !e.run || e.n < 60 ? 70 : clamp(70 - (e.n - 60) * 1.75, 6, 70), 45); a.fuel[tank] = Math.max(0, a.fuel[tank] - e.ff * dt / 3600);
  }); return T;
}
function touch(a, g) {
  a.alt = 0; const fpm = Math.abs(vsFpm(a)), on = a.x > -60 && a.x < LEN && Math.abs(a.y) < HALF + 6 && Math.abs(wrap(a.hdg - RWY)) < 25; if (!on || a.gear < 1 || fpm > 1050 || Math.abs(a.bank) > 15) { a.over = !on ? 'FIELDS' : a.gear < 1 ? 'GEAR UP' : 'HARD'; return; }
  a.down = { fpm, x: a.x, y: a.y, kt: cas(a) }; Object.assign(a, { ground: true, roll: g.gs * KT, gamma: 0, bank: 0, hdg: RWY, phase: 'LANDING', nz: 1, turn: 0, pitchRate: 0, buffet: 0 }); say(a, fpm < 300 ? 'SMOOTH' : fpm < 650 ? 'DOWN' : 'FIRM');
}
function onGround(a, dt, { T, q, V, W, mv }) {
  const cl = lift(a, a.alpha), util = a.sys.hyd[0] > 1.2, hold = a.park || a.brakePedal, brake = a.park ? 5 : util ? 3.1 : 1.9; let acc = (T - drag(a, q, cl * .35) - (a.chute === 1 ? q * 9 : 0) - q * S * .05 * clamp(a.pitch / 10, 0, 1)) / a.m - .022 * G; if (hold) acc -= a.park ? brake : brake * (a.grip ?? 1); if (a.roll < .15 && acc < 0) { acc = 0; a.roll = 0; }
  a.acc = acc; a.roll = Math.max(0, a.roll + acc * dt); a.x += a.roll * dt; a.y += -a.y * Math.min(1, dt * .4); a.hdg = RWY; a.tas = Math.max(0, a.roll + a.wind.kt * KT * Math.cos((a.wind.dir - RWY) * RAD)); a.nz = 1;
  // a long nose leg (the hiked strut) gives the wing three degrees for free, and the tail bites sooner
  const leg = 3 * a.sys.strut, from = a.phase === 'LANDING' ? 85 : 150 - 26 * a.sys.strut, up = a.stick.y > 0 ? a.stick.y * 1.25 * clamp((V - from) / 18, 0, 1) * 10 : 0, to = Math.min(13.5, leg + Math.min(10.5, up)); a.pitch = mv(a.pitch, to, to > a.pitch ? 6 : 3); a.alpha = a.pitch;
  if (q * S * cl + T * Math.sin(a.pitch * RAD) > W && (a.phase !== 'LANDING' || a.lever >= MIL)) Object.assign(a, { ground: false, phase: 'TAKEOFF', gamma: .3, trim: a.alpha - zero(a) - 3, said: {}, down: null });
  if (a.x > LEN + 60) { if (a.roll > 5) a.over = 'FIELDS'; else { a.roll = 0; a.x = LEN + 60; } }
}
export const lampsOf = a => Y.lamps(a);

// ---- places to start from
export const SCENES = {
  cold: { on: 'cold', x: SPOT }, ready: { on: 'ready', x: SPOT }, running: { on: 'running', x: SPOT }, lineup: { on: 'lineup', x: LINE }, landed: { on: 'landed', x: 1500 },
  climb: { alt: 6000, kt: 350, x: 5, y: 1, hdg: 70, gamma: 12, lever: 80, phase: 'CLIMB', fuel: [1750, 2250] }, cruise: { alt: 25000, kt: 300, x: -45, y: 20, hdg: 120, fuel: [1450, 1540] }, fast: { alt: 36000, kt: 310, x: -70, y: 10, hdg: 90, lever: 80, fuel: [1500, 1600] },
  hand: { alt: 15000, kt: 380, x: -25, y: 14, hdg: 120, fuel: [1200, 1290] }, slow: { alt: 8000, kt: 0, x: -20, y: 6, hdg: 90, dirty: true, fuel: [900, 980] }, home: { alt: 6000, kt: 300, x: -16, y: 9, hdg: 150, fuel: [700, 780] },
  approach: { alt: 1700, kt: 165, x: -7, y: .3, hdg: 94, dirty: true, fuel: [560, 620], phase: 'APPROACH' }, final: { alt: 0, kt: 0, x: -2.2, y: 0, hdg: 91, dirty: true, gamma: -3, fuel: [540, 600], phase: 'APPROACH' },
  heavy: { alt: 20000, kt: 300, x: -30, y: 16, hdg: 110, fuel: [1050, 1640] }, gen: { alt: 18000, kt: 300, x: -24, y: 12, hdg: 110, gen: 1, fuel: [1100, 1190] }, flame: { alt: 21000, kt: 260, x: -30, y: 10, hdg: 95, out: 0, fuel: [1000, 1090] }, fire: { alt: 6000, kt: 280, x: -13, y: 1, hdg: 94, fire: 1, fuel: [800, 880] },
};
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = make(); a.id = id; if (s.crs) a.crs = s.crs; a.fuel = [...(s.fuel || Y.TANK)]; a.m = EMPTY + total(a) * LB;
  if (s.on) {
    Object.assign(a, { ground: true, alt: 0, x: s.x, y: 0, hdg: RWY, phase: s.on === 'landed' ? 'LANDING' : 'GROUND', gear: 1, gearLever: 1, flap: 1, lever: 0, park: s.on !== 'landed', pitch: 0, alpha: 0, trim: 15, roll: 0, tas: 5 }); a.eng.forEach(e => Object.assign(e, { n: 50, egt: 430, ff: 400, oil: 14, noz: 70 })); if (s.on === 'landed') { a.fuel = [480, 520]; a.down = { fpm: 250, x: 350, y: 0, kt: 135 }; a.chute = 1; }
    Y.state(a, s.on); for (let k = 0; k < 40; k++) step(a, .05); if (s.on === 'cold' || s.on === 'ready') a.sys.crank = [0, 0]; a.t = 0; if (s.on !== 'ready') for (const w of Y.alerts(a)) a.ack[w.id] = 1; return a;
  }
  Object.assign(a, { x: s.x * NM, y: s.y * NM, hdg: s.hdg, hdgBug: s.hdg, alt: s.alt * FT, phase: s.phase || 'CRUISE', gamma: s.gamma || 0 }); if (s.dirty) Object.assign(a, { gear: 1, gearLever: 1, flap: 1 }); if (s.gamma === -3) a.alt = (TDZ - a.x) * Math.tan(SLOPE * RAD);
  a.tas = tasOf((s.kt || speedAt(a, ONSPEED)) * KT, a.alt); const q = .5 * isa(a.alt).rho * a.tas ** 2, cl = a.m * G * Math.cos(a.gamma * RAD) / (q * S); a.trim = cl / K; a.alpha = a.trim + zero(a); a.pitch = a.alpha + a.gamma; if (s.out !== undefined) { const e = a.eng[s.out]; Object.assign(e, { run: false, n: 18, egt: 180, ff: 0, oil: 5, f: 0 }); a.sys.genFail[s.out] = false; }
  a.lever = s.lever ?? leverFor(a, drag(a, q, cl) + a.m * G * Math.sin(a.gamma * RAD)); a.eng.forEach(e => { if (!e.run) return; e.n = leverRpm(a.lever); const f = frac(e.n); e.egt = 430 + 240 * f ** .5; e.oil = 12 + 33 * clamp((e.n - 48) / 50, 0, 1); e.ab = clamp((a.lever - MIL) / (MAX - MIL), 0, 1); e.noz = clamp(70 - (e.n - 60) * 1.75, 6, 70); });
  if (s.dirty) a.sys.lt.ldg = true; if (s.fire !== undefined) a.fire[s.fire] = true; if (s.gen !== undefined) a.sys.genFail[s.gen] = true; step(a, .02); a.t = 0; if (s.gen === undefined && s.out === undefined) for (const w of Y.alerts(a)) a.ack[w.id] = 1; a.gMax = a.gMin = 1; return a;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
