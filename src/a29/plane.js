// An A-29 Super Tucano, simplified: one turboprop, one pilot, one runway in the forest. The air is shared with the A320; the rest is not.
import { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf } from '../plane.js';
import * as Y from './systems.js';
import * as R from './rio.js';
export { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf };
export { bus, main, lit, eicasOn, screens, nav, genOn, running, alerts, fresh, STATES } from './systems.js';

// ---- the field: the threshold is at zero, the runway points east
export const LEN = 2400, HALF = 20, TDZ = 300, SLOPE = 3, RWY = 90, SPOT = -160, LINE = 25, S = 19.4, EMPTY = 3260, FULL = 495, MAXL = 100, REV = -20;
export const POINTS = [['01', 9, 5], ['02', -8, 9], ['03', -11, 0], ['00', 0, 0]].map(([id, x, y]) => ({ id, x: x * NM, y: y * NM }));

// the runway in use. The forest has one; over Rio (a.map) it is the one you are coming to. along: metres past the threshold; side: metres left of the middle
const HOME = { id: 'home', x: 0, y: 0, hdg: RWY, ux: 1, uy: 0, len: LEN, half: HALF, tdz: TDZ };
export const strip = a => a.field || HOME, along = a => a.field ? R.along(a, a.field) : a.x, side = a => a.field ? R.side(a, a.field) : a.y, sights = (a, L) => a.map ? R.sights(a, L) : '';

export function make() {
  return {
    t: 0, x: 0, y: 0, alt: 1500, tas: 110, gamma: 0, bank: 0, hdg: 90, pitch: 2, alpha: 2, trimA: 2, nz: 1, acc: 0, slip: 0, turn: 0, pitchRate: 0, buffet: 0, m: EMPTY + 400, ground: false, roll: 0, wind: { dir: 110, kt: 6 }, route: POINTS, wp: 0, phase: 'CRUISE',
    lever: 40, pos: 'ON', eng: { n: 84, np: 100, tq: 40, t5: 620, ff: 200, oil: 110, oilT: 70, run: true }, fire: false, cutoff: false, flapLever: 0, flap: 0, gearLever: 0, gear: 0, emerGear: false, spdSw: 0, spd: 0, park: false, brakePedal: 0,
    stick: { x: 0, y: 0 }, autoRud: true, ap: false, lat: '', ver: '', hold: { pitch: 0, bank: 0, hdg: 0, alt: 0 }, capt: false, apT: -99, sys: Y.newSys(),
    pg: ['ADHSI', 'EICAS'], mode: 'NAV', baro: 'BARO', spdUnit: 'CAS', hdgBug: 90, crs: RWY, qnh: 1013, dh: 200, joker: 300, bingo: 180, fuel: 400, mass: 'SAFE', late: 'SAFE',
    ack: {}, hudAck: {}, call: '', callT: -99, said: {}, down: null, over: '', demo: 0,
  };
}

// ---- what the screens read
export const altFt = a => a.alt / FT, ra = a => Math.max(0, (a.alt - (a.floor || 0)) / FT), cas = a => casOf(a.tas, a.alt) / KT, mach = a => a.tas / isa(a.alt).a, vsFpm = a => a.ground ? 0 : a.tas * Math.sin(a.gamma * RAD) / FT * 60, windAt = a => a.wind;
export function groundVel(a) { if (a.ground) return { vx: a.roll * strip(a).ux, vy: a.roll * strip(a).uy, gs: a.roll / KT, trk: a.hdg }; const w = a.wind, v = a.tas * Math.cos(a.gamma * RAD), vx = v * Math.sin(a.hdg * RAD) - w.kt * KT * Math.sin(w.dir * RAD), vy = v * Math.cos(a.hdg * RAD) - w.kt * KT * Math.cos(w.dir * RAD); return { vx, vy, gs: Math.hypot(vx, vy) / KT, trk: hdg360(Math.atan2(vx, vy) / RAD) }; }
export function toPoint(a, w) { const dx = w.x - a.x, dy = w.y - a.y; return { id: w.id, nm: Math.hypot(dx, dy) / NM, brg: hdg360(Math.atan2(dx, dy) / RAD) }; }
export const toWp = a => toPoint(a, a.route[a.wp]), home = a => toPoint(a, a.route[3]);
// degrees above the glide path, degrees right of the centre line
export function ils(a) { const f = strip(a), x = along(a), y = side(a), d = f.tdz - x, r = f.len - x; if (d < 5 || d > 18 * NM || Math.abs(y) > r * .45 || Math.abs(wrap(a.hdg - f.hdg)) > 100) return { valid: false, gs: 0, loc: 0, d }; return { valid: true, gs: Math.atan(a.alt / d) / RAD - SLOPE, loc: -Math.atan(y / r) / RAD, d }; }

