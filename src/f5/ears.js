// What the pilot of the F-5E hears: two small loud engines, a horn when the wheels are forgotten, and no voice at all.
import * as P from './plane.js';
const c = (v, a = 0, b = 1) => P.clamp(v, a, b);
export const SPOKEN = { SMOOTH: '', DOWN: '', FIRM: '' }, newEars = () => ({ a: null });
export function listen(m, a) {
  const out = [], over = a.over, ab = a.eng.some(e => e.ab > .05); if (m.a !== a) Object.assign(m, { a, gear: a.gear, ground: a.ground, canopy: a.sys.canopy, chute: a.chute, ab, over });
  if (over && !m.over) out.push(['thud', 1]); m.over = over; if (ab && !m.ab) out.push(['thud', .6]); m.ab = ab; if (a.chute !== m.chute) out.push(['thud', a.chute === 1 ? .9 : .3]); m.chute = a.chute;
  if (a.gear !== m.gear && (a.gear === 0 || a.gear === 1)) out.push(['thud', .5]); if (a.sys.canopy !== m.canopy && a.sys.canopy === 1) out.push(['thud', .4]); if (a.ground && !m.ground) out.push(['thud', 1]); m.gear = a.gear; m.ground = a.ground; m.canopy = a.sys.canopy;
  return { events: out, alarm: !over && P.gearHorn(a) && !a.sys.silence && P.bus(a) ? 'horn' : false };
}
export function mix(a) {
  const q = c((P.cas(a) / 420) ** 2), moving = a.gear > 0 && a.gear < 1; if (a.over) return { eng: [{ fan: 0, core: 0 }, { fan: 0, core: 0 }], rev: 0, wind: 0, gear: 0, brakes: 0, apu: 0, air: 0, fans: 0 };
  return { eng: a.eng.map(e => ({ fan: c((e.n - 48) / 53), core: c(e.n / 100) })), rev: c(Math.max(...a.eng.map(e => e.ab)) * .9), wind: q, gear: a.gear * q + (moving ? .25 : 0) + a.buffet * .5 + a.spd * q * .4, brakes: a.ground ? c(a.roll / 70) : 0, apu: a.sys.air ? .5 : 0, air: a.eng.some(e => e.run) && a.sys.cabin === 'NORM' ? 1 : 0, fans: P.ac(a) ? 1 : 0 };
}
