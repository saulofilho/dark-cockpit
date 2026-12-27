// An F-14A Tomcat with TF30 engines, simplified, and one ship on an empty sea. The air is shared with the A320; the rest is not.
import { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf } from '../plane.js';
import * as Y from './systems.js';
export { KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf };
export { power, screens, radio, source, go, noGo, running, genOn, pressure } from './systems.js';

// ---- the ship lies at zero, bow to the east, and the wind blows down the deck. The angled deck is drawn straight
export const DECK = 65, LEN = 240, WIRES = [50, 62, 74, 86], AIM = 68, SLOPE = 3.5, CAT = 140, SPOT = 30, PARK = [195, 225], BRC = 90, S = 52.5, LB = .45359;
export const MIL = 80, MAX = 110, MODES = ['TO', 'CRUISE', 'A/A', 'A/G', 'LDG'], STEER = ['TACAN', 'DEST', 'AWL', 'VEC', 'MAN'], TOPS = { oil: 100, noz: 5, hyd: 4000 };
export const POINTS = [['ONE', -60, 34], ['TWO', -22, 0], ['SHIP', 0, 0]].map(([id, x, y]) => ({ id, x: x * NM, y: y * NM }));

export function make() {
  return {
    t: 0, x: 0, y: 0, alt: 5000 * FT, tas: 150, gamma: 0, bank: 0, hdg: 90, pitch: 5, alpha: 5, trimA: 5, nz: 1, gMax: 1, gMin: 1, acc: 0, slip: 0, turn: 0, m: 23600, ground: false, roll: 0, wind: { dir: 90, kt: 25 }, route: POINTS, wp: 2, phase: 'CRUISE',
    eng: [0, 1].map(() => ({ n: 85, tit: 900, ff: 3000, oil: 45, noz: 1, run: true, ab: 0 })), cut: [false, false], pulled: [false, false], fire: [false, false], shot: [0, 0], lever: 40, thr: 'BOOST', throtT: -99,
    sweep: 20, sweepMode: 'AUTO', sweepCmd: 20, emer: null, sys: Y.newSys(), flapLever: 0, flap: 0, gearLever: 0, gear: 0, hookLever: 0, hook: 0, spdSw: 0, spd: 0, dlc: false, wheel: 0, kneel: 0, kneelCmd: 0, cat: '', park: false, skid: true, nws: false, brakePedal: 0,
    stick: { x: 0, y: 0 }, sas: [true, true, true], ap: false, apHdg: 'OFF', apAlt: false, apVec: 'OFF', on: {}, hold: { pitch: 0, bank: 0, hdg: 0, alt: 0 }, apT: -99,
    mode: 'CRUISE', steer: 'TACAN', crs: BRC, hdgBug: 90, bug: 135, low: 200, bingo: 4000, qnh: 2992, fuel: 13000, qty: 'FEED', arm: 'OFF', acm: false, ack: {}, master: false, ballT: -99, call: '', callT: -99, said: {}, trap: null, over: '', wave: false, demo: 0,
  };
}

// ---- what the needles read
export const altFt = a => a.alt / FT, ra = a => a.ground ? DECK : Math.max(0, a.alt / FT), cas = a => casOf(a.tas, a.alt) / KT, mach = a => a.tas / isa(a.alt).a, vsFpm = a => a.ground ? 0 : a.tas * Math.sin(a.gamma * RAD) / FT * 60;
export const units = a => clamp(1.0989 * a.alpha + 3.01, 0, 30), alphaOf = u => (u - 3.01) / 1.0989, rpm = a => (a.eng[0].n + a.eng[1].n) / 2;
export const windAt = a => a.wind;
export function groundVel(a) { if (a.ground) return { vx: a.roll, vy: 0, gs: a.roll / KT, trk: a.hdg }; const w = a.wind, v = a.tas * Math.cos(a.gamma * RAD), vx = v * Math.sin(a.hdg * RAD) - w.kt * KT * Math.sin(w.dir * RAD), vy = v * Math.cos(a.hdg * RAD) - w.kt * KT * Math.cos(w.dir * RAD); return { vx, vy, gs: Math.hypot(vx, vy) / KT, trk: hdg360(Math.atan2(vx, vy) / RAD) }; }
export function tacan(a) { return { brg: hdg360(Math.atan2(-a.x, -a.y) / RAD), nm: Math.hypot(a.x, a.y, a.alt) / NM }; }
export function toWp(a) { const w = a.route[a.wp]; if (!w) return null; const dx = w.x - a.x, dy = w.y - a.y; return { id: w.id, nm: Math.hypot(dx, dy) / NM, brg: hdg360(Math.atan2(dx, dy) / RAD) }; }
// the beam from the ship: degrees above the glide path, degrees right of the centre line
export function ils(a) { const d = AIM - a.x, h = a.alt - DECK * FT; if (d < 5 || d > 12 * NM || Math.abs(a.y) > d * .4) return { valid: false, gs: 0, loc: 0, d }; return { valid: true, gs: Math.atan(h / d) / RAD - SLOPE, loc: -Math.atan(a.y / (d + 120)) / RAD, d }; }
export const needles = a => a.mode === 'LDG' && a.steer === 'AWL' && ils(a).valid;

