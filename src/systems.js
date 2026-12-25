// What the overhead panel controls: electricity, APU, air, hydraulics, fuel pumps, inertial units, lights, fire.
// Simplified, and a few waits are shorter than life: APU start 30 s, inertial alignment 45 s, engine start 30 s.
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const ALIGN = 45;
export const TUBES = { pfd1: 'ess', nd1: 'ess', ewd: 'ess', sd: 'ac2', pfd2: 'ac2', nd2: 'ac2' };
// as it is in flight: everything normal, so everything dark
export function normal() {
  return {
    bat: [true, true], ext: false, gen: [true, true], genFail: [false, false], apugen: true, tie: true, apu: { master: false, start: false, n: 0, egt: 20, flap: 0, avail: false },
    apuBleed: false, bleed: [true, true], pack: [true, true], xb: 0, psi: [44, 44], packOn: [true, true], flow: 1, hot: true,
    fuel: { l1: true, l2: true, c1: true, c2: true, r1: true, r2: true }, xfeed: false, hydP: { e1: true, blue: true, ptu: true, e2: true, yel: false }, hyd: [3000, 3000, 3000],
    ir: [true, true, true], al: [1, 1, 1], oxy: true, ice: { wing: false, e1: false, e2: false }, probe: false, mode: 0,
    light: { strobe: 1, beacon: 1, wing: 0, nav: 1, rwy: 0, landL: 0, landR: 0, nose: 0 }, belts: 1, smoke: 1, exit: 1,
    fire: [false, false], firePb: [false, false, false], agent: [[false, false], [false, false], [false]], out: [0, 0], test: '', testT: 0, tested: {}, tube: { pfd1: 9, nd1: 9, ewd: 9, sd: 9, pfd2: 9, nd2: 9 },
    pw: { ac: [true, true], src: ['GEN1', 'GEN2'], ess: true, dc: true, dcEss: true, ext: false, rat: false },
  };
}
export function coldDark() {
  const s = normal(); Object.assign(s, { bat: [false, false], psi: [0, 0], packOn: [false, false], hyd: [0, 0, 0], ir: [false, false, false], al: [0, 0, 0], oxy: false, belts: 0, smoke: 0, exit: 0 });
  for (const k in s.fuel) s.fuel[k] = false; for (const k in s.light) s.light[k] = 0; for (const k in s.tube) s.tube[k] = 0; return s;
}
export const running = e => e.run && !e.fail;
export function power(a, V) {
  const s = a.sys, g = [0, 1].map(i => running(a.eng[i]) && s.gen[i] && !s.genFail[i] && !s.firePb[i]), plugged = a.ground && a.park && a.tas < .1, ext = plugged && s.ext, apu = s.apu.avail && s.apugen;
  const src = [0, 1].map(i => g[i] ? 'GEN' + (i + 1) : !s.tie ? '' : ext ? 'EXT' : apu ? 'APU' : g[1 - i] ? 'GEN' + (2 - i) : ''), ac = src.map(Boolean), bat = s.bat[0] || s.bat[1], rat = !a.ground && !ac[0] && !ac[1] && V > 100, ess = ac[0] || ac[1] || rat || bat && V > 50;
  return { src, ac, ess, rat, dc: ac[0] || ac[1], dcEss: ess || bat, ext: plugged };
}
export const lit = (a, k) => { const p = a.sys.pw; return TUBES[k] === 'ess' ? p.ess : p.ac[1]; };
export const adr = a => a.sys.pw.dcEss && a.sys.al.some(v => v > .06), att = a => a.sys.pw.dcEss && a.sys.al.some(v => v > .3), nav = a => a.sys.pw.dcEss && a.sys.al.some(v => v >= 1);
export function systems(a, dt, V) {
  const s = a.sys, u = s.apu, any = a.eng.some(running); s.pw = power(a, V); const p = s.pw; if (!p.ext) s.ext = false;
  for (const k in TUBES) s.tube[k] = lit(a, k) ? Math.min(9, s.tube[k] + dt) : 0;
  // auxiliary power unit: the flap opens, the starter turns, and at 95% it can work
  if (s.firePb[2] || !p.dcEss) u.master = false; u.flap = mv(u.flap, u.master || u.n > 7 ? 1 : 0, dt / 4); if (!u.master) { u.start = false; u.avail = false; }
  if (u.start && u.flap === 1) { u.n = mv(u.n, 100, dt * 3.8); u.egt = mv(u.egt, u.n < 70 ? 680 : 390, dt * (u.n < 70 ? 45 : 25)); if (u.n > 99) { u.t = a.t; u.avail = true; u.start = false; } } else if (!u.avail) { u.n = mv(u.n, 0, dt * 7); u.egt = mv(u.egt, 20, dt * 12); }
  // air: engines or APU push it, packs cool it
  const e = [0, 1].map(i => running(a.eng[i]) && s.bleed[i] && !s.firePb[i]), ap = u.avail && s.apuBleed, open = s.xb === 1 || s.xb === 0 && ap, L = e[0] ? 44 : ap ? 38 : 0, R = e[1] ? 44 : 0, starting = a.eng.some(q => q.on && !q.run && !q.fail && s.mode === 1);
  const want = open ? [Math.max(L, R), Math.max(L, R)] : [L, R]; s.psi = s.psi.map((v, i) => mv(v, want[i] - (starting && want[i] ? 6 : 0), dt * 14)); s.xOpen = open; s.packOn = s.pack.map((b, i) => b && s.psi[i] > 15 && !starting && !s.firePb[i]);
  // hydraulics: green, blue, yellow
  const g = running(a.eng[0]) && s.hydP.e1 && !s.firePb[0], y = running(a.eng[1]) && s.hydP.e2 && !s.firePb[1] || s.hydP.yel && p.ac[1], b = s.hydP.blue && p.dc && (any || !a.ground), ptu = s.hydP.ptu && p.dcEss && !(a.ground && a.park && a.eng[0].on !== a.eng[1].on), on = [g || ptu && y, b || p.rat, y || ptu && g]; s.ptuOn = ptu && g !== y; s.hyd = s.hyd.map((v, i) => mv(v, on[i] ? 3000 : 0, dt * (on[i] ? 900 : 400)));
  // inertial units: they must sit still while they find north
  s.al = s.al.map((v, i) => !s.ir[i] || !p.dcEss ? 0 : v >= 1 ? 1 : a.tas < .1 || !a.ground ? Math.min(1, v + dt / ALIGN) : v);
  if (s.testT > 0) { s.testT -= dt; if (s.testT <= 0) s.test = ''; }
  s.fire.forEach((f, i) => { if (f && s.agent[i].some(Boolean)) { s.out[i] += dt; if (s.out[i] > 8) s.fire[i] = false; } });
}
// one press on the overhead
const flip = (o, k) => { o[k] = !o[k]; }, turn = (o, k, n) => { o[k] = (o[k] + 1) % n; };
export const PRESS = {
  bat1: s => flip(s.bat, 0), bat2: s => flip(s.bat, 1), ext: s => { if (s.pw.ext) s.ext = !s.ext; }, gen1: s => { if (s.gen[0]) s.gen[0] = false; else { s.gen[0] = true; s.genFail[0] = false; } }, gen2: s => { if (s.gen[1]) s.gen[1] = false; else { s.gen[1] = true; s.genFail[1] = false; } }, apugen: s => flip(s, 'apugen'), tie: s => flip(s, 'tie'),
  apum: s => { if (s.pw.dcEss) s.apu.master = !s.apu.master; }, apus: s => { if (s.apu.master && !s.apu.avail) s.apu.start = true; }, apub: s => flip(s, 'apuBleed'), bleed1: s => flip(s.bleed, 0), bleed2: s => flip(s.bleed, 1), pack1: s => flip(s.pack, 0), pack2: s => flip(s.pack, 1), xb: s => turn(s, 'xb', 3), flow: s => turn(s, 'flow', 3), hot: s => flip(s, 'hot'),
  ...Object.fromEntries(['l1', 'l2', 'c1', 'c2', 'r1', 'r2'].map(k => ['f' + k, s => flip(s.fuel, k)])), xfeed: s => flip(s, 'xfeed'), ...Object.fromEntries(['e1', 'blue', 'ptu', 'e2', 'yel'].map(k => ['h' + k, s => flip(s.hydP, k)])),
  ir1: s => flip(s.ir, 0), ir2: s => flip(s.ir, 1), ir3: s => flip(s.ir, 2), oxy: s => flip(s, 'oxy'), icew: s => flip(s.ice, 'wing'), ice1: s => flip(s.ice, 'e1'), ice2: s => flip(s.ice, 'e2'), probe: s => flip(s, 'probe'),
  ...Object.fromEntries([['strobe', 3], ['beacon', 2], ['wing', 2], ['nav', 2], ['rwy', 2], ['landL', 3], ['landR', 3], ['nose', 3]].map(([k, n]) => [k, s => turn(s.light, k, n)])), belts: s => turn(s, 'belts', 2), smoke: s => turn(s, 'smoke', 3), exit: s => turn(s, 'exit', 3),
  ...Object.fromEntries([0, 1, 2].map(i => ['fire' + (i + 1), s => flip(s.firePb, i)])), ...Object.fromEntries(['1', '2', 'apu'].map(k => ['test' + k, s => { if (s.pw.dcEss) { s.test = k; s.testT = 3; s.tested[k] = true; } }])),
  ...Object.fromEntries([[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]].map(([i, j]) => ['ag' + (i + 1) + (j + 1), s => { if (s.firePb[i]) s.agent[i][j] = true; }])),
};
// cautions that come from the overhead, only when they matter
export function sysAlerts(a, add) {
  const s = a.sys, both = a.eng.every(running); s.fire.forEach((f, i) => { if (f) add('fire' + i, 3, `ENG ${i + 1} FIRE`, '', [`-THR LEVER ${i + 1}...IDLE`, `-ENG MASTER ${i + 1}...OFF`, `-ENG ${i + 1} FIRE P/B.PUSH`, '-AGENT 1....DISCH'].filter((_, k) => ![a.lever <= 0 || a.idle[i], !a.eng[i].on, s.firePb[i], s.agent[i][0]][k])); });
  if (!both && a.ground) return; for (const i of [0, 1]) { if (!running(a.eng[i])) continue; if (s.genFail[i]) add('gen' + i, 2, `ELEC GEN ${i + 1}`, 'FAULT', [`-GEN ${i + 1}..OFF THEN ON`]); else if (!s.gen[i]) add('gen' + i, 2, `ELEC GEN ${i + 1}`, 'OFF'); if (!s.bleed[i]) add('bl' + i, 2, `AIR ENG ${i + 1} BLEED`, 'OFF'); if (!s.hydP[i ? 'e2' : 'e1']) add('hy' + i, 2, `HYD ${i ? 'Y' : 'G'} PUMP`, 'OFF'); }
  if (!s.fuel.l1 && !s.fuel.l2) add('fl', 2, 'FUEL L TK PUMPS', 'OFF'); if (!s.fuel.r1 && !s.fuel.r2) add('fr', 2, 'FUEL R TK PUMPS', 'OFF'); if (!a.ground) s.pack.forEach((b, i) => { if (!b) add('pk' + i, 2, `AIR PACK ${i + 1}`, 'OFF'); }); if (s.al.filter(v => v >= 1).length < 2) add('ir', 2, 'NAV IR', 'NOT ALIGNED');
}
