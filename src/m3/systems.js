// Battery, generator, alternator, oil pressure, fuel and lamps of the Mirage. One engine drives them all, so every spare is electric or made of wind.
export const RADAR = ['ARRET', 'VEILLE', 'MARCHE'], SIGHT = ['OFF', 'CANON', 'AIR-SOL'], TANK = [900, 2080];
export const newSys = () => ({ batt: true, charge: 100, gene: true, alter: true, altFail: false, conv: false, pump: true, trans: true, brk: false, crank: 0, relight: 0, hot: false, hyd: [3, 3], sec: false, canopy: 1, canopyTo: 1, damp: [true, true], pitot: true, defog: false, cabin: true, coneAuto: true, cone: 0, coneTo: 0, radar: 'VEILLE', rng: 20, sight: 'OFF', nav: true, radio: true, lt: { ldg: false, nav: true, beacon: true }, silence: false, test: '', testT: -99, tested: {}, caged: false });
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const running = a => a.eng[0].run && a.eng[0].n > 32, genOn = a => a.eng[0].n > 30 && a.eng[0].run && a.sys.gene, altOn = a => a.eng[0].n > 30 && a.eng[0].run && a.sys.alter && !a.sys.altFail;
// the generator and the battery run lamps, pumps and sparks; the ball, the compass and the radar need the alternator, or the small converter
export const bus = a => genOn(a) || a.sys.batt && a.sys.charge > 0, ac = a => altOn(a) || a.sys.conv && bus(a), gauges = bus, nav = a => ac(a) && a.sys.nav, radarOn = a => altOn(a) && a.sys.radar !== 'ARRET';
export const sparks = a => bus(a) && (a.sys.crank > 0 || a.sys.relight > 0), turning = a => a.ground && a.sys.crank > 0 && bus(a), low = a => a.fuel[0] < 400, pressed = a => a.sys.pump && bus(a);
// what the intake cones should do at this Mach number: 0 back, 1 fully forward
export const coneFor = M => Math.max(0, Math.min(1, (M - 1.2) / .9)), coneBad = (a, M) => M > 1.25 && Math.abs(a.sys.cone - coneFor(M)) > .3;
export const gearHorn = a => !a.ground && !a.gearLever && a.alt < 1500 && a.kt < 225 && a.lever < 60;
export function handle(a, what, how) {
  const q = a.sys;
  if (what === 'batt') q.batt = !q.batt; else if (what === 'gene') q.gene = !q.gene; else if (what === 'alter') { q.alter = !q.alter; if (!q.alter) q.altFail = false; } else if (what === 'conv') q.conv = !q.conv; else if (what === 'pump') q.pump = !q.pump; else if (what === 'trans') q.trans = !q.trans; else if (what === 'sec') q.sec = !q.sec;
  else if (what === 'brk') { q.brk = !q.brk; if (!q.brk) q.crank = 0; } else if (what === 'crank') { if (bus(a) && q.brk && a.ground) q.crank = 45; } else if (what === 'relight') { if (bus(a)) q.relight = 45; }
  else if (what === 'canopy') { if (a.ground && a.roll < 20 || how) q.canopyTo = how; } else if (what === 'damp') q.damp[how] = !q.damp[how] && q.hyd[1] > 1.5 && ac(a);
  else if (what === 'pitot') q.pitot = !q.pitot; else if (what === 'defog') q.defog = !q.defog; else if (what === 'cabin') q.cabin = !q.cabin; else if (what === 'coneauto') { q.coneAuto = !q.coneAuto; q.coneTo = q.cone; } else if (what === 'cone') { if (!q.coneAuto) q.coneTo = Math.max(0, Math.min(1, q.coneTo + how)); }
  else if (what === 'radar') q.radar = how; else if (what === 'rng') q.rng = how; else if (what === 'sight') q.sight = how; else if (what === 'nav') q.nav = !q.nav; else if (what === 'radio') q.radio = !q.radio; else if (what === 'light') q.lt[how] = !q.lt[how]; else if (what === 'silence') q.silence = true; else if (what === 'cage') q.caged = !q.caged;
  else if (what === 'test') { if (bus(a)) { q.test = 'LTS'; q.testT = a.t; q.tested.LTS = true; } } else if (what === 'master') { for (const w of alerts(a)) a.ack[w.id] = 1; }
  else return false; return true;
}
export function tick(a, dt, M) {
  const q = a.sys, e = a.eng[0], on = bus(a); q.canopy = mv(q.canopy, q.canopyTo, dt / 5); q.crank = e.run && e.n > 32 || !on ? 0 : Math.max(0, q.crank - dt); q.relight = on ? Math.max(0, q.relight - dt) : 0; if (a.t - q.testT > 3) q.test = ''; if (!gearHorn(a)) q.silence = false;
  q.charge = genOn(a) ? Math.min(100, q.charge + dt * .1) : q.batt ? Math.max(0, q.charge - dt * (.03 + (q.conv ? .04 : 0) + (q.sec ? .05 : 0) + (q.crank ? .1 : 0))) : q.charge;
  // both pumps hang on the one engine; turned by the wind it still gives a little, and the electric pump looks after system 2
  const p = e.n > 28 ? 3 : e.n * .125; q.hyd[0] = mv(q.hyd[0], p, dt * .7); q.hyd[1] = mv(q.hyd[1], q.sec && on ? Math.max(p, 2.4) : p, dt * .7); if (q.hyd[1] < 1.5 || !ac(a)) q.damp = [false, false];
  const go = q.trans && on && a.eng[0].n > 15 ? Math.min(TANK[0] - a.fuel[0], a.fuel[1], dt * 6) : 0; a.fuel[0] += go; a.fuel[1] -= go; if (q.coneAuto && altOn(a)) q.coneTo = coneFor(M); q.cone = mv(q.cone, q.coneTo, dt * .25);
  const live = Object.fromEntries(alerts(a).map(w => [w.id, 1])); for (const k in a.ack) if (!live[k]) delete a.ack[k];
}
export const LIGHTS = ['GENE', 'ALTER', 'CONVERT', 'HYD 1', 'HYD 2', 'HYD SEC', 'HUILE', 'PRES BP', 'BAS NIV', 'VERRIERE', 'CABINE', 'SOURIS'];
export function alerts(a) { if (!bus(a)) return []; const q = a.sys, out = [], C = (c, s) => c && out.push({ id: s, lvl: 2 }); C(!genOn(a), 'GENE'); C(!altOn(a), 'ALTER'); C(q.conv, 'CONVERT'); C(q.hyd[0] < 1.5, 'HYD 1'); C(q.hyd[1] < 1.5, 'HYD 2'); C(q.sec, 'HYD SEC'); C(a.eng[0].oil < 10, 'HUILE'); C(!pressed(a), 'PRES BP'); C(low(a), 'BAS NIV'); C(q.canopy < 1, 'VERRIERE'); C(!q.cabin, 'CABINE'); C(coneBad(a, a.M || 0), 'SOURIS'); return out; }
export const fresh = a => alerts(a).some(w => !a.ack[w.id]);
export function lamps(a) { const p = a.sys.test === 'LTS', b = bus(a), n = Object.fromEntries(alerts(a).map(w => [w.id, 1])), moving = a.gear > 0 && a.gear < 1; return { all: p, master: b && (p || fresh(a)), caution: s => b && (p || !!n[s]), fire: i => b && (p || !i && a.fire), gear: b && (p || a.gear === 1), handle: b && (p || moving || gearHorn(a)), pc: b && (p || a.eng[0].ab > .02), spark: b && (p || sparks(a)) }; }
// on the ground: dark, ready to start, engine turning, on the runway, or just landed
export function state(a, s) {
  const q = a.sys; q.lt.ldg = s === 'lineup' || s === 'landed'; if (s === 'lineup' || s === 'landed') return; Object.assign(q, { pitot: false, damp: [false, false], radar: 'ARRET', trans: false }); a.trim = 0; if (s === 'running') return;
  a.cut = true; Object.assign(a.eng[0], { run: false, n: 0, egt: 20, ff: 0, oil: 0 }); q.hyd = [0, 0]; q.brk = false; if (s === 'ready') return; Object.assign(q, { batt: false, gene: false, alter: false, pump: false, canopy: 0, canopyTo: 0, caged: true, nav: false, radio: false }); q.lt.nav = q.lt.beacon = false;
}
