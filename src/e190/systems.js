// What the E190's ceiling controls. The idea of this aeroplane: every knob at twelve o'clock, every button pressed in, and the computers do the rest.
// Shorter than life: APU start 28 s, its cool-down 10 s (two minutes in reality), inertial alignment 45 s, engine start about 25 s.
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const ALIGN = 45, TUBES = { pfd1: 1, mfd1: 0, eicas: 0, mfd2: 1, pfd2: 1, mcdu1: 1, mcdu2: 0 }; // 1: needs a generator, 0: the batteries are enough
// knobs: their places, and which place is at twelve o'clock
export const SEL = { bat1: [['OFF', 'ON'], 1], bat2: [['OFF', 'AUTO'], 1], idg1: [['OFF', 'AUTO'], 1], idg2: [['OFF', 'AUTO'], 1], ties: [['1 OPEN', 'AUTO', '2 OPEN'], 1], apu: [['OFF', 'ON', 'START'], 0], xfeed: [['LOW 1', 'OFF', 'LOW 2'], 1], ac1: [['OFF', 'AUTO', 'ON'], 1], ac2: [['OFF', 'AUTO', 'ON'], 1], dcp: [['OFF', 'AUTO', 'ON'], 1],
  el1: [['OFF', 'AUTO', 'ON'], 1], ptu: [['OFF', 'AUTO', 'ON'], 1], el2: [['OFF', 'AUTO', 'ON'], 1], p3a: [['OFF', 'ON'], 1], p3b: [['OFF', 'AUTO', 'ON'], 1], emer: [['OFF', 'ARM', 'ON'], 1], press: [['MAN', 'AUTO', 'LFE'], 1], aimode: [['AUTO', 'ON'], 0] };
