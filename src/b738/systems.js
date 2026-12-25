// What the 737's ceiling controls. Nothing is automatic here: a new source of electricity has to be put on its bus by hand.
// Shorter than life: APU start 30 s, inertial alignment 45 s, engine start about 25 s.
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const ALIGN = 45, PUMPS = ['m1f', 'm1a', 'm2f', 'm2a'], HYDS = ['e1', 'el2', 'el1', 'e2'], HEATS = ['l1', 'l2', 'r1', 'r2'], TUBES = { pfd1: 0, nd1: 0, eng: 0, cdu1: 0, low: 1, nd2: 1, pfd2: 1, cdu2: 1 };
export const running = e => e.run && !e.fail;
// as it is in flight: everything normal, so only the green lights of the window heat
export function normal() {
  return {
    bat: true, gpu: false, src: ['G1', 'G2'], tie: true, stby: true, apu: { sw: 0, start: false, n: 0, egt: 20, avail: false }, trip: [false, false],
    bleed: [true, true], apuBleed: false, iso: 1, pack: [1, 1], psi: [36, 36], packOn: [true, true], recirc: true, reset: 0,
    fuel: { m1f: true, m1a: true, m2f: true, m2a: true, cl: false, cr: false }, xfeed: false, hydP: { e1: true, el2: true, el1: true, e2: true }, hyd: [3000, 3000], yaw: true,
    irs: [2, 2], al: [1, 1], posSet: true, heat: { l1: true, l2: true, r1: true, r2: true }, probe: [true, true], ice: { wing: false, e1: false, e2: false }, knob: [1, 1], ign: 0,
    light: { retL: 0, retR: 0, fixL: 0, fixR: 0, turnL: 0, turnR: 0, taxi: 0, logo: 0, pos: 2, beacon: 1, wing: 0, wheel: 0 }, belts: 1, smoke: 1, exit: 1, flt: 35000, land: 100, test: '', testT: 0, tested: false,
    tube: Object.fromEntries(Object.keys(TUBES).map(k => [k, 9])), pw: { ac: [true, true], src: ['G1', 'G2'], stby: true, dc: true, plug: false },
  };
}
export function coldDark() {
  const s = normal(); Object.assign(s, { bat: false, src: ['', ''], pack: [0, 0], bleed: [true, true], psi: [0, 0], packOn: [false, false], hyd: [0, 0], yaw: false, irs: [0, 0], al: [0, 0], posSet: false, probe: [false, false], belts: 0, smoke: 0, exit: 0, flt: 0, land: 0 });
  for (const k in s.fuel) s.fuel[k] = false; for (const k of ['el1', 'el2']) s.hydP[k] = false; for (const k in s.heat) s.heat[k] = false; for (const k in s.light) s.light[k] = k === 'pos' ? 1 : 0; for (const k in s.tube) s.tube[k] = 0; return s;
}
const plugged = a => a.ground && a.park && a.tas < .1;
// can this source give electricity now?
export const good = (a, k) => k === 'G1' || k === 'G2' ? (i => running(a.eng[i]) && a.eng[i].n2 > 54 && !a.pulled[i] && !a.sys.trip[i])(+k[1] - 1) : k === 'APU' ? a.sys.apu.avail : k === 'GPU' ? a.sys.gpu && plugged(a) : false;
export function power(a) { const s = a.sys, own = s.src.map(k => good(a, k) ? k : ''), src = own.map((k, i) => k || (s.tie ? own[1 - i] : '')), ac = src.map(Boolean), stby = s.stby && (ac[0] || s.bat); return { src, ac, stby, dc: s.bat || ac[0] || ac[1], plug: plugged(a) }; }
export const lit = (a, k) => TUBES[k] ? a.sys.pw.ac[1] : a.sys.pw.stby;
export const air = a => a.sys.pw.dc && a.sys.al.some(v => v > .06), att = a => a.sys.pw.dc && a.sys.al.some(v => v > .3), nav = a => a.sys.pw.dc && a.sys.al.some((v, i) => v >= 1 && a.sys.irs[i] === 2);
export const pumping = (a, k) => { const s = a.sys, i = +k.slice(-1) - 1; return s.hydP[k] && (k[1] === 'l' ? s.pw.ac[i] : a.eng[i].n2 > 40 && !a.pulled[i]); };
export function systems(a, dt) {
  const s = a.sys, u = s.apu; if (!plugged(a)) s.gpu = false; s.src = s.src.map(k => good(a, k) ? k : ''); s.pw = power(a); const p = s.pw;
  for (const k in TUBES) s.tube[k] = lit(a, k) ? Math.min(9, s.tube[k] + dt) : 0;
  if (!p.dc || a.pulled[2]) { u.sw = 0; u.start = false; }
  if (!u.sw) { u.start = false; u.avail = false; } if (u.start) { u.n = mv(u.n, 100, dt * 3.8); u.egt = mv(u.egt, u.n < 70 ? 700 : 420, dt * 45); if (u.n > 99) { u.start = false; u.avail = true; } } else if (!u.avail) { u.n = mv(u.n, 0, dt * 7); u.egt = mv(u.egt, 20, dt * 12); }
  // air: the left duct has engine 1 and the APU, the right one engine 2; the isolation valve joins them
  const e = [0, 1].map(i => running(a.eng[i]) && s.bleed[i] && !a.pulled[i] ? 28 + a.eng[i].n1 * .16 : 0), side = [Math.max(e[0], u.avail && s.apuBleed ? 40 : 0), e[1]], open = s.iso === 2 || s.iso === 1 && (!s.bleed[0] || !s.bleed[1] || !s.pack[0] || !s.pack[1]); s.isoOpen = open;
  const want = open ? [Math.max(...side), Math.max(...side)] : side, load = [0, 1].map(i => (s.pack[i] ? 12 * (e[i] ? .3 : 1.6) : 0) + (s.knob[i] === 0 ? 7 : 0)), use = open ? [load[0] + load[1], load[0] + load[1]] : load; s.psi = s.psi.map((v, i) => mv(v, Math.max(0, want[i] - (want[i] ? use[i] : 0)), dt * 14)); s.packOn = s.pack.map((k, i) => !!k && s.psi[i] > 8);
  s.dual = u.avail && s.apuBleed && (e[0] > 0 || open && e[1] > 0);
  const on = [['e1', 'el2'], ['e2', 'el1']].map(k => k.some(q => pumping(a, q))); s.hyd = s.hyd.map((v, i) => mv(v, on[i] ? 3000 : 0, dt * (on[i] ? 900 : 300))); if (s.hyd[1] < 1000 || !p.dc) s.yaw = false;
  // inertial units: still, and told where they are
  s.al = s.al.map((v, i) => !s.irs[i] || !p.dc ? 0 : v >= 1 ? 1 : a.tas > .1 && a.ground ? v : Math.min(s.posSet ? 1 : .98, v + dt / ALIGN));
  if (s.testT > 0) { s.testT -= dt; if (s.testT <= 0) s.test = ''; }
}
// the starter: air turns the core, the lever lets the fuel in, and the switch jumps back by itself at 56%
export function starter(a, i, dt) {
  const s = a.sys, e = a.eng[i], air = s.psi[i] > 14 && s.pw.dc; if (s.knob[i] === 0) { if (e.n2 >= 56 || e.fail) s.knob[i] = 1; } const crank = s.knob[i] === 0 && air; e.valve = crank;
  if (!e.run && e.on && a.ground && !e.fail && !a.pulled[i] && (crank && e.n2 > 18)) { e.run = true; e.lit = a.t; } return crank;
}
const flip = (o, k) => { o[k] = !o[k]; };
export const PRESS = {
  bat: s => flip(s, 'bat'), stby: s => flip(s, 'stby'), tie: s => flip(s, 'tie'), yaw: s => { if (s.yaw) s.yaw = false; else if (s.hyd[1] > 1000) s.yaw = true; }, xfeed: s => flip(s, 'xfeed'), recirc: s => flip(s, 'recirc'), apub: s => flip(s, 'apuBleed'), bleed1: s => flip(s.bleed, 0), bleed2: s => flip(s.bleed, 1),
  gpu: (s, a) => { if (s.gpu) { s.gpu = false; s.src = s.src.map(k => k === 'GPU' ? '' : k); } else if (s.pw.plug && s.pw.dc) { s.gpu = true; s.src = ['GPU', 'GPU']; } },
  ...Object.fromEntries([0, 1].flatMap(i => [['gen' + (i + 1), (s, a) => { const k = 'G' + (i + 1); if (s.src[i] === k) s.src[i] = ''; else { s.trip[i] = false; if (good(a, k)) { s.src[i] = k; if (s.src[1 - i] === 'GPU') s.src[1 - i] = ''; } } }], ['ag' + (i + 1), (s, a) => { if (s.src[i] === 'APU') s.src[i] = ''; else if (good(a, 'APU')) { s.src[i] = 'APU'; if (s.src[1 - i] === 'GPU') { s.src[1 - i] = ''; } if (s.gpu) s.gpu = false; } }]])),
  ...Object.fromEntries([...PUMPS, 'cl', 'cr'].map(k => ['f' + k, s => flip(s.fuel, k)])), ...Object.fromEntries(HYDS.map(k => ['h' + k, s => flip(s.hydP, k)])), ...Object.fromEntries(HEATS.map(k => ['w' + k, s => flip(s.heat, k)])), probe1: s => flip(s.probe, 0), probe2: s => flip(s.probe, 1), icew: s => flip(s.ice, 'wing'), ice1: s => flip(s.ice, 'e1'), ice2: s => flip(s.ice, 'e2'),
  ...Object.fromEntries(['retL', 'retR', 'fixL', 'fixR', 'turnL', 'turnR', 'taxi', 'logo', 'beacon', 'wing', 'wheel'].map(k => ['l' + k, s => { s.light[k] = s.light[k] ? 0 : 1; }])), belts: s => { s.belts = (s.belts + 1) % 3; }, smoke: s => { s.smoke = (s.smoke + 1) % 3; }, exit: s => { s.exit = (s.exit + 1) % 3; },
  firetest: s => { if (s.pw.dc) { s.test = 'fire'; s.testT = 3; s.tested = true; } }, tripreset: s => { s.reset = 1; },
};
export const SET = { pos: (s, v) => { s.light.pos = v; }, irs1: (s, v) => { if (!v) s.al[0] = 0; s.irs[0] = v; if (!s.irs[0] && !s.irs[1]) s.posSet = false; }, irs2: (s, v) => { if (!v) s.al[1] = 0; s.irs[1] = v; if (!s.irs[0] && !s.irs[1]) s.posSet = false; }, apu: (s, v) => { if (v === 0) s.apu.sw = 0; else if (s.pw.dc) { s.apu.sw = 1; if (v === 2 && !s.apu.avail) s.apu.start = true; } }, iso: (s, v) => { s.iso = v; }, pack1: (s, v) => { s.pack[0] = v; }, pack2: (s, v) => { s.pack[1] = v; }, knob1: (s, v) => { s.knob[0] = v; }, knob2: (s, v) => { s.knob[1] = v; }, ign: (s, v) => { s.ign = v; }, flt: (s, v) => { s.flt = Math.max(0, Math.min(41000, s.flt + v)); }, land: (s, v) => { s.land = Math.max(0, Math.min(14000, s.land + v)); } };
// every small light on the ceiling, by name. Colour: a amber, b blue (something is open or available), g green
export function lamps(a) {
  const s = a.sys, p = s.pw; if (!p.dc) return {}; const any = p.ac[0] || p.ac[1], L = {}, set = (k, v) => { if (v) L[k] = 1; };
  a.eng.forEach((e, i) => { const n = i + 1, k = 'G' + n; set('genoff' + n, running(e) && e.n2 > 54 && s.src[i] !== k); set('source' + n, !good(a, s.src[i])); set('tbus' + n, !p.ac[i]); set('engvalve' + n, !e.on || a.pulled[i]); set('sparvalve' + n, !e.on || a.pulled[i]); set('drive' + n, !running(e)); set('irsalign' + n, s.irs[i] && s.al[i] < 1 && (s.al[i] < .97 || a.t * 2 % 1 < .5)); set('ondc' + n, s.irs[i] && s.al[i] > 0 && s.al[i] < .08); set('packtrip' + n, false); set('bleedtrip' + n, false); });
  for (const k of PUMPS) set('lp' + k, !s.fuel[k] || !p.ac[k[3] === 'a' ? +k[1] - 1 : 2 - +k[1]]); for (const k of ['cl', 'cr']) set('lp' + k, s.fuel[k] && a.fuel < 7900); set('xopen', s.xfeed); for (const k of HYDS) set('hl' + k, !pumping(a, k));
  set('batdis', !any && s.bat); set('stbyoff', !p.stby); set('gpuavail', p.plug); set('apugen', s.apu.avail && !s.src.includes('APU')); set('apulow', s.apu.sw && !s.apu.avail); set('yawoff', !s.yaw); set('dual', s.dual); set('ram', a.ground || a.flapLever > 0); for (const k of HEATS) set('hon' + k, s.heat[k] && any); s.probe.forEach((v, i) => set('probe' + (i + 1), !v || !any)); set('exitoff', s.exit !== 1); set('wingv', s.ice.wing); set('ice1', s.ice.e1); set('ice2', s.ice.e2);
  return L;
}
// the twelve words under the windscreen, from the lamps
export function six(a) {
  if (!a.sys.pw.dc) return []; const L = lamps(a), o = [], any = (...k) => k.some(q => L[q]), add = (w, v) => { if (v) o.push(w); };
  add('FLT CONT', any('yawoff')); add('IRS', any('irsalign1', 'irsalign2', 'ondc1', 'ondc2') || a.sys.irs.some(v => v !== 2)); add('FUEL', any('lpm1f', 'lpm1a', 'lpm2f', 'lpm2a', 'lpcl', 'lpcr')); add('ELEC', any('source1', 'source2', 'tbus1', 'tbus2', 'batdis', 'stbyoff')); add('APU', any('apulow') && a.sys.apu.n > 60 && !a.sys.apu.start); add('OVHT', false);
  add('ANTI-ICE', any('probe1', 'probe2')); add('HYD', any('hle1', 'hlel2', 'hlel1', 'hle2')); add('DOORS', false); add('ENG', false); add('OVERHEAD', any('exitoff')); add('AIR COND', any('dual')); return o;
}
