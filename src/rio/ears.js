// What the back seat hears: two engines far behind, the wind, and the pilot on the intercom.
import * as P from './plane.js';
import { mix as front } from '../f14/ears.js';
export const SPOKEN = { AIRBORNE: 'airborne', 'NO LOCK': 'no lock', 'LOST LOCK': 'lost lock', 'HOLD ON': 'hold on', EJECT: 'eject, eject', 'NOTHING THERE': '', 'HOOK ONE FIRST': '', 'I SEE HIM': 'I see him', 'WE ARE HOME': 'we are home', 'THE SHIP HAS US': 'the ship has us' }, newEars = () => ({ a: null });
export function listen(m, a) {
  const out = [], j = a.jet, is = { callT: a.callT, gear: j.gear, ground: a.ground, canopy: a.sys.canopy, cat: j.cat, stt: !!a.rdr.stt, order: a.order?.msg || '' }; if (m.a !== a) Object.assign(m, { a, ...is });
  if (a.callT !== m.callT && SPOKEN[a.call] !== '') out.push(['say', a.call]); if (is.stt && !m.stt) out.push(['tone', 1]); if (is.order && is.order !== m.order) out.push(['chime', 1]); if (j.gear !== m.gear && (j.gear === 0 || j.gear === 1)) out.push(['thud', .4]); if (a.ground && !m.ground) out.push(['thud', 1]); if (j.cat === 'stroke' && m.cat !== 'stroke') out.push(['thud', 1]); if (a.sys.canopy !== m.canopy && a.sys.canopy === 1) out.push(['thud', .4]);
  Object.assign(m, is); return { events: out, alarm: false };
}
export function mix(a) { const m = front(a.jet), z = a.sys.pw ? 1 : 0; return { ...m, fans: P.wcsOn(a) && P.cooled(a) ? 1 : 0, air: z * (m.air || 0) }; }