// ---- wing: how far back, how much lift
const table = (t, v) => { for (let i = 1; i < t.length; i++) if (v <= t[i][0]) { const [x0, y0] = t[i - 1], [x1, y1] = t[i]; return y0 + (y1 - y0) * clamp((v - x0) / (x1 - x0), 0, 1); } return t.at(-1)[1]; };
export const program = M => table([[0, 20], [.4, 20], [.7, 25], [.8, 50], [.9, 60], [1, 68]], M);
export const sweepGoal = a => { const p = program(mach(a)); return a.emer !== null ? Math.max(a.emer, p) : a.sweepMode === 'AUTO' ? p : a.sweepMode === 'BOMB' ? Math.max(55, p) : Math.max(a.sweepCmd, p); };
const aft = a => (Math.min(a.sweep, 68) - 20) / 48, cla = (a, M) => (.088 - .036 * aft(a)) * (1 + .3 * Math.min(M, 1) ** 2), zero = a => -.6 + .4 * aft(a) - 6 * a.flap - (a.dlc ? -.9 - .7 * a.wheel : 0);
const TOP = 25;                                       // degrees: beyond this the wing gives nothing more
export function onSpeed(a) { return Math.sqrt(a.m * G / (.5 * 1.225 * S * cla(a, .2) * (alphaOf(15) - zero(a)))) / KT; }
export function speeds(a) { const v = onSpeed(a); return { on: v, vmax: a.flap > .05 ? 225 : a.gear > 0 ? 280 : 750 }; }
export function drag(a, q, M) { const s = aft(a), cl = q < 200 ? 0 : a.nz * a.m * G / (q * S), wave = clamp((M - .8 - .2 * s) / .15, 0, 1) * .035 * (1 - .6 * s); return q * S * (.021 + wave + a.gear * .024 + a.flap * .042 + a.spd * .036 + (a.dlc ? .01 : 0) + a.hook * .003 + (.052 + .05 * s) * cl * cl) + (a.eng.some(e => !e.run) ? q * S * .006 : 0); }
// ---- engines: newtons for one. Military power is the end of dry thrust; beyond it the afterburner lights
const lapse = (h, M) => (isa(h).rho / 1.225) ** .75 * (1 - .12 * M), dry = (h, M) => 46000 * lapse(h, M), wet = (h, M) => 82000 * (isa(h).rho / 1.225) ** .75 * (1 + .22 * M);
export const leverRpm = L => 70 + 30 * (clamp(L, 0, MIL) / MIL) ** .9, frac = n => .04 + .96 * clamp((n - 70) / 30, 0, 1) ** 1.5;
const leverFor = f => MIL * clamp((clamp(f, .04, 1) - .04) / .96, 0, 1) ** (1 / 1.35);