// ---- the wing: it lifts until 14 degrees, then it lets go, gently
export const stallA = a => 13.8 - 1.3 * a.flap, zero = a => -2.2 - 5 * a.flap, K = .09;
export function lift(a, al) { const s = stallA(a), top = K * (s - zero(a)); return al < s ? K * (al - zero(a)) : top - (top - 1) * clamp((al - s) / 5, 0, 1); }
export const stallKt = (a, flap = a.flap) => Math.sqrt(a.m * G / (.5 * 1.225 * S * K * (13.8 - 1.3 * flap + 2.2 + 5 * flap))) / KT;
export const speeds = a => ({ vs: stallKt(a), vapp: Math.round(stallKt(a, 1) * 1.28), vr: 90, vfe: 150, vle: 160, vne: 320, glide: 120 });
export function drag(a, q, cl) { const e = a.eng, prop = !e.run ? .006 : a.ground ? 0 : .012 * clamp(1 - e.tq / 12, 0, 1), over = Math.max(0, a.alpha - 10) * RAD; return q * S * (.0232 + .062 * cl * cl + a.gear * .024 + a.flap * .042 + a.spd * .045 + prop + 5 * over * over); }
// ---- the engine: torque is what you ask for; the propeller turns at a constant speed
export const avail = h => Math.min(1, (isa(h).rho / 1.225 / .74) ** .9), ngOf = tq => tq < 10 ? 64.6 + tq * 1.94 : 84 + (tq - 10) / 90 * 16;
export const thrust = (tq, v) => tq / 100 * 1014000 / Math.sqrt(v * v + 3969), tqFor = (T, v) => T * Math.sqrt(v * v + 3969) / 10140;

