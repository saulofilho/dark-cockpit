// The back seat of the Tomcat. The aeroplane itself is the one of the front seat, flown here by a pilot who does what you ask; around it, a sky with other people in it.
import * as F from '../f14/plane.js';
import * as Y from './systems.js';
import * as R from './radar.js';
export const { KT, FT, NM, RAD, clamp, wrap, hdg360, isa } = F;
export const { WCS, NAVS, TACS, TVS, LIGHTS, tubes, warmUp, radarOn, tvOn, wcsOn, cooled, insOk, knows, link, tacanOn, aligning, alignLamp, alerts, fresh, testing } = Y;
export { R, F };
export const altFt = a => a.alt / FT, cas = a => F.cas(a.jet), mach = a => F.mach(a.jet), tacan = a => F.tacan(a), DECK = F.DECK, see = R.see;
const COPY = ['x', 'y', 'alt', 'tas', 'hdg', 'bank', 'pitch', 'gamma', 'ground', 'roll', 'fuel', 'over', 'alpha', 'nz'];
const copy = a => { for (const k of COPY) a[k] = a.jet[k]; };
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);

// ---- the others: who they are, where, which way
const T = (id, kind, nm, brg, ft, kt, hdg, o = {}) => ({ id, kind, nm, brg, ft, kt, hdg, ...o });
export const SCENES = {
  cold: { deck: true, off: true }, ready: { deck: true }, climb: { alt: 6000, kt: 320, x: 4, y: 0, hdg: 90, want: 22000, set: 'std' },
  cruise: { alt: 26000, mach: .7, x: -70, y: 10, hdg: 270, cast: [T('A', 'airliner', 62, 278, 33000, 450, 96, { iff: true }), T('B', 'cargo', 44, 258, 16000, 300, 80), T('C', 'tomcat', 30, 288, 24000, 420, 110, { iff: true, dl: 'FRIEND' })] },
  search: { alt: 26000, mach: .7, x: -60, y: 0, hdg: 270, mode: 'PD SRCH', rng: 100, tid: 200, cast: [T('A', 'airliner', 85, 262, 31000, 460, 85, { iff: true }), T('B', 'jet', 48, 290, 20000, 480, 115), T('C', 'cargo', 38, 250, 24000, 310, 72)] },
  lock: { alt: 24000, mach: .7, x: -50, y: 0, hdg: 270, mode: 'RWS', rng: 50, cast: [T('A', 'airliner', 46, 276, 27000, 440, 98, { iff: true })] },
  notch: { alt: 24000, mach: .7, x: -50, y: 0, hdg: 270, mode: 'TWS AUTO', rng: 100, cast: [T('A', 'airliner', 76, 272, 22000, 460, 92, { plan: [[45, 'ACROSS']] })] },
  low: { alt: 22000, mach: .68, x: -40, y: 20, hdg: 250, mode: 'PD SRCH', rng: 50, cast: [T('A', 'cargo', 38, 254, 1000, 230, 68)] },
  nav: { alt: 24000, mach: .7, x: -45, y: 12, hdg: 300, cast: [T('C', 'tomcat', 35, 330, 23000, 420, 150, { iff: true, dl: 'FRIEND' })] },
  vid: { alt: 24000, mach: .72, x: -30, y: 0, hdg: 280, mode: 'TWS AUTO', cast: [T('A', 'airliner', 58, 290, 27000, 420, 92, { dl: 'UNK' })], order: 'A', elc: -7, tv: 'STBY' },
  escort: { alt: 26500, mach: .74, x: -80, y: 14, hdg: 100, mode: 'PULSE SRCH', rng: 10, tid: 50, cast: [T('A', 'airliner', 7, 98, 27000, 420, 100, { dl: 'UNK' })], order: 'A' },
  crowd: { alt: 27000, mach: .72, x: -60, y: 0, hdg: 270, mode: 'TWS AUTO', cast: [T('A', 'airliner', 70, 280, 35000, 460, 98, { iff: true }), T('B', 'airliner', 52, 263, 31000, 440, 85, { iff: true }), T('C', 'jet', 58, 272, 25000, 470, 92), T('D', 'tomcat', 33, 285, 23000, 400, 100, { iff: true, dl: 'FRIEND' }), T('E', 'cargo', 40, 258, 18000, 290, 75, { iff: true })] },
  home: { alt: 9000, kt: 300, x: -32, y: 9, hdg: 100, fuel: 6800 }, parked: { deck: true, parked: true, fuel: 5200 },
  hot: { alt: 26000, mach: .7, x: -70, y: 10, hdg: 270, trip: true, cast: [T('A', 'airliner', 55, 278, 33000, 450, 96, { iff: true })] }, gyro: { alt: 24000, mach: .7, x: -60, y: 20, hdg: 200, ins: true, cast: [T('A', 'airliner', 50, 205, 31000, 440, 30, { iff: true })] },
};
const put = (a, c) => ({ ...c, x: a.x + Math.sin(c.brg * RAD) * c.nm * NM, y: a.y + Math.cos(c.brg * RAD) * c.nm * NM, alt: c.ft * FT, tas: c.kt * KT, hdgTo: c.hdg, plan: (c.plan || []).map(p => [...p]) });
export function scene(id, over = {}) {
  const s = { ...SCENES[id], ...over }, a = { id, t: 0, sys: Y.newSys(), rdr: R.newRadar(), tid: R.newTid(), hcu: R.newHcu(), stick: { x: 0, y: 0 }, brakePedal: 0, demo: 0, call: '', callT: -99, ack: {}, ident: {}, named: {}, asked: {}, sent: {}, links: {}, linkT: -9, order: null, eyeT: 0, typed: 0, trap: null, over: '', pilot: 'HDG', want: { hdg: 90, alt: 22000 * FT, kt: 300 }, land: '' }, q = a.sys, r = a.rdr;
  a.wps = { 1: { x: -60 * NM, y: 34 * NM }, 2: { x: -95 * NM, y: 0 }, HB: { x: 0, y: 0 } };
  if (s.deck) {
    a.jet = F.scene(s.parked ? 'parked' : 'cat', s.parked ? { fuel: s.fuel } : {}); a.pilot = s.parked ? 'PARKED' : 'DECK'; if (!s.parked) a.jet.x = F.SPOT; else { a.trap = { wire: 3 }; r.mode = 'TWS AUTO'; }
    Object.assign(q, { wcs: 'STBY', tv: 'STBY' }); if (s.off) { Object.assign(q, { pw: false, wcs: 'OFF', warm: 0, cool: false, tv: 'OFF', tvT: 0, nav: 'OFF', align: 0, dl: false, tac: 'OFF', iff: 'OFF', rwr: false, canopy: 0, canopyTo: 0, uhf: false, oxy: false }); a.tid.dest = 'HB'; delete a.wps[1]; }
  } else {
    a.jet = F.scene('cruise', { alt: s.alt, mach: s.mach, kt: s.kt, x: s.x, y: s.y, hdg: s.hdg, fuel: s.fuel ?? 12500, ap: true }); a.want = { hdg: s.hdg, alt: (s.want || s.alt) * FT, kt: Math.round(F.cas(a.jet)) };
    if (s.trip) Object.assign(q, { coolTrip: true, heat: .3 }); if (s.ins) { q.insFail = true; }
  }
  if (s.awake) Object.assign(q, { pw: true, canopy: 1, canopyTo: 1, oxy: true, uhf: true, cool: true, wcs: 'STBY', tv: 'STBY', tac: 'T/R', dl: true, rwr: true, iff: 'NORM' }); if (s.keep) { a.tid.hold = true; a.tid.cat = 'D/L'; } if (s.elc) r.elc = s.elc; if (s.tv) Object.assign(q, { tv: s.tv }); if (s.mode) r.mode = s.mode; if (s.rng) r.rng = s.rng; if (s.tid) a.tid.rng = s.tid; copy(a); a.tid.c = [a.x, a.y]; a.world = (s.cast || []).map(c => put(a, c)); if (s.order) a.order = { id: s.order, msg: 'IDENTIFY' };
  refresh(a); step(a, .02); a.t = 0; for (const e of r.echoes) e.t = 0; for (const k of r.tracks) k.seen = 0; a.linkT = 0; if (s.hook) { run(a, 12); a.tid.hook = { k: 'trk', id: s.hook }; } return a;
}
const refresh = a => { for (const w of a.world) if (w.dl) a.links[w.id] = { x: w.x, y: w.y, alt: w.alt, tas: w.tas, hdg: w.hdg }; a.linkT = a.t; };