// ---- hands
const paddle = a => { if (a.ap) a.apT = a.t; a.ap = false; a.apHdg = 'OFF'; a.apAlt = false; a.apVec = 'OFF'; a.on = {}; a.sas[0] = a.sas[1] = false; a.dlc = false; a.wheel = 0; };
const release = a => { if (a.ap) a.apT = a.t; a.ap = false; a.apHdg = 'OFF'; a.apAlt = false; a.apVec = 'OFF'; a.on = {}; a.trimA = a.alpha; };
const boost = (a, lit) => { if (a.thr === 'AUTO') { a.thr = 'BOOST'; if (lit) a.throtT = a.t; } };
export const aclReady = a => { const I = ils(a); return !a.ground && I.valid && a.gear === 1 && I.d < 8 * NM; }, coupler = a => { const I = ils(a); return aclReady(a) && I.d < 5 * NM && Math.abs(I.loc) < 6 && Math.abs(I.gs) < 1; };
export const reference = a => a.ap && (a.apAlt && !a.on.alt || a.apHdg === 'GT' && !a.on.gt || a.apVec === 'ACL' && !a.on.acl);
export const canAuto = a => !a.ground && a.gear === 1 && rpm(a) >= 75 && rpm(a) <= 90;
export function act(a, what, how) {
  if (a.over || Y.handle(a, what, how)) return; const air = !a.ground;
  if (what === 'lever') { a.lever = clamp(how, 0, MAX); boost(a, true); if (a.lever >= MIL) { a.spdSw = 0; a.dlc = false; a.wheel = 0; } }
  else if (what === 'cut') a.cut[how] = !a.cut[how];
  else if (what === 'flaps') a.flapLever = how;
  else if (what === 'gear') { if (how || air) { a.gearLever = how; if (!how) boost(a, true); } }
  else if (what === 'hook') a.hookLever = how;
  else if (what === 'spdbrk') a.spdSw = how && a.lever < MIL ? 1 : 0;
  else if (what === 'sweepm') { a.sweepMode = how; if (how === 'MAN') a.sweepCmd = Math.round(a.sweep); }
  else if (what === 'sweep') { a.sweepMode = 'MAN'; a.sweepCmd = clamp(Math.round(sweepGoal(a) / 2) * 2 + how, program(mach(a)), 68); }
  else if (what === 'emer') { if (how < 60 || a.flap < .05 && (how < 70 || a.ground)) a.emer = how; }
  else if (what === 'mreset') { if (a.emer !== null && a.emer <= 68) { a.emer = null; a.sweepMode = 'AUTO'; } }
  else if (what === 'kneel') { if (a.ground && a.roll < 1) { a.kneelCmd = how; if (!how && a.cat === 'ready') a.cat = 'ready'; } }
  else if (what === 'park') a.park = !a.park && a.ground;
  else if (what === 'skid') a.skid = !a.skid;
  else if (what === 'launch') { if (a.cat === 'ready' && a.kneel === 1 && !a.park && a.sweep < 22 && a.lever >= MIL && a.eng.every(e => e.n > 97)) { a.cat = 'stroke'; a.call = 'LAUNCH'; a.callT = a.t; } }
  else if (what === 'trim') a.trimA = clamp(a.trimA + how * .4, -4, 20);
  else if (what === 'sas') { a.sas[how] = !a.sas[how] && Y.power(a); if (!a.sas[how]) release(a); }
  else if (what === 'ap') { if (a.ap) release(a); else if (air && a.sas.every(Boolean) && Math.abs(a.bank) < 60 && Math.abs(a.pitch) < 30) { a.ap = true; a.on = {}; grab(a); } }
  else if (what === 'aphdg') { a.apHdg = how; a.on.gt = false; if (a.ap && how === 'HDG') a.hold.hdg = a.hdg; }
  else if (what === 'apalt') { a.apAlt = !a.apAlt; a.on.alt = false; if (!a.apAlt && a.ap) grab(a); }
  else if (what === 'apvec') { a.apVec = how; a.on.acl = false; if (a.ap) grab(a); }
  else if (what === 'apref') { if (a.ground) a.nws = !a.nws && !a.cat; else if (a.ap) { if (a.apAlt && !a.on.alt) { a.on.alt = true; a.hold.alt = a.alt + a.tas * Math.sin(a.gamma * RAD) * 3; } if (a.apHdg === 'GT' && !a.on.gt) { a.on.gt = true; a.hold.trk = groundVel(a).trk; } if (a.apVec === 'ACL' && !a.on.acl && coupler(a)) { a.on.acl = true; a.on.alt = false; a.apAlt = false; } } }
  else if (what === 'paddle') { paddle(a); a.trimA = a.alpha; }
  else if (what === 'thr') { if (how === 'AUTO') { if (canAuto(a)) a.thr = 'AUTO'; } else a.thr = how; }
  else if (what === 'throff') boost(a, true);
  else if (what === 'dlc') { if (a.dlc) { a.dlc = false; a.wheel = 0; } else if (a.flap > .9 && a.lever < MIL && air && a.sas[0] && a.sas[1]) a.dlc = true; }
  else if (what === 'wheel') { if (a.dlc) a.wheel = clamp(a.wheel + how * .5, -1, 1); }
  else if (what === 'mode') a.mode = how; else if (what === 'steer') a.steer = how;
  else if (what === 'crs') a.crs = hdg360(a.crs + how); else if (what === 'hdgbug') a.hdgBug = hdg360(a.hdgBug + how); else if (what === 'bug') a.bug = clamp(a.bug + how, 80, 700); else if (what === 'low') a.low = clamp(a.low + how, 0, 5000); else if (what === 'bingo') a.bingo = clamp(a.bingo + how, 0, 16000); else if (what === 'qnh') a.qnh = clamp(a.qnh + how, 2810, 3100);
  else if (what === 'qty') a.qty = how; else if (what === 'arm') { a.arm = how; } else if (what === 'acm') { a.acm = !a.acm; }
  else if (what === 'pull') { a.pulled[how] = !a.pulled[how]; if (!a.pulled[how]) a.shot[how] = 0; }
  else if (what === 'bottle') { if (a.pulled[how] && !a.shot[how]) a.shot[how] = a.t || .01; }
  else if (what === 'gset') a.gMax = a.gMin = 1;
  else if (what === 'master') { a.master = false; }
}
const grab = a => { Object.assign(a.hold, { pitch: clamp(a.pitch, -30, 30), bank: Math.abs(a.bank) < 5 ? 0 : a.bank, hdg: a.hdg, alt: a.alt, trk: groundVel(a).trk }); };
const say = (a, k, s) => { if (a.said[k]) return false; a.said[k] = true; a.call = s; a.callT = a.t; return true; };

