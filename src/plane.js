// The aeroplane behind the glass: an A320 with CFM56 engines, simplified.
// No DOM in here, so the tests fly it in node. SI units inside, pilot units at the edges.
import { normal, coldDark, systems, sysAlerts, power, PRESS } from './systems.js';
import { newFms, emptyFms } from './mcdu.js';
export const KT = .514444, FT = .3048, NM = 1852, RAD = Math.PI / 180, G = 9.80665;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const wrap = a => { a %= 360; return a > 180 ? a - 360 : a < -180 ? a + 360 : a; };
export const hdg360 = a => ((a % 360) + 360) % 360;

// ---- air
const A0 = 340.294, P0 = 101325;
export function isa(h) {
  const T = h < 11000 ? 288.15 - .0065 * h : 216.65;
  const p = h < 11000 ? P0 * (T / 288.15) ** 5.25588 : 22632 * Math.exp(-(h - 11000) / 6341.6);
  return { T, p, rho: p / (287.053 * T), a: Math.sqrt(1.4 * 287.053 * T) };
}
export const casOf = (tas, h) => { const s = isa(h), q = s.p * ((1 + .2 * (tas / s.a) ** 2) ** 3.5 - 1); return A0 * Math.sqrt(5 * ((q / P0 + 1) ** (2 / 7) - 1)); };
export const tasOf = (cas, h) => { const s = isa(h), q = P0 * ((1 + .2 * (cas / A0) ** 2) ** 3.5 - 1); return s.a * Math.sqrt(5 * ((q / s.p + 1) ** (2 / 7) - 1)); };

// ---- wing: stall speed at 64 tonnes (1 g, knots), angle of attack at the limit, drag, max speed
export const CONF = [
  { name: '0', slat: 0, flap: 0, vs: 155, amax: 11, cd: 0, vfe: 350 },
  { name: '1', slat: 18, flap: 0, vs: 131, amax: 15, cd: .012, vfe: 230 },
  { name: '1+F', slat: 18, flap: 10, vs: 123, amax: 15, cd: .020, vfe: 215 },
  { name: '2', slat: 22, flap: 15, vs: 116, amax: 15, cd: .030, vfe: 200 },
  { name: '3', slat: 22, flap: 20, vs: 112, amax: 15, cd: .038, vfe: 185 },
  { name: 'FULL', slat: 27, flap: 35, vs: 109, amax: 14, cd: .055, vfe: 177 },
];
export const VMO = 350, MMO = .82, VLE = 280, S = 122.6, W0 = 64000;
export const LIMITS = { toga: 97, mct: 93, clb: 89, idle: 20, n1: 104, n2: 105, egt: 950 };
export const DETENT = { REV: -20, IDLE: 0, CL: 25, MCT: 35, TOGA: 45 };
const slope = M => .105 * (1 + .5 * M * M);
const clMax = c => W0 * G / (.5 * 1.225 * (c.vs * KT) ** 2 * S);
const zero = c => c.amax - clMax(c) / slope(.25);             // angle of attack with no lift
export const alphaMax = (c, M) => zero(c) + clMax(c) / slope(M);

// ---- the made-up place: one runway heading 090, and names nobody flies to
export const FIELD = { elev: 120, crs: 90, ident: 'DRK', freq: '110.30', gs: 3, len: 3000 };
export const ROUTE = [['BASIC', -220, 60], ['PANEL', -150, 40], ['GAUGE', -90, 40], ['DIALS', -45, 22], ['GLASS', -22, 6], ['CI09', -11, 0], ['RW09', 0, 0], ['PITCH', 12, 0], ['BANKS', 38, 14], ['LEVEL', 120, 30], ['TREND', 260, 60]]
  .map(([id, x, y]) => ({ id, x: x * NM, y: y * NM }));
export const CRZ = 35000;
// the short trip of the guide: around the field and back to the same runway
export const CIRCUIT = [['RW09', 0, 0], ['PITCH', 10, 0], ['BANKS', 18, 6], ['LEVEL', 18, 14], ['TREND', 10, 20], ['GAUGE', -11, 19], ['DIALS', -21, 13], ['GLASS', -19, 4], ['CI09', -11, 0], ['RW09', 0, 0], ['PITCH', 10, 0]].map(([id, x, y]) => ({ id, x: x * NM, y: y * NM }));

export function make() {
  return {
    t: 0, x: 0, y: 0, alt: 3000 * FT, tas: 130, gamma: 0, bank: 0, hdg: 90, pitch: 3, alpha: 3, nz: 1, acc: 0, slip: 0, m: W0, ground: false,
    eng: [0, 1].map(() => ({ n1: 40, n2: 75, egt: 480, ff: 800, on: true, run: true, fail: false, used: 1200 })),
    lever: DETENT.CL, idle: [false, false], conf: 0, flapLever: 0, slat: 0, flap: 0, gear: 0, gearDown: false, spd: 0, spdArm: false, abrk: '', brake: 0, park: false, decel: 0,
    stick: { x: 0, y: 0 }, ap: [false, false], fd: true, athr: false, floor: false, ls: false,
    fcu: { spd: 250, mach: false, hdg: 90, alt: 5000, vs: 0, step: 1000, mspd: true, mhdg: true, mvert: false, vsOpen: false },
    lat: '', vert: '', armLat: '', armVert: [], boxed: {}, wp: 6, std: false, qnh: 1013, sel: 'IN', phase: 'CRUISE',
    warn: [], ack: {}, wind: { dir: 270, kt: 10 }, fuel: 7200, call: '', callT: -99, said: {}, sys: normal(), route: ROUTE, crz: CRZ, perf: { v1: 138, vr: 141, v2: 146, flaps: 1, flex: null }, fms: newFms(), flexOn: false, cfg: '',
  };
}