// ---- hands
const say = (a, s) => { a.call = s; a.callT = a.t; }, once = (a, k, s) => { if (a.said[k]) return; a.said[k] = true; say(a, s); };
const grab = a => Object.assign(a.hold, { pitch: clamp(a.pitch, -20, 25), bank: Math.abs(a.bank) < 5 ? 0 : clamp(a.bank, -60, 60), hdg: a.hdg, alt: a.alt });
export const apOff = a => { if (!a.ap) return; a.ap = false; a.apT = a.t; a.trimA = a.alpha; a.capt = false; if (Y.bus(a)) say(a, 'AUTOPILOT'); };
export function act(a, what, how) {
  if (a.over || Y.handle(a, what, how)) return; const air = !a.ground;
  if (what === 'lever') { if (a.pos === 'ON') a.lever = clamp(how, a.ground ? REV : 0, MAXL); }
  else if (what === 'pos') { if (how === 'ON') { if (a.pos === 'ST') { a.pos = 'ON'; a.lever = 0; } } else if (a.lever <= 0 || a.pos !== 'ON') { a.pos = how; a.lever = 0; } }
  else if (what === 'flaps') a.flapLever = how; else if (what === 'gear') { if (how || air) a.gearLever = how; } else if (what === 'emergear') { a.emerGear = !a.emerGear; } else if (what === 'spdbrk') a.spdSw = how;
  else if (what === 'park') a.park = !a.park && a.ground; else if (what === 'shutoff') a.cutoff = !a.cutoff;
  else if (what === 'trim') a.trimA = clamp(a.trimA + how * .4, -6, 14); else if (what === 'autorud') a.autoRud = !a.autoRud;
  else if (what === 'ap') { if (a.ap) apOff(a); else if (air && Y.nav(a) && Math.abs(a.bank) < 60) { a.ap = true; grab(a); } }
  else if (what === 'rp') { a.lat = a.ver = ''; a.capt = false; grab(a); }
  else if (what === 'lat') { a.lat = a.lat === how ? '' : how; if (how === 'APR') a.capt = false; if (!a.lat) { a.hold.bank = 0; } }
  else if (what === 'ver') { a.ver = a.ver === how ? '' : how; a.capt = false; a.hold.alt = a.alt; if (!a.ver) a.hold.pitch = a.pitch; }
  else if (what === 'mode') a.mode = how; else if (what === 'baro') a.baro = a.baro === 'BARO' ? 'RALT' : 'BARO'; else if (what === 'unit') a.spdUnit = { CAS: 'TAS', TAS: 'GS', GS: 'CAS' }[a.spdUnit];
  else if (what === 'wp') a.wp = (a.wp + how + a.route.length) % a.route.length; else if (what === 'page') a.pg[how[0]] = how[1]; else if (what === 'nextpage') { const l = how ? ['EICAS', 'NAV'] : ['ADHSI', 'EICAS', 'NAV']; a.pg[how] = l[(l.indexOf(a.pg[how]) + 1) % l.length]; }
  else if (what === 'hdgbug') a.hdgBug = hdg360(a.hdgBug + how); else if (what === 'crs') a.crs = hdg360(a.crs + how); else if (what === 'qnh') a.qnh = how === 'STD' ? 1013 : clamp(a.qnh + how, 950, 1050); else if (what === 'dh') a.dh = clamp(a.dh + how, 0, 2500); else if (what === 'joker') a.joker = clamp(a.joker + how, 95, 495);
  else if (what === 'mass') a.mass = how; else if (what === 'late') a.late = a.late === 'ON' ? 'SAFE' : 'ON';
}

