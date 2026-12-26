// What an E190 crew would hear: this aeroplane talks more than it rings.
import * as P from './plane.js';
export { mix } from '../ears.js';
export const SPOKEN = { V1: 'V one' }, newEars = () => ({ a: null });
export function listen(m, a) {
  const out = [], gap = Math.abs(P.altFt(a) - a.gp.alt), fresh = m.a !== a, amber = a.cas.filter(c => c.lvl === 2).length; if (fresh) Object.assign(m, { a, callT: a.callT, gap, gear: a.gear, ground: a.ground, amber, last: {} });
  if (a.callT !== m.callT) { m.callT = a.callT; out.push(['say', a.call]); } if (amber > m.amber) out.push(['chime']); m.amber = amber;
  if (!a.ground && a.gear === 0 && (gap < 1000 && m.gap >= 1000 || gap > 200 && m.gap <= 200 && a.vert === 'ALT')) out.push(['tone']); m.gap = gap;
  if (a.gear !== m.gear && (a.gear === 0 || a.gear === 1)) out.push(['thud', .5]); if (a.ground && !m.ground) out.push(['thud', 1]); m.gear = a.gear; m.ground = a.ground;
  if (!a.sys.pw.dc) return { events: out.filter(e => e[0] === 'thud'), alarm: false };
  // words that repeat until the cause is gone, the most urgent one only
  const w = a.warn, word = w.includes('config') ? 'NO TAKEOFF ' + a.cfg : w.includes('shaker') ? '' : w.includes('fast') ? 'HIGH SPEED' : w.includes('gear') ? 'LANDING GEAR' : a.apWarn ? 'AUTOPILOT' : a.atWarn ? 'THROTTLE' : '';
  if (word && !(a.t - (m.last[word] ?? -9) < 3.5)) { m.last[word] = a.t; out.push(['say', word]); }
  return { events: out, alarm: w.includes('shaker') ? 'shaker' : a.cas.some(c => c.s.endsWith(' FIRE') && !a.ack[c.s]) ? 'bell' : a.cas.some(c => c.lvl === 3 && !a.ack[c.s]) ? 'red' : false };
}