// ---- things worked out from the state: what the screens and the lessons both read
export const windAt = (a) => { const f = clamp(a.alt / (CRZ * FT), 0, 1.1); return { dir: a.wind.dir, kt: a.wind.kt * (.25 + .75 * f) }; };
export const cas = a => casOf(a.tas, a.alt) / KT;
export const mach = a => a.tas / isa(a.alt).a;
export const altFt = a => a.alt / FT;
export const ra = a => Math.max(0, a.alt / FT - FIELD.elev);
export const vsFpm = a => a.tas * Math.sin(a.gamma * RAD) / FT * 60;
export function groundVel(a) { const w = windAt(a), v = a.tas * Math.cos(a.gamma * RAD); let vx = v * Math.sin(a.hdg * RAD), vy = v * Math.cos(a.hdg * RAD); if (!a.ground) { vx -= w.kt * KT * Math.sin(w.dir * RAD); vy -= w.kt * KT * Math.cos(w.dir * RAD); } return { vx, vy, gs: Math.hypot(vx, vy) / KT, trk: Math.hypot(vx, vy) > 5 ? hdg360(Math.atan2(vx, vy) / RAD) : a.hdg }; }
export const confOf = a => CONF[a.conf];
export function speeds(a) {
  const c = confOf(a), k = Math.sqrt(a.m / W0), vs = c.vs * k, load = Math.sqrt(Math.max(.5, a.nz)), h = altFt(a);
  const vls = (a.conf === 0 ? 1.28 : 1.23) * vs * (1 + (a.spd > .1 && !a.ground ? .04 : 0));
  const fast = casOf(MMO * isa(a.alt).a, a.alt) / KT, vmo = Math.min(VMO, fast), gearMax = a.gear > 0 || a.gearDown ? VLE : 999;
  const cl = clMax(c), at = less => vs * load * Math.sqrt(cl / Math.max(.05, cl - slope(mach(a)) * less));
  return {
    vls, prot: Math.min(at(3), vls - 2), amax: vs * load, vmax: Math.min(vmo, gearMax, c.vfe), vmo,
    gd: 2 * a.m / 1000 + 85 + Math.max(0, (h - 20000) / 1000), s: CONF[0].vs * k * 1.23, f: CONF[2].vs * k * 1.22,
    vapp: CONF[5].vs * k * 1.23 + 5, vnext: a.conf < 5 ? CONF[a.conf === 0 ? 1 : a.conf + 1].vfe : 0,
    v1: a.perf.v1, vr: a.perf.vr, v2: a.perf.v2,
  };
}
export function managedSpeed(a) {
  const v = speeds(a), h = altFt(a);
  if (a.phase === 'TAKEOFF') return { kt: (v.v2 || 140) + 10 };
  if (a.phase === 'APPROACH') return { kt: [v.gd, v.s, v.s, v.f, v.f, v.vapp][a.conf] };
  if (h < 10000) return { kt: 250 };
  if (a.phase === 'CRUISE' || casOf(.78 * isa(a.alt).a, a.alt) / KT < 290) return { kt: casOf(.78 * isa(a.alt).a, a.alt) / KT, m: .78 };
  return { kt: 290 };
}
export function targetSpeed(a) {
  const f = a.fcu; if (f.mspd) return managedSpeed(a);
  return f.mach ? { kt: casOf(f.spd / 100 * isa(a.alt).a, a.alt) / KT, m: f.spd / 100 } : { kt: f.spd };
}
export function ils(a) {
  const e = -a.x, n = a.y, d = Math.hypot(a.x, a.y);   // runway points east from the threshold at 0,0
  const loc = Math.atan2(n, e + 3300) / RAD;            // plus: the beam is to the right of us
  const back = e + 300, el = Math.atan2(a.alt - FIELD.elev * FT, Math.max(back, 60)) / RAD;
  const valid = e > -FIELD.len && d < 25 * NM && Math.abs(loc) < 35;
  return { valid, gsValid: valid && back > 100 && d < 18 * NM, loc: loc / .8, gs: (FIELD.gs - el) / .4, dme: d / NM, xtk: n };
}
export const locDots = a => clamp(ils(a).loc, -2.1, 2.1);
export const gsDots = a => clamp(ils(a).gs, -2.1, 2.1);
export const guided = a => a.ap[0] || a.ap[1] || a.fd;
export const apOn = a => a.ap[0] || a.ap[1];
export const athrActive = a => a.athr && a.lever > 0 && a.lever <= DETENT.CL + (a.eng.some(e => !e.run) && !a.flexOn ? 10 : 0);
export function toWp(a) { const w = a.route[a.wp]; if (!w) return null; const dx = w.x - a.x, dy = w.y - a.y, d = Math.hypot(dx, dy), g = groundVel(a); return { id: w.id, nm: d / NM, brg: hdg360(Math.atan2(dx, dy) / RAD), min: g.gs > 30 ? d / NM / g.gs * 60 : 0 }; }

// ---- the flight mode annunciator, as five columns
export function fma(a) {
  const L = a.lever, out = { thr: '', vert: '', lat: '', app: '', eng: [], armV: [], armL: '', athrArm: false };
  if (a.floor) out.thr = 'A.FLOOR';
  else if (a.athr && L >= DETENT.TOGA) out.thr = 'MAN TOGA'; else if (a.athr && a.flexOn && L === DETENT.MCT) out.thr = 'MAN FLX+' + a.perf.flex; else if (a.athr && L >= DETENT.MCT && !a.eng.some(e => !e.run)) out.thr = 'MAN MCT';
  else if (athrActive(a)) out.thr = a.vert === 'OP CLB' || a.vert === 'CLB' ? (a.eng.some(e => !e.run) ? 'THR MCT' : 'THR CLB') : ['OP DES', 'DES', 'FLARE', 'ROLL OUT'].includes(a.vert) ? 'THR IDLE' : targetSpeed(a).m ? 'MACH' : 'SPEED';
  if (guided(a)) {
    out.vert = a.vert === 'ALT' && a.fcu.alt === a.crz ? 'ALT CRZ' : a.vert; out.lat = a.lat;
    if (['LAND', 'FLARE', 'ROLL OUT'].includes(a.vert)) out.lat = '';
    out.armV = a.armVert.slice(); out.armL = a.armLat;
  }
  if (a.lat === 'LOC' || a.lat === 'LOC*' || a.armLat === 'LOC') if (a.vert === 'G/S' || a.vert === 'G/S*' || a.armVert.includes('G/S') || out.vert === 'LAND') out.app = a.ap[0] && a.ap[1] ? 'CAT3|DUAL' : apOn(a) && a.athr ? 'CAT3|SINGLE' : 'CAT1';
  if (['LAND', 'FLARE', 'ROLL OUT'].includes(a.vert)) out.app = a.ap[0] && a.ap[1] ? 'CAT3|DUAL' : 'CAT3|SINGLE';
  const ap = a.ap[0] && a.ap[1] ? 'AP1+2' : a.ap[0] ? 'AP1' : a.ap[1] ? 'AP2' : '';
  out.eng = [ap, a.fd ? '1 FD 2' : '', a.athr ? 'A/THR' : '']; out.athrArm = a.athr && !athrActive(a); out.lvr = a.athr && !a.ground && L > DETENT.CL && ra(a) > 1500 && !a.eng.some(e => !e.run) && !a.floor;
  return out;
}

