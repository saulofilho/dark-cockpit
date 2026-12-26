// Power, air and oil pressure of the Tomcat. It has no battery and no auxiliary engine: the deck crew lends it both electricity and air.
export const SIDE = ['L', 'R'], SOURCES = ['RAM', 'L', 'R', 'BOTH', 'OFF'], TESTS = ['OFF', 'LTS', 'FIRE', 'GEN'];
export const newSys = () => ({ ext: false, air: false, gen: [true, true], genFail: [false, false], crank: '', src: 'BOTH', xfer: true, canopy: 1, canopyTo: 1, disp: true, radio: true, test: 'OFF', testT: 0, tested: {}, hyd: [3, 3], low: false });
const mv = (x, t, r) => x < t ? Math.min(t, x + r) : Math.max(t, x - r);
export const running = e => e.run && e.n > 62, genOn = (a, i) => a.eng[i].run && a.eng[i].n >= 55 && a.sys.gen[i] && !a.sys.genFail[i];
// who feeds the aeroplane: its own generators push the cable aside; the small emergency one needs hydraulics
export const source = a => { const q = a.sys, g = [0, 1].filter(i => genOn(a, i)); return g.length === 2 ? 'BOTH' : g.length ? SIDE[g[0]] : q.ext ? 'CABLE' : q.hyd[0] > 2.1 ? 'EMERG' : ''; };
export const power = a => source(a) !== '', screens = a => a.sys.disp && !['', 'EMERG'].includes(source(a)), radio = a => a.sys.radio && power(a), pressure = a => Math.max(...a.sys.hyd) >= 2.1;
export const starterAir = (a, i) => a.sys.air && a.ground || running(a.eng[1 - i]), cranking = (a, i) => a.sys.crank === SIDE[i] && starterAir(a, i) && power(a);
export const go = a => { const q = a.sys; return power(a) && (q.test === 'FIRE' || q.test === 'GEN' && a.t - q.testT > 1 && q.hyd[0] > 2.1); }, noGo = a => a.sys.test === 'GEN' && power(a) && !go(a);
export function handle(a, what, how) {
  const q = a.sys, still = a.ground && a.roll < .1;
  if (what === 'cable') { if (still) q.ext = !q.ext; } else if (what === 'hose') { if (still) q.air = !q.air; }
  else if (what === 'gen') { q.gen[how] = !q.gen[how]; if (q.gen[how]) q.genFail[how] = false; }
  else if (what === 'crank') { const i = SIDE.indexOf(how); q.crank = i >= 0 && power(a) && !a.eng[i].run ? how : ''; }
  else if (what === 'src') q.src = how; else if (what === 'xfer') q.xfer = !q.xfer; else if (what === 'canopy') { if (a.ground || how) q.canopyTo = how; }
  else if (what === 'disp') q.disp = !q.disp; else if (what === 'radio') q.radio = !q.radio;
  else if (what === 'test') { q.test = how; q.testT = a.t; if (power(a)) q.tested[how] = true; } else return false;
  return true;
}
export function tick(a, dt) {
  const q = a.sys, i = SIDE.indexOf(q.crank); q.canopy = mv(q.canopy, q.canopyTo, dt / 5); if (i >= 0 && (a.eng[i].n >= 50 || !power(a))) q.crank = '';
  a.eng.forEach((e, k) => { const o = q.hyd[1 - k], own = e.n > 45, lent = q.xfer && a.eng[1 - k].n > 45 && o > 2.4; q.hyd[k] = mv(q.hyd[k], own ? 3 : lent ? 2.5 : 0, dt * (own || lent ? 1.2 : .5)); });
  if (q.hyd.some(p => p < 2.1)) q.low = true; else if (q.hyd.every(p => p >= 2.4)) q.low = false;
}
