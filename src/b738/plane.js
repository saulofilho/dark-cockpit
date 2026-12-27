// A Boeing 737-800 with CFM56-7B engines, simplified. The air, the runway and the route are the A320's; the aeroplane is not.
import { CIRCUIT, KT, FT, NM, RAD, G, clamp, wrap, hdg360, isa, casOf, tasOf, FIELD, ROUTE, CRZ, groundVel, cas, mach, altFt, ra, vsFpm, ils } from '../plane.js';
import { normal, coldDark, systems, starter, six as words, running, PRESS, SET, power } from './systems.js';
import { newFms, emptyFms } from './fmc.js';
export * from '../plane.js';

// ---- wing: stall speed at 65 tonnes (1 g, knots), angle of attack at the stall, drag, placard speed
export const CONF = [
  { name: 'UP', deg: 0, vs: 156, amax: 11, cd: 0, vfe: 340 }, { name: '1', deg: 1, vs: 134, amax: 16, cd: .010, vfe: 250 }, { name: '2', deg: 2, vs: 131, amax: 16, cd: .014, vfe: 250 },
  { name: '5', deg: 5, vs: 126, amax: 16, cd: .020, vfe: 250 }, { name: '10', deg: 10, vs: 123, amax: 16, cd: .025, vfe: 210 }, { name: '15', deg: 15, vs: 120, amax: 16, cd: .031, vfe: 200 },
  { name: '25', deg: 25, vs: 118, amax: 15, cd: .042, vfe: 190 }, { name: '30', deg: 30, vs: 116, amax: 15, cd: .052, vfe: 175 }, { name: '40', deg: 40, vs: 111, amax: 14, cd: .075, vfe: 162 },
];
export const VMO = 340, MMO = .82, VLE = 320, VLO = [235, 270], S = 124.6, W0 = 65000;
export const LIMITS = { to: 97, clb: 91, con: 94, idle: 20, n1: 104, n2: 105, egt: 950, egtCon: 925 };
export const LEVER = { REV: -20, IDLE: 0, MAX: 50 }, GEAR = ['UP', 'OFF', 'DN'], BRAKES = ['RTO', 'OFF', '1', '2', '3', 'MAX'];
const slope = M => .105 * (1 + .5 * M * M), clMax = c => W0 * G / (.5 * 1.225 * (c.vs * KT) ** 2 * S), zero = c => c.amax - clMax(c) / slope(.25);
export const confOf = a => CONF[a.conf];

export function make() {
  return {
    t: 0, x: 0, y: 0, alt: 3000 * FT, tas: 130, gamma: 0, bank: 0, hdg: 90, pitch: 3, alpha: 3, nz: 1, acc: 0, slip: 0, m: W0, ground: false, wind: { dir: 270, kt: 10 }, wp: 6, route: ROUTE, crz: CRZ, fuel: 7200, phase: 'CRUISE',
    eng: [0, 1].map(() => ({ n1: 40, n2: 75, egt: 480, ff: 800, oil: 45, on: true, run: true, fail: false, wob: 0 })), lever: 30, conf: 0, flapLever: 0, flap: 0, gear: 0, gearLever: 1, spd: 0, spdArm: false, abrk: 'OFF', abrkOn: false, park: false, brake: 0, decel: 0, trimV: 250,
    stick: { x: 0, y: 0 }, ap: [false, false], fd: true, atArm: false, at: '', lat: '', vert: '', armLat: '', armVert: [], boxed: {}, mcp: { spd: 250, mach: false, blank: false, hdg: 90, alt: 5000, vs: 0, vsOpen: false, crs: 90 },
    std: false, qnh: 1013, mins: 200, perf: { v1: 141, vr: 142, v2: 148, flaps: 5 }, apWarn: false, atWarn: false, fire: [false, false], pulled: [false, false, false], shot: 0, sys: normal(), fms: newFms(), bell: false, horn: true, shaker: false, warn: [], six: [], ack: true, seen: {}, cfg: '', recallT: -99, call: '', callT: -99, said: {},
  };
}

// ---- what the screens and the lessons read
export function speeds(a) {
  const c = confOf(a), k = Math.sqrt(a.m / W0), vs = c.vs * k, load = Math.sqrt(Math.max(.5, a.nz)), v40 = CONF[8].vs * k * 1.23, v30 = CONF[7].vs * k * 1.23, bug = [v40 + 70, v40 + 50, v40 + 50, v40 + 30, v40 + 30, v40 + 20, v40 + 10, v30, v40];
  const vmo = Math.min(VMO, casOf(MMO * isa(a.alt).a, a.alt) / KT), hold = [1.24, 1.3, 1.29, 1.26, 1.25, 1.24, 1.23, 1.2, 1.2][a.conf] * vs;
  return { shake: vs * load * 1.08, stall: vs * load, vmin: hold * Math.max(1, load * .97), vmax: Math.min(vmo, c.vfe, a.gear > 0 ? VLE : 999), vmo, v30, v40, bug, vref: a.flapLever === 8 ? v40 : v30, v1: a.perf.v1 || 141, vr: a.perf.vr || 142, v2: a.perf.v2 || 148 };
}
export function fmcSpeed(a) { const h = altFt(a), v = speeds(a); if (a.flapLever) return { kt: v.bug[a.flapLever] + 5 }; if (h < 10000) return { kt: 250 }; const m = casOf(.785 * isa(a.alt).a, a.alt) / KT; return m < 290 ? { kt: m, m: .785 } : { kt: 290 }; }
export function targetSpeed(a) { const f = a.mcp; if (f.blank) return fmcSpeed(a); return f.mach ? { kt: casOf(f.spd / 100 * isa(a.alt).a, a.alt) / KT, m: f.spd / 100 } : { kt: f.spd }; }
export const apOn = a => a.ap[0] || a.ap[1], guided = a => apOn(a) || a.fd, dual = a => a.ap[0] && a.ap[1];
// levers the autothrottle is holding right now
export const atHolds = a => ['N1', 'MCP SPD', 'FMC SPD', 'RETARD', 'GA'].includes(a.at);
export function fma(a) {
  const st = dual(a) || apOn(a) && !['VOR/LOC'].includes(a.lat) ? 'CMD' : apOn(a) ? 'SINGLE CH' : a.fd ? 'FD' : '';
  return { at: a.at, lat: guided(a) ? a.lat : '', vert: guided(a) ? a.vert : '', armL: a.armLat, armV: a.armVert.slice(), st };
}
export const trimUnits = a => clamp(5.2 - (a.trimV - 150) / 45 + (a.flap > 4 ? .6 : 0), 0, 15);
export const flapsMoving = a => Math.abs(a.flap - CONF[a.flapLever].deg) > .2;