// ---- the pilot
const say = (a, s) => { a.call = s; a.callT = a.t; };
export const TALK = ['LEFT 30', 'LEFT 10', 'STEADY', 'RIGHT 10', 'RIGHT 30'], LEVELS = ['DOWN 5', 'DOWN 1', 'UP 1', 'UP 5'], PACE = ['SLOWER', 'FASTER'];
export const goal = a => a.wps[a.tid.dest], toWp = a => { const w = goal(a); return w ? { id: a.tid.dest, nm: Math.hypot(w.x - a.x, w.y - a.y) / NM, brg: hdg360(Math.atan2(w.x - a.x, w.y - a.y) / RAD) } : null; };
export function act(a, what, how) {
  if (a.over) return; const j = a.jet, w = a.want, air = !a.ground;
  if (what === 'turn') { if (!air) return; if (how === 'STEADY') w.hdg = hdg360(a.hdg); else { const n = +how.split(' ')[1] * (how[0] === 'L' ? -1 : 1); w.hdg = hdg360((a.pilot === 'HDG' && a.t - a.turnT < 8 ? w.hdg : a.hdg) + n); } a.turnT = a.t; a.pilot = 'HDG'; say(a, 'HEADING ' + String(Math.round(w.hdg) % 360).padStart(3, '0')); }
  else if (what === 'level') { if (!air) return; const n = +how.split(' ')[1] * (how[0] === 'D' ? -1000 : 1000); w.alt = clamp(Math.round((w.alt / FT + n) / 1000) * 1000, 1000, 38000) * FT; if (a.pilot !== 'HDG' && a.pilot !== 'FOLLOW') { a.pilot = 'HDG'; w.hdg = a.hdg; } say(a, Math.round(w.alt / FT / 1000) + ' THOUSAND'); }
  else if (what === 'pace') { if (!air) return; w.kt = clamp(Math.round(w.kt / 20) * 20 + (how === 'FASTER' ? 20 : -20), 220, 420); say(a, w.kt + ' KNOTS'); }
  else if (what === 'follow') { if (!air) return; if (Y.knows(a) && goal(a)) { a.pilot = 'FOLLOW'; say(a, 'FOLLOWING STEERING'); } else say(a, 'NO STEERING HERE'); }
  else if (what === 'join') { if (!air) return; const k = R.target(a); if (k) { a.pilot = 'JOIN'; a.joinId = k.id; a.memo = null; a.joined = false; a.tally = false; say(a, 'JOINING'); } else say(a, 'WHICH ONE?'); }
  else if (what === 'boat') { if (air) { a.pilot = 'BOAT'; a.land = ''; say(a, 'GOING HOME'); } }
  else if (what === 'go') { if (a.pilot === 'DECK') { if (a.sys.canopy < 1) say(a, 'CANOPY FIRST'); else if (!a.sys.pw) say(a, 'WAIT FOR POWER'); else { a.pilot = 'TAXI'; say(a, 'HERE WE GO'); } } else if (a.pilot === 'PARKED') { a.pilot = 'QUIET'; a.quietT = a.t; say(a, 'ENGINES OFF'); } }
  else if (what === 'eject0' || what === 'none') { /* drawn only */ } else if (Y.handle(a, what, how) || R.handle(a, what, how)) return;
}
// heading, height and speed, through the autopilot of the front seat
function drive(a, hdg, alt, kt, dt, lean = 0) {
  const j = a.jet; if (!j.ap) { j.sas = [true, true, true]; F.act(j, 'ap'); if (!j.ap) return; } j.apHdg = 'HDG'; j.apAlt = j.on.alt = true; j.hold.bank = 0; j.hold.hdg = hdg; j.hold.alt = alt; if (lean) { j.apHdg = 'OFF'; j.hold.bank = clamp(wrap(hdg - a.hdg) * 1.5, -lean, lean); } if (j.thr === 'AUTO') return;
  const err = kt - F.cas(j), need = clamp(err * .08, -2, 2), now = j.acc / KT; j.lever = clamp(j.lever + (need - now) * 9 * dt, 0, err > 70 ? 105 : F.MIL - 1); const brk = err < -35 && j.lever < 5; if (brk !== !!j.spdSw) F.act(j, 'spdbrk', brk ? 1 : 0);
}
function fly(a, dt) {
  const j = a.jet, w = a.want;
  if (a.pilot === 'TAXI') { if (j.x < F.CAT - .1) { j.x = Math.min(F.CAT, j.x + 4 * dt); a.taxi = 4; } else { a.taxi = 0; a.jet = F.scene('cat', { fuel: j.fuel }); a.jet.fuel = j.fuel; a.pilot = 'CAT'; a.catT = a.t; say(a, 'ON THE CATAPULT'); } return false; }
  if (a.pilot === 'CAT') { const t = a.t - a.catT; if (j.ground) { if (t > 1 && !j.kneelCmd) F.act(j, 'kneel', 1); if (t > 5 && j.park) F.act(j, 'park'); if (t > 5 && j.lever < 100) F.act(j, 'lever', F.MAX); if (t > 11 && j.cat === 'ready') { F.act(j, 'launch'); if (j.cat === 'stroke') say(a, 'HOLD ON'); } } else { F.act(j, 'gear', 0); if (altFt(a) > 400) { a.pilot = 'HDG'; Object.assign(w, { hdg: 90, alt: 20000 * FT, kt: 320 }); say(a, 'AIRBORNE'); if (!a.world.length) { a.world = [put(a, T('A', 'airliner', 78, 92, 27000, 420, 272, { dl: 'UNK' }))]; a.order = { id: 'A', msg: 'IDENTIFY' }; refresh(a); } } } return true; }
  if (j.ground) { if (j.trap && a.pilot === 'BOAT') { if (!j.trap.wire) F.act(j, 'lever', F.MAX); else { if (a.land !== 'WIRE') { a.land = 'WIRE'; a.trap = j.trap; say(a, 'WIRE ' + j.trap.wire); } if (j.roll < .1) { F.act(j, 'lever', 0); a.pilot = 'PARKED'; say(a, 'WE ARE HOME'); } } } return true; }
  if (a.pilot === 'HDG') drive(a, w.hdg, w.alt, w.kt, dt);
  else if (a.pilot === 'FOLLOW') { const p = toWp(a); if (!p || !Y.knows(a)) { a.pilot = 'HDG'; w.hdg = a.hdg; say(a, 'LOST THE STEERING'); } else if (p.nm < 2) { a.pilot = 'HDG'; w.hdg = a.hdg; say(a, 'OVERHEAD ' + p.id); a.passed = p.id; } else drive(a, p.brg, w.alt, w.kt, dt); }
  else if (a.pilot === 'JOIN') {
    // from your track; without it, from what was last known; within five miles, with his own eyes
    const t = a.rdr.tracks.find(q => q.id === a.joinId), him = a.world.find(q => q.id === a.joinId), eye = R.see(a, him).nm < 5, m = eye ? him : t || (Y.link(a) && a.links[a.joinId]); if (eye && !a.tally) { a.tally = true; say(a, 'I SEE HIM'); }
    if (m) a.memo = { x: m.x, y: m.y, alt: m.alt, tas: m.tas, hdg: m.hdg, t: m === a.links[a.joinId] ? a.linkT : a.t }; const k = a.memo; if (!k || a.t - k.t > 120) { a.pilot = 'HDG'; w.hdg = a.hdg; say(a, 'LOST HIM'); return true; } if (!m) { k.x += Math.sin(k.hdg * RAD) * k.tas * dt; k.y += Math.cos(k.hdg * RAD) * k.tas * dt; }
    const d = Math.hypot(k.x - a.x, k.y - a.y), hx = Math.sin(k.hdg * RAD), hy = Math.cos(k.hdg * RAD), back = 1.1 * NM, astern = -((a.x - k.x) * hx + (a.y - k.y) * hy), far = d > 7 * NM || astern < 0, lead = far ? clamp(d / (a.tas + k.tas * .8), 0, 200) : 0, side = far && astern < 0 ? 5 * NM * Math.sign((a.x - k.x) * hy - (a.y - k.y) * hx || 1) : 0;
    const p = far ? [k.x + hx * k.tas * lead + hy * side, k.y + hy * k.tas * lead - hx * side] : [k.x - hx * back + hx * k.tas * 12, k.y - hy * back + hy * k.tas * 12], near = !far && astern < 1.6 * NM, dx = p[0] - a.x, dy = p[1] - a.y, hdg = near ? hdg360(k.hdg + clamp(wrap(Math.atan2(dx, dy) / RAD - k.hdg), -20, 20)) : hdg360(Math.atan2(dx, dy) / RAD), his = F.cas({ alt: k.alt, tas: k.tas });
    drive(a, hdg, k.alt - 150, clamp(his + (far ? 130 : (astern - back) / NM * 45), 215, 440), dt, 50); a.joined = !far && Math.abs(astern - back) < .5 * NM && Math.abs(wrap(a.hdg - k.hdg)) < 15;
  } else if (a.pilot === 'BOAT') boat(a, dt); return true;
}
function boat(a, dt) {
  const j = a.jet, gx = -11 * NM, dx = gx - a.x, dy = -a.y, lined = a.x < -5.5 * NM && a.x > -16 * NM && Math.abs(a.y) < 2.4 * NM && Math.abs(wrap(a.hdg - 90)) < 80; if (!a.land && lined && altFt(a) < 2600) a.land = 'LINE'; if (a.land === 'LINE' && a.x > -1 * NM && !j.on.acl) a.land = '';
  if (!a.land) { if (j.gear > 0) { F.act(j, 'gear', 0); F.act(j, 'flaps', 0); F.act(j, 'hook', 0); j.thr = 'BOOST'; } const d = Math.hypot(dx, dy); if (d < 2 * NM && !lined) a.wide = true; const X = a.x > -6 * NM || a.wide ? gx - 5 * NM : gx; if (a.x < gx - 3 * NM) a.wide = false; return drive(a, a.x > -9 * NM && Math.abs(a.y) < 4 * NM ? 270 + (a.y > 0 ? 25 : -25) : hdg360(Math.atan2(X - a.x, -a.y) / RAD), Math.max(1200, Math.min(altFt(a), 1200 + Math.max(0, d / NM - 5) * 260)) * FT, d > 14 * NM ? 300 : 230, dt); }
  if (j.on.acl) return; if (!j.gearLever && cas(a) < 260 && a.x > -10 * NM) { F.act(j, 'gear', 1); F.act(j, 'hook', 1); say(a, 'GEAR DOWN, HOOK DOWN'); } if (!j.flapLever && cas(a) < 215) F.act(j, 'flaps', 1); if (j.flap === 1 && j.gear === 1 && j.thr !== 'AUTO' && cas(a) < 150) { j.mode = 'LDG'; j.eng.forEach(e => { e.n = clamp(e.n, 76, 89); }); F.act(j, 'thr', 'AUTO'); }
  drive(a, 90 + clamp(a.y / 60, -40, 40), 1200 * FT, j.gearLever ? 138 : 200, dt); if (F.coupler(j) && j.thr === 'AUTO') { F.act(j, 'apvec', 'ACL'); F.act(j, 'apref'); if (j.on.acl) say(a, 'THE SHIP HAS US'); }
}