// ---- one step
export function step(a, dt) {
  a.t += dt; if (a.over) { a.call = { WATER: 'IN THE WATER', RAMP: 'RAMP STRIKE' }[a.over]; a.callT = a.t; return; }
  const M = mach(a), q = .5 * isa(a.alt).rho * a.tas * a.tas, V = cas(a), W = a.m * G, mv = (x, t, r) => x < t ? Math.min(t, x + r * dt) : Math.max(t, x - r * dt), live = a.eng.filter(e => e.run).length, hyd = Y.pressure(a); Y.tick(a, dt);
  // surfaces: the wings obey the Mach number; flaps wait for the wings
  if (hyd) { a.sweep = mv(a.sweep, sweepGoal(a), 10); a.flap = mv(a.flap, a.flapLever && a.sweep < 50 ? 1 : 0, .16); a.gear = mv(a.gear, a.gearLever, 1 / 7); if (V > 400 || a.lever >= MIL) a.spdSw = V > 400 ? 0 : a.spdSw; a.spd = mv(a.spd, a.spdSw, .5); }
  a.hook = mv(a.hook, a.hookLever, .7); a.kneel = mv(a.kneel, a.kneelCmd, .4); if (a.dlc && (a.flap < .8 || a.lever >= MIL)) { a.dlc = false; a.wheel = 0; }
  if (a.thr === 'AUTO') { if (a.ground || a.gear < 1) boost(a, true); else { const err = units(a) - 15, need = drag(a, q, M) + W * Math.sin(a.gamma * RAD) + a.m * clamp(err * .45, -1.6, 1.6); a.lever = mv(a.lever, leverFor(need / Math.max(1, live) / dry(a.alt, M)), 45); } }
  let T = 0; a.eng.forEach((e, i) => {
    if (a.cut[i] || a.pulled[i] || a.fuel <= 0) e.run = false; else if (!e.run && e.n >= 15 && Y.cranking(a, i)) e.run = true; else if (e.run && e.n < 45 && !Y.cranking(a, i)) e.run = false; if (a.fire[i] && a.pulled[i] && a.shot[i] && a.t - a.shot[i] > 5) a.fire[i] = false;
    const to = e.run ? leverRpm(a.lever) : Y.cranking(a, i) ? 24 : a.ground ? 0 : clamp(V / 14, 0, 25), ab = e.run && e.n > 98 ? clamp((a.lever - MIL) / (MAX - MIL), 0, 1) : 0; e.n = mv(e.n, to, e.run ? (e.n < 62 ? 4 : e.n < 80 ? 7 : 12) : to > e.n ? 3 : 9); e.ab = mv(e.ab, ab, .8);
    const f = e.run ? frac(e.n) : 0, F = f * dry(a.alt, M) + e.ab * (wet(a.alt, M) - dry(a.alt, M)); T += F; e.tit = mv(e.tit, e.run ? 640 + 480 * f ** .7 + (a.fire[i] ? 90 : 0) + i * 6 + (e.n < 60 ? 160 : 0) : Math.min(e.tit, 120), 90); e.ff = e.run ? 900 + 7600 * f * lapse(a.alt, M) : 0; e.oil = mv(e.oil, e.run ? 28 + 20 * f : 0, 12); e.noz = mv(e.noz, !e.run ? 0 : a.ground && a.lever < 5 ? 5 : e.ab > .02 ? 2 + 3 * e.ab : a.lever < 6 ? 1.4 : .3, 3);
    a.fuel = Math.max(0, a.fuel - (e.ff + e.ab * 26000 * lapse(a.alt, M)) * dt / 3600);
  }); a.m = 18300 + a.fuel * LB;
  a.slip += ((live === 1 ? (a.eng[0].run ? 1 : -1) * .5 * clamp(T / 46000, 0, 1) : 0) - a.slip) * dt * .8;
  if (a.ground) return onDeck(a, dt, { T, q, V, mv });
  const st = a.stick, k = cla(a, M), a0 = zero(a), perG = Math.max(.6, W / (Math.max(1, q) * S * k)), pull = Math.min(9 + 13 * clamp((V - 180) / 60, 0, 1), 5 * perG); let want, roll;
  if (a.ap && (Math.abs(st.x) > .05 || Math.abs(st.y) > .05)) { a.moved = true; if (Math.abs(st.y) > .5) a.on.alt = a.apAlt = false; if (a.on.acl) release(a); }
  if (a.ap && !(Math.abs(st.x) > .05 || Math.abs(st.y) > .05)) {
    if (a.moved) { a.moved = false; const h = a.hold.alt; grab(a); if (a.on.alt) a.hold.alt = h; } const I = ils(a), g = groundVel(a); let gam = a.hold.pitch - a.alpha, bank = a.hold.bank;
    if (a.apHdg === 'HDG' && Math.abs(a.hold.bank) < 5) bank = clamp(wrap(a.hold.hdg - a.hdg) * 1.5, -30, 30); if (a.on.gt) bank = clamp(wrap(a.hold.trk - g.trk) * 1.5, -30, 30);
    if (a.on.alt) gam = Math.asin(clamp((a.hold.alt - a.alt) / 5 / a.tas, -.2, .2)) / RAD;
    if (a.on.acl) { if (!I.valid && a.x < 0) { release(a); } else { const trk = BRC + clamp(a.y / 9, -25, 25); bank = clamp(wrap(trk - g.trk) * 2, -20, 20); const path = DECK * FT + (AIM - a.x) * Math.tan(SLOPE * RAD); gam = Math.asin(clamp((-g.gs * KT * Math.tan(SLOPE * RAD) + clamp((path - a.alt) / 3, -3, 3)) / a.tas, -.2, .1)) / RAD; } }
    if (a.on.acl === undefined && !a.ap) return; const n = Math.cos(a.gamma * RAD) / Math.max(.5, Math.cos(a.bank * RAD)) + clamp((gam - a.gamma) * RAD * a.tas / G / .9, -.35, .35); want = a0 + n * perG; roll = clamp((bank - a.bank) * 1.6, -25, 25); a.trimA = a.alpha;
  } else { want = a.trimA + (st.y > 0 ? st.y * pull : st.y * pull * .7) - clamp((a.pitchRate || 0) * (a.sas[0] ? .55 : .2), -4, 4); roll = st.x * (a.sas[1] ? 45 : 55) * clamp(V / 250, .5, 1) + (live === 1 ? (a.eng[0].run ? 1 : -1) * .5 : 0); }
  const limit = Math.min(TOP, a0 + 6.5 * perG); a.buffet = clamp((units(a) - 17) / 8, 0, 1); a.alpha += (clamp(want, a0 - 2.5 * perG, limit) - a.alpha) * Math.min(1, dt * 2.6);
  a.nz = (a.alpha - a0) / perG; if (units(a) > 26) roll += Math.sin(a.t * 2.1) * 14; a.gMax = Math.max(a.gMax, a.nz); a.gMin = Math.min(a.gMin, a.nz);
  a.bank = wrap(a.bank + roll * dt); const dg = (a.nz * Math.cos(a.bank * RAD) - Math.cos(a.gamma * RAD)) * G / a.tas / RAD, p0 = a.pitch; a.gamma = clamp(a.gamma + dg * dt, -85, 85); const dh = a.nz * Math.sin(a.bank * RAD) * G / (a.tas * Math.max(.2, Math.cos(a.gamma * RAD))) / RAD; a.hdg = hdg360(a.hdg + dh * dt); a.turn = dh; a.pitch = a.alpha * Math.cos(a.bank * RAD) + a.gamma; a.pitchRate = (a.pitchRate || 0) + ((a.pitch - p0) / dt - (a.pitchRate || 0)) * Math.min(1, dt * 5);
  a.acc = (T - drag(a, q, M)) / a.m - G * Math.sin(a.gamma * RAD); a.tas = Math.max(35, a.tas + a.acc * dt); const g = groundVel(a), x0 = a.x; a.x += g.vx * dt; a.y += g.vy * dt; a.alt += a.tas * Math.sin(a.gamma * RAD) * dt;
  // the deck, the stern, the sea
  if (a.alt <= DECK * FT && a.x >= 0 && a.x <= LEN && Math.abs(a.y) < 14 && Math.abs(wrap(a.hdg - BRC)) < 30) { if (a.gear < 1) { a.over = 'RAMP'; return; } touch(a, g); }
  else if (a.alt < DECK * FT && a.x > 0 && x0 <= 0 && Math.abs(a.y) < 20) a.over = 'RAMP'; else if (a.alt <= 0) { a.alt = 0; a.over = 'WATER'; }
  if (a.phase === 'LAUNCH' && altFt(a) > 1500) a.phase = 'CLIMB'; talk(a); lamps(a);
}
function touch(a, g) {
  const wire = WIRES.findIndex(w => w >= a.x), caught = a.hook === 1 && wire >= 0; a.trap = { fpm: Math.abs(vsFpm(a)), x: a.x, y: a.y, wire: caught ? wire + 1 : 0, u: units(a) }; Object.assign(a, { alt: DECK * FT, ground: true, roll: g.vx, gamma: 0, bank: 0, hdg: BRC, phase: 'LANDING', touchT: a.t, dlc: false, wheel: 0, slip: 0, turn: 0 }); if (a.ap) release(a); boost(a, false); a.nz = 1;
  a.call = caught ? 'WIRE ' + a.trap.wire : 'BOLTER'; a.callT = a.t; a.wave = false;
}
function onDeck(a, dt, { T, q, V, mv }) {
  a.pitchRate = 0; const landed = a.phase === 'LANDING', wire = landed && a.hook > .3 && a.trap?.wire; let acc;
  if (a.cat === 'stroke') { acc = 21.5; } else if (a.cat === 'ready') acc = 0;
  else { acc = (T - drag(a, q, .1)) / a.m - .02 * G; if (wire && a.roll > 0) acc = Math.min(acc, 0) - 17; else if (a.park || a.brakePedal) acc = a.roll > .2 ? acc - (a.park ? 5 : 4 * (a.grip ?? 1)) : Math.min(0, acc - 4); if (a.roll <= .05 && acc < 0) { acc = 0; a.roll = 0; } if (a.lever < 3 && a.roll < 1 && !a.brakePedal) acc = Math.min(acc, 0); if (wire && a.roll < .3) { a.roll = 0; acc = 0; } if (a.kneel > .5) acc = Math.min(acc, 0), a.roll = 0; }
  a.acc = acc; a.roll = Math.max(0, a.roll + acc * dt); if (!a.cat && a.phase === 'DECK' && a.roll < .05 && Math.abs(a.x - CAT) < 7) { a.cat = 'ready'; a.x = CAT; a.nws = false; } if (wire && a.roll === 0 && a.trap.x + 75 < a.x) a.stopped = true; a.x += a.roll * dt; a.y += (0 - a.y) * Math.min(1, dt * .5); a.tas = a.roll + a.wind.kt * KT * Math.cos((a.wind.dir - BRC) * RAD); a.nz = 1; const fly = a.phase !== 'LANDING' || !wire; a.pitch = mv(a.pitch, a.cat && a.kneel > .5 ? -1 : landed && !wire && a.lever >= MIL ? 7 : 0, landed ? 6 : 3); a.alpha = Math.max(a.pitch, 0);
  if (a.x > LEN && fly) { const shot = a.cat === 'stroke'; Object.assign(a, { ground: false, cat: '', gamma: shot ? 2.5 : 0, alpha: shot ? 9 : a.pitch + 1, phase: 'LAUNCH', kneelCmd: 0, kneel: 0, said: {}, trap: null, nws: false, tas: Math.max(30, a.tas) }); if (shot) a.trimA = zero(a) + .93 * a.m * G / (.5 * 1.225 * a.tas ** 2 * S * cla(a, .24)); a.pitch = a.alpha + a.gamma; }
  else if (a.x > LEN) { a.x = LEN; a.roll = 0; } lamps(a);
}
// the officer on the stern watches the last mile, and talks
function talk(a) {
  const I = ils(a); if (I.d > 1.6 * NM || a.x > AIM) { a.wave = false; for (const k of ['ball', 'wave']) delete a.said[k]; return; } if (!I.valid || a.gamma > 1 || a.phase === 'LAUNCH') return; a.phase = 'APPROACH';
  if (I.d < .78 * NM && say(a, 'ball', 'CALL THE BALL')) { a.ballT = a.t; return; } if (I.d > .72 * NM || I.d < 90) return;
  if (!a.wave && (I.d < 700 && (I.gs < -1.1 || I.gs > 1.6 || Math.abs(I.loc) > 2.2) || I.d < 1000 && (a.gear < 1 || a.hook < 1))) { a.wave = true; say(a, 'wave', 'WAVE OFF'); return; } if (a.wave || a.t - a.callT < 3.6 || I.d < 260) return;
  const s = I.gs < -.45 ? 'POWER' : I.gs > .6 ? "YOU'RE HIGH" : I.loc > .7 ? 'COME LEFT' : I.loc < -.7 ? 'COME RIGHT' : units(a) > 17 ? "YOU'RE SLOW" : units(a) < 13 ? "YOU'RE FAST" : ''; if (s) { a.call = s; a.callT = a.t; }
}

