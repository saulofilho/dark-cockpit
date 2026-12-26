// What the pilot of the F-14 hears: two loud engines, an officer on the radio, and very few alarms.
import * as P from './plane.js';
const c = (v, a = 0, b = 1) => P.clamp(v, a, b);
export const SPOKEN = { 'WIRE 1': 'one wire', 'WIRE 2': 'two wire', 'WIRE 3': 'three wire', 'WIRE 4': 'four wire', LAUNCH: '' }, newEars = () => ({ a: null });
export function listen(m, a) {
  const out = [], low = !a.ground && P.ra(a) < a.low, over = a.over; if (m.a !== a) Object.assign(m, { a, callT: a.callT, low, gear: a.gear, ground: a.ground, hook: a.hook, cat: a.cat, over });
  if (a.callT !== m.callT && !over) { m.callT = a.callT; if (SPOKEN[a.call] !== '') out.push(['say', a.call]); } if (over && !m.over) out.push(['thud', 1]); m.over = over;
  if (low && !m.low && !a.ground) out.push(['tone']); m.low = low; if (a.cat === 'stroke' && m.cat !== 'stroke') out.push(['thud', 1]); m.cat = a.cat;
  if (a.gear !== m.gear && (a.gear === 0 || a.gear === 1)) out.push(['thud', .5]); if (a.hook !== m.hook && (a.hook === 0 || a.hook === 1)) out.push(['thud', .3]); if (a.ground && !m.ground) out.push(['thud', 1]); m.gear = a.gear; m.hook = a.hook; m.ground = a.ground;
  return { events: out, alarm: !a.ground && !over && P.units(a) > 21 ? 'shaker' : false };
}
export function mix(a) {
  const q = c((P.cas(a) / 420) ** 2), moving = a.gear > 0 && a.gear < 1; if (a.over) return { eng: [{ fan: 0, core: 0 }, { fan: 0, core: 0 }], rev: 0, wind: 0, gear: 0, brakes: 0, apu: 0, air: 0, fans: 0 };
  return { eng: a.eng.map(e => ({ fan: c((e.n - 55) / 45), core: c(e.n / 100) })), rev: c(Math.max(...a.eng.map(e => e.ab)) * .9), wind: q, gear: a.gear * q + (moving ? .25 : 0) + (a.buffet || 0) * .5, brakes: a.ground ? c(a.roll / 70) : 0, apu: a.sys.crank ? .5 : 0, air: a.eng.some(e => e.run) && a.sys.src !== 'OFF' ? 1 : 0, fans: P.power(a) ? 1 : 0 };
}