// ---- hands
const levelNow = a => { a.mcp.spd = Math.round(cas(a)); a.mcp.mach = false; };
function openSpeed(a) { const f = a.mcp; if (!f.blank) return; const t = fmcSpeed(a); f.blank = false; f.mach = !!t.m; f.spd = t.m ? Math.round(t.m * 100) : Math.round(t.kt); }
const offApproach = a => { a.armVert = []; a.armLat = ''; };
function toVs(a) { const f = a.mcp; f.vs = Math.round(vsFpm(a) / 100) * 100; f.vsOpen = true; a.vert = 'V/S'; openSpeed(a); if (a.atArm) a.at = 'MCP SPD'; }
function climbOrDescend(a, vert) { const up = a.mcp.alt * FT > a.alt; a.mcp.vsOpen = false; a.vert = vert; a.goUp = up; if (a.atArm) a.at = up ? 'N1' : 'RETARD'; }
export function configFault(a) { return a.flapLever < 1 || a.flapLever > 6 ? 'FLAPS' : a.spd > .05 ? 'SPEED BRAKE' : a.park ? 'PARKING BRAKE' : trimUnits(a) < 2.5 || trimUnits(a) > 8.5 ? 'STAB TRIM' : ''; }
export function act(a, what, how) {
  if (PRESS[what]) return PRESS[what](a.sys, a); if (SET[what]) return SET[what](a.sys, how, a);
  const f = a.mcp, locked = a.vert === 'FLARE' || a.vert === 'G/S' && dual(a), can = guided(a) && !a.ground;
  if (what === 'spd') { if (!f.blank) f.spd = f.mach ? clamp(f.spd + Math.sign(how), 60, 82) : clamp(f.spd + how, 100, 340); }
  else if (what === 'co') { if (!f.blank) { const kt = targetSpeed(a).kt; f.mach = !f.mach; f.spd = f.mach ? Math.round(tasOf(kt * KT, a.alt) / isa(a.alt).a * 100) : Math.round(kt); } }
  else if (what === 'hdg') f.hdg = hdg360(f.hdg + how);
  else if (what === 'crs') f.crs = hdg360(f.crs + how);
  else if (what === 'alt') { f.alt = clamp(f.alt + how, 0, 41000); if (a.vert === 'ALT ACQ') toVs(a); else if (a.vert === 'ALT HOLD') f.off = Math.abs(f.alt * FT - a.alt) > 60; }
  else if (what === 'wheel') { if (can && !locked) { if (a.vert !== 'V/S') toVs(a); f.vs = clamp(f.vs + how * 100, -7900, 6000); } }
  else if (what === 'n1') { if (a.atArm && can) a.at = a.at === 'N1' ? 'ARM' : 'N1'; }
  else if (what === 'speed') { if (a.atArm && can) { openSpeed(a); a.at = a.at === 'MCP SPD' ? 'ARM' : 'MCP SPD'; } }
  else if (what === 'lvlchg') { if (can && !locked && Math.abs(f.alt * FT - a.alt) > 60) { openSpeed(a); climbOrDescend(a, 'MCP SPD'); } }
  else if (what === 'vnav') { if (can && !locked) { if (a.vert.startsWith('VNAV')) { openSpeed(a); toVs(a); } else { f.blank = true; if (Math.abs(f.alt * FT - a.alt) < 60) { a.vert = 'VNAV PTH'; f.vsOpen = false; if (a.atArm) a.at = 'FMC SPD'; } else climbOrDescend(a, 'VNAV SPD'); } } }
  else if (what === 'hdgsel') { if (can && !locked) { a.lat = a.lat === 'HDG SEL' ? '' : 'HDG SEL'; if (a.vert === 'G/S') toVs(a); } }
  else if (what === 'lnav') { if (guided(a) && !locked && a.route[a.wp]) { if (a.ground) a.armLat = a.armLat ? '' : 'LNAV'; else a.lat = a.lat === 'LNAV' ? '' : 'LNAV'; if (a.vert === 'G/S') toVs(a); } }
  else if (what === 'vorloc') { if (can && a.lat !== 'VOR/LOC') { a.armLat = a.armLat === 'VOR/LOC' ? '' : 'VOR/LOC'; a.armVert = []; } }
  else if (what === 'app') { if (can && !locked) { if (a.armVert.includes('G/S')) offApproach(a); else { if (a.lat !== 'VOR/LOC') a.armLat = 'VOR/LOC'; a.armVert = ['G/S']; a.phase = 'APPROACH'; } } }
  else if (what === 'althld') { if (can && !locked) { a.vert = 'ALT HOLD'; a.holdAlt = a.alt + vsFpm(a) * FT / 60 * 4; f.off = Math.abs(f.alt * FT - a.holdAlt) > 60; f.vsOpen = false; openSpeed(a); if (a.atArm) a.at = 'MCP SPD'; } }
  else if (what === 'vs') { if (can && !locked) toVs(a); }
  else if (what === 'cmd') {
    if (a.ground || a.ap[how]) return; const both = apOn(a) && a.phase === 'APPROACH' && (a.armVert.includes('G/S') || a.vert === 'G/S') && ra(a) > 800;
    if (!both) a.ap = [false, false]; a.ap[how] = true; a.apWarn = false; if (!a.vert || a.vert === 'TO/GA') { a.vert = ''; openSpeed(a); if (a.at === 'N1' || a.at === 'ARM') climbOrDescend(a, 'MCP SPD'); else toVs(a); } if (!a.lat) { f.hdg = Math.round(a.hdg) % 360; a.lat = 'HDG SEL'; }
  } else if (what === 'apoff') { if (apOn(a)) { a.ap = [false, false]; a.apWarn = true; } else a.apWarn = false; }
  else if (what === 'atarm') { a.atArm = !a.atArm; a.at = !a.atArm ? '' : a.ground ? 'ARM' : ['N1', 'RETARD'].includes(a.at) ? a.at : ['MCP SPD', 'VNAV SPD'].includes(a.vert) ? (a.goUp ? 'N1' : 'ARM') : 'MCP SPD'; if (a.atArm) a.atWarn = false; }
  else if (what === 'atoff') { if (a.atArm) { a.atArm = false; a.at = ''; a.atWarn = true; } else a.atWarn = false; }
  else if (what === 'toga') { if (a.ground && ['TAKEOFF', 'PREFLIGHT'].includes(a.phase) && a.fd && a.eng.every(running)) { a.phase = 'TAKEOFF'; a.vert = 'TO/GA'; if (a.atArm) a.at = 'N1'; a.said = {}; } else if (!a.ground && ra(a) < 2000) { a.ap = [false, false]; a.vert = 'TO/GA'; a.lat = 'HDG SEL'; f.hdg = Math.round(groundVel(a).trk) % 360; offApproach(a); a.phase = 'CLIMB'; if (a.atArm) a.at = 'GA'; } }
  else if (what === 'fd') { a.fd = !a.fd; if (!guided(a)) { a.vert = a.lat = ''; offApproach(a); } }
  else if (what === 'baro') { if (how === 'std') a.std = !a.std; else if (!a.std) a.qnh = clamp(a.qnh + how, 745, 1100); }
  else if (what === 'lever') { a.lever = clamp(how, a.ground ? LEVER.REV : 0, LEVER.MAX); if (a.ground && a.lever > 25 && ['LANDING', 'PREFLIGHT'].includes(a.phase) && a.eng.every(running)) a.phase = 'TAKEOFF'; if (a.at === 'THR HLD' && a.lever < 5) a.at = ''; }
  else if (what === 'flaps') a.flapLever = clamp(how, 0, 8);
  else if (what === 'gear') { if (how === 2 || !a.ground) a.gearLever = how; }
  else if (what === 'spdbrk') { a.spdArm = how === 'arm'; a.spd = how === 'arm' ? 0 : clamp(how, 0, a.ground ? 1 : .6); if (how !== 'arm' && a.phase === 'LANDING' && !how) a.abrk = a.abrk === 'RTO' ? 'RTO' : 'OFF'; }
  else if (what === 'abrk') { if (how !== 'RTO' || a.ground) a.abrk = how; }
  else if (what === 'trim') { if (!apOn(a) && (a.sys.pw.ac[0] || a.sys.pw.ac[1])) a.trimV = clamp(a.trimV - how * 4, 110, 340); }
  else if (what === 'park') a.park = !a.park && a.ground;
  else if (what === 'recall') { a.recallT = a.t; a.ack = !words(a).length; }
  else if (what === 'start') { const e = a.eng[how]; e.on = !e.on; if (e.on && !e.fail && !a.ground && !a.pulled[how] && !a.fire[how]) e.run = true; }
  else if (what === 'handle') { a.pulled[how] = !a.pulled[how]; if (a.pulled[how]) a.shot = 0; }
  else if (what === 'bottle') { const i = a.pulled[0] ? 0 : a.pulled[1] ? 1 : a.pulled[2] ? 2 : -1; if (i >= 0 && !a.shot) a.shot = a.t || .01; }
  else if (what === 'firecut') a.bell = false;
  else if (what === 'horncut') a.horn = false;
  else if (what === 'master') a.ack = true;
  else if (what === 'fail') a.eng[how].fail = true;
}
const say = (a, k, s) => { if (a.said[k]) return; a.said[k] = true; a.call = s; a.callT = a.t; };