// ---- lights
export function cautions(a) {
  const c = [], V = cas(a); if (!Y.power(a)) return c; a.eng.forEach((e, i) => { const s = 'LR'[i]; if (!Y.genOn(a, i)) c.push(s + ' GEN'); if (!e.run) c.push(s + ' FUEL PRESS'); }); if (a.eng.some(e => e.oil < 11)) c.push('OIL PRESS'); if (a.sys.low) c.push('HYD PRESS'); if (a.sys.canopy < 1) c.push('CANOPY'); if (a.sweep > 68.5 && a.emer !== 75 || a.emer === 75 && a.sweep < 75) c.push('HZ TAIL AUTH');
  if (!a.sas[0]) c.push('PITCH STAB'); if (!a.sas[1]) c.push('ROLL STAB'); if (!a.sas[2]) c.push('YAW STAB OUT'); if (a.flap > .03 && V > 225) c.push('FLAP'); if (a.fuel <= a.bingo) c.push('BINGO'); if (a.fuel < 2000) c.push('L FUEL LOW', 'R FUEL LOW'); if (a.kneel > .05 && a.lever < MIL) c.push('LAUNCH BAR'); return c;
}
export const stores = a => { const wing = clamp(a.fuel - 12200, 0, 4000), body = a.fuel - wing, left = body * .48; return { wing: [wing / 2, wing / 2], feed: [Math.min(1500, left), Math.min(1600, body - left)], ext: [0, 0], tape: [left, body - left] }; };
export const wheels = a => !a.ground && a.gear < 1 && a.flap > .3 && a.lever < leverFor(frac(85));
// the lamps by the windshield: 1 slow (green), 2 on speed (amber), 4 fast (red); together they mean "a little"
export function indexer(a) { if (a.gear < 1 || a.ground) return 0; const u = units(a), s = u > 16 ? 1 : u > 15.5 ? 3 : u > 14.5 ? 2 : u > 14 ? 6 : 4; return a.hook < 1 && a.t * 3 % 1 > .5 ? 0 : s; }
export const ball = a => { const I = ils(a); return I.valid ? clamp(I.gs / .55, -2, 2) : null; };
function lamps(a) { const c = cautions(a); if (!Y.power(a)) a.master = false; if (c.some(k => !a.ack[k])) a.master = true; a.ack = Object.fromEntries(c.map(k => [k, 1])); }

