// What a pilot would hear, worked out from the aeroplane alone. No audio here, so it can be tested.
import * as P from './plane.js';
const clamp = v => Math.max(0, Math.min(1, v));
// the words are the ones on the screen; only the voice needs help with one of them
export const SPOKEN = { V1: 'V one', RETARD: 'ree-tard' };
export const newEars = () => ({ a: null });
// one-off sounds since the last call, plus `alarm`: the repeating chime of a red warning
export function listen(m, a, now) {
  const out = [], s = a.sys, power = s.pw.ess, ap = P.apOn(a), gap = Math.abs(P.altFt(a) - a.fcu.alt), seen = {}; let fresh = false;
  if (m.a !== a) { Object.assign(m, { a, callT: a.callT, ap, gap, belts: s.belts, smoke: s.smoke, gear: a.gear, ground: a.ground, warn: {}, told: 0, pw: power }); fresh = true; }
  if (a.callT !== m.callT) { m.callT = a.callT; out.push(['say', a.call]); m.told = now; }
  // the aeroplane goes on asking until the levers come back
  else if (a.said[20] && !a.ground && a.phase === 'APPROACH' && a.lever > 0 && now - m.told > 1.1) { out.push(['say', 'RETARD']); m.told = now; }
  for (const w of a.warn) { seen[w.id] = true; if (w.lvl === 2 && !m.warn[w.id] && power) out.push(['chime']); } m.warn = seen;
  if (m.ap && !ap && power && a.phase !== 'LANDING') out.push(['charge']); m.ap = ap;
  if (!fresh && !a.ground && !ap && a.gear === 0 && gap < 750 && m.gap >= 750) out.push(['chord']); m.gap = gap;
  if ((s.belts !== m.belts || s.smoke !== m.smoke) && power) out.push(['ding']); m.belts = s.belts; m.smoke = s.smoke;
  if (a.gear !== m.gear && (a.gear === 0 || a.gear === 1)) out.push(['thud', .5]); if (a.ground && !m.ground) out.push(['thud', 1]); m.gear = a.gear; m.ground = a.ground;
  const seenOnce = out.filter((e, i) => out.findIndex(f => f[0] === e[0]) === i);
  // speed warnings cannot be silenced: only slowing down stops them
  const alarm = !!power && (!!s.test || a.warn.some(w => w.lvl === 3 && (/^v(mo|fe|le)$/.test(w.id) || !a.ack[w.id])));
  return { events: seenOnce, alarm };
}
// steady sounds, each from 0 to 1
export function mix(a) {
  const q = clamp((P.cas(a) / 340) ** 2), s = a.sys, moving = a.gear > 0 && a.gear < 1;
  return { eng: a.eng.map(e => ({ fan: clamp(e.n1 / 100), core: clamp(e.n2 / 100) })), rev: a.ground && a.lever < 0 ? clamp(Math.max(...a.eng.map(e => e.n1)) / 70) : 0, wind: q, gear: a.gear * q + (moving ? .25 : 0), brakes: a.ground ? clamp(a.tas / 70) : 0, apu: clamp(s.apu.n / 100), air: s.packOn.some(Boolean) ? 1 : 0, fans: s.pw.ac[0] || s.pw.ac[1] ? 1 : 0 };
}