// ---- thrust: newtons, from N1
const lapse = (h, M) => 117000 * (isa(h).rho / 1.225) ** .85 * (1 - .5 * M), thrustOf = (n, h, M) => lapse(h, M) * (n / 100) ** 2.6, n1For = (T, h, M) => 100 * Math.max(0, T / lapse(h, M)) ** (1 / 2.6);
export const leverN1 = L => L <= 0 ? LIMITS.idle + Math.max(0, -L) * 2.6 : LIMITS.idle + (LIMITS.to + 4 - LIMITS.idle) * (L / 50) ** .8;
export const leverFor = n => 50 * (clamp(n - LIMITS.idle, 0, 99) / (LIMITS.to + 4 - LIMITS.idle)) ** 1.25;
export const rating = a => a.at === 'GA' ? ['G/A', LIMITS.to] : a.phase === 'TAKEOFF' || a.phase === 'PREFLIGHT' ? ['TO', LIMITS.to] : a.eng.some(e => !e.run) ? ['CON', LIMITS.con] : a.phase === 'CRUISE' ? ['CRZ', LIMITS.clb - 1] : a.phase === 'APPROACH' ? ['G/A', LIMITS.to] : ['CLB', LIMITS.clb];
export function drag(a, q, M, n) { const c = confOf(a), cl = a.ground ? .3 : n * a.m * G / Math.max(1, q * S), k = a.conf ? .040 : .042, wave = M > .79 ? (M - .79) ** 2 * 12 : 0; return q * S * (.018 + c.cd * .8 + a.gear * .02 + a.spd * .045 + wave + k * cl * cl) + (a.eng.some(e => !e.run) ? q * S * .004 : 0); }