// ---- hands
const vertTo = a => a.fcu.alt * FT > a.alt ? 'up' : 'down';
export function setVert(a, m) { a.vert = m; a.armVert = a.armVert.filter(x => x === 'G/S'); if (['CLB', 'OP CLB', 'DES', 'OP DES', 'V/S'].includes(m)) a.armVert.unshift('ALT'); }
export const dropApproach = a => { a.armVert = a.armVert.filter(x => x !== 'G/S'); a.armLat = ''; if (['LOC', 'LOC*'].includes(a.lat)) a.lat = 'HDG'; if (['G/S', 'G/S*', 'LAND', 'FLARE'].includes(a.vert)) { a.vert = 'V/S'; a.fcu.vs = Math.round(vsFpm(a) / 100) * 100; a.fcu.vsOpen = true; a.armVert = ['ALT']; } };
export function act(a, what, how) {
  const f = a.fcu, locked = ['LAND', 'FLARE', 'ROLL OUT'].includes(a.vert);
  if (what === 'spd') {
    if (how === 'push') f.mspd = true;
    else { if (f.mspd) { const t = targetSpeed(a); f.mach = !!t.m; f.spd = t.m ? Math.round(t.m * 100) : Math.round(cas(a)); f.mspd = false; } if (typeof how === 'number') f.spd = f.mach ? clamp(f.spd + Math.sign(how), 10, 99) : clamp(f.spd + how, 100, 399); }
  } else if (what === 'spdmach') { if (!f.mspd) { const kt = targetSpeed(a).kt; f.mach = !f.mach; f.spd = f.mach ? Math.round(tasOf(kt * KT, a.alt) / isa(a.alt).a * 100) : Math.round(kt); } }
  else if (what === 'hdg') {
    if (how === 'push') { if (!locked && a.route[a.wp]) { a.lat = 'NAV'; f.mhdg = true; a.armLat = a.armLat === 'LOC' ? 'LOC' : ''; } }
    else if (typeof how === 'number') { if (f.mhdg) f.hdg = Math.round(a.hdg); f.hdg = hdg360(f.hdg + how); f.mhdg = false; if (a.lat !== 'HDG' && !locked && !a.lat.startsWith('LOC')) a.lat = 'HDG'; }
    else if (!locked) { if (f.mhdg) f.hdg = Math.round(a.hdg) % 360; f.mhdg = false; if (a.lat.startsWith('LOC')) dropApproach(a); a.lat = 'HDG'; }
  } else if (what === 'alt') {
    if (typeof how === 'number') { f.alt = clamp(Math.round((f.alt + how * f.step) / f.step) * f.step, 100, 49000); if (['ALT', 'ALT*'].includes(a.vert) && Math.abs(f.alt * FT - a.alt) > 60) { f.vs = 0; f.vsOpen = true; setVert(a, 'V/S'); } }
    else if (how === 'step') f.step = f.step === 1000 ? 100 : 1000;
    else if (!locked && Math.abs(f.alt * FT - a.alt) > 30) { const up = vertTo(a) === 'up', m = how === 'push' && a.lat === 'NAV'; f.mvert = m; f.vsOpen = false; a.armVert = a.armVert.filter(x => x === 'G/S'); setVert(a, (m ? '' : 'OP ') + (up ? 'CLB' : 'DES')); }
  } else if (what === 'vs') {
    if (!locked) { if (how === 'push') f.vs = 0; else if (typeof how === 'number') { if (!f.vsOpen) f.vs = Math.round(vsFpm(a) / 100) * 100; f.vs = clamp(f.vs + how * 100, -6000, 6000); } else f.vs = Math.round(vsFpm(a) / 100) * 100; f.vsOpen = true; f.mvert = false; setVert(a, 'V/S'); }
  } else if (what === 'ap1' || what === 'ap2') {
    const i = what === 'ap1' ? 0 : 1; if (a.ap[i]) a.ap[i] = false; else if (!a.ground || a.vert === 'ROLL OUT') { const both = a.armVert.includes('G/S') || a.vert.startsWith('G/S') || a.vert === 'LAND'; a.ap[i] = true; if (!both) a.ap[1 - i] = false; if (!a.vert) { f.vs = Math.round(vsFpm(a) / 100) * 100; f.vsOpen = true; setVert(a, 'V/S'); } if (!a.lat) { f.hdg = Math.round(a.hdg) % 360; f.mhdg = false; a.lat = 'HDG'; } }
  } else if (what === 'athr') a.athr = !a.athr;
  else if (what === 'fd') { a.fd = !a.fd; if (!guided(a)) { a.vert = a.lat = a.armLat = ''; a.armVert = []; } else if (!a.vert) { f.vs = Math.round(vsFpm(a) / 100) * 100; f.vsOpen = true; f.hdg = Math.round(a.hdg) % 360; f.mhdg = false; setVert(a, 'V/S'); a.lat = 'HDG'; } }
  else if (what === 'ls') a.ls = !a.ls;
  else if (what === 'loc') { if (a.lat.startsWith('LOC') || a.armLat === 'LOC') dropApproach(a); else if (guided(a) && !locked) a.armLat = 'LOC'; }
  else if (what === 'appr') { if (a.armVert.includes('G/S') || a.vert.startsWith('G/S') || locked) dropApproach(a); else if (guided(a)) { if (!a.lat.startsWith('LOC')) a.armLat = 'LOC'; a.armVert = [...a.armVert.filter(x => x !== 'G/S'), 'G/S']; a.phase = 'APPROACH'; } }
  else if (what === 'baro') { if (how === 'push') a.std = false; else if (how === 'pull') a.std = true; else if (!a.std) a.qnh = clamp(a.qnh + how, 745, 1100); }
  else if (what === 'lever') { a.lever = clamp(how, a.ground ? DETENT.REV : 0, DETENT.TOGA); if (a.lever > 0 && a.lever < DETENT.TOGA) a.floor = false; if (a.ground && a.lever >= DETENT.MCT && a.phase !== 'TAKEOFF') { a.phase = 'TAKEOFF'; a.said = {}; } a.flexOn = a.lever === DETENT.MCT && a.perf.flex && (a.flexOn || a.ground); if (a.phase === 'TAKEOFF' && a.lever >= DETENT.MCT) { a.athr = true; if (a.ground) { a.vert = a.perf.v2 ? 'SRS' : ''; a.lat = 'RWY'; a.armVert = ['CLB']; a.armLat = a.route[a.wp] ? 'NAV' : ''; } } }
  else if (what === 'idle') a.idle[how] = !a.idle[how];
  else if (what === 'flaps') a.flapLever = clamp(how, 0, 4);
  else if (what === 'gear') { if (how || !a.ground) a.gearDown = !!how; }
  else if (what === 'spdbrk') { if (how === 'arm') { a.spdArm = !a.spdArm; if (a.spdArm) a.spd = 0; } else { a.spd = clamp(how, 0, 1); a.spdArm = false; } }
  else if (what === 'abrk') a.abrk = a.abrk === how || how === 'MAX' && !a.ground ? '' : how;
  else if (what === 'park') a.park = !a.park;
  else if (what === 'eng') { const e = a.eng[how]; if (e.on) { e.on = false; } else { e.on = true; if (!a.ground) e.fail = false; } }
  else if (what === 'mode') a.sys.mode = how;
  else if (what === 'ov') { PRESS[how]?.(a.sys); a.sys.pw = power(a, cas(a)); }
  else if (what === 'config') a.cfg = configFault(a) || 'NORMAL';
  else if (what === 'fail') { a.eng[how].fail = true; }
  else if (what === 'master') a.warn.forEach(w => { a.ack[w.id] = true; });
}