// ---- one step
export function step(a, dt) {
  a.t += dt; if (a.over) { a.call = 'EJECT'; a.callT = a.t; return; } const q = a.sys;
  if (!q.pw && a.pilot === 'DECK' && a.t > 5) { q.pw = true; say(a, 'POWER IS ON'); } if (a.pilot === 'QUIET' && a.t - a.quietT > 4) { q.pw = false; for (const e of a.jet.eng) { e.run = false; e.ff = 0; e.n = mv(e.n, 0, dt * 6); } }
  a.taxi = 0; if (a.pilot !== 'QUIET' && fly(a, dt)) F.step(a.jet, dt); copy(a); if (a.taxi) a.roll = a.taxi;
  for (const w of a.world) { if (w.plan[0] && a.t > w.plan[0][0]) w.go = w.hdgTo = w.plan.shift()[1]; if (w.go === 'ACROSS') w.hdgTo = R.see(a, w).brg + 90; w.hdg = hdg360(w.hdg + clamp(wrap(w.hdgTo - w.hdg), -2 * dt, 2 * dt)); w.x += Math.sin(w.hdg * RAD) * w.tas * dt; w.y += Math.cos(w.hdg * RAD) * w.tas * dt; }
  if (a.t - a.linkT > 4) refresh(a); Y.tick(a, dt); R.tick(a, dt);
  const c = a.tid.mode === 'TV' ? R.camera(a) : null; if (c && !c.off && c.size > .3) { a.eyeT += dt; if (a.eyeT > 2) a.ident[c.w.id] = 'EYE'; } else a.eyeT = 0;
}
export function run(a, sec, dt = .05) { for (let k = Math.round(sec / dt); k > 0; k--) step(a, dt); return a; }