// ---- one step
export function step(a, dt) {
  a.t += dt; const h0 = a.alt, M = mach(a), q = .5 * isa(a.alt).rho * a.tas * a.tas, v = speeds(a), V = cas(a), c = confOf(a), W = a.m * G, mv = (x, t, r) => x < t ? Math.min(t, x + r * dt) : Math.max(t, x - r * dt);
  const want = CONF[a.flapLever].deg; systems(a, dt); if (a.sys.hyd[1] > 1000) a.flap = mv(a.flap, want, want > 15 || a.flap > 15 ? 1.6 : .9); a.conf = CONF.reduce((b, k, i) => a.flap >= k.deg - .1 ? i : b, 0); if (a.sys.hyd[0] > 1000) a.gear = mv(a.gear, a.gearLever === 2 ? 1 : 0, 1 / 9);
  // fire and shutdown
  if (a.cut && a.ground && V >= a.cut.kt) { a.eng[a.cut.i].fail = true; a.cut = null; }   // the lesson nobody wants: an engine that stops at V1
  for (const i of [0, 1]) { const e = a.eng[i]; if (!e.on || e.fail || a.pulled[i]) e.run = false; if (a.fire[i]) { if (a.pulled[i] && a.shot && a.t - a.shot > 6) { a.fire[i] = false; } if (!a.seen['fire' + i]) { a.seen['fire' + i] = true; a.bell = true; } } }
  const failed = a.eng.some(e => !e.run), live = a.eng.filter(e => e.run).length, D0 = drag(a, q, M, 1), tgt = targetSpeed(a), tgtTas = tasOf(tgt.kt * KT, a.alt), top = rating(a)[1];
  // the autothrottle moves the levers themselves
  if (atHolds(a)) {
    let n = LIMITS.idle; if (a.at === 'N1' || a.at === 'GA') n = top; else if (a.at !== 'RETARD') { const acc = clamp((tgtTas - a.tas) * .12, -.8, .8); a.trimT = (a.trimT || 0) + clamp((tgtTas - a.tas) - (a.trimT || 0), -1, 1) * dt * .02; n = clamp(n1For((D0 + W * Math.sin(a.gamma * RAD) + a.m * acc) / Math.max(1, live), a.alt, M), LIMITS.idle, failed ? LIMITS.con : a.phase === 'APPROACH' ? LIMITS.to : LIMITS.clb); }
    a.lever = mv(a.lever, leverFor(n), 9); if (a.at === 'RETARD' && a.lever < .3 && ra(a) > 60 && !a.ground) a.at = 'ARM';
  }
  let T = 0; a.eng.forEach((e, i) => {
    const crank = starter(a, i, dt), young = e.run && a.ground && e.n2 < 59.5; const to = !e.run || young && e.n2 < 40 ? crank ? 3 : young ? 8 : 0 : young ? 20 : !e.run ? (e.fail ? 12 : 10) * clamp(V / 150, 0, 1) : leverN1(a.lever), rate = to > e.n1 ? (young ? 2 : e.n1 < 35 ? 5 : 14) : 12; e.n1 = mv(e.n1, to, rate); const n = e.n1 / 100, F = e.run ? thrustOf(e.n1, a.alt, M) : 0; e.wob = Math.sin(a.t * 1.3 + i * 2) * .08; e.cmd = to;
    e.n2 = mv(e.n2, young ? 60 : e.run ? 50 + 48 * n ** .8 : crank ? 26 : 14 * clamp(V / 150, 0, 1), young || crank ? 2.6 : 8); e.egt = mv(e.egt, (young && e.n2 < 48 ? 620 : e.run ? 400 + 430 * n ** 3 + 25 * clamp(a.alt / 11000, 0, 1) + i * 7 : a.ground ? 25 : 90) + (a.fire[i] ? 120 : 0), e.run ? 40 : 12); e.oil = mv(e.oil, e.run ? 26 + 30 * n : crank ? 12 : a.ground ? 0 : 4, 8); e.ff = e.run ? 180 + F / G * (.34 + .33 * M) : 0; a.fuel -= e.ff * dt / 3600; a.m -= e.ff * dt / 3600; T += a.lever < 0 && a.ground ? -F * .5 : F;
  });
  a.slip += ((failed && live ? (a.eng[0].run ? -1 : 1) * .25 * clamp(T / 60000, 0, 1) : 0) - a.slip) * dt * .6;
  guide(a, dt, { T, tgtTas });
  const st = a.stick; let n = 1 / Math.max(.5, Math.cos(clamp(a.bank, -30, 30) * RAD)) * Math.cos(a.gamma * RAD), roll = 0;
  if (a.phase !== 'LANDING' && apOn(a) && (Math.abs(st.x) > .6 || Math.abs(st.y) > .6)) { a.ap = [false, false]; a.apWarn = true; }
  if (apOn(a)) { roll = clamp((a.cmdBank - a.bank) * .8, -5, 5); n += clamp((a.cmdGamma - a.gamma) * RAD * a.tas / G / 1.8, -.18, .18); a.trimV += clamp(V - a.trimV, -3, 3) * dt; }
  // by hand: the column asks for g, the trim remembers a speed and pulls the nose towards it, a turn needs back pressure
  else { n = Math.cos(a.gamma * RAD) + st.y * .8 + clamp((V - a.trimV) * .006, -.25, .25) - a.gammaRate * .02; roll = st.x * 18 + (failed && live ? (a.eng[0].run ? 1 : -1) * .6 : 0); if (Math.abs(a.bank) > 60 && Math.sign(st.x) === Math.sign(a.bank)) roll *= .2; }
  const sl = slope(M), a0 = zero(c), can = clMax(c) * q * S / W; a.shaker = !a.ground && V < v.shake; a.stalled = !a.ground && n > can; n = Math.min(n, can - (a.stalled ? .12 : 0));
  if (a.ground) return rollOut(a, dt, { T, q, M, sl, a0, V, v, W });
  a.nz += (n - a.nz) * Math.min(1, dt * 4); a.bank = clamp(a.bank + roll * dt, -80, 80); const dg = (a.nz * Math.cos(a.bank * RAD) - Math.cos(a.gamma * RAD)) * G / a.tas / RAD; a.gammaRate = dg; a.gamma = clamp(a.gamma + dg * dt, -20, 25);
  a.hdg = hdg360(a.hdg + a.nz * Math.sin(a.bank * RAD) * G / (a.tas * Math.cos(a.gamma * RAD)) / RAD * dt); a.alpha += (a0 + a.nz * W / Math.max(1, q * S) / sl - a.alpha) * Math.min(1, dt * 5); a.pitch = a.alpha + a.gamma;
  a.acc = (T - drag(a, q, M, a.nz)) / a.m - G * Math.sin(a.gamma * RAD); a.tas = Math.max(40, a.tas + a.acc * dt); const g = groundVel(a); a.x += g.vx * dt; a.y += g.vy * dt; a.alt += a.tas * Math.sin(a.gamma * RAD) * dt;
  const w = a.route[a.wp]; if (w) { const p = a.route[a.wp - 1] || w, lx = w.x - p.x, ly = w.y - p.y, L = Math.hypot(lx, ly) || 1, past = ((a.x - w.x) * lx + (a.y - w.y) * ly) / L, lead = w.id === 'RW09' ? 0 : Math.min(3500, g.gs * KT * 14); if (past > -lead && Math.hypot(a.x - w.x, a.y - w.y) < 9 * NM && a.wp < a.route.length - 1) a.wp++; }
  if (a.phase === 'TAKEOFF' && ra(a) > 1500 && a.at !== 'THR HLD') a.phase = 'CLIMB'; else if (a.phase === 'CLIMB' && altFt(a) > a.crz - 100) a.phase = 'CRUISE'; else if (['CRUISE', 'CLIMB'].includes(a.phase) && a.goUp === false && ['MCP SPD', 'VNAV SPD'].includes(a.vert)) a.phase = 'DESCENT';
  if (a.at === 'THR HLD' && ra(a) > 800) a.at = 'ARM';
  if (a.alt <= FIELD.elev * FT) { a.alt = FIELD.elev * FT; a.touch = { fpm: Math.abs(vsFpm(a)), x: a.x, y: a.y, V }; a.ground = true; a.gamma = a.bank = 0; a.vert = a.lat = ''; offApproach(a); a.phase = 'LANDING'; a.touchT = a.t; a.shaker = false; }
  alerts(a, V, v);
}
function rollOut(a, dt, { T, q, M, sl, a0, V, v, W }) {
  const landed = a.phase === 'LANDING';
  if (landed) { if (a.spdArm && a.lever < 2) a.spd = Math.min(1, a.spd + dt * 1.2); a.pitch = Math.max(0, a.pitch - dt * 1.4); if (a.atArm && a.t - a.touchT > 2) { a.atArm = false; a.at = ''; } }
  else if (a.stick.y > .2 && V > v.vr - 25) a.pitch = Math.min(10, a.pitch + 3 * a.stick.y * dt); else a.pitch = Math.max(0, a.pitch - 2 * dt);
  if (a.at === 'N1' && V > 84) a.at = 'THR HLD'; if (!landed && a.abrk === 'RTO' && V > 90) a.rto = true;
  a.alpha = a.pitch; a.nz = 1; const lift = landed ? 0 : sl * (a.alpha - a0) * q * S / W, rate = { 1: 1.2, 2: 1.5, 3: 2.2, MAX: 3.7, RTO: 6 }[a.abrk] || 0, on = a.sys.hyd[1] < 1000 ? 0 : landed ? rate && a.abrk !== 'RTO' && a.t > a.touchT + 2 && a.lever <= 0 : a.abrk === 'RTO' && a.rto && a.lever <= 0;
  let need = on ? rate : 0; if (a.brakePedal) { need = Math.max(need, 3.5); if (on && landed) a.abrk = 'OFF'; } if (a.park) need = 6; else need *= a.grip ?? 1; if (on && !landed) a.spd = 1;
  const free = (T - drag(a, q, M, .2) - (a.spd > .5 ? q * S * .05 : 0)) / a.m - .015 * G, acc = need ? Math.min(free, -need) : free; a.brake = clamp((free - acc) / 4, 0, 1); a.acc = acc; a.tas = Math.max(0, a.tas + acc * dt); if (a.tas <= .01) a.acc = 0; a.decel = -a.acc; a.abrkOn = !!on && a.tas > 3;
  a.hdg = 90; if (a.tas > .1) a.y += (0 - a.y) * Math.min(1, dt * .25); a.x += a.tas * dt;
  if (a.phase === 'PREFLIGHT' && a.x > 0 && a.eng.every(running)) a.phase = 'TAKEOFF';
  if (lift > 1 && !landed) { a.ground = false; a.gamma = .3; a.nz = 1.02; a.gammaRate = 0; a.trimV = V + 12; if (a.fd) { a.lat = a.armLat === 'LNAV' ? 'LNAV' : 'HDG SEL'; if (!a.vert) a.vert = 'TO/GA'; } a.armLat = ''; a.wp = Math.max(1, a.route.findIndex(r => r.id === 'PITCH')); }
  alerts(a, V, v);
}

