// The back seat's own machines: the radar computer and its cooling, the gyros, the link with the ship, the lamps. The electricity comes from the pilot.
export const WCS = ['OFF', 'STBY', 'XMT'], NAVS = ['OFF', 'GND', 'CVA', 'CAT', 'INS', 'AHRS'], TACS = ['OFF', 'REC', 'T/R', 'A/A'], TVS = ['OFF', 'STBY', 'ON'], WARM = { tube: 30, radar: 180, align: 240, tv: 10 };
export const newSys = () => ({ pw: true, wcs: 'XMT', warm: 999, cool: true, coolTrip: false, heat: 0, trip: false, tv: 'ON', tvT: 99, nav: 'INS', align: 1, insFail: false, dl: true, tac: 'T/R', beacon: 'SINGLE', iff: 'NORM', rwr: true, canopy: 1, canopyTo: 1, testT: -99, tested: false, stab: true, slave: true, fov: 'WIDE', caged: false, uhf: true, eject: 'PILOT', oxy: true, flood: false });
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const cooled = a => a.sys.pw && a.sys.cool && !a.sys.coolTrip, wcsOn = a => a.sys.pw && a.sys.wcs !== 'OFF' && !a.sys.trip;
export const tubes = a => wcsOn(a) && a.sys.warm >= WARM.tube, warmUp = a => Math.min(1, a.sys.warm / WARM.radar), radarOn = a => tubes(a) && a.sys.wcs === 'XMT' && a.sys.warm >= WARM.radar && !a.ground, tvOn = a => wcsOn(a) && a.sys.tv === 'ON' && a.sys.tvT >= WARM.tv;
export const aligning = a => ['GND', 'CVA', 'CAT'].includes(a.sys.nav), insOk = a => a.sys.pw && a.sys.nav === 'INS' && a.sys.align >= .6 && !a.sys.insFail, knows = a => insOk(a) || a.sys.pw && a.sys.nav === 'AHRS', link = a => a.sys.pw && a.sys.dl, tacanOn = a => a.sys.pw && ['T/R', 'A/A'].includes(a.sys.tac);
export const alignLamp = a => !a.sys.pw || !aligning(a) || !wcsOn(a) ? '' : a.sys.align >= .6 ? 'READY' : 'STBY';
export function handle(a, what, how) {
  const q = a.sys;
  if (what === 'wcs') { q.wcs = how; if (how === 'OFF') q.warm = 0; } else if (what === 'cool') { q.cool = !q.cool; if (!q.cool) q.coolTrip = false; } else if (what === 'tv') { q.tv = how; if (how === 'OFF') q.tvT = 0; } else if (what === 'reset') { if (q.trip && cooled(a) && q.heat < .3) q.trip = false; }
  else if (what === 'nav') { if (how === 'OFF') q.align = 0; q.nav = how; } else if (what === 'dl') q.dl = !q.dl; else if (what === 'tac') q.tac = how; else if (what === 'beacon') q.beacon = how; else if (what === 'iff') q.iff = how; else if (what === 'rwr') q.rwr = !q.rwr; else if (what === 'canopy') { if (a.ground && a.roll < 1 || how) q.canopyTo = how; }
  else if (what === 'test') { if (wcsOn(a)) { q.testT = a.t; q.tested = true; } } else if (what === 'stab') q.stab = !q.stab; else if (what === 'slave') q.slave = !q.slave; else if (what === 'fov') q.fov = q.fov === 'WIDE' ? 'NAR' : 'WIDE'; else if (what === 'cage') q.caged = !q.caged; else if (what === 'uhf') q.uhf = !q.uhf; else if (what === 'eject') q.eject = q.eject === 'PILOT' ? 'MCO' : 'PILOT'; else if (what === 'oxy') q.oxy = !q.oxy; else if (what === 'flood') q.flood = !q.flood;
  else if (what === 'master') { for (const w of alerts(a)) a.ack[w] = 1; } else return false; return true;
}
export function tick(a, dt) {
  const q = a.sys, on = wcsOn(a); q.canopy = mv(q.canopy, q.canopyTo, dt / 5); q.warm = on ? Math.min(999, q.warm + dt) : q.pw && q.wcs !== 'OFF' ? q.warm : 0; q.tvT = on && q.tv !== 'OFF' ? q.tvT + dt : 0;
  q.heat = mv(q.heat, on && !cooled(a) ? 1 : 0, dt / (on && !cooled(a) ? 90 : 30)); if (q.heat >= 1) q.trip = true;
  if (aligning(a) && on && a.ground) { if (a.roll > .5) q.align = 0; else if (q.nav !== 'CVA' || link(a)) q.align = Math.min(1, q.align + dt / WARM.align); }
  const live = alerts(a); for (const k in a.ack) if (!live.includes(k)) delete a.ack[k];
}
export const LIGHTS = ['C&D HOT', 'CABIN PRESS', 'FUEL LOW', 'OXY LOW', 'CANOPY', 'FUSE HV', 'RDR ENABLED', 'COOLING AIR', 'MSL COND', 'AWG-9 COND', 'NAV COMP', 'FILM LOW', 'IMU', 'AHRS'];
export function alerts(a) { const q = a.sys, o = []; if (!q.pw) return o; if (q.heat > .5) o.push('C&D HOT'); if (a.fuel < 2000) o.push('FUEL LOW'); if (q.canopy < 1) o.push('CANOPY'); if (q.wcs !== 'OFF' && !cooled(a)) o.push('AWG-9 COND'); if (q.nav === 'INS' && !insOk(a)) o.push('NAV COMP'); if (q.nav === 'AHRS') o.push('IMU'); return o; }
export const fresh = a => alerts(a).some(w => !a.ack[w]), testing = a => a.sys.pw && a.t - a.sys.testT < 3;
