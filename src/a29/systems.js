// Battery, generator, computers and warnings of the Super Tucano. It wakes up alone: a battery is enough to start.
export const STATES = { egi: ['OFF', 'STHD', 'ALGN', 'NAV', 'TEST'], ign: ['ON', 'AUTO', 'OFF'], taxi: ['ON', 'AUTO', 'OFF'] };
export const newSys = () => ({ batt: true, gen: true, genFail: false, ext: false, bkp: true, emer: false, intc: false, charge: 100, volt: 28.8, mdp: [true, true], warm: 9, mst: true, mstT: 9, sms: true, egi: 'NAV', align: 1, ralt: true, pump: true, aux: 'AUTO', xfr: true, pmu: true, ign: 'AUTO', crank: false, hot: false, fireT: 0, sep: false, hyd: 3.2, canopy: 1, canopyTo: 1, pitot: [true, true], prop: false, wshld: false, ac: true, fan: true, test: '', testT: -99, tested: {}, beep: false, lt: { beacon: true, strobe: true, nav: true, search: false, form: false, taxi: false, ldg: false, storm: false } });
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const running = a => a.eng.run && a.eng.n > 60, genOn = a => running(a) && a.sys.gen && !a.sys.genFail;
// a battery alone keeps the essentials; in the air, the main bus also needs the engine
export const bus = a => genOn(a) || a.sys.batt && a.sys.charge > 0, main = a => bus(a) && !a.sys.emer && (a.ground || a.eng.run);
export const eicasOn = a => bus(a) && a.sys.warm > 5, screens = a => eicasOn(a) && main(a) && a.sys.mst && a.sys.mstT > 3, nav = a => screens(a) && a.sys.egi === 'NAV' && a.sys.align >= 1, cranking = a => a.sys.crank && bus(a);
export const lit = (a, i) => eicasOn(a) && (i === 0 || main(a));   // on the emergency bus only the left screen lives
export const gearHorn = a => !a.ground && a.gear < 1 && !a.sys.beep && a.lever < 25 && a.alt < 500 && a.tas < 66;
export function handle(a, what, how) {
  const q = a.sys;
  if (['batt', 'bkp', 'emer', 'intc', 'mst', 'sms', 'ralt', 'pump', 'xfr', 'pmu', 'sep', 'prop', 'wshld', 'ac', 'fan'].includes(what)) { q[what] = !q[what]; if (what === 'mst') q.mstT = 0; }
  else if (what === 'gen') { q.gen = !q.gen; if (!q.gen) q.genFail = false; } else if (what === 'ext') { /* nobody has plugged a cable in */ }
  else if (what === 'mdp') { q.mdp[how] = !q.mdp[how]; if (!q.mdp.some(Boolean)) q.warm = 0; } else if (what === 'pitot') q.pitot[how] = !q.pitot[how]; else if (what === 'light') q.lt[how] = !q.lt[how];
  else if (what === 'egi' || what === 'ign' || what === 'aux') q[what] = how; else if (what === 'crank') { if (how === 'START') { if (bus(a) && !a.eng.run && a.ground) q.crank = true; } else { q.crank = false; if (a.eng.n < 50) a.eng.run = false; if (a.eng.n < 50 && a.pos === 'ST') a.pos = 'CUT'; } }
  else if (what === 'canopy') { if (a.ground && a.roll < 3 || how) q.canopyTo = how; } else if (what === 'test') { if (bus(a)) { q.test = how; q.testT = a.t; q.tested[how] = true; } } else if (what === 'beep') q.beep = true;
  else if (what === 'warning' || what === 'caution') { for (const w of alerts(a)) if (w.lvl === (what === 'warning' ? 3 : 2)) a.ack[w.id] = 1; } else if (what === 'warnrst') { for (const w of alerts(a)) if (w.lvl === 3) a.hudAck[w.id] = 1; }
  else return false; return true;
}
export function tick(a, dt) {
  const q = a.sys, e = a.eng, on = bus(a); q.canopy = mv(q.canopy, q.canopyTo, dt / 4); if (q.crank && (e.n > 50 || !on)) q.crank = false; if (a.t - q.testT > 3) q.test = ''; if (a.gear === 1 || a.lever > 30) q.beep = false;
  q.warm = on && q.mdp.some(Boolean) ? Math.min(9, q.warm + dt) : 0; q.mstT = q.mst && on ? Math.min(9, q.mstT + dt) : 0; q.charge = genOn(a) ? Math.min(100, q.charge + dt * .1) : q.batt ? Math.max(0, q.charge - dt * (q.mst ? .055 : .03) - (q.crank ? dt * .4 : 0)) : q.charge;
  q.volt = mv(q.volt, genOn(a) ? 28.8 : !q.batt ? 0 : q.crank ? 19.5 : 21 + 3.4 * q.charge / 100, dt * 8); const al = screens(a) && ['ALGN', 'NAV'].includes(q.egi); q.align = !al ? 0 : q.egi === 'ALGN' ? Math.min(1, q.align + dt / 20) : q.align; q.hyd = mv(q.hyd, e.n > 45 ? 3.2 : 0, dt * .6);
  const live = Object.fromEntries(alerts(a).map(w => [w.id, 1])); for (const k in a.ack) if (!live[k]) delete a.ack[k]; for (const k in a.hudAck) if (!live[k]) delete a.hudAck[k];
}
// red: act now. amber: know it. cyan: only a reminder
export function alerts(a) {
  if (!bus(a)) return []; const q = a.sys, e = a.eng, out = [], W = s => out.push({ id: s, lvl: 3 }), C = s => out.push({ id: s, lvl: 2 }), A = s => out.push({ id: s, lvl: 1 });
  if (a.fire || q.test === 'FIRE') W('FIRE'); if (e.oil < 40) W('OIL PRESS'); if (e.t5 >= 900) W('ENG LMTS'); if (a.fuel <= 125) W('FUEL LVL'); if (q.canopy < 1) W('CANOPY'); if (gearHorn(a)) W('LDG GEAR');
  if (!genOn(a) && (e.run && e.n > 60 || !a.ground)) C('GEN'); if (!q.batt) C('BATTERY'); if (q.hyd < 2.7) C('HYD PRESS'); if (a.park) C('EMER BRK'); if (!q.pump) C('FUEL PRESS'); if (!q.pitot[0]) C('PITO TAT'); if (!q.pitot[1]) C('S PITOT'); if (q.emer) C('EMER BUS'); if (a.fuel <= a.bingo) C('BINGO'); if (q.crank) C('STARTER');
  if (q.sep) A('INERT SEP'); if (q.wshld) A('WS DEICE'); return out;
}
export const fresh = (a, lvl) => alerts(a).some(w => w.lvl === lvl && !a.ack[w.id]);
export function lamps(a) { const p = a.sys.test === 'PNL', b = bus(a), f = a.t * 2.5 % 1 < .5; return { warning: b && (p || f && fresh(a, 3)), caution: b && (p || f && fresh(a, 2)), fire: b && (p || a.sys.test === 'FIRE' || a.fire), hud: screens(a) && alerts(a).some(w => w.lvl === 3 && !a.hudAck[w.id]), panel: p }; }
// on the ground: dark, awake, engine turning, on the runway, or just landed
export function state(a, s) {
  const q = a.sys, e = a.eng; q.lt.taxi = q.lt.ldg = s === 'landed' || s === 'lineup'; if (s === 'lineup' || s === 'landed') return;
  Object.assign(q, { mst: false, mstT: 0, egi: 'OFF', align: 0, pitot: [false, false], ac: false, fan: false }); q.lt.strobe = false; a.mass = 'SAFE'; if (s === 'running') return;
  a.pos = 'CUT'; Object.assign(e, { run: false, n: 0, np: 0, t5: 28, ff: 0, oil: 0, oilT: 24 }); Object.assign(q, { hyd: 0, volt: 24.4 }); if (s === 'ready') return; Object.assign(q, { batt: false, volt: 0, warm: 0, pump: false, canopy: 0, canopyTo: 0 }); q.lt.beacon = q.lt.nav = false;
}