function guide(a, dt, { T, tgtTas }) {
  if (!a.ground && a.lat === 'LNAV' && a.route.length === 0) a.lat = 'HDG SEL';
  if (!guided(a)) { a.cmdBank = a.cmdGamma = null; return; }
  const f = a.mcp, I = ils(a), g = groundVel(a), h = ra(a), Vs = a.tas * Math.sin(a.gamma * RAD), tgtAlt = a.vert === 'ALT HOLD' ? a.holdAlt ?? f.alt * FT : f.alt * FT, dz = tgtAlt - a.alt; let trk = null, bank = 0;
  if (a.armLat === 'VOR/LOC' && I.valid && Math.abs(I.loc) < 1.9 && Math.abs(wrap(g.trk - FIELD.crs)) < 70 && Math.abs(wrap(f.crs - FIELD.crs)) < 3) { a.lat = 'VOR/LOC'; a.armLat = ''; }
  if (a.lat === 'HDG SEL') bank = clamp(wrap(f.hdg - a.hdg) * 1.3, -25, 25);
  else if (a.lat === 'LNAV' && a.route[a.wp]) { const w = a.route[a.wp], p = a.route[a.wp - 1] || { x: w.x - NM, y: w.y }, lx = w.x - p.x, ly = w.y - p.y, L = Math.hypot(lx, ly), xt = ((a.x - p.x) * ly - (a.y - p.y) * lx) / L; trk = hdg360(Math.atan2(lx, ly) / RAD) - clamp(xt / 60, -45, 45); }
  else if (a.lat === 'VOR/LOC' || a.ground) trk = 90 + clamp(I.xtk / 25, -35, 35);
  if (trk !== null) bank = clamp(wrap(trk - g.trk) * 1.4, -25, 25) * (h < 50 ? .3 : 1); a.cmdBank = bank;
  if (a.armVert.includes('G/S') && a.lat === 'VOR/LOC' && I.gsValid && Math.abs(I.gs) < .4) { a.vert = 'G/S'; a.armVert = []; f.vsOpen = false; openSpeed(a); if (a.atArm) a.at = 'MCP SPD'; }
  if (a.vert === 'G/S' && dual(a) && h < 1500 && !a.armVert.includes('FLARE')) a.armVert = ['FLARE']; if (a.vert === 'G/S' && dual(a) && h < 50) { a.vert = 'FLARE'; a.armVert = []; } if (a.at === 'MCP SPD' && a.phase === 'APPROACH' && h < 27) a.at = 'RETARD';
  if (['MCP SPD', 'VNAV SPD', 'V/S'].includes(a.vert) && Math.abs(dz) < Math.max(12, Math.abs(Vs) * 9) && (Math.sign(dz) === Math.sign(Vs) || Math.abs(dz) < 12) && (a.vert !== 'V/S' || Math.abs(dz) > 12 && Math.abs(Vs) > .4)) { a.wasVnav = a.vert === 'VNAV SPD'; a.vert = a.wasVnav ? 'VNAV PTH' : 'ALT ACQ'; f.vsOpen = false; if (a.atArm) a.at = a.wasVnav ? 'FMC SPD' : 'MCP SPD'; }
  if (a.vert === 'ALT ACQ' && Math.abs(dz) < 8 && Math.abs(Vs) < 1.2) { a.vert = 'ALT HOLD'; a.holdAlt = f.alt * FT; f.off = false; }
  let vz = null, gam;
  if (a.vert === 'V/S') vz = f.vs * FT / 60; else if (['ALT ACQ', 'ALT HOLD', 'VNAV PTH'].includes(a.vert)) vz = clamp(dz / 9, -20, 20); else if (a.vert === 'G/S') { const e = -a.x + 300; vz = -g.gs * KT * Math.tan(3 * RAD) + clamp((FIELD.elev * FT + e * Math.tan(3 * RAD) - a.alt) / 7, -3, 3); } else if (a.vert === 'FLARE') vz = -(.65 + h * FT / 5.5);
  if (vz !== null) gam = Math.asin(clamp(vz / Math.max(40, a.tas), -.25, .25)) / RAD;
  else if (!a.vert) gam = a.gamma; else { const up = a.vert === 'TO/GA' || a.goUp, tt = a.vert === 'TO/GA' ? tasOf((speeds(a).v2 + 20) * KT, a.alt) : tgtTas, acc = clamp((tt - a.tas) * .1, -.6, .6), s = (T - drag(a, .5 * isa(a.alt).rho * a.tas * a.tas, mach(a), 1)) / (a.m * G) - acc / G; gam = Math.asin(clamp(s, up ? .003 : -.12, up ? .3 : -.003)) / RAD; if (up) gam = Math.min(gam, 18 - a.alpha); }
  a.cmdGamma = a.cmdGamma === null || a.cmdGamma === undefined ? gam : a.cmdGamma + (gam - a.cmdGamma) * Math.min(1, dt * 1.6);
}

