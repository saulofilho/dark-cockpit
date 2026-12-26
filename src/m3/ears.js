// What the pilot of the Mirage hears: one big engine, a horn when the wheels are forgotten, and no voice at all.
import * as P from './plane.js';
const c = (v, a = 0, b = 1) => P.clamp(v, a, b);
export const SPOKEN = { SMOOTH: '', DOWN: '', FIRM: '' }, newEars = () => ({ a: null });
export function listen(m, a) {
  const out = [], over = a.over, ab = a.eng[0].ab > .05, is = { gear: a.gear, ground: a.ground, canopy: a.sys.canopy, chute: a.chute, ab, over, surge: a.surge }; if (m.a !== a) Object.assign(m, { a, ...is });
  if (over && !m.over) out.push(['thud', 1]); if (ab && !m.ab) out.push(['thud', .8]); if (a.surge !== m.surge) out.push(['thud', 1]); if (a.chute !== m.chute) out.push(['thud', a.chute === 1 ? .9 : .3]);
  if (a.gear !== m.gear && (a.gear === 0 || a.gear === 1)) out.push(['thud', .5]); if (a.sys.canopy !== m.canopy && a.sys.canopy === 1) out.push(['thud', .4]); if (a.ground && !m.ground) out.push(['thud', 1]); Object.assign(m, is);
  return { events: out, alarm: !over && P.gearHorn(a) && !a.sys.silence && P.bus(a) ? 'horn' : false };
}
export function mix(a) {
  const q = c((P.cas(a) / 440) ** 2), e = a.eng[0], moving = a.gear > 0 && a.gear < 1, z = a.over ? 0 : 1;
  return { eng: [0, 1].map(() => ({ fan: z * c((e.n - 33) / 67) * .7, core: z * c(e.n / 100) })), rev: z * e.ab, wind: z * q, gear: z * (a.gear * q + (moving ? .25 : 0) + a.buffet * .6 + a.spd * q * .4), brakes: z * (a.ground ? c(a.roll / 80) : 0), apu: z * (a.sys.crank && !e.run ? .6 : 0), air: z * (e.run && a.sys.cabin ? 1 : 0), fans: z * (P.ac(a) ? 1 : 0) };
}
