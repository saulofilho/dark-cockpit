// An Embraer 190 with CF34-10E engines, simplified. The air, the runway and the route are shared with the A320; the aeroplane is not.
import { CIRCUIT, KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf, FIELD, ROUTE, CRZ, groundVel, cas, mach, altFt, ra, vsFpm, ils } from '../plane.js';
import { normal, coldDark, systems, starter, running, notes, PRESS, SET, power } from './systems.js';
import { newFms, emptyFms } from './fms.js';
export * from '../plane.js';

// ---- wing: stall speed at 43 tonnes (1 g, knots), angle of attack at the stall, drag, placard speed, and the speed the computer asks for
export const CONF = [
  { name: '0', deg: 0, slat: 0, vs: 150, amax: 11, cd: 0, vfe: 320, sked: 210 }, { name: '1', deg: 7, slat: 15, vs: 129, amax: 15, cd: .012, vfe: 230, sked: 180 }, { name: '2', deg: 10, slat: 15, vs: 122, amax: 15, cd: .018, vfe: 215, sked: 160 }, { name: '3', deg: 20, slat: 15, vs: 115, amax: 15, cd: .030, vfe: 200, sked: 150 },
  { name: '4', deg: 20, slat: 25, vs: 109, amax: 15.5, cd: .034, vfe: 180, sked: 140 }, { name: '5', deg: 20, slat: 25, vs: 109, amax: 15.5, cd: .036, vfe: 180, sked: 140 }, { name: 'FULL', deg: 37, slat: 25, vs: 103, amax: 13.5, cd: .068, vfe: 165, sked: 130 },
];
export const MMO = .82, VLE = 265, VLO = [235, 265], S = 92.5, W0 = 43000;
export const LIMITS = { to: 95, clb: 94, con: 95, idle: 26, n1: 100, n2: 100, itt: 983, ittCon: 960 };
export const LEVER = { REV: -20, IDLE: 0, TOGA: 45, MAX: 50 }, GEAR = ['UP', 'DN'], BRAKES = ['RTO', 'OFF', 'LO', 'MED', 'HI'];
const slope = M => .105 * (1 + .5 * M * M), clMax = c => W0 * G / (.5 * 1.225 * (c.vs * KT) ** 2 * S), zero = c => c.amax - clMax(c) / slope(.25);
export const confOf = a => CONF[a.conf];

export function make() {
  return {
    t: 0, x: 0, y: 0, alt: 3000 * FT, tas: 130, gamma: 0, bank: 0, hdg: 90, pitch: 3, alpha: 3, nz: 1, acc: 0, slip: 0, m: W0, ground: false, wind: { dir: 270, kt: 10 }, wp: 6, route: ROUTE, crz: CRZ, fuel: 5200, phase: 'CRUISE',
    eng: [0, 1].map(() => ({ n1: 40, n2: 75, egt: 520, ff: 600, oil: 50, on: true, run: true, start: false, fail: false, wob: 0 })), lever: 28, conf: 0, flapLever: 0, flap: 0, slat: 0, gear: 0, gearLever: 0, spd: 0, spdLever: 0, gspl: 0, abrk: 'OFF', park: false, brake: 0, decel: 0, trimV: 250,
    stick: { x: 0, y: 0 }, ap: [false], fd: true, yd: true, atArm: false, at: '', lat: '', vert: '', armLat: '', armVert: [], vnav: false, vnavArm: false, lowBank: false, land: '', boxed: {}, gp: { spd: 250, mach: false, fms: true, hdg: 90, alt: 5000, vs: 0, fpa: 0 },
    std: false, qnh: 1013, mins: 200, perf: { v1: 130, vr: 132, v2: 138, flaps: 2 }, apWarn: false, atWarn: false, shaker: false, limited: false, warn: [], cas: [], ack: {}, call: '', callT: -99, said: {}, cfg: '', gammaRate: 0,
    fire: [false, false], pulled: [false, false, false], shot: 0, sys: normal(), fms: newFms(),
  };
}