export const BTN = ['apugen', 'edp1', 'edp2', 'pack1', 'pack2', 'recirc', 'bleed1', 'xbleed', 'bleeda', 'bleed2', 'ws1', 'ws2', 'ice1', 'icew', 'ice2'], LAMPS = ['nav', 'strobe', 'beacon', 'logo', 'insp', 'taxiS', 'taxiN', 'ldg1', 'ldgN', 'ldg2'];
export const running = e => e.run && !e.fail && e.n2 > 58;
export function normal() {
  return { sel: Object.fromEntries(Object.entries(SEL).map(([k, v]) => [k, v[1]])), btn: Object.fromEntries(BTN.map(k => [k, true])), light: Object.fromEntries(LAMPS.map(k => [k, ['nav', 'strobe', 'beacon'].includes(k)])), gpu: false, trip: [false, false], apu: { n: 0, egt: 20, start: false, avail: false, cool: 0 },
    psi: [36, 36], xb: false, packOn: [true, true], hyd: [3000, 3000, 3000], pump: {}, al: [1, 1], posSet: true, belts: 1, smoke: 1, sterile: 0, test: 0, tested: false, tube: Object.fromEntries(Object.keys(TUBES).map(k => [k, 9])), pw: { ac: [true, true], src: ['G1', 'G2'], ess: true, dc: true, plug: false, bat: false } };
}
// parked and dark: the four things that are not at twelve o'clock are ground power, the batteries, the exit lights and pump 3A
export function coldDark() { const s = normal(); Object.assign(s.sel, { bat1: 0, bat2: 0, emer: 0, p3a: 0 }); for (const k in s.light) s.light[k] = false; for (const k in s.tube) s.tube[k] = 0; return Object.assign(s, { psi: [0, 0], packOn: [false, false], hyd: [0, 0, 0], al: [0, 0], posSet: false, belts: 0, smoke: 0 }); }
const plugged = a => a.ground && a.park && a.tas < .1;
export const good = (a, k) => k === 'APU' ? a.sys.apu.avail && a.sys.btn.apugen : k === 'GPU' ? a.sys.gpu && plugged(a) : (i => running(a.eng[i]) && !a.sys.trip[i] && a.sys.sel['idg' + (i + 1)] === 1 && !a.pulled[i])(+k[1] - 1);
// each side takes the first source in line: its own generator, the APU, ground power, the generator across
export function power(a) {
  const s = a.sys, t = s.sel.ties, src = [0, 1].map(i => [i ? 'G2' : 'G1', ...(t === 1 || t === (i ? 0 : 2) ? ['APU', 'GPU', ...(t === 1 ? [i ? 'G1' : 'G2'] : [])] : [])].find(k => good(a, k)) || ''), ac = src.map(Boolean), any = ac[0] || ac[1];
  return { src, ac, ess: any, dc: any || s.sel.bat1 === 1 || s.sel.bat2 === 1, plug: plugged(a), bat: !any && (s.sel.bat1 === 1 || s.sel.bat2 === 1) };
}
export const air = a => a.sys.pw.dc && a.sys.al.some(v => v > .06), att = a => a.sys.pw.dc && a.sys.al.some(v => v > .3), nav = a => a.sys.pw.dc && a.sys.al.some(v => v >= 1);
// which pumps push now. AUTO wakes the electric ones when the engine pump is lost, or for takeoff and landing
export function pumps(a) {
  const s = a.sys, k = s.sel, e = [0, 1].map(i => a.eng[i].n2 > 40 && s.btn['edp' + (i + 1)] && !a.pulled[i]), fl = a.flapLever > 0, el = (i, n) => s.pw.ac[1 - i] && (n === 2 || n === 1 && (a.ground ? fl && (a.tas > 25 || a.lever > 24 || i === 1 && running(a.eng[0]) && !a.park) : fl || !e[i]));
  const A = k.p3a === 1 && s.pw.ess, B = s.pw.ac[1] && (k.p3b === 2 || k.p3b === 1 && (k.p3a === 1 && !A || !a.ground && !A)); return { e1: e[0], el1: !!el(0, k.el1), e2: e[1], el2: !!el(1, k.el2), p3a: A, p3b: !!B, ptu: k.ptu === 2 && s.hyd[0] > 1500 || k.ptu === 1 && fl && !e[1] && s.hyd[0] > 1500 };
}
export function systems(a, dt) {
  const s = a.sys, u = s.apu; if (!plugged(a)) s.gpu = false; s.pw = power(a); const p = s.pw; if (s.gpu && p.ac[0] && !p.src.includes('GPU')) { s.gpu = false; }
  for (const k in TUBES) s.tube[k] = (TUBES[k] ? p.ac[0] || p.ac[1] : p.dc) ? Math.min(9, s.tube[k] + dt) : 0;
  // the APU: both batteries, or a generator, to start it. Switched off, it runs on for a while to cool
  if (!p.dc || a.pulled[2]) { s.sel.apu = 0; u.start = u.avail = false; u.cool = 0; }
  if (s.sel.apu === 2) { s.sel.apu = 1; if (!u.avail && (p.ac[0] || p.ac[1] || s.sel.bat1 && s.sel.bat2)) { u.start = true; u.cool = 0; } }
  if (s.sel.apu === 0) { u.start = false; if (u.avail) { u.avail = false; u.cool = 10; } } else if (u.cool > 0) { u.cool = 0; u.avail = true; }
  if (u.start) { u.n = mv(u.n, 100, dt * 3.8); u.egt = mv(u.egt, u.n < 70 ? 700 : 420, dt * 45); if (u.n > 99) { u.start = false; u.avail = true; } } else if (u.cool > 0) u.cool = Math.max(0, u.cool - dt); else if (!u.avail) { u.n = mv(u.n, 0, dt * 8); u.egt = mv(u.egt, 20, dt * 14); }
  // air: engine 1 or the APU on the left, engine 2 on the right; the crossbleed valve opens when one side has none
  const e = [0, 1].map(i => running(a.eng[i]) && s.btn['bleed' + (i + 1)] && !a.pulled[i] ? 30 + a.eng[i].n1 * .15 : 0), left = Math.max(e[0], !e[0] && u.avail && s.btn.bleeda ? 40 : 0); s.xb = s.btn.xbleed && !left !== !e[1]; s.airL = e[0] ? 'ENG 1' : left ? 'APU' : s.xb ? 'ENG 2' : ''; s.airR = e[1] ? 'ENG 2' : s.xb ? s.airL : '';
  const crank = a.eng.some(q => q.start), hi = Math.max(left, e[1]); s.psi = s.psi.map((v, i) => mv(v, Math.max(0, (s.xb ? hi : i ? e[1] : left) - (crank ? 6 : 0)), dt * 14)); s.packOn = [1, 2].map(n => s.btn['pack' + n] && s.psi[n - 1] > 10 && !crank);
  s.pump = pumps(a); const h = s.pump; s.hyd = s.hyd.map((v, i) => { const on = i === 2 ? h.p3a || h.p3b : h['e' + (i + 1)] || h['el' + (i + 1)] || i === 1 && h.ptu; return mv(v, on ? 3000 : 0, dt * (on ? 900 : 300)); });
  // inertial units: no switch at all. They wake with the power and wait only for the position
  if (!p.dc) s.posSet = false; s.al = s.al.map(v => !p.dc ? 0 : v >= 1 ? 1 : a.tas > .1 && a.ground ? v : Math.min(s.posSet ? 1 : .98, v + dt / ALIGN)); if (s.test > 0) s.test = Math.max(0, s.test - dt);
}
// START on the ground: air turns the core, the computer adds fuel at 20% and lets the starter go at 50%
export function starter(a, e, i) { if (!e.start) return false; if (!e.on || e.fail || a.pulled[i] || !a.ground || a.sys.psi[i] < 12 && e.n2 < 50 || !a.sys.pw.dc || e.n2 >= 50) { e.start = false; return false; } if (e.n2 > 20) e.run = true; return true; }
export const PRESS = {
  gpu: (s, a) => { s.gpu = !s.gpu && s.pw.plug && s.pw.dc && !s.apu.avail; }, ...Object.fromEntries(BTN.map(k => [k, s => { s.btn[k] = !s.btn[k]; }])), ...Object.fromEntries(LAMPS.map(k => ['l' + k, s => { s.light[k] = !s.light[k]; }])),
  belts: s => { s.belts = s.belts ? 0 : 1; }, smoke: s => { s.smoke = s.smoke ? 0 : 1; }, sterile: s => { s.sterile = s.sterile ? 0 : 1; }, firetest: s => { if (s.pw.dc) { s.test = 3; s.tested = true; } },
};
export const SET = { ...Object.fromEntries(Object.keys(SEL).map(k => [k, (s, v) => { s.sel[k] = v; if ((k === 'idg1' || k === 'idg2') && !v) s.trip[+k[3] - 1] = false; }])),
  ...Object.fromEntries([0, 1].map(i => ['eng' + i, (s, v, a) => { const e = a.eng[i]; e.on = v > 0; e.start = false; if (v === 2 && !e.fail && !a.pulled[i]) { if (a.ground) e.start = !e.run; else e.run = true; } }])) };