// ---- places to start from
export const SCENES = {
  cold: { deck: true, x: SPOT, state: 'cold' }, ready: { deck: true, x: SPOT, state: 'ready' }, running: { deck: true, x: SPOT, state: 'running' }, parked: { deck: true, x: 150, state: 'parked', fuel: 5200 },
  cat: { deck: true }, climb: { alt: 12000, mach: .62, x: 14, y: 4, hdg: 70, gamma: 5, lever: MIL, phase: 'CLIMB', fuel: 14200 },
  cruise: { alt: 28000, mach: .72, x: -70, y: 30, hdg: 110, ap: true }, fast: { alt: 35000, mach: 1.12, x: -90, y: 20, hdg: 90, lever: 100, fuel: 11000, ap: true },
  hand: { alt: 8000, kt: 280, x: -40, y: 12, hdg: 100 }, onspeed: { alt: 5000, kt: 0, x: -30, y: 6, hdg: 90, dirty: true, fuel: 7000, mode: 'LDG' },
  approach: { alt: 1200, kt: 0, x: -6, y: .12, hdg: 90, dirty: true, fuel: 6000, mode: 'LDG', steer: 'AWL', phase: 'APPROACH', ap: true, thr: 'AUTO' }, groove: { alt: 0, kt: 0, x: -1.25, y: 0, hdg: 90, dirty: true, fuel: 5600, mode: 'LDG', steer: 'AWL', gamma: -2.85, phase: 'APPROACH', thr: 'AUTO' },
  bingo: { alt: 20000, mach: .68, x: -75, y: 20, hdg: 200, fuel: 4040 }, home: { alt: 3000, kt: 300, x: -18, y: .4, hdg: 90, ap: true, fuel: 6400 }, gen: { alt: 24000, mach: .7, x: -60, y: 20, hdg: 110, ap: true, gen: 0 }, fire: { alt: 9000, kt: 300, x: -30, y: 12, hdg: 110, fire: 1, fuel: 9000, ap: true },
};
// parked on the ship: dark, on the cables, engines turning, or just out of the wire
function onSpot(a, s) {
  const q = a.sys, off = ['cold', 'ready'].includes(s.state); Object.assign(a, { x: s.x, cat: '', fuel: s.fuel || 15800, m: 18300 + (s.fuel || 15800) * LB }); if (s.state === 'parked') { Object.assign(a, { phase: 'LANDING', park: false, flap: 1, flapLever: 1, mode: 'LDG', trap: { wire: 3, x: 74, y: 0, fpm: 600, u: 15 } }); return; }
  Object.assign(a, { emer: 75, sweep: 75, sas: [false, false, false] }); Object.assign(q, { disp: false, radio: false }); if (!off) return;
  a.cut = [true, true]; a.eng.forEach(e => Object.assign(e, { run: false, n: 0, tit: 20, ff: 0, oil: 0, noz: 0 })); Object.assign(q, { src: 'OFF', xfer: false, hyd: [0, 0], low: true }); if (s.state === 'ready') Object.assign(q, { ext: true, air: true }); else Object.assign(q, { canopy: 0, canopyTo: 0 });
}
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = make(); a.id = id; a.fuel = s.fuel ?? 12000; a.m = 18300 + a.fuel * LB;
  if (s.deck) { Object.assign(a, { ground: true, alt: DECK * FT, x: CAT, y: 0, hdg: BRC, cat: 'ready', phase: 'DECK', gear: 1, gearLever: 1, lever: 0, fuel: 15800, mode: 'TO', pitch: 0, alpha: 0, tas: a.wind.kt * KT, park: true, trimA: 5 }); a.eng.forEach(e => Object.assign(e, { n: 70, tit: 640, ff: 1100, noz: 5, oil: 30 })); if (s.state) onSpot(a, s); for (let k = 0; k < 100; k++) step(a, .05); a.t = 0; a.master = false; return a; }
  Object.assign(a, { x: s.x * NM, y: s.y * NM, hdg: s.hdg, alt: s.alt * FT, phase: s.phase || 'CRUISE', mode: s.mode || 'CRUISE', steer: s.steer || 'TACAN', gamma: s.gamma || 0, lever: s.lever ?? 40 }); if (s.x === SCENES.groove.x && id === 'groove') a.alt = DECK * FT + (AIM - a.x) * Math.tan(SLOPE * RAD);
  if (s.dirty) Object.assign(a, { gear: 1, gearLever: 1, flap: 1, flapLever: 1, hook: 1, hookLever: 1, bug: Math.round(onSpeed({ ...a, flap: 1 })) }); if (id === 'cruise') a.wp = 1;
  a.tas = s.mach ? s.mach * isa(a.alt).a : tasOf((s.kt || onSpeed(a)) * KT, a.alt); const M = mach(a), q = .5 * isa(a.alt).rho * a.tas ** 2; a.sweep = sweepGoal(a); a.alpha = a.trimA = zero(a) + a.m * G * Math.cos(a.gamma * RAD) / (q * S * cla(a, M)); a.pitch = a.alpha + a.gamma;
  if (s.lever === undefined) a.lever = leverFor((drag(a, q, M) + a.m * G * Math.sin(a.gamma * RAD)) / 2 / dry(a.alt, M)); if (s.ap) { a.ap = true; grab(a); a.apAlt = a.on.alt = true; a.apHdg = 'HDG'; } if (s.thr) a.thr = s.thr;
  a.eng.forEach(e => { e.n = leverRpm(a.lever); const f = frac(e.n); e.tit = 640 + 480 * f ** .7; e.oil = 28 + 20 * f; e.ab = clamp((a.lever - MIL) / (MAX - MIL), 0, 1); e.noz = e.ab > .02 ? 2 + 3 * e.ab : .3; }); lamps(a); a.master = false; if (s.fire !== undefined) a.fire[s.fire] = true; if (s.gen !== undefined) a.sys.genFail[s.gen] = true; step(a, .02); a.t = 0; return a;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