// ---- what the screens and the lessons read
export const vmoAt = h => h < 8000 ? 300 : h > 10000 ? 320 : 300 + (h - 8000) / 100;
export function speeds(a) {
  const c = confOf(a), k = Math.sqrt(a.m / W0), vs = c.vs * k, load = Math.sqrt(Math.max(.5, a.nz)), v5 = CONF[5].vs * k * 1.23, vfull = CONF[6].vs * k * 1.23;
  const vmo = Math.min(vmoAt(altFt(a)), casOf(MMO * isa(a.alt).a, a.alt) / KT);
  return { stall: vs * load, amber: vs * load * 1.13, shake: vs * load * 1.07, dot: CONF[0].vs * k * 1.36, vmax: Math.min(vmo, c.vfe, a.gear > 0 ? VLE : 999), vmo, v5, vfull, vref: a.flapLever === 6 ? vfull : v5, vfs: 210, v1: a.perf.v1, vr: a.perf.vr, v2: a.perf.v2 };
}
// the speed the flight computer wants: 210 to clean up, 250 low, faster high, and a fixed step for each flap position on the way in
export function fmsSpeed(a) {
  const h = altFt(a), v = speeds(a), i = a.flapLever;
  if (a.phase === 'TAKEOFF') return { kt: v.v2 + 10 }; if (i) return { kt: a.phase === 'APPROACH' || a.phase === 'DESCENT' ? i > 4 ? Math.round((i === 6 ? v.vfull : v.v5) + 5) : CONF[i].sked : Math.min(210, CONF[i].vfe - 8) };
  if (a.phase === 'APPROACH') return { kt: 210 }; if (h < 10000) return { kt: 250 }; const m = casOf(.78 * isa(a.alt).a, a.alt) / KT; return m < 290 ? { kt: m, m: .78 } : { kt: 290 };
}
export function targetSpeed(a) { const f = a.gp; if (f.fms) return fmsSpeed(a); return f.mach ? { kt: casOf(f.spd / 100 * isa(a.alt).a, a.alt) / KT, m: f.spd / 100 } : { kt: f.spd }; }
export const apOn = a => a.ap[0], guided = a => apOn(a) || a.fd;
export const atHolds = a => ['TO', 'SPDT', 'SPDE', 'GA', 'RETD'].includes(a.at);
// the strip on top of the flight display, column by column; `fms` paints a mode magenta
export function fma(a) {
  const on = guided(a), beam = ['GS', 'FLARE'].includes(a.vert), arm = [];
  if (on) { arm.push(...a.armVert); if (a.vnavArm) arm.push('VNAV'); if (['FLCH', 'VS', 'FPA', 'PTH'].includes(a.vert)) arm.unshift('ASEL'); }
  return { at: a.at, atOn: a.atArm, ap: apOn(a), lat: on ? a.lat : '', vert: on ? a.vert : '', armL: on ? a.armLat : '', armV: arm, latFms: a.lat === 'LNAV', vertFms: a.vnav && !beam, spdFms: a.gp.fms, land: a.land };
}
export const trimUnits = a => clamp(4 - (a.trimV - 130) / 35, -4, 11);
export const flapsMoving = a => Math.abs(a.flap - CONF[a.flapLever].deg) > .2 || Math.abs(a.slat - CONF[a.flapLever].slat) > .2;

