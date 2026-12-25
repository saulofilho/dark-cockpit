// What a 737 crew would hear, worked out from the aeroplane alone. No chime for a caution here: that one is only light.
import * as P from './plane.js';
import { mix as steady } from '../ears.js';
export const SPOKEN = { V1: 'V one' }, newEars = () => ({ a: null });
export function listen(m, a) {
  const out = [], gap = Math.abs(P.altFt(a) - a.mcp.alt), fresh = m.a !== a; if (fresh) Object.assign(m, { a, callT: a.callT, gap, gear: a.gear, ground: a.ground, belts: a.sys.belts });
  if (a.sys.belts !== m.belts && a.sys.pw.dc) out.push(['ding']); m.belts = a.sys.belts;
  if (a.callT !== m.callT) { m.callT = a.callT; out.push(['say', a.call]); }
  if (!a.ground && a.gear === 0 && (gap < 900 && m.gap >= 900 || gap > 200 && m.gap <= 200 && a.vert === 'ALT HOLD')) out.push(['tone']); m.gap = gap;
  if (a.gear !== m.gear && (a.gear === 0 || a.gear === 1)) out.push(['thud', .5]); if (a.ground && !m.ground) out.push(['thud', 1]); m.gear = a.gear; m.ground = a.ground;
  // one steady alarm at a time, the most urgent first
  const w = a.warn, alarm = !a.sys.pw.dc ? false : w.includes('shaker') ? 'shaker' : a.bell && (a.fire.some(Boolean) || a.sys.test === 'fire') ? 'bell' : w.includes('clacker') ? 'clacker' : w.includes('config') ? 'horn' : w.includes('gearhorn') ? 'steady' : a.apWarn ? 'wailer' : false;
  return { events: out, alarm };
}
export const mix = steady;