// what the T.O CONFIG key looks at
export const configFault = a => a.flapLever < 1 || a.flapLever > 3 ? 'FLAPS NOT IN T.O CONFIG' : a.spd > .05 ? 'SPD BRK NOT RETRACTED' : a.park ? 'PARK BRK ON' : '';
const say = (a, k, s) => { if (a.said[k]) return; a.said[k] = true; a.call = s; a.callT = a.t; };
// ---- thrust: one CFM56, newtons, from N1
const lapse = (h, M) => 120000 * (isa(h).rho / 1.225) ** .85 * (1 - .5 * M);
const thrustOf = (n1, h, M) => lapse(h, M) * (n1 / 100) ** 2.6;
const n1For = (T, h, M) => 100 * Math.max(0, T / lapse(h, M)) ** (1 / 2.6);
export const leverN1 = L => L <= 0 ? LIMITS.idle + Math.max(0, -L) * 2.5 : L <= 25 ? LIMITS.idle + (LIMITS.clb - LIMITS.idle) * L / 25 : L <= 35 ? LIMITS.clb + (LIMITS.mct - LIMITS.clb) * (L - 25) / 10 : LIMITS.mct + (LIMITS.toga - LIMITS.mct) * (L - 35) / 10;
export const flexN1 = a => clamp(LIMITS.toga - (a.perf.flex - 30) * .2, 88, LIMITS.toga);
export const leverCmd = a => a.flexOn ? flexN1(a) : leverN1(a.lever);
export const rating = a => a.flexOn ? ['FLX', flexN1(a)] : a.lever > 35 || a.floor ? ['TOGA', LIMITS.toga] : a.lever > 25 ? ['MCT', LIMITS.mct] : a.lever < 0 ? ['MREV', 70] : ['CLB', LIMITS.clb];