// ---- hands
const levelV = a => { const f = a.gp; if (!f.fms) return; const t = fmsSpeed(a); f.fms = false; f.mach = !!t.m; f.spd = t.m ? Math.round(t.m * 100) : Math.round(t.kt); };
const offApproach = a => { a.armVert = []; a.armLat = ''; a.land = ''; }, setV = (a, m) => { a.vert = m; a.vnav = false; a.vnavArm = false; if (!a.lat) a.lat = 'ROLL'; if (a.atArm && !a.ground) a.at = 'SPDT'; };
function change(a, fms) { const up = a.gp.alt * FT > a.alt; setV(a, 'FLCH'); a.vnav = !!fms; a.goUp = up; if (fms && !up) a.vert = 'PTH'; if (a.atArm) a.at = a.vert === 'PTH' ? 'SPDT' : 'SPDE'; if (up && a.phase === 'TAKEOFF' && ra(a) > 400) a.phase = 'CLIMB'; }
export function configFault(a) { return a.flapLever < 1 || a.flapLever > 4 ? 'FLAPS' : a.spdLever > .05 ? 'SPOILER' : a.park ? 'BRAKES' : trimUnits(a) < 1 || trimUnits(a) > 6 ? 'TRIM' : ''; }
export function act(a, what, how) {
  if (PRESS[what]) return PRESS[what](a.sys, a); if (SET[what]) return SET[what](a.sys, how, a);
  const f = a.gp, locked = a.vert === 'FLARE' || a.vert === 'GS' && !!a.land && a.land !== 'APPR 1', air = !a.ground;
  if (what === 'spd') { if (!f.fms) f.spd = f.mach ? clamp(f.spd + Math.sign(how), 60, 82) : clamp(f.spd + how, 100, 320); }
  else if (what === 'src') { if (f.fms) levelV(a); else f.fms = true; }
  else if (what === 'co') { if (!f.fms) { const kt = targetSpeed(a).kt; f.mach = !f.mach; f.spd = f.mach ? Math.round(tasOf(kt * KT, a.alt) / isa(a.alt).a * 100) : Math.round(kt); } }
  else if (what === 'hdg') f.hdg = how === 'sync' ? Math.round(a.hdg) % 360 : hdg360(f.hdg + how);
  else if (what === 'alt') { f.alt = clamp(f.alt + how, 0, 41000); if (a.vert === 'ASEL') { f.vs = Math.round(vsFpm(a) / 100) * 100; setV(a, 'VS'); } else if (a.vert === 'ALT') a.holdAlt ??= a.alt; }
  else if (what === 'fpa') { f.fpa = clamp(Math.round((f.fpa + how) * 10) / 10, -9.9, 9.9); }
  else if (what === 'wheel') { if (a.vert === 'VS') f.vs = clamp(f.vs + how * 100, -8000, 6000); }
  else if (what === 'navb') { if (guided(a) && !locked && a.route[a.wp]) { if (a.ground || ra(a) < 200) a.armLat = a.armLat ? '' : 'LNAV'; else a.lat = a.lat === 'LNAV' ? 'ROLL' : 'LNAV'; if (a.vert === 'GS') { f.fpa = Math.round(a.gamma * 10) / 10; setV(a, 'FPA'); offApproach(a); } } }
  else if (what === 'hdgb') { if (guided(a) && air && !locked) { a.lat = a.lat === 'HDG' ? 'ROLL' : 'HDG'; if (a.vert === 'GS') { f.fpa = Math.round(a.gamma * 10) / 10; setV(a, 'FPA'); offApproach(a); } } }
  else if (what === 'app') { if (guided(a) && air && !locked) { if (a.armVert.includes('GS')) offApproach(a); else if (a.vert !== 'GS') { if (a.lat !== 'LOC') a.armLat = 'LOC'; a.armVert = ['GS']; a.phase = 'APPROACH'; } } }
  else if (what === 'bank') a.lowBank = !a.lowBank;
  else if (what === 'vnavb') { if (guided(a) && !locked) { if (a.ground || ra(a) < 400) a.vnavArm = !a.vnavArm; else if (a.vnav) setV(a, a.vert === 'ALT' ? 'ALT' : 'FPA'), f.fpa = Math.round(a.gamma * 10) / 10; else if (Math.abs(f.alt * FT - a.alt) < 60) { setV(a, 'ALT'); a.vnav = true; a.holdAlt = f.alt * FT; } else change(a, true); } }
  else if (what === 'flch') { if (guided(a) && air && !locked && Math.abs(f.alt * FT - a.alt) > 60) change(a); }
  else if (what === 'altb') { if (guided(a) && air && !locked) { a.holdAlt = a.alt + vsFpm(a) * FT / 60 * 4; setV(a, 'ALT'); } }
  else if (what === 'fpab') { if (guided(a) && air && !locked) { f.fpa = Math.round(a.gamma * 10) / 10; setV(a, 'FPA'); } }
  else if (what === 'vsb') { if (guided(a) && air && !locked) { f.vs = Math.round(vsFpm(a) / 100) * 100; setV(a, 'VS'); } }
  else if (what === 'ap') {
    if (apOn(a)) { a.ap[0] = false; a.apWarn = true; return; } if (a.ground || ra(a) < 400 || a.shaker) return; a.ap[0] = true; a.yd = true; a.apWarn = false;
    if (!a.vert || a.vert === 'TO') { f.fpa = Math.round(a.gamma * 10) / 10; setV(a, 'FPA'); } if (!a.lat) a.lat = 'ROLL'; a.rollHold = 0;
  } else if (what === 'apoff') { if (apOn(a)) { a.ap[0] = false; a.apWarn = true; } else a.apWarn = false; }
  else if (what === 'yd') { if (!apOn(a)) a.yd = !a.yd; }
  else if (what === 'atb') { if (a.atArm) { a.atArm = false; a.at = ''; a.atWarn = true; } else { a.atArm = true; a.atWarn = false; if (air) a.at = a.vert === 'FLCH' ? 'SPDE' : 'SPDT'; } }
  else if (what === 'atoff') { if (a.atArm) { a.atArm = false; a.at = ''; a.atWarn = true; } else a.atWarn = false; }
  else if (what === 'toga') { if (a.ground) { if (['TAKEOFF', 'PREFLIGHT'].includes(a.phase)) { a.fd = true; a.vert = 'TO'; a.lat = 'ROLL'; a.armLat = a.route.length ? 'LNAV' : ''; a.vnavArm = a.route.length > 0; a.phase = 'TAKEOFF'; } } else if (ra(a) < 2500) { a.fd = true; setV(a, 'GA'); a.lat = 'TRACK'; a.trackTo = groundVel(a).trk; offApproach(a); a.phase = 'CLIMB'; f.fms = true; if (a.atArm) a.at = 'GA'; a.said = {}; } }
  else if (what === 'fd') { if (!apOn(a)) { a.fd = !a.fd; if (!a.fd) { a.vert = a.lat = ''; a.vnav = a.vnavArm = false; offApproach(a); if (a.atArm && air) a.at = 'SPDT'; } } }
  else if (what === 'baro') { if (how === 'std') a.std = !a.std; else if (!a.std) a.qnh = clamp(a.qnh + how, 745, 1100); }
  else if (what === 'mins') a.mins = clamp(a.mins + how, 0, 1000);
  else if (what === 'lever') { a.lever = clamp(how, a.ground ? LEVER.REV : 0, LEVER.MAX); if (a.ground && a.lever > 25 && a.phase === 'PREFLIGHT' && a.eng.every(running)) a.phase = 'TAKEOFF'; }
  else if (what === 'flaps') a.flapLever = clamp(how, 0, 6);
  else if (what === 'gear') { if (how === 1 || !a.ground) a.gearLever = how; }
  else if (what === 'spdbrk') a.spdLever = clamp(how, 0, 1);
  else if (what === 'abrk') { if (how !== 'RTO' || a.ground) a.abrk = how; }
  else if (what === 'trim') { if (!apOn(a) && !a.shaker && a.sys.pw.dc) a.trimV = clamp(a.trimV - how * 4, 105, 330); }
  else if (what === 'park') a.park = !a.park && a.ground;
  else if (what === 'handle') { a.pulled[how] = !a.pulled[how]; if (a.pulled[how]) a.shot = 0; }
  else if (what === 'bottle') { if (a.pulled.some(Boolean) && !a.shot) a.shot = a.t || .01; }
  else if (what === 'master') for (const m of a.cas) a.ack[m.s] = true;
  else if (what === 'fail') a.eng[how].fail = true;
}
const say = (a, k, s) => { if (a.said[k]) return; a.said[k] = true; a.call = s; a.callT = a.t; };