// ---- one step
export function step(a, dt) {
  a.t += dt; if (a.over) { a.call = { TREES: 'INTO THE FOREST', 'GEAR UP': 'WHEELS WERE UP', HARD: 'TOO HARD', WATER: 'INTO THE SEA', HILL: 'INTO THE HILL', CITY: 'INTO THE CITY', FIELDS: 'OFF THE RUNWAY' }[a.over]; a.callT = a.t; return; }
  const V = cas(a), q = .5 * isa(a.alt).rho * a.tas * a.tas, W = a.m * G, mv = (x, t, r) => x < t ? Math.min(t, x + r * dt) : Math.max(t, x - r * dt), hyd = a.sys.hyd > 1.5; Y.tick(a, dt);
  if (Y.bus(a)) a.flap = mv(a.flap, a.flapLever, .2); if (hyd) { a.gear = mv(a.gear, a.emerGear ? 1 : a.gearLever, 1 / 6); a.spd = mv(a.spd, a.spdSw, .5); } else if (a.emerGear) a.gear = mv(a.gear, 1, 1 / 9);
  engine(a, dt, mv); a.m = EMPTY + a.fuel;
  // the propeller turns one way, so the nose wants to go the other
  const twist = a.autoRud && Y.main(a) ? 0 : (a.eng.tq / 100) * clamp((215 - V) / 90, .15, 1); a.slip += (twist - a.slip) * dt * 1.5;
  const T = a.lever < 0 && a.eng.run ? a.lever / 20 * 5600 : thrust(a.eng.tq, a.tas);
  if (a.ground) return onGround(a, dt, { T, q, V, W, mv });
  const st = a.stick, perG = Math.max(1, W / (Math.max(1, q) * S * K)), pull = Math.min(14, 6 * perG); let want, roll;
  if (a.ap && (Math.abs(st.x) > .3 || Math.abs(st.y) > .3)) apOff(a); if (a.ap && !Y.nav(a)) apOff(a);
  if (a.ap) {
    const I = ils(a), g = groundVel(a); let gam = a.hold.pitch - a.alpha, bank = a.hold.bank;
    if (a.lat === 'HDG') bank = clamp(wrap(a.hdgBug - a.hdg) * 1.4, -28, 28); else if (a.lat === 'NAV') bank = clamp(wrap(toWp(a).brg - g.trk) * 1.4, -28, 28);
    else if (a.lat === 'APR') bank = I.valid && Math.abs(I.loc) < 12 ? clamp(wrap(strip(a).hdg + clamp(side(a) / 14, -40, 40) - g.trk) * 1.6, -28, 28) : 0;
    if (a.ver) { gam = Math.asin(clamp((a.hold.alt - a.alt) / 6 / a.tas, -.12, .12)) / RAD; if (a.ver === 'GS' && I.valid) { if (Math.abs(I.gs) < .15) a.capt = true; if (a.capt) { const path = I.d * Math.tan(SLOPE * RAD); gam = Math.asin(clamp((-g.gs * KT * Math.tan(SLOPE * RAD) + clamp((path - a.alt) / 4, -2.5, 2.5)) / a.tas, -.15, .1)) / RAD; } } }
    const n = Math.cos(a.gamma * RAD) / Math.max(.5, Math.cos(a.bank * RAD)) + clamp((gam - a.gamma) * RAD * a.tas / G / 1.2, -.35, .35); want = Math.min(zero(a) + n * perG, stallA(a) - 1); roll = clamp((bank - a.bank) * 1.6, -22, 22); a.trimA = a.alpha;
  } else { want = a.trimA + (st.y > 0 ? st.y * pull : st.y * pull * .7) - clamp(a.pitchRate * .4, -4, 4); roll = st.x * 90 * clamp(V / 180, .35, 1) - a.slip * 4; }
  a.alpha += (clamp(want, zero(a) - 3 * perG, 21) - a.alpha) * Math.min(1, dt * 3); const cl = lift(a, a.alpha), gone = clamp((a.alpha - stallA(a)) / 3, 0, 1); a.buffet = clamp((a.alpha - stallA(a) + 1.6) / 3, 0, 1); a.nz = clamp(q * S * cl / W, -4, 8.5); if (gone) roll += Math.sin(a.t * 2.4) * 16 * gone;
  a.bank = wrap(a.bank + roll * dt); const p0 = a.pitch; a.gamma = clamp(a.gamma + (a.nz * Math.cos(a.bank * RAD) - Math.cos(a.gamma * RAD)) * G / a.tas / RAD * dt, -85, 85); a.turn = a.nz * Math.sin(a.bank * RAD) * G / (a.tas * Math.max(.2, Math.cos(a.gamma * RAD))) / RAD - a.slip * .5; a.hdg = hdg360(a.hdg + a.turn * dt); a.pitch = a.alpha * Math.cos(a.bank * RAD) + a.gamma; a.pitchRate += ((a.pitch - p0) / dt - a.pitchRate) * Math.min(1, dt * 5);
  a.acc = (T - drag(a, q, cl)) / a.m - G * Math.sin(a.gamma * RAD); a.tas = Math.max(25, a.tas + a.acc * dt); const g = groundVel(a); a.x += g.vx * dt; a.y += g.vy * dt; a.alt += a.tas * Math.sin(a.gamma * RAD) * dt;
  if (a.route[a.wp] && a.wp < 3 && a.lat === 'NAV' && a.ap && toWp(a).nm < .8) a.wp++;
  if (a.map) { a.floor = R.ground(a.x, a.y); if (ra(a) > 60 || !a.field) a.field = R.choose(a); a.high = (a.gear < 1 || !ils(a).valid) && R.ahead(a, g, a.tas * Math.sin(a.gamma * RAD)); }
  if (a.alt <= (a.floor || 0)) touch(a, g); else talk(a, V); if (a.phase === 'TAKEOFF' && altFt(a) > 1000) a.phase = 'CLIMB';
}
function engine(a, dt, mv) {
  const e = a.eng, q = a.sys, spin = Y.cranking(a), fuelled = a.pos !== 'CUT' && !a.cutoff && a.fuel > 0; if (a.fuel <= 0 || !fuelled) e.run = false; else if (!e.run && spin && e.n >= 8 && q.ign !== 'OFF' && q.pump) { e.run = true; q.hot = e.n < 12; }
  if (a.fire && a.cutoff && !e.run) { q.fireT += dt; if (q.fireT > 6) a.fire = false; }
  const ask = a.pos === 'ON' ? Math.abs(a.lever) : 0, tq = e.run && e.n > 60 ? Math.min(ask, 100 * avail(a.alt)) : 0; e.tq = mv(e.tq, tq, 28); const to = e.run ? ngOf(Math.max(tq, e.tq)) : spin ? 20 : a.ground ? 0 : 9; e.n = mv(e.n, to, e.run ? (e.n < 50 ? 3.6 : 9) : to > e.n ? 2.4 : 6);
  e.np = mv(e.np, !e.run ? 0 : e.n < 55 ? e.n * .27 : a.ground ? clamp(49 + e.tq * 6, 0, 100) : 100, e.run ? 22 : 9);
  const light = e.run && e.n < 58, t5 = e.run ? (light ? (q.hot ? 985 : 640 + (e.n > 20 ? 90 : 0)) : 480 + 3.4 * e.tq + 60 * (1 - avail(a.alt)) + (a.fire ? 130 : 0)) : spin ? 40 : 28; e.t5 = mv(e.t5, t5, e.run ? 95 : e.t5 > 300 ? 40 : 9);
  e.ff = e.run ? (light ? 70 : 115 + 2.55 * e.tq * (.55 + .45 * avail(a.alt))) : 0; e.oil = mv(e.oil, e.run ? 80 + 32 * clamp((e.n - 30) / 35, 0, 1) : e.n * .8, 25); e.oilT = mv(e.oilT, e.run ? 71 + e.tq * .12 : 24, 1.5); a.fuel = Math.max(0, a.fuel - e.ff * dt / 3600);
}
function touch(a, g) {
  const f = strip(a), x = along(a), y = side(a), fpm = Math.abs(vsFpm(a)), on = x > -60 && x < f.len && Math.abs(y) < f.half + 6 && Math.abs(wrap(a.hdg - f.hdg)) < 25; a.alt = a.floor || 0; if (!on || a.gear < 1 || fpm > 1000 || Math.abs(a.bank) > 15) { a.over = !on ? a.map ? R.hit(a) : 'TREES' : a.gear < 1 ? 'GEAR UP' : 'HARD'; return; }
  if (a.ap) apOff(a); a.down = { fpm, x, y, kt: cas(a) }; Object.assign(a, { ground: true, roll: g.gs * KT, gamma: 0, bank: 0, hdg: f.hdg, phase: 'LANDING', nz: 1, turn: 0, pitchRate: 0, buffet: 0 }); say(a, fpm < 250 ? 'SMOOTH' : fpm < 550 ? 'DOWN' : 'FIRM');
}
function onGround(a, dt, { T, q, V, W, mv }) {
  const f = strip(a), off = -side(a) * Math.min(1, dt * .4);
  const cl = lift(a, a.alpha), hold = a.park || a.brakePedal; let acc = (T - drag(a, q, cl * .3)) / a.m - .021 * G; if (hold) acc -= a.park ? 5 : 3.6 * (a.grip ?? 1); if (a.roll < .15 && acc < 0) { acc = 0; a.roll = 0; }
  a.acc = acc; a.roll = Math.max(0, a.roll + acc * dt); a.x += a.roll * dt * f.ux - off * f.uy; a.y += a.roll * dt * f.uy + off * f.ux; a.hdg = f.hdg; a.tas = Math.max(0, a.roll + a.wind.kt * KT * Math.cos((a.wind.dir - f.hdg) * RAD)); a.nz = 1;
  const up = a.stick.y > 0 && V > 62 ? clamp(a.stick.y * 14, 0, 10.5) : 0; a.pitch = mv(a.pitch, up, up > a.pitch ? 4.5 : 3); a.alpha = a.pitch;
  if (q * S * cl > W * 1.01 && a.pitch > 4 && a.phase !== 'LANDING' || a.phase === 'LANDING' && a.lever > 60 && q * S * cl > W * 1.01) Object.assign(a, { ground: false, phase: 'TAKEOFF', gamma: .3, trimA: a.alpha - 2, said: {}, down: null });
  const x = along(a), last = f.len + 60; if (x > last) { if (a.roll > 5) a.over = a.map ? R.hit(a) : 'TREES'; else { a.roll = 0; a.x -= (x - last) * f.ux; a.y -= (x - last) * f.uy; } }
}
// one message at a time, the most important first
function talk(a, V) {
  if (!Y.bus(a)) return; const vs = vsFpm(a), h = ra(a), low = a.sys.ralt && h < a.dh, I = ils(a), rep = (on, k, s, every) => { if (!on) { a.said[k] = 0; return false; } if (a.t - (a.said[k] || -99) > every) { a.said[k] = a.t; if (a.t - a.callT > 1.2) say(a, s); } return true; };
  if (rep(a.high || a.gear < .5 && vs < -1900 && h / -vs * 60 < 4.5, 'pull', 'PULL UP', 1.8)) return; if (rep(a.alpha > stallA(a) - 1.6, 'stall', 'STALL', 2)) return; if (rep(a.nz > 7, 'g', 'OVER G', 2)) return; if (rep(V > 320 || V > 155 && (a.flap > .05 || a.gear > .05 && V > 163), 'spd', 'SPEED', 3)) return; if (rep(Y.gearHorn(a), 'gear', 'LANDING GEAR', 3)) return;
  if (h > a.dh + 100) a.said.dh = false; if (low && a.gear === 1 && vs < 0 && I.valid) once(a, 'dh', 'MINIMUM'); if (a.fuel <= a.bingo) once(a, 'bingo', 'BINGO'); else if (a.fuel < a.joker) once(a, 'joker', 'JOKER');
}
export const lampsOf = a => Y.lamps(a);