// ---- one step
export function step(a, dt) {
  a.t += dt; const h0 = a.alt, M = mach(a), air = isa(a.alt), q = .5 * air.rho * a.tas * a.tas, v = speeds(a), V = cas(a), c = confOf(a), W = a.m * G;
  systems(a, dt, V); const sys = a.sys;
  // surfaces
  const inOne = a.flapLever === 1, want = [0, inOne && !a.ground && (V > 210 || a.flapWas === 0) ? 1 : 2, 3, 4, 5][a.flapLever]; if (a.flapLever !== 1) a.flapWas = a.flapLever;
  const cw = CONF[want], mv = (x, t, r) => x < t ? Math.min(t, x + r * dt) : Math.max(t, x - r * dt);
  if (sys.hyd.some(p => p > 1400)) { a.slat = mv(a.slat, cw.slat, 3); a.flap = mv(a.flap, cw.flap, 2.2); } a.conf = CONF.reduce((b, k, i) => a.slat >= k.slat - .1 && a.flap >= k.flap - .1 ? i : b, 0); a.confWant = want;
  if (sys.hyd[0] > 1400) a.gear = mv(a.gear, a.gearDown ? 1 : 0, 1 / 9);
  // engines
  if (a.cut && a.ground && V >= a.cut.kt) { a.eng[a.cut.i].fail = true; a.cut = null; }   // the lesson nobody wants: an engine that stops at V1
  a.eng.forEach((e, i) => { if (!e.on || e.fail || sys.firePb[i]) e.run = false; }); const failed = a.eng.some(e => !e.run), D0 = drag(a, q, M, 1), live = a.eng.filter((e, i) => e.run && !a.idle[i]).length;
  if (!a.ground && !a.floor && a.alpha > alphaMax(c, M) - 1.2 && ra(a) > 100) { a.floor = true; a.athr = true; }
  let cmd = leverCmd(a); const lim = a.eng.some(e => !e.run) ? LIMITS.mct : LIMITS.clb;
  const tgt = targetSpeed(a).kt * KT, tgtTas = tasOf(tgt, a.alt);
  if (a.floor) cmd = LIMITS.toga;
  else if (athrActive(a)) {
    const thr = fma(a).thr; if (thr === 'THR CLB' || thr === 'THR MCT') cmd = lim; else if (thr === 'THR IDLE') cmd = LIMITS.idle;
    else { const acc = clamp((tgtTas - a.tas) * .12, -.8, .8); a.trimT = (a.trimT || 0) + clamp((tgtTas - a.tas) - (a.trimT || 0), -1, 1) * dt * .02; cmd = clamp(n1For((D0 + W * Math.sin(a.gamma * RAD) + a.m * acc) / Math.max(1, live), a.alt, M), LIMITS.idle, Math.min(lim, a.lever >= 25 ? lim : leverN1(a.lever))); }
  }
  let T = 0; a.eng.forEach((e, i) => {
    // starting: air turns the core, fuel lights at 22%, idle at 60%
    if (e.on && !e.run && !e.fail && !sys.firePb[i] && sys.mode === 1 && (!a.ground || sys.psi[i] > 20 && sys.pw.dcEss)) { e.n2 = mv(e.n2, 60, e.n2 < 22 ? 2.2 : 1.9); const lit = e.n2 >= 22; e.n1 = Math.max(a.ground ? 0 : e.n1, 20 * clamp((e.n2 - 15) / 45, 0, 1) ** 1.3); e.egt = mv(e.egt, !lit ? 60 : e.n2 < 46 ? 610 : 450, lit ? 45 : 5); e.ff = lit ? 180 + (e.n2 - 22) * 3 : 0; e.used += e.ff * dt / 3600; e.wob = 0; e.cmd = 20; if (e.n2 >= 60) e.run = true; return; }
    const to = !e.run ? (e.fail ? 12 : 10) * clamp(V / 150, 0, 1) : a.idle[i] ? LIMITS.idle : cmd, rate = to > e.n1 ? (e.n1 < 35 ? 5 : 14) : 12; e.n1 = mv(e.n1, to, rate); const n = e.n1 / 100, run = e.run, wob = Math.sin(a.t * 1.3 + i * 2) * .08;
    e.n2 = mv(e.n2, run ? 50 + 48 * n ** .8 : 14 * clamp(V / 150, 0, 1), 8); e.egt = mv(e.egt, run ? 400 + 440 * n ** 3 + 25 * clamp(a.alt / 11000, 0, 1) + (i ? 6 : 0) : a.ground ? 25 : 90, run ? 40 : 12); const F = run ? thrustOf(e.n1, a.alt, M) : 0; e.cmd = to; e.wob = wob;
    e.ff = run ? 180 + F / G * (.34 + .33 * M) : 0; e.used += e.ff * dt / 3600; a.fuel -= e.ff * dt / 3600; a.m -= e.ff * dt / 3600; T += a.lever < 0 && a.ground ? -F * .5 : F;
  });
  a.slip += ((failed && live ? (a.eng[0].run ? -1 : 1) * (apOn(a) ? .08 : .3) * clamp(T / 60000, 0, 1) : 0) - a.slip) * dt * .6;
  // where guidance wants to go
  guide(a, dt, { T, D0, tgtTas, V, v });
  const st = a.stick; let n = 1 / Math.max(.4, Math.cos(clamp(a.bank, -33, 33) * RAD)) * Math.cos(a.gamma * RAD), rollTo = null;
  if (apOn(a) && (Math.abs(st.x) > .25 || Math.abs(st.y) > .25)) a.ap = [false, false];
  if (apOn(a)) { rollTo = a.cmdBank; n += clamp((a.cmdGamma - a.gamma) * RAD * a.tas / G / 1.8, -.18, .18); }
  else n += st.y * (st.y > 0 ? .9 : .7);
  const fast = V > v.vmo + 6 || (!a.ground && V > v.vmo && st.y < 0); if (fast && !a.ground) n += clamp((V - v.vmo) * .02, 0, .3);
  // the wing sets the ceiling: no more lift than the angle-of-attack protection allows
  const cl = clMax(c), sl = slope(M), a0 = zero(c), top0 = alphaMax(c, M), can = al => sl * (al - a0) * q * S / W, top = can(!apOn(a) && st.y > .5 ? top0 : top0 - 3); a.protected = n > top + .001 && !a.ground; n = Math.min(n, top);
  if (a.ground) return roll(a, dt, { T, q, M, sl, a0, V, v, W });
  a.nz += (n - a.nz) * Math.min(1, dt * 4);
  let rate = 0; if (rollTo !== null) rate = clamp((rollTo - a.bank) * .8, -5, 5); else if (st.x) rate = st.x * 15 * (Math.abs(a.bank) > 60 && Math.sign(a.bank) === Math.sign(st.x) ? Math.max(0, (67 - Math.abs(a.bank)) / 7) : 1); else if (Math.abs(a.bank) > 33) rate = -Math.sign(a.bank) * 5;
  a.bank += rate * dt; a.gamma += (a.nz * Math.cos(a.bank * RAD) - Math.cos(a.gamma * RAD)) * G / a.tas / RAD * dt; a.gamma = clamp(a.gamma, -15, 25);
  a.hdg = hdg360(a.hdg + a.nz * Math.sin(a.bank * RAD) * G / (a.tas * Math.cos(a.gamma * RAD)) / RAD * dt);
  a.alpha += (a0 + a.nz * W / Math.max(1, q * S) / sl - a.alpha) * Math.min(1, dt * 5); a.pitch = a.alpha + a.gamma;
  const acc = (T - drag(a, q, M, a.nz)) / a.m - G * Math.sin(a.gamma * RAD); a.acc = acc; a.tas = Math.max(40, a.tas + acc * dt);
  const g = groundVel(a); a.x += g.vx * dt; a.y += g.vy * dt; a.alt += a.tas * Math.sin(a.gamma * RAD) * dt;
  // passing waypoints, phases
  const w = a.route[a.wp]; if (w) { const p = a.route[a.wp - 1] || w, lx = w.x - p.x, ly = w.y - p.y, L = Math.hypot(lx, ly) || 1, past = ((a.x - w.x) * lx + (a.y - w.y) * ly) / L, lead = w.id === 'RW09' ? 0 : Math.min(3500, g.gs * KT * 14); if (past > -lead && Math.hypot(a.x - w.x, a.y - w.y) < 9 * NM && a.wp < a.route.length - 1) a.wp++; }
  if (a.phase === 'TAKEOFF' && ra(a) > 1500) a.phase = 'CLIMB'; else if (a.phase === 'CLIMB' && altFt(a) > a.crz - 100) a.phase = 'CRUISE'; else if (a.phase === 'CRUISE' && a.vert.includes('DES')) a.phase = 'DESCENT'; else if (a.phase === 'DESCENT' && a.vert.includes('CLB')) a.phase = 'CLIMB';
  if (a.alt <= FIELD.elev * FT) { a.alt = FIELD.elev * FT; a.touch = { fpm: Math.abs(vsFpm(a)), x: a.x, y: a.y, V }; a.ground = true; a.gamma = 0; a.bank = 0; a.floor = false; if (a.vert === 'FLARE' || a.vert === 'LAND') a.vert = 'ROLL OUT'; else { a.vert = a.lat = a.armLat = ''; a.armVert = []; if (!a.fd) a.ap = [false, false]; } a.phase = 'LANDING'; a.lever = 0; a.athr = false; a.touchT = a.t; }
  alerts(a, V, v);
}
export function drag(a, q, M, n) { const c = confOf(a), cl = a.ground ? .3 : n * a.m * G / Math.max(1, q * S), k = c === CONF[0] ? .042 : .040, wave = M > .79 ? (M - .79) ** 2 * 12 : 0; return q * S * (.0195 + c.cd * .8 + a.gear * .02 + a.spd * .03 + wave + k * cl * cl) + (a.eng.some(e => !e.run) ? q * S * .004 : 0); }