// ---- thrust: newtons, from N1
const lapse = (h, M) => 82000 * (isa(h).rho / 1.225) ** .85 * (1 - .5 * M), thrustOf = (n, h, M) => lapse(h, M) * (n / 100) ** 2.6, n1For = (T, h, M) => 100 * Math.max(0, T / lapse(h, M)) ** (1 / 2.6);
export const leverN1 = L => L <= 0 ? LIMITS.idle + Math.max(0, -L) * 2.3 : LIMITS.idle + (LIMITS.to - LIMITS.idle) * (L / 45) ** .8;
export const leverFor = n => 45 * (clamp(n - LIMITS.idle, 0, 99) / (LIMITS.to - LIMITS.idle)) ** 1.25;
export const rating = a => a.at === 'GA' || a.vert === 'GA' ? ['GA', LIMITS.to] : a.phase === 'TAKEOFF' || a.phase === 'PREFLIGHT' ? ['TO-1', LIMITS.to] : a.eng.some(e => !e.run) ? ['CON', LIMITS.con] : a.gear > 0 && !a.ground ? ['GA', LIMITS.to] : a.phase === 'CRUISE' ? ['CRZ', LIMITS.clb - 1] : ['CLB-1', LIMITS.clb];
export function drag(a, q, M, n) { const c = confOf(a), cl = a.ground ? .3 : n * a.m * G / Math.max(1, q * S), wave = M > .79 ? (M - .79) ** 2 * 12 : 0; return q * S * (.020 + c.cd * .8 + a.gear * .022 + a.spd * .045 + wave + .042 * cl * cl) + (a.eng.some(e => !e.run) ? q * S * .004 : 0); }