// everything on the ceiling that is not where it should be in flight
export const odd = a => [...Object.keys(SEL).filter(k => a.sys.sel[k] !== SEL[k][1]), ...BTN.filter(k => !a.sys.btn[k])];
// lines for the message list: 3 red, 2 amber, 1 cyan, 0 white
export function notes(a) {
  const s = a.sys, m = [], M = (lvl, t) => m.push([lvl, t]), k = s.sel, any = s.pw.ac[0] || s.pw.ac[1], run = a.eng.map(running);
  a.fire.forEach((f, i) => { if (f || s.test) M(3, `ENG ${i + 1} FIRE`); }); if (s.test) M(3, 'APU FIRE'); if (s.pw.bat) M(3, a.ground ? 'BATT DISCHARGING' : 'ELEC EMERGENCY');
  [0, 1].forEach(i => { const n = i + 1; if (run[i] && !good(a, 'G' + n)) M(2, `GEN ${n} OFF BUS`); if (s.hyd[i] < 1500 && (run[i] || !a.ground)) M(2, `HYD ${n} LO PRESS`); if (!k['bat' + n]) M(2, `BATT ${n} OFF`); if (run[i] && !s.btn['bleed' + n]) M(1, `BLEED ${n} OFF`); if (any && !s.btn['pack' + n]) M(1, `PACK ${n} OFF`); });
  if (s.hyd[2] < 1500 && (run[0] || run[1] || !a.ground)) M(2, 'HYD 3 LO PRESS'); if (any && k.emer !== 1) M(2, 'EMER LT NOT ARMED'); if (['el1', 'el2', 'ptu', 'p3b'].some(q => k[q] !== 1)) M(1, 'HYD PUMP NOT AUTO'); if (['ac1', 'ac2', 'dcp'].some(q => k[q] !== 1)) M(1, 'FUEL PUMP NOT AUTO'); if (k.xfeed !== 1) M(1, 'FUEL XFEED OPEN'); if (k.aimode || ['ice1', 'icew', 'ice2'].some(q => !s.btn[q])) M(1, 'A-I MODE NOT AUTO'); if (k.press !== 1) M(1, 'PRESN NOT AUTO'); if (k.ties !== 1) M(1, 'AC BUS TIE OPEN');
  if (s.apu.cool > 0) M(0, 'APU SHUTTING DOWN'); if (s.al.some(v => v > 0 && v < 1)) M(0, 'IRS ALIGNING'); return m;
}