// ---- lights and horns. `six` is what the little words beside the MASTER CAUTION say
function alerts(a, V, v) {
  const w = [], now = words(a), old = a.seen.six || []; a.eng.forEach((e, i) => { if (!e.run && !a.ground) w.push('eng' + i); if (a.fire[i]) w.push('fire' + i); }); if (a.sys.test === 'fire' && !a.seen.test) a.bell = true; a.seen.test = a.sys.test;
  if (now.some(k => !old.includes(k))) a.ack = false; if (!now.length || !a.sys.pw.dc) a.ack = true; a.seen.six = now; a.six = now;
  if (V > v.vmo + 4) w.push('clacker'); if (a.shaker) w.push('shaker');
  a.cfg = a.ground && a.phase === 'TAKEOFF' && a.lever > 25 && V < 80 ? configFault(a) : ''; if (a.cfg) w.push('config');
  const h = ra(a), late = !a.ground && a.gear < 1 && a.gearLever !== 2 && (a.flapLever >= 6 || a.flapLever > 0 && h < 800 && a.lever < 12 && a.gamma < 0); if (late && (a.horn || a.flapLever >= 6)) w.push('gearhorn'); if (!late) a.horn = true;
  if (a.ground && a.phase === 'TAKEOFF' && V >= v.v1 && a.perf.v1) say(a, 'v1', 'V1');
  if (!a.ground && a.phase === 'APPROACH' && a.gamma < 0) for (const [k, s] of [[1000, 'ONE THOUSAND'], [500, 'FIVE HUNDRED'], [a.mins, 'MINIMUMS'], [100, 'ONE HUNDRED'], [50, 'FIFTY'], [40, 'FORTY'], [30, 'THIRTY'], [20, 'TWENTY'], [10, 'TEN']]) if (h <= k && h > k * .6) say(a, k, s);
  a.warn = w;
}