// ---- one step
export function step(a, dt) {
  a.t += dt; const M = mach(a), q = .5 * isa(a.alt).rho * a.tas * a.tas, v = speeds(a), V = cas(a), W = a.m * G, mv = (x, t, r) => x < t ? Math.min(t, x + r * dt) : Math.max(t, x - r * dt), C = CONF[a.flapLever];
  systems(a, dt); const act2 = a.sys.pw.ac[0] || a.sys.pw.ac[1];
  // slats go out first and come in last; electric motors move them
  if (!act2) { /* no generator, no flaps */ } else if (C.slat < a.slat && a.flap > C.deg + .1 || C.deg > a.flap && a.slat < C.slat - .1) { if (C.deg > a.flap) a.slat = mv(a.slat, C.slat, 3); else a.flap = mv(a.flap, C.deg, 1.8); } else { a.slat = mv(a.slat, C.slat, 3); a.flap = mv(a.flap, C.deg, 1.8); }
  a.conf = CONF.reduce((b, k, i) => a.flap >= k.deg - .1 && a.slat >= k.slat - .1 && i <= Math.max(a.flapLever, b) ? i : b, 0); if (a.sys.hyd[1] > 1000) a.gear = mv(a.gear, a.gearLever, 1 / 9);
  // the spoilers refuse the lever when slow or with flaps out
  const refuse = !a.ground && (a.flapLever >= 2 || V < 180 || a.lever > 40); a.disag = a.spdLever > .05 && refuse; a.spd = mv(a.spd, a.disag || a.ground ? 0 : a.spdLever * .6, .5);
  a.eng.forEach((e, i) => { if (!e.on || e.fail || a.pulled[i]) e.run = false; if (a.fire[i] && a.pulled[i] && a.shot && a.t - a.shot > 6) a.fire[i] = false; });
  const failed = a.eng.some(e => !e.run), live = a.eng.filter(e => e.run).length, D0 = drag(a, q, M, 1), tgt = targetSpeed(a), tgtTas = tasOf(tgt.kt * KT, a.alt), top = rating(a)[1];
  if (a.atArm && !a.at && a.ground && a.phase === 'TAKEOFF' && a.lever > 24 && V < 60) a.at = 'TO';
  if (atHolds(a)) {
    let n = LIMITS.idle; if (a.at === 'TO' || a.at === 'GA') n = top; else if (a.at === 'SPDE') n = a.goUp || a.vert === 'TO' ? top : LIMITS.idle;
    else if (a.at === 'SPDT') { const acc = clamp((tgtTas - a.tas) * .12, -.8, .8); n = clamp(n1For((D0 + W * Math.sin(a.gamma * RAD) + a.m * acc) / Math.max(1, live), a.alt, M), LIMITS.idle, failed ? LIMITS.con : a.phase === 'APPROACH' ? LIMITS.to : LIMITS.clb); a.lim = n >= LIMITS.clb && V < tgt.kt - 6; }
    a.lever = mv(a.lever, leverFor(n), 9);
  }
  let T = 0; a.eng.forEach((e, i) => {
    const crank = starter(a, e, i), young = e.run && a.ground && (crank || e.n2 < 60), to = young || crank ? (e.run && e.n2 > 34 ? 26 : 3) : !e.run ? (a.ground ? 0 : 11 * clamp(V / 150, 0, 1)) : leverN1(a.lever); e.n1 = mv(e.n1, to, young || crank ? 2.2 : to > e.n1 ? (e.n1 < 40 ? 6 : 14) : 12); const n = e.n1 / 100, F = e.run ? thrustOf(e.n1, a.alt, M) : 0; e.wob = Math.sin(a.t * 1.3 + i * 2) * .08; e.cmd = to;
    e.n2 = mv(e.n2, young ? 62 : crank ? 28 : e.run ? 52 + 45 * n ** .8 : a.ground ? 0 : 15 * clamp(V / 150, 0, 1), young || crank ? 2.6 : 8); e.egt = mv(e.egt, (young && e.n2 < 50 ? 640 : e.run ? 440 + 420 * n ** 3 + 25 * clamp(a.alt / 11000, 0, 1) + i * 7 : a.ground ? 25 : 90) + (a.fire[i] ? 120 : 0), e.run ? 40 : 14); e.oil = mv(e.oil, e.run ? 32 + 32 * n : a.ground ? 0 : 4, 8); e.ff = e.run ? 120 + F / G * (.34 + .33 * M) : 0; a.fuel -= e.ff * dt / 3600; a.m -= e.ff * dt / 3600; T += a.lever < 0 && a.ground ? -F * .5 : F;
  });
  a.slip += ((failed && live ? (a.eng[0].run ? -1 : 1) * .25 * clamp(T / 42000, 0, 1) : 0) - a.slip) * dt * .6;
  guide(a, dt, { T, tgtTas });
  const st = a.stick; let n = 1 / Math.max(.5, Math.cos(clamp(a.bank, -30, 30) * RAD)) * Math.cos(a.gamma * RAD), roll = 0;
  if (a.phase !== 'LANDING' && apOn(a) && (Math.abs(st.x) > .6 || Math.abs(st.y) > .6 || a.shaker)) { a.ap[0] = false; a.apWarn = true; }
  if (apOn(a)) { roll = clamp((a.cmdBank - a.bank) * .8, -5, 5); n += clamp((a.cmdGamma - a.gamma) * RAD * a.tas / G / 1.8, -.18, .18); a.trimV += clamp(V - a.trimV, -3, 3) * dt; }
  // by hand: the column asks for g, the trim remembers a speed and pulls the nose towards it, a turn needs back pressure
  else { n = Math.cos(a.gamma * RAD) + st.y * .8 + clamp((V - a.trimV) * .006, -.25, .25) - a.gammaRate * .02; roll = st.x * 18 + (failed && live ? (a.eng[0].run ? 1 : -1) * .6 : 0); if (Math.abs(a.bank) > 60 && Math.sign(st.x) === Math.sign(a.bank)) roll *= .2; }
  const c = confOf(a), sl = slope(M), a0 = zero(c), can = clMax(c) * q * S / W; a.shaker = !a.ground && V < v.shake;
  // shaking, the computers take strength from the column: the wing is kept just short of the stall, and the aeroplane sinks
  a.limited = !a.ground && n > can * .96; n = Math.min(n, can * .96); a.stalled = false;
  if (a.ground) return rollOut(a, dt, { T, q, M, sl, a0, V, v, W });
  a.nz += (n - a.nz) * Math.min(1, dt * 4); a.bank = clamp(a.bank + roll * dt, -80, 80); const dg = (a.nz * Math.cos(a.bank * RAD) - Math.cos(a.gamma * RAD)) * G / a.tas / RAD; a.gammaRate = dg; a.gamma = clamp(a.gamma + dg * dt, -20, 25);
  a.hdg = hdg360(a.hdg + a.nz * Math.sin(a.bank * RAD) * G / (a.tas * Math.cos(a.gamma * RAD)) / RAD * dt); a.alpha += (a0 + a.nz * W / Math.max(1, q * S) / sl - a.alpha) * Math.min(1, dt * 5); a.pitch = a.alpha + a.gamma;
  a.acc = (T - drag(a, q, M, a.nz)) / a.m - G * Math.sin(a.gamma * RAD); a.tas = Math.max(40, a.tas + a.acc * dt); const g = groundVel(a); a.x += g.vx * dt; a.y += g.vy * dt; a.alt += a.tas * Math.sin(a.gamma * RAD) * dt;
  const w = a.route[a.wp]; if (w) { const p = a.route[a.wp - 1] || w, lx = w.x - p.x, ly = w.y - p.y, L = Math.hypot(lx, ly) || 1, past = ((a.x - w.x) * lx + (a.y - w.y) * ly) / L, lead = w.id === 'RW09' ? 0 : Math.min(3500, g.gs * KT * 14); if (past > -lead && Math.hypot(a.x - w.x, a.y - w.y) < 9 * NM && a.wp < a.route.length - 1) a.wp++; }
  const h = ra(a); if (h > 200 && a.armLat === 'LNAV') { a.lat = 'LNAV'; a.armLat = ''; }
  if (h > 400 && a.phase === 'TAKEOFF') { if (a.at === 'HOLD') a.at = a.atArm ? 'SPDE' : ''; if (a.vnavArm && a.gear < .5) { change(a, a.gp.alt * FT > a.alt); a.phase = 'CLIMB'; } else if (h > 3000) a.phase = 'CLIMB'; }
  if (a.phase === 'CLIMB' && altFt(a) > a.crz - 100) a.phase = 'CRUISE'; else if (['CRUISE', 'CLIMB'].includes(a.phase) && a.goUp === false && ['FLCH', 'PTH'].includes(a.vert)) a.phase = 'DESCENT';
  if (a.alt <= FIELD.elev * FT) { a.alt = FIELD.elev * FT; a.touch = { fpm: Math.abs(vsFpm(a)), x: a.x, y: a.y, V }; a.ground = true; a.gamma = a.bank = 0; a.lat = apOn(a) ? 'RLOUT' : ''; a.vert = ''; a.vnav = false; offApproach(a); a.phase = 'LANDING'; a.touchT = a.t; a.shaker = false; a.atArm = false; a.at = ''; }
  alerts(a, V, v);
}
function rollOut(a, dt, { T, q, M, sl, a0, V, v, W }) {
  const landed = a.phase === 'LANDING', idle = a.lever < 2;
  if (landed) { a.pitch = Math.max(0, a.pitch - dt * 1.4); if (apOn(a) && a.t - a.touchT > 5) { a.ap[0] = false; a.lat = ''; a.apWarn = true; } }
  else if (a.stick.y > .2 && V > v.vr - 25) a.pitch = Math.min(10, a.pitch + 3 * a.stick.y * dt); else a.pitch = Math.max(0, a.pitch - 2 * dt);
  if (a.at === 'TO' && V > 60) a.at = 'HOLD'; if (!landed && a.abrk === 'RTO' && V > 60) a.rto = true; const abort = !landed && a.rto && idle;
  a.gspl += clamp(((landed || abort) && idle && V > 45 ? 1 : a.lever > 20 || V < 40 ? 0 : a.gspl) - a.gspl, -dt * .8, dt * 1.5);
  a.alpha = a.pitch; a.nz = 1; const lift = landed ? 0 : sl * (a.alpha - a0) * q * S / W, rate = { LO: 1.4, MED: 2.3, HI: 3.6, RTO: 5.5 }[a.abrk] || 0, on = a.sys.hyd[0] < 1000 && a.sys.hyd[1] < 1000 ? 0 : landed ? rate && a.abrk !== 'RTO' && a.t > a.touchT + 1.5 && a.lever <= 0 : abort;
  let need = on ? rate : 0; if (a.brakePedal) { need = Math.max(need, 3.5); if (on && landed) a.abrk = 'OFF'; } if (a.park) need = 6; else need *= a.grip ?? 1;
  const free = (T - drag(a, q, M, .2) - a.gspl * q * S * .06) / a.m - .015 * G, acc = need ? Math.min(free, -need) : free; a.brake = clamp((free - acc) / 4, 0, 1); a.acc = acc; a.tas = Math.max(0, a.tas + acc * dt); if (a.tas <= .01) a.acc = 0; a.decel = -a.acc; a.abrkOn = !!on && a.tas > 3;
  a.hdg = 90; if (a.tas > .1) a.y += (0 - a.y) * Math.min(1, dt * .25); a.x += a.tas * dt;
  if (lift > 1 && !landed) { a.ground = false; a.gamma = .3; a.nz = 1.02; a.gammaRate = 0; a.trimV = V + 12; if (a.fd && a.vert === 'TO') a.lat = 'TRACK', a.trackTo = 90; a.wp = Math.max(1, a.route.findIndex(r => r.id === 'PITCH')); }
  if (a.phase === 'PREFLIGHT' && a.x > 0 && a.eng.every(running)) a.phase = 'TAKEOFF';
  alerts(a, V, v);
}