// ---- places to start from
export const SCENES = {
  cold: { on: 'cold', x: SPOT }, ready: { on: 'ready', x: SPOT }, running: { on: 'running', x: SPOT }, lineup: { on: 'lineup', x: LINE }, landed: { on: 'landed', x: 1300 }, janeiro: { on: 'lineup', x: LINE, map: 'sdu20' },
  climb: { alt: 3500, kt: 160, x: 4, y: 2, hdg: 60, gamma: 7, lever: 92, phase: 'CLIMB', fuel: 460 }, cruise: { alt: 9500, kt: 210, x: -24, y: 22, hdg: 150, wp: 2, ap: 'NAV', fuel: 395 }, fast: { alt: 10000, kt: 250, x: -30, y: 10, hdg: 90, lever: 100, ap: 'HDG', fuel: 370 },
  hand: { alt: 7000, kt: 170, x: -12, y: 14, hdg: 120, fuel: 360 }, slow: { alt: 6000, kt: 0, x: -14, y: 10, hdg: 90, dirty: true, fuel: 320 }, home: { alt: 3000, kt: 190, x: -8, y: 9, hdg: 235, wp: 2, ap: 'NAV', fuel: 330 },
  approach: { alt: 2000, kt: 125, x: -7.5, y: .6, hdg: 100, dirty: true, ap: 'APR', ver: 'GS', fuel: 300, phase: 'APPROACH' }, final: { alt: 0, kt: 0, x: -2, y: 0, hdg: 91, dirty: true, gamma: -3, fuel: 290, phase: 'APPROACH' },
  bingo: { alt: 8000, kt: 200, x: -30, y: 20, hdg: 300, fuel: 181 }, gen: { alt: 9000, kt: 200, x: -20, y: 12, hdg: 110, ap: 'HDG', gen: true, fuel: 350 }, fire: { alt: 6500, kt: 170, x: -8, y: .4, hdg: 93, ap: 'HDG', fire: true, fuel: 340 },
};
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = make(), e = a.eng; a.id = id; a.fuel = s.fuel ?? FULL; a.m = EMPTY + a.fuel;
  if (s.on) {
    Object.assign(a, { ground: true, alt: 0, x: s.x, y: 0, hdg: RWY, phase: s.on === 'landed' ? 'LANDING' : 'GROUND', gear: 1, gearLever: 1, flap: 1, flapLever: 1, lever: 0, park: s.on !== 'landed', pitch: 0, alpha: 0, trimA: 2, roll: 0, tas: 5, autoRud: ['lineup', 'landed'].includes(s.on), fuel: s.on === 'landed' ? 280 : FULL }); Object.assign(e, { n: 64.6, np: 49, tq: 0, t5: 480, ff: 115, oil: 112 }); if (s.on === 'landed') a.down = { fpm: 200, x: 300, y: 0, kt: 95 };
    if (s.map) R.start(a, s.map); Y.state(a, s.on); for (let k = 0; k < 40; k++) step(a, .05); a.t = 0; for (const w of Y.alerts(a)) a.ack[w.id] = a.hudAck[w.id] = 1; if (s.on === 'ready') a.ack = {}; return a;
  }
  Object.assign(a, { x: s.x * NM, y: s.y * NM, hdg: s.hdg, hdgBug: s.hdg, alt: s.alt * FT, phase: s.phase || 'CRUISE', gamma: s.gamma || 0, wp: s.wp ?? 3 }); if (s.dirty) Object.assign(a, { gear: 1, gearLever: 1, flap: 1, flapLever: 1 }); if (id === 'final') a.alt = (TDZ - a.x) * Math.tan(SLOPE * RAD);
  a.tas = tasOf((s.kt || speeds(a).vapp) * KT, a.alt); const q = .5 * isa(a.alt).rho * a.tas ** 2, cl = a.m * G * Math.cos(a.gamma * RAD) / (q * S); a.alpha = a.trimA = zero(a) + cl / K; a.pitch = a.alpha + a.gamma; e.tq = 50; a.lever = s.lever ?? clamp(tqFor(drag(a, q, cl) + a.m * G * Math.sin(a.gamma * RAD), a.tas), 0, 100);
  e.tq = Math.min(a.lever, 100 * avail(a.alt)); Object.assign(e, { n: ngOf(e.tq), t5: 480 + 3.4 * e.tq, np: 100, oil: 112 }); if (s.ap) { a.ap = true; grab(a); a.lat = s.ap; a.ver = s.ver || 'ALT'; } if (s.dirty) a.sys.lt.ldg = true;
  if (s.fire) a.fire = true; if (s.gen) a.sys.genFail = true; for (const w of Y.alerts(a)) if (!s.fire && !s.gen) a.ack[w.id] = a.hudAck[w.id] = 1; if (a.fuel < a.joker) a.said.joker = true; step(a, .02); a.t = 0; return a;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