function roll(a, dt, { T, q, M, sl, a0, V, v, W }) {
  if (a.phase === 'LANDING') { if (a.spdArm && a.spd < 1) a.spd = Math.min(1, a.spd + dt * 1.2); a.pitch = Math.max(0, a.pitch - dt * 1.4); }
  else if (a.stick.y > .2 && V > v.vr - 25) a.pitch = Math.min(11, a.pitch + 3 * a.stick.y * dt); else a.pitch = Math.max(0, a.pitch - 2 * dt);
  a.alpha = a.pitch; a.nz = 1; const lift = a.phase === 'LANDING' ? 0 : sl * (a.alpha - a0) * q * S / W; let need = 0;
  const rate = { LO: 2, MED: 3, MAX: 6 }[a.abrk] || 0, on = a.phase === 'LANDING' ? rate && a.touchT < a.t - 2 : rate && a.lever <= 0 && a.spd > .5; if (on) need = rate; if (a.brakePedal) need = Math.max(need, 3.5 * a.brakePedal); if (a.park) need = 6; else need *= a.grip ?? 1;
  const free = (T - drag(a, q, M, .2) * 1.0 - (a.spd > .5 ? q * S * .05 : 0)) / a.m - .015 * G, acc = need ? Math.min(free, -need) : free; a.brake = clamp((free - acc) / 4, 0, 1); a.acc = acc; a.tas = Math.max(0, a.tas + acc * dt); if (a.tas <= .01) a.acc = 0; a.decel = -a.acc; a.abrkOn = !!on && a.tas > 3;
  a.hdg = 90; a.y += (0 - a.y) * Math.min(1, dt * .25); a.x += a.tas * dt;
  if (lift > 1 && a.phase !== 'LANDING') { a.ground = false; a.gamma = .3; a.nz = 1.02; a.lat = !guided(a) ? '' : a.armLat === 'NAV' ? 'NAV' : 'HDG'; if (a.lat === 'HDG') { a.fcu.hdg = 90; a.fcu.mhdg = false; } a.armLat = ''; a.wp = Math.max(1, a.route.findIndex(r => r.id === 'PITCH')); }
  if (V < 40 && a.phase === 'LANDING') { a.vert = ''; a.lat = ''; a.ap = [false, false]; }
  alerts(a, V, v);
}