function guide(a, dt, { T, tgtTas }) {
  if (!guided(a)) { a.cmdBank = a.cmdGamma = null; return; }
  const f = a.gp, I = ils(a), g = groundVel(a), h = ra(a), Vs = a.tas * Math.sin(a.gamma * RAD), tgtAlt = a.vert === 'ALT' ? a.holdAlt ?? f.alt * FT : f.alt * FT, dz = tgtAlt - a.alt; let trk = null, bank = 0;
  if (a.armLat === 'LOC' && I.valid && Math.abs(I.loc) < 1.9 && Math.abs(wrap(g.trk - FIELD.crs)) < 70) { a.lat = 'LOC'; a.armLat = ''; }
  // the landing: one autopilot, flaps 5, and everything ready between 1,500 and 800 ft
  if (a.vert === 'GS') { const ok = apOn(a) && a.flapLever === 5 && a.gear === 1 && !a.eng.some(e => !e.run); if (h < 1500 && h > 800) { a.land = ok ? 'AUTOLAND 1' : 'APPR 1'; a.armVert = ok ? ['FLARE'] : []; a.armLat = ok ? 'ALIGN' : ''; } if (h < 800 && !apOn(a)) { a.land = 'APPR 1'; a.armVert = []; a.armLat = ''; } if (a.land === 'AUTOLAND 1') { if (h < 150 && a.lat === 'LOC') { a.lat = 'ALIGN'; a.armLat = 'RLOUT'; } if (h < 50) { a.vert = 'FLARE'; a.armVert = []; } } }
  if (a.at === 'SPDT' && a.phase === 'APPROACH' && a.gear === 1 && a.flapLever >= 5 && h < 30) a.at = 'RETD';
  if (a.lat === 'HDG') bank = clamp(wrap(f.hdg - a.hdg) * 1.3, a.lowBank ? -17 : -27, a.lowBank ? 17 : 27);
  else if (a.lat === 'LNAV' && a.route[a.wp]) { const w = a.route[a.wp], p = a.route[a.wp - 1] || { x: w.x - NM, y: w.y }, lx = w.x - p.x, ly = w.y - p.y, L = Math.hypot(lx, ly), xt = ((a.x - p.x) * ly - (a.y - p.y) * lx) / L; trk = hdg360(Math.atan2(lx, ly) / RAD) - clamp(xt / 60, -45, 45); }
  else if (['LOC', 'ALIGN'].includes(a.lat) || a.ground) trk = 90 + clamp(I.xtk / 25, -35, 35); else if (a.lat === 'TRACK') trk = a.trackTo ?? 90;
  if (trk !== null) bank = clamp(wrap(trk - g.trk) * 1.4, -25, 25) * (h < 50 ? .3 : 1); a.cmdBank = bank;
  if (a.armVert.includes('GS') && a.lat === 'LOC' && I.gsValid && Math.abs(I.gs) < .4) { a.vert = 'GS'; a.armVert = []; a.vnav = false; if (a.atArm) a.at = 'SPDT'; }
  if (['FLCH', 'VS', 'FPA', 'PTH'].includes(a.vert) && Math.abs(dz) < Math.max(12, Math.abs(Vs) * 9) && (Math.sign(dz) === Math.sign(Vs) || Math.abs(dz) < 12) && Math.abs(Vs) > .4) { a.vert = 'ASEL'; if (a.atArm) a.at = 'SPDT'; }
  if (a.vert === 'ASEL' && Math.abs(dz) < 8 && Math.abs(Vs) < 1.2) { a.vert = 'ALT'; a.holdAlt = f.alt * FT; }
  let vz = null, gam;
  if (a.vert === 'VS') vz = f.vs * FT / 60; else if (a.vert === 'FPA') vz = a.tas * Math.sin(f.fpa * RAD); else if (a.vert === 'PTH') vz = -a.tas * Math.sin(2.8 * RAD); else if (['ASEL', 'ALT'].includes(a.vert)) vz = clamp(dz / 9, -20, 20); else if (a.vert === 'GS') { const e = -a.x + 300; vz = -g.gs * KT * Math.tan(3 * RAD) + clamp((FIELD.elev * FT + e * Math.tan(3 * RAD) - a.alt) / 7, -3, 3); } else if (a.vert === 'FLARE') vz = -(.65 + h * FT / 5.5);
  if (vz !== null) gam = Math.asin(clamp(vz / Math.max(40, a.tas), -.25, .25)) / RAD;
  else if (!a.vert) gam = a.gamma; else { const up = ['TO', 'GA'].includes(a.vert) || a.goUp, tt = a.vert === 'TO' ? tasOf((speeds(a).v2 + 10) * KT, a.alt) : a.vert === 'GA' ? tasOf((speeds(a).vref + 20) * KT, a.alt) : tgtTas, acc = clamp((tt - a.tas) * .1, -.6, .6), s = (T - drag(a, .5 * isa(a.alt).rho * a.tas * a.tas, mach(a), 1)) / (a.m * G) - acc / G; gam = Math.asin(clamp(s, up ? .003 : -.12, up ? .3 : -.003)) / RAD; if (up) gam = Math.min(gam, 18 - a.alpha); }
  a.cmdGamma = a.cmdGamma === null || a.cmdGamma === undefined ? gam : a.cmdGamma + (gam - a.cmdGamma) * Math.min(1, dt * 1.6);
}

