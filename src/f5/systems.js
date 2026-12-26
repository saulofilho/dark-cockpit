// Battery, generators, oil pressure, fuel and lamps of the F-5E. Everything comes in pairs, and the two sides are not equal.
export const SIDE = ['L', 'R'], RADAR = ['OFF', 'STBY', 'OPER', 'TEST'], SIGHT = ['OFF', 'MSL', 'A/A1', 'A/A2', 'MAN'], THUMB = ['UP', 'FXD', 'AUTO'], FLAPS = ['EMER UP', 'THUMB SW', 'FULL'], BAL = ['L LOW', 'OFF', 'R LOW'], TANK = [1970, 2541];
export const newSys = () => ({ batt: true, charge: 100, gen: [true, true], genFail: [false, false], pump: [true, true], cross: false, bal: 'OFF', air: false, crank: [0, 0], hot: [false, false], hyd: [3, 3], canopy: 1, canopyTo: 1, damp: [true, true], strut: 0, strutTo: 0, pitot: true, ice: false, cabin: 'NORM', radar: 'STBY', rng: 20, sight: 'OFF', nav: true, radio: true, lt: { ldg: false, nav: true, beacon: true }, silence: false, test: '', testT: -99, tested: {}, caged: false, master: false });
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const running = (a, i) => a.eng[i].run && a.eng[i].n > 47, genOn = (a, i) => a.eng[i].n >= 45 && a.eng[i].run && a.sys.gen[i] && !a.sys.genFail[i];
// alternating current runs the instruments; the battery only runs lamps, sparks and, for a moment, the left engine's gauges
export const ac = a => genOn(a, 0) || genOn(a, 1), bus = a => ac(a) || a.sys.batt && a.sys.charge > 0, inverter = a => !ac(a) && bus(a) && a.sys.crank.some(v => v > 0);
export const gauges = (a, i) => ac(a) || i === 0 && inverter(a), nav = a => ac(a) && a.sys.nav, radarOn = a => ac(a) && a.sys.radar !== 'OFF';
export const bleed = a => a.ground && a.sys.air || a.ground && a.eng[0].run && a.eng[0].n > 70, sparks = (a, i) => a.sys.crank[i] > 0 && bus(a), turning = (a, i) => a.ground && sparks(a, i) && (a.sys.air || i === 1 && a.eng[0].run && a.eng[0].n > 70);
export const pressed = (a, i) => a.sys.pump[i] && ac(a), low = (a, i) => a.fuel[i] < 400;
export const gearHorn = a => !a.ground && !a.gearLever && a.alt < 2896 && a.kt < 210 && a.eng.some(e => e.n < 96);
export function handle(a, what, how) {
  const q = a.sys, still = a.ground && a.roll < .1;
  if (what === 'batt') q.batt = !q.batt; else if (what === 'gen') { how = [how[0] === 'L' ? 0 : 1, how.slice(2)]; if (how[1] === 'RESET') { q.genFail[how[0]] = false; q.gen[how[0]] = false; } else q.gen[how[0]] = how[1] === 'ON'; }
  else if (what === 'pump') q.pump[how] = !q.pump[how]; else if (what === 'cross') q.cross = !q.cross; else if (what === 'bal') q.bal = ac(a) || how === 'OFF' ? how : 'OFF';
  else if (what === 'air') { if (still) q.air = !q.air; } else if (what === 'crank') { if (bus(a)) q.crank[how] = 40; }
  else if (what === 'canopy') { if (a.ground && a.roll < 25 || how) q.canopyTo = how; } else if (what === 'damp') { q.damp[how] = !q.damp[how] && q.hyd[0] > 1.5 && ac(a); } else if (what === 'strut') q.strutTo = how;
  else if (what === 'pitot') q.pitot = !q.pitot; else if (what === 'ice') q.ice = !q.ice; else if (what === 'cabin') q.cabin = how; else if (what === 'radar') q.radar = how; else if (what === 'rng') q.rng = how; else if (what === 'sight') q.sight = how;
  else if (what === 'nav') q.nav = !q.nav; else if (what === 'radio') q.radio = !q.radio; else if (what === 'light') q.lt[how] = !q.lt[how]; else if (what === 'silence') q.silence = true; else if (what === 'cage') q.caged = !q.caged;
  else if (what === 'test') { if (bus(a)) { q.test = 'LTS'; q.testT = a.t; q.tested.LTS = true; } } else if (what === 'master') { for (const w of alerts(a)) a.ack[w.id] = 1; }
  else return false; return true;
}
export function tick(a, dt) {
  const q = a.sys, on = ac(a); q.canopy = mv(q.canopy, q.canopyTo, dt / 5); q.crank = q.crank.map((v, i) => a.eng[i].run && a.eng[i].n > 47 || !bus(a) ? 0 : Math.max(0, v - dt)); if (a.t - q.testT > 3) q.test = ''; if (!gearHorn(a)) q.silence = false;
  q.charge = on ? Math.min(100, q.charge + dt * .1) : q.batt ? Math.max(0, q.charge - dt * (.03 + (inverter(a) ? .12 : 0))) : q.charge;
  a.eng.forEach((e, i) => { q.hyd[i] = mv(q.hyd[i], e.n > 40 ? 3 : e.n > 9 ? e.n * .045 : 0, dt * (e.n > 40 ? .9 : .25)); }); if (q.hyd[0] < 1.5 || !on) q.damp = [false, false];
  if (!a.ground) q.strutTo = 0; if (q.hyd[0] > 1.5) q.strut = mv(q.strut, q.strutTo, dt / 4);
  const d = a.fuel[0] - a.fuel[1]; if (q.bal !== 'OFF' && (!on || !q.pump[0] || !q.pump[1] || (q.bal === 'L LOW' ? d > -90 : d < 90) || Math.max(...a.fuel) < 400)) q.bal = 'OFF';
  const live = Object.fromEntries(alerts(a).map(w => [w.id, 1])); for (const k in a.ack) if (!live[k]) delete a.ack[k];
}
// which tank feeds engine i
export function feeds(a, i) { const q = a.sys; if (q.bal === 'L LOW') return 1; if (q.bal === 'R LOW') return 0; if (q.cross && q.pump[0] !== q.pump[1]) return q.pump[0] ? 0 : 1; return i; }
export const LIGHTS = ['L GENERATOR', 'CANOPY', 'R GENERATOR', 'UTILITY HYD', '', 'FLIGHT HYD', 'EXT TANKS EMPTY', 'IFF', 'OXYGEN', 'L FUEL LOW', 'ENGINE ANTI-ICE ON', 'R FUEL LOW', 'L FUEL PRESS', 'INS', 'R FUEL PRESS', 'AOA/FLAPS', 'AIR DATA COMPUTER', 'DIR GYRO', '', 'DC OVERLOAD', ''];
export function alerts(a) {
  if (!bus(a)) return []; const q = a.sys, out = [], C = s => out.push({ id: s, lvl: 2 });
  SIDE.forEach((s, i) => { if (!genOn(a, i)) C(s + ' GENERATOR'); if (low(a, i)) C(s + ' FUEL LOW'); if (!pressed(a, i)) C(s + ' FUEL PRESS'); }); if (q.hyd[0] < 1.5) C('UTILITY HYD'); if (q.hyd[1] < 1.5) C('FLIGHT HYD'); if (q.canopy < 1) C('CANOPY'); if (q.ice) C('ENGINE ANTI-ICE ON'); return out;
}
export const fresh = a => alerts(a).some(w => !a.ack[w.id]);
export function lamps(a) { const p = a.sys.test === 'LTS', b = bus(a), n = Object.fromEntries(alerts(a).map(w => [w.id, 1])), moving = a.gear > 0 && a.gear < 1; return { all: p, master: b && (p || fresh(a)), caution: s => b && (p || !!n[s]), fire: i => b && (p || a.fire[i]), gear: b && (p || a.gear === 1), handle: b && (p || moving || gearHorn(a)) }; }
// on the ground: dark, ready to start, engines turning, on the runway, or just landed
export function state(a, s) {
  const q = a.sys; q.lt.ldg = s === 'lineup' || s === 'landed'; if (s === 'lineup') { q.strut = q.strutTo = 1; return; } if (s === 'landed') return;
  Object.assign(q, { pitot: false, damp: [false, false], radar: 'OFF' }); a.thumb = 'UP'; a.flap = 0; if (s === 'running') return;
  a.cut = [true, true]; a.eng.forEach(e => Object.assign(e, { run: false, n: 0, egt: 20, ff: 0, oil: 0, noz: 70 })); q.hyd = [0, 0]; if (s === 'ready') { q.air = true; return; } Object.assign(q, { batt: false, gen: [false, false], pump: [false, false], canopy: 0, canopyTo: 0, caged: true, nav: false, radio: false }); q.lt.nav = q.lt.beacon = false;
}