function guide(a, dt, { T, D0, tgtTas }) {
  if (!guided(a)) { a.cmdBank = null; a.cmdGamma = null; return; }
  const f = a.fcu, I = ils(a), g = groundVel(a), tgtAlt = f.alt * FT, dz = tgtAlt - a.alt, h = ra(a), Vs = a.tas * Math.sin(a.gamma * RAD); let trk = null, bank = 0;
  // sideways
  if (a.armLat === 'LOC' && I.valid && Math.abs(I.loc) < 1.9 && Math.abs(wrap(g.trk - FIELD.crs)) < 70) { a.lat = 'LOC*'; a.armLat = ''; f.mhdg = true; }
  if (a.lat === 'LOC*' && Math.abs(I.loc) < .25 && Math.abs(wrap(g.trk - 90)) < 4) a.lat = 'LOC';
  if (a.lat === 'HDG') bank = clamp(wrap(f.hdg - a.hdg) * 1.3, -25, 25);
  else if (a.lat === 'NAV' && a.route[a.wp]) { const w = a.route[a.wp], p = a.route[a.wp - 1] || { x: w.x - NM, y: w.y }, lx = w.x - p.x, ly = w.y - p.y, L = Math.hypot(lx, ly), xt = ((a.x - p.x) * ly - (a.y - p.y) * lx) / L; trk = hdg360(Math.atan2(lx, ly) / RAD) - clamp(xt / 60, -45, 45); }
  else if (a.lat.startsWith('LOC') || a.lat === 'RWY') trk = 90 + clamp(I.xtk / 25, -35, 35);
  if (trk !== null) bank = clamp(wrap(trk - g.trk) * 1.4, -25, 25) * (h < 50 ? .3 : 1);
  a.cmdBank = bank;
  // up and down
  if (a.vert === 'SRS' && ra(a) > 1500) { setVert(a, 'CLB'); f.mvert = true; }
  if (a.armVert.includes('G/S') && a.lat.startsWith('LOC') && I.gsValid && Math.abs(I.gs) < .45) { a.vert = 'G/S*'; a.armVert = []; f.vsOpen = false; }
  if (a.vert === 'G/S*' && Math.abs(I.gs) < .12) a.vert = 'G/S';
  if (a.vert === 'G/S' && a.lat === 'LOC' && h < 400) a.vert = 'LAND';
  if (a.vert === 'LAND' && h < 45) a.vert = 'FLARE';
  const climbing = ['CLB', 'OP CLB', 'DES', 'OP DES', 'V/S'].includes(a.vert);
  if (climbing && Math.abs(dz) < Math.max(12, Math.abs(Vs) * 9) && (Math.sign(dz) === Math.sign(Vs) || Math.abs(dz) < 12) && (a.vert !== 'V/S' || Math.abs(dz) > 12 && Math.abs(Vs) > .4)) { a.vert = 'ALT*'; a.armVert = a.armVert.filter(x => x !== 'ALT'); f.vsOpen = false; }
  if (a.vert === 'ALT*' && Math.abs(dz) < 8 && Math.abs(Vs) < 1.2) { a.vert = 'ALT'; }
  let vz = null, gam = a.gamma;
  if (a.vert === 'V/S') vz = f.vs * FT / 60; else if (a.vert === 'ALT*' || a.vert === 'ALT') vz = clamp(dz / 9, -20, 20);
  else if (a.vert.startsWith('G/S') || a.vert === 'LAND') { const e = -a.x + 300, gl = FIELD.elev * FT + e * Math.tan(3 * RAD); vz = -g.gs * KT * Math.tan(3 * RAD) + clamp((gl - a.alt) / 7, -3, 3); }
  else if (a.vert === 'FLARE') vz = -(.65 + h * FT / 5.5);
  if (vz !== null) gam = Math.asin(clamp(vz / a.tas, -.25, .25)) / RAD;
  else { const up = a.vert.includes('CLB') || a.vert === 'SRS', acc = clamp((tgtTas - a.tas) * .1, -.6, .6), s = (T - drag(a, .5 * isa(a.alt).rho * a.tas * a.tas, mach(a), 1)) / (a.m * G) - acc / G; gam = Math.asin(clamp(s, up ? .003 : -.12, up ? .3 : -.003)) / RAD; if (up) gam = Math.min(gam, 18 - a.alpha); }
  a.cmdGamma = a.cmdGamma === null || a.cmdGamma === undefined ? gam : a.cmdGamma + (gam - a.cmdGamma) * Math.min(1, dt * 1.6);
}

function alerts(a, V, v) {
  const w = []; const add = (id, lvl, title, msg, lines = []) => w.push({ id, lvl, title, msg, lines });
  const c = CONF[Math.max(a.conf, a.confWant || 0)];
  if (V > Math.min(v.vmo + 4, 999)) add('vmo', 3, 'OVERSPEED', '', ['-VMO/MMO...' + VMO + '/.82']); else if (c.vfe < 350 && V > c.vfe + 4) add('vfe', 3, 'OVERSPEED', '', ['-VFE........' + c.vfe]); else if (a.gear > 0 && V > VLE + 4) add('vle', 3, 'OVERSPEED', '', ['-VLE....280/.67']);
  a.eng.forEach((e, i) => { if (!e.run && !a.ground) add('eng' + i, 2, 'ENG ' + (i + 1), e.fail ? 'FAIL' : 'SHUT DOWN', e.fail && e.on ? ['-ENG MODE SEL...IGN', '-THR LEVER ' + (i + 1) + '..IDLE', '-ENG MASTER ' + (i + 1) + '..OFF'] : ['LAND ASAP']); });
  if (!a.ground && a.gear < 1 && ra(a) < 750 && a.phase === 'APPROACH' && !a.gearDown) add('gear', 3, 'L/G', 'GEAR NOT DOWN');
  sysAlerts(a, add); if (a.cfg && a.cfg !== 'NORMAL' && a.ground) { if (configFault(a) === a.cfg) add('cfg', 3, 'CONFIG', a.cfg); else a.cfg = ''; } if (a.ground && a.lever >= DETENT.MCT && V < 80 && configFault(a)) a.cfg = configFault(a); w.sort((p, q) => q.lvl - p.lvl);
  // the voices
  const h = ra(a); if (a.ground && a.phase === 'TAKEOFF') { if (v.v1 && V >= v.v1) say(a, 'v1', 'V1'); if (v.vr && V >= v.vr) say(a, 'vr', 'ROTATE'); } if (!a.ground && a.phase === 'APPROACH' && a.gamma < 0) for (const [k, s] of [[1000, 'ONE THOUSAND'], [500, 'FIVE HUNDRED'], [400, 'FOUR HUNDRED'], [300, 'THREE HUNDRED'], [200, 'TWO HUNDRED'], [100, 'ONE HUNDRED'], [50, 'FIFTY'], [40, 'FORTY'], [30, 'THIRTY'], [20, 'RETARD']]) if (h <= k && h > k * .6) say(a, k, s);
  a.warn = w; for (const k in a.ack) if (!w.some(x => x.id === k)) delete a.ack[k];
}