// ---- the message list: 3 red, 2 amber, 1 cyan, 0 white. The newest goes on top of its colour
export function messages(a) {
  if (!a.sys.pw.dc) return []; const m = [], M = (lvl, s) => { if (!m.some(q => q.s === s)) m.push({ lvl, s }); };
  if (a.cfg) M(3, 'NO TAKEOFF CONFIG'); a.eng.forEach((e, i) => { const n = i + 1; if (!e.run && !a.ground) { if (e.on) M(2, `ENG ${n} FAIL`); M(2, `GEN ${n} OFF BUS`); M(1, `ENG ${n} ${e.on ? 'OIL LO PRESS' : 'SHUTDOWN'}`); M(1, `BLEED ${n} OFF`); } }); for (const [l, s] of notes(a)) M(l, s);
  if (a.disag) M(2, 'SPDBRK LEV DISAG'); if (a.park && a.phase !== 'TAKEOFF') M(0, 'PRKG BRAKE ON'); if (!a.yd && !a.ground) M(1, 'YD OFF'); if (a.vert === 'GS' && a.land === 'APPR 1' && apOn(a)) M(1, 'AUTOLAND 1 NOT AVAIL'); return m.sort((p, q) => q.lvl - p.lvl);
}
function alerts(a, V, v) {
  if (!a.sys.pw.dc) { a.warn = []; a.cas = []; a.ack = {}; a.cfg = ''; return; }
  const w = []; a.cfg = a.ground && a.phase === 'TAKEOFF' && a.lever > 25 && V < 80 ? configFault(a) : ''; if (a.cfg) w.push('config'); a.cas = messages(a); for (const k in a.ack) if (!a.cas.some(m => m.s === k)) delete a.ack[k];
  if (V > v.vmax + 4) w.push('fast'); if (a.shaker) w.push('shaker');
  const h = ra(a); if (!a.ground && a.gear < 1 && !a.gearLever && (a.flapLever >= 5 || h < 700 && a.lever < 18 && a.gamma < 0)) w.push('gear');
  if (a.ground && a.phase === 'TAKEOFF' && V >= v.v1 && a.perf.v1) say(a, 'v1', 'V1');
  if (!a.ground && a.phase === 'APPROACH' && a.gamma < 0) for (const [k, s] of [[1000, 'ONE THOUSAND'], [500, 'FIVE HUNDRED'], [a.mins, 'MINIMUMS'], [100, 'ONE HUNDRED'], [50, 'FIFTY'], [40, 'FORTY'], [30, 'THIRTY'], [20, 'TWENTY'], [10, 'TEN']]) if (h <= k && h > k * .6) say(a, k, s);
  a.warn = w;
}

