// What the weather does to the aeroplane: a wind for each kind, gusts that push it about, and a runway that stops you less.
// It is the same for every aeroplane, and it runs beside the simulator's own step. In fair weather it does nothing at all.
const RAD = Math.PI / 180, KT = .514444, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// dir and kt: the wind at the runway (which points to 090). gust: how much more it can blow. air: strength of the bumps. grip: what is left of the brakes
export const KINDS = { fair: null, cloudy: { dir: 120, kt: 10, gust: 0, air: .3, grip: 1 }, rain: { dir: 130, kt: 15, gust: 7, air: .6, grip: .65 }, storm: { dir: 50, kt: 22, gust: 12, air: 1.05, grip: .5 }, fog: { dir: 90, kt: 2, gust: 0, air: 0, grip: .85 },
  // only for the course: a steady wind from the side, and a rain that a beginner can still land in
  side: { dir: 160, kt: 16, gust: 0, air: .15, grip: 1 }, gusty: { dir: 130, kt: 14, gust: 6, air: .4, grip: .65 } };
// three waves that never line up, between -1 and 1, around zero; T is about how long one push takes, in seconds
const noise = (t, T, k) => { const w = 6.2832 * t / T; return (Math.sin(w + k) + .7 * Math.sin(w * 1.618 + k * 2.3) + .5 * Math.sin(w * .447 + k * 4.1)) / 1.75; };
// the airliners know a wind that grows with height, and feel a quarter of it at the runway; the ship turns into its own wind
const LINER = { a320: 1, b738: 1, e190: 1 }, SHIP = { f14: 1 }, LIGHT = { a320: .7, b738: .75, e190: .85, f14: .55, a29: 1.15, f5: .9, m3: .9 };
export function blow(a, plane, weather, dt) {
  if (plane === 'rio' || a.over) return; const k = KINDS[weather] || null;
  if ((a.wx?.kind || 'fair') !== weather) { const first = a.wx?.first || a.wind; if (!k) { a.wind = first; a.wx = null; a.grip = 1; return; } a.wx = { kind: weather, first, v: a.wx?.v || 0, r: a.wx?.r || 0, p: a.wx?.p || 0 }; a.grip = k.grip; a.wind = SHIP[plane] ? { ...first } : { dir: k.dir, kt: k.kt * (LINER[plane] ? 3.4 : 1) }; }
  if (!k || !a.wx || !k.air) return; const w = a.wx, t = a.t, high = a.alt > 3600 ? .3 : 1, amp = a.ground ? 0 : k.air * high * LIGHT[plane];
  // each push is the change of a smooth noise around zero: what blows you off comes back, and nothing piles up
  w.on = Math.min(1, (w.on || 0) + dt / 6); const f = amp * w.on;
  const v = (noise(t, 9, 1) * 6.5 + noise(t, 3.1, 2) * 2.5) * KT * f, r = (noise(t, 5.3, 3) * 5 + noise(t, 1.9, 4) * 1.5) * f, p = (noise(t, 6.7, 5) * 1.5 + noise(t, 2.3, 6) * .4) * f;
  if (!a.ground) { a.tas = Math.max(5, a.tas + v - w.v); a.bank += r - w.r; a.gamma = clamp(a.gamma + p - w.p, -85, 85); } w.v = v; w.r = r; w.p = p;
}
export const report = (a, plane, weather) => { const k = KINDS[weather]; if (!k || plane === 'rio') return null; const ship = SHIP[plane], way = a.field?.hdg ?? 90, dir = ship ? Math.round(a.wind.dir) : k.dir, kt = ship ? Math.round(a.wind.kt) : k.kt; return { dir, kt, gust: k.gust ? kt + k.gust : 0, cross: Math.round(Math.abs(Math.sin((dir - way) * RAD)) * kt), side: Math.sin((dir - way) * RAD) > 0 ? 1 : -1, wet: k.grip < .8 }; };