export const SCENES = {
  takeoff: { ground: true, x: .15, y: 0, wp: 6, flap: 3, gear: 2, phase: 'TAKEOFF', lever: 0, alt0: 7000, abrk: 'RTO', fuel: 8600, spd: 148, hdgSel: 90 },
  cold: { ground: true, cold: true, x: -.09, y: 0, wp: 0, phase: 'PREFLIGHT', alt0: 5000 },
  climb: { alt: 14000, kt: 290, x: 62, y: 18.5, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'VNAV SPD', lat: 'LNAV', at: 'N1', up: true, alt0: 35000, std: true, blank: true },
  cruise: { alt: 35000, mach: .785, x: -190, y: 51.4, hdg: 106, wp: 1, phase: 'CRUISE', vert: 'VNAV PTH', lat: 'LNAV', at: 'FMC SPD', alt0: 35000, std: true, blank: true },
  descent: { alt: 21000, kt: 290, x: -100, y: 40, hdg: 90, wp: 2, phase: 'DESCENT', vert: 'MCP SPD', lat: 'LNAV', at: 'ARM', up: false, alt0: 9000, std: true, spd: 290, lever: 0 },
  approach: { alt: 3000, kt: 190, x: -14.5, y: 3.2, hdg: 118, wp: 5, phase: 'APPROACH', vert: 'ALT HOLD', lat: 'HDG SEL', at: 'MCP SPD', alt0: 3000, flap: 3, spd: 180, hdgSel: 118, armLat: 'VOR/LOC', armVert: ['G/S'], abrk: '2' },
  final: { alt: 1655, kt: 148, x: -4.65, y: 0, hdg: 90, wp: 6, phase: 'APPROACH', vert: 'G/S', lat: 'VOR/LOC', at: 'MCP SPD', alt0: 4000, flap: 7, gear: 2, spd: 148, spdArm: true, abrk: '2', gamma: -3, ap2: true },
  slow: { alt: 8000, kt: 176, x: -60, y: 30, hdg: 60, wp: 3, phase: 'DESCENT', manual: true, lever: 0, demo: .35, alt0: 8000 },
  fast: { alt: 24000, kt: 350, x: -120, y: 40, hdg: 90, wp: 2, phase: 'DESCENT', manual: true, lever: 26, gamma: -5, alt0: 10000, std: true },
  hand: { alt: 6000, kt: 210, x: -50, y: 26, hdg: 90, wp: 3, phase: 'CLIMB', manual: true, lever: 26, flap: 1, alt0: 6000 },
  oneEngine: { alt: 9000, kt: 220, x: 45, y: 16, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'V/S', vs: 500, lat: 'HDG SEL', at: 'MCP SPD', hdgSel: 78, alt0: 12000, spd: 220, fail: 0 },
  genFault: { alt: 35000, mach: .785, x: -190, y: 51.4, hdg: 106, wp: 1, phase: 'CRUISE', vert: 'VNAV PTH', lat: 'LNAV', at: 'FMC SPD', alt0: 35000, std: true, blank: true, trip: 0 },
  fire: { alt: 11000, kt: 250, x: 52, y: 17, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'ALT HOLD', lat: 'LNAV', at: 'MCP SPD', alt0: 11000, std: true, spd: 250, fire: 0 },
};
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = make(); a.id = id; Object.assign(a, { x: s.x * NM, y: s.y * NM, hdg: s.hdg ?? 90, wp: s.wp, phase: s.phase, std: !!s.std, spdArm: !!s.spdArm, abrk: s.abrk || 'OFF', wind: { dir: 285, kt: s.ground ? 6 : 48 }, gammaRate: 0 });
  if (s.fuel) { a.fuel = s.fuel; a.m = W0 + 1400; } a.flapLever = a.conf = s.flap || 0; a.flap = CONF[a.conf].deg; a.gearLever = s.gear || 1; a.gear = s.gear ? 1 : 0; a.lever = s.lever ?? 28; Object.assign(a.mcp, { alt: s.alt0, hdg: Math.round(s.hdgSel ?? a.hdg), spd: s.spd || 250, blank: !!s.blank });
  if (s.cut !== undefined) a.cut = { i: s.cut, kt: a.perf.v1 };
  if (s.cold) { Object.assign(a, { alt: FIELD.elev * FT, tas: 0, ground: true, pitch: 0, alpha: 0, trimV: 215, fuel: 7600, m: 63600, sys: coldDark(), fms: emptyFms(), route: [], crz: 0, perf: { v1: 0, vr: 0, v2: 0, flaps: 0 }, fd: false, park: true, abrk: 'OFF', gear: 1, gearLever: 2, lever: 0, qnh: 1013, spdArm: false, wind: { dir: 285, kt: 6 } }); a.mcp.spd = 110; a.eng.forEach(e => Object.assign(e, { on: false, run: false, n1: 0, n2: 0, egt: 25, ff: 0, oil: 0, wob: 0 })); step(a, .05); a.t = 0; return a; }
  if (s.ground) { a.sys.light.pos = 2; Object.assign(a.sys.light, { retL: 1, retR: 1, fixL: 1, fixR: 1, taxi: 1 }); a.sys.belts = 2; a.alt = FIELD.elev * FT; a.tas = 0; a.ground = true; a.pitch = a.alpha = 0; a.trimV = 160; a.eng.forEach(e => { e.n1 = 20; e.n2 = 63; e.egt = 430; }); a.armLat = 'LNAV'; for (let k = 0; k < 60; k++) step(a, .05); a.t = 0; if (s.armed) act(a, 'atarm'); return a; }
  a.alt = s.alt * FT; a.tas = s.mach ? s.mach * isa(a.alt).a : tasOf(s.kt * KT, a.alt); a.gamma = s.gamma || 0; a.trimV = cas(a); a.goUp = s.up;
  if (s.manual) a.fd = false; else { a.ap = [true, !!s.ap2]; a.atArm = true; a.at = s.at; a.vert = s.vert; a.lat = s.lat; a.holdAlt = a.alt; if (s.vert === 'V/S') { a.mcp.vs = s.vs; a.mcp.vsOpen = true; } a.armLat = s.armLat || ''; a.armVert = [...s.armVert || []]; }
  if (s.trip !== undefined) a.sys.trip[s.trip] = true; if (s.phase === 'APPROACH' || s.gear) Object.assign(a.sys.light, { retL: 1, retR: 1, fixL: 1, fixR: 1 }); if (s.alt < 12000) a.sys.belts = 2; if (s.fail !== undefined) a.eng[s.fail].fail = true; if (s.fire !== undefined) a.fire[s.fire] = true;
  const k0 = ['x', 'y', 'alt', 'hdg', 'tas', 'wp', 'vert', 'lat', 'armLat', 'phase', 'fuel', 'm', 'at'], keep = Object.fromEntries(k0.map(k => [k, a[k]])), av = a.armVert.slice(), g = a.gamma, o = a.mcp.vsOpen, b = a.mcp.blank;
  for (let k = 0; k < 500; k++) { step(a, .05); Object.assign(a, keep, { armVert: av.slice() }); a.mcp.vsOpen = o; a.mcp.blank = b; if (s.manual) { a.gamma = g; a.bank = 0; a.lever = s.lever; } } a.t = 0; a.said = {}; a.call = ''; if (s.demo) a.demo = s.demo; return a;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