export const SCENES = {
  takeoff: { ground: true, x: .15, y: 0, wp: 6, flap: 2, gear: 1, phase: 'TAKEOFF', lever: 0, alt0: 7000, abrk: 'RTO', fuel: 6400, hdgSel: 90 },
  climb: { alt: 14000, kt: 290, x: 62, y: 18.5, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'FLCH', vnav: true, lat: 'LNAV', at: 'SPDE', up: true, alt0: 35000, std: true, fms: true },
  cruise: { alt: 35000, mach: .78, x: -190, y: 51.4, hdg: 106, wp: 1, phase: 'CRUISE', vert: 'ALT', vnav: true, lat: 'LNAV', at: 'SPDT', alt0: 35000, std: true, fms: true },
  descent: { alt: 21000, kt: 290, x: -100, y: 40, hdg: 90, wp: 2, phase: 'DESCENT', vert: 'FLCH', lat: 'LNAV', at: 'SPDE', up: false, alt0: 9000, std: true, spd: 290, lever: 0 },
  approach: { alt: 3000, kt: 185, x: -14.5, y: 3.2, hdg: 118, wp: 5, phase: 'APPROACH', vert: 'ALT', lat: 'HDG', at: 'SPDT', alt0: 3000, flap: 1, spd: 180, hdgSel: 118, armLat: 'LOC', armVert: ['GS'], abrk: 'LO', fms: true },
  final: { alt: 1600, kt: 139, x: -4.5, y: 0, hdg: 90, wp: 6, phase: 'APPROACH', vert: 'GS', lat: 'LOC', at: 'SPDT', alt0: 4000, flap: 5, gear: 1, spd: 139, abrk: 'LO', gamma: -3, fms: true },
  slow: { alt: 8000, kt: 172, x: -60, y: 30, hdg: 60, wp: 3, phase: 'DESCENT', manual: true, lever: 0, demo: .35, alt0: 8000 },
  fast: { alt: 24000, kt: 328, x: -120, y: 40, hdg: 90, wp: 2, phase: 'DESCENT', manual: true, lever: 26, gamma: -5, alt0: 10000, std: true },
  hand: { alt: 6000, kt: 210, x: -50, y: 26, hdg: 90, wp: 3, phase: 'CLIMB', manual: true, lever: 22, flap: 1, alt0: 6000 },
  oneEngine: { alt: 9000, kt: 220, x: 45, y: 16, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'VS', vs: 500, lat: 'HDG', at: 'SPDT', hdgSel: 78, alt0: 12000, spd: 220, fail: 0 },
  cold: { ground: true, cold: true, x: -.09, y: 0, wp: 0, phase: 'PREFLIGHT', alt0: 5000 },
  genFault: { alt: 35000, mach: .78, x: -190, y: 51.4, hdg: 106, wp: 1, phase: 'CRUISE', vert: 'ALT', vnav: true, lat: 'LNAV', at: 'SPDT', alt0: 35000, std: true, fms: true, trip: 0 },
  fire: { alt: 7000, kt: 230, x: 30, y: 12, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'ALT', lat: 'HDG', at: 'SPDT', hdgSel: 78, alt0: 7000, spd: 230, fire: 0 },
};
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = make(); a.id = id; Object.assign(a, { x: s.x * NM, y: s.y * NM, hdg: s.hdg ?? 90, wp: s.wp, phase: s.phase, std: !!s.std, abrk: s.abrk || 'OFF', wind: { dir: 285, kt: s.ground ? 6 : 48 } });
  if (s.fuel) { a.fuel = s.fuel; a.m = W0 + 1200; } a.flapLever = a.conf = s.flap || 0; a.flap = CONF[a.conf].deg; a.slat = CONF[a.conf].slat; a.gearLever = a.gear = s.gear ? 1 : 0; a.lever = s.lever ?? 25; Object.assign(a.gp, { alt: s.alt0, hdg: Math.round(s.hdgSel ?? a.hdg), spd: s.spd || 250, fms: !!s.fms || !!s.ground });
  if (s.cold) { Object.assign(a, { alt: FIELD.elev * FT, tas: 0, ground: true, pitch: 0, alpha: 0, trimV: 200, fuel: 6400, m: W0 + 1200, sys: coldDark(), fms: emptyFms(), route: [], crz: 0, perf: { v1: 0, vr: 0, v2: 0, flaps: 0 }, park: true, abrk: 'OFF', gear: 1, gearLever: 1, lever: 0 }); a.eng.forEach(e => Object.assign(e, { on: false, run: false, n1: 0, n2: 0, egt: 25, ff: 0, oil: 0, wob: 0 })); step(a, .05); a.t = 0; return a; }
  if (s.ground) { Object.assign(a.sys.light, { ldg1: true, ldgN: true, ldg2: true, taxiS: true }); a.alt = FIELD.elev * FT; a.tas = 0; a.ground = true; a.pitch = a.alpha = 0; a.trimV = 145; a.eng.forEach(e => { e.n1 = 26; e.n2 = 67; e.egt = 460; }); for (let k = 0; k < 60; k++) step(a, .05); a.t = 0; return a; }
  a.alt = s.alt * FT; a.tas = s.mach ? s.mach * isa(a.alt).a : tasOf(s.kt * KT, a.alt); a.gamma = s.gamma || 0; a.trimV = cas(a); a.goUp = s.up;
  if (s.manual) { a.fd = false; } else { a.ap[0] = true; a.atArm = true; a.at = s.at; a.vert = s.vert; a.lat = s.lat; a.vnav = !!s.vnav; a.holdAlt = a.alt; if (s.vs) a.gp.vs = s.vs; a.armLat = s.armLat || ''; a.armVert = [...s.armVert || []]; }
  if (s.phase === 'APPROACH') Object.assign(a.sys.light, { ldg1: true, ldgN: true, ldg2: true }); if (s.trip !== undefined) a.sys.trip[s.trip] = true; if (s.fire !== undefined) a.fire[s.fire] = true; if (s.fail !== undefined) a.eng[s.fail].fail = true;
  const k0 = ['x', 'y', 'alt', 'hdg', 'tas', 'wp', 'vert', 'lat', 'armLat', 'phase', 'fuel', 'm', 'at', 'land', 'vnav'], keep = Object.fromEntries(k0.map(k => [k, a[k]])), av = a.armVert.slice(), g = a.gamma;
  for (let k = 0; k < 500; k++) { step(a, .05); Object.assign(a, keep, { armVert: av.slice() }); if (s.manual) { a.gamma = g; a.bank = 0; a.lever = s.lever; } } a.t = 0; a.said = {}; a.call = ''; if (s.demo) a.demo = s.demo; return a;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
export { CIRCUIT };
