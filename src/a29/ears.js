// What the pilot of the A-29 hears: one turboprop in front, and a voice that names the trouble.
import * as P from './plane.js';
const c = (v, a = 0, b = 1) => P.clamp(v, a, b);
export const SPOKEN = { SMOOTH: '', DOWN: '', FIRM: '' }, newEars = () => ({ a: null });
export function listen(m, a) {
  const out = [], red = P.fresh(a, 3), amb = P.alerts(a).filter(w => w.lvl === 2 && !a.ack[w.id]).length, over = a.over; if (m.a !== a) Object.assign(m, { a, callT: a.callT, amb, gear: a.gear, ground: a.ground, canopy: a.sys.canopy, over });
  if (a.callT !== m.callT && !over) { m.callT = a.callT; if (SPOKEN[a.call] !== '') out.push(['say', a.call]); } if (over && !m.over) out.push(['thud', 1]); m.over = over; if (amb > m.amb) out.push(['chime']); m.amb = amb;
  if (a.gear !== m.gear && (a.gear === 0 || a.gear === 1)) out.push(['thud', .5]); if (a.sys.canopy !== m.canopy && a.sys.canopy === 1) out.push(['thud', .4]); if (a.ground && !m.ground) out.push(['thud', 1]); m.gear = a.gear; m.ground = a.ground; m.canopy = a.sys.canopy;
  return { events: out, alarm: !over && red ? 'red' : false };
}
export function mix(a) {
  const q = c((P.cas(a) / 320) ** 2), e = a.eng, moving = a.gear > 0 && a.gear < 1, quiet = a.over ? 0 : 1, prop = c(e.np / 100) * (.35 + .65 * c(e.tq / 100));
  return { eng: [0, 1].map(() => ({ fan: quiet * prop * .8, core: quiet * c(e.n / 100) })), rev: a.lever < 0 && e.run ? quiet * .6 : 0, wind: quiet * q, gear: quiet * (a.gear * q + (moving ? .25 : 0) + a.buffet * .5), brakes: a.ground && a.roll > .5 ? c(a.roll / 60) : 0, apu: a.sys.crank ? .5 : 0, air: a.sys.ac && e.run ? 1 : 0, fans: P.main(a) && a.sys.fan ? 1 : 0 };
}