// ---- ready-made situations, each settled for a while so the needles agree with each other
export const SCENES = {
  cold: { ground: true, cold: true, x: -.09, y: 0, wp: 0, gear: 1, phase: 'PREFLIGHT', lever: 0, fcuAlt: 5000, fuel: 8000 },
  takeoff: { alt: 0, kt: 0, ground: true, x: .15, y: 0, wp: 6, flap: 1, gear: 1, phase: 'TAKEOFF', lever: 0, fcuAlt: 7000, abrk: 'MAX', spdArm: true, fuel: 8600 },
  climb: { alt: 14000, kt: 290, x: 62, y: 18.5, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'CLB', lat: 'NAV', fcuAlt: 35000, mvert: true, std: true },
  cruise: { alt: 35000, mach: .78, x: -190, y: 51.4, hdg: 106, wp: 1, phase: 'CRUISE', vert: 'ALT', lat: 'NAV', fcuAlt: 35000, std: true },
  descent: { alt: 21000, kt: 290, x: -100, y: 40, hdg: 90, wp: 2, phase: 'DESCENT', vert: 'OP DES', lat: 'NAV', fcuAlt: 9000, std: true },
  approach: { alt: 3000, kt: 200, x: -14.5, y: 3.2, hdg: 118, wp: 5, phase: 'APPROACH', vert: 'ALT', lat: 'HDG', fcuHdg: 118, fcuAlt: 3000, flap: 1, ls: true, armLoc: true, spdArm: true, abrk: 'LO' },
  final: { alt: 1655, kt: 139, x: -4.65, y: 0, hdg: 90, wp: 6, phase: 'APPROACH', vert: 'G/S', lat: 'LOC', fcuAlt: 4000, flap: 4, gear: 1, ls: true, ap2: true, spdArm: true, abrk: 'LO', gamma: -3 },
  slow: { alt: 8000, kt: 176, x: -60, y: 30, hdg: 60, wp: 3, phase: 'DESCENT', manual: true, lever: 0, stick: .4, fcuAlt: 8000 },
  fast: { alt: 24000, kt: 356, x: -120, y: 40, hdg: 90, wp: 2, phase: 'DESCENT', manual: true, lever: 20, gamma: -5, fcuAlt: 10000, std: true },
  oneEngine: { alt: 9000, kt: 220, x: 45, y: 16, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'V/S', vs: 500, lat: 'HDG', fcuHdg: 78, fcuAlt: 12000, fail: 0, lever: 35, selSpd: 220 },
  genFault: { alt: 17000, kt: 290, x: 74, y: 21, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'ALT', lat: 'NAV', fcuAlt: 17000, std: true, genFail: 0 },
  fire: { alt: 11000, kt: 250, x: 52, y: 17, hdg: 78, wp: 9, phase: 'CLIMB', vert: 'ALT', lat: 'NAV', fcuAlt: 11000, std: true, selSpd: 250, fire: 0 },
};
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = make(); a.id = id; a.x = s.x * NM; a.y = s.y * NM; a.hdg = s.hdg ?? 90; a.wp = s.wp; a.phase = s.phase; a.std = !!s.std; a.ls = !!s.ls; a.spdArm = !!s.spdArm; a.abrk = s.abrk || ''; a.wind = s.wind || { dir: 285, kt: id === 'takeoff' ? 6 : 48 };
  if (s.fuel) { a.fuel = s.fuel; a.m = W0 + 1400; a.eng.forEach(e => { e.used = 0; }); } if (s.m) a.m = s.m;
  a.flapLever = s.flap || 0; const i = [0, (s.kt || 0) > 180 ? 1 : 2, 3, 4, 5][a.flapLever]; a.flapWas = i === 1 ? 0 : 2; a.conf = i; a.slat = CONF[i].slat; a.flap = CONF[i].flap; a.gear = a.gearDown = s.gear || 0; a.gearDown = !!s.gear;
  a.fcu.alt = s.fcuAlt; a.fcu.hdg = Math.round(s.fcuHdg ?? a.hdg); a.lever = s.lever ?? DETENT.CL;
  if (s.cut !== undefined) { a.cut = { i: s.cut, kt: a.perf.v1 }; a.perf.flex = 48; }
  if (s.genFail !== undefined) a.sys.genFail[s.genFail] = true; if (s.fire !== undefined) a.sys.fire[s.fire] = true;
  if (s.cold) { a.alt = FIELD.elev * FT; a.tas = 0; a.ground = true; a.pitch = a.alpha = a.gamma = 0; a.m = 56000 + a.fuel; a.sys = coldDark(); a.fms = emptyFms(); a.route = []; a.crz = 0; a.perf = { v1: null, vr: null, v2: null, flaps: null, flex: null }; a.eng.forEach(e => Object.assign(e, { on: false, run: false, n1: 0, n2: 0, egt: 25, ff: 0, wob: 0 })); a.vert = a.lat = ''; a.athr = false; a.park = true; a.nz = 1; a.wind = { dir: 285, kt: 6 }; step(a, .05); a.t = 0; return a; }
  if (s.ground) { a.alt = FIELD.elev * FT; a.tas = 0; a.ground = true; a.pitch = 0; a.gamma = 0; a.eng.forEach(e => { e.n1 = 20; e.n2 = 60; e.egt = 430; }); a.vert = ''; a.lat = ''; a.athr = false; a.park = false; a.armLat = ''; for (let k = 0; k < 60; k++) step(a, .05); a.t = 0; return a; }
  a.alt = s.alt * FT; a.tas = s.mach ? s.mach * isa(a.alt).a : tasOf(s.kt * KT, a.alt); a.gamma = s.gamma || 0; a.bank = s.bank || 0;
  if (s.manual) { a.fd = false; a.athr = false; } else { a.ap[0] = true; a.ap[1] = !!s.ap2; a.athr = true; a.vert = s.vert; a.lat = s.lat; a.fcu.mhdg = s.lat !== 'HDG'; a.fcu.mvert = !!s.mvert; if (s.vert === 'V/S') { a.fcu.vs = s.vs; a.fcu.vsOpen = true; } if (['CLB', 'OP CLB', 'DES', 'OP DES', 'V/S'].includes(s.vert)) a.armVert = ['ALT']; }
  if (s.armLoc) { a.armLat = 'LOC'; a.armVert = ['G/S']; } if (s.selSpd) { a.fcu.mspd = false; a.fcu.spd = s.selSpd; } if (s.fail !== undefined) a.eng[s.fail].fail = true;
  const keep = { x: a.x, y: a.y, alt: a.alt, hdg: a.hdg, tas: a.tas, wp: a.wp, vert: a.vert, lat: a.lat, armLat: a.armLat, armVert: a.armVert.slice(), phase: a.phase, bank: a.bank, fuel: a.fuel, m: a.m, vsOpen: a.fcu.vsOpen, gamma: a.gamma }, fix = () => { const { vsOpen, armVert, gamma, ...k } = keep; Object.assign(a, k, { armVert: armVert.slice() }); a.fcu.vsOpen = vsOpen; if (s.manual || s.holdBank) a.gamma = gamma; };
  for (let k = 0; k < 500; k++) { step(a, .05); fix(); if (s.manual) a.floor = false; } a.t = 0; a.trend = 0;
  if (s.manual) a.ap = [false, false]; if (s.stick) a.demo = s.stick; return a;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
