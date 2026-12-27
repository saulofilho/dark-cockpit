// The landing seen from outside: every aeroplane, good landings and broken ones, no holes, wheels on the ground, wings the right way.
import * as D from '../src/debrief.js';
import * as R from '../src/replay.js';
import { STAND } from '../src/fleet3d.js';
let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL replay', s); } }, DT = .0333, HOURS = ['dawn', 'day', 'dusk', 'night'], WEATHER = ['fair', 'cloudy', 'rain', 'storm', 'fog'];
const whole = (r, s) => ok(r.o.length === 288 * 162 && r.o.every(c => c >>> 24 === 255) && new Set(r.o).size > 40, s + ' picture');
for (const [k, id] of ['a320', 'b738', 'e190', 'f14', 'a29', 'f5', 'm3'].entries()) {
  const at = id === 'a320' ? '../src/' : `../src/${id}/`, P = await import(at + 'plane.js'), G = await import(at + 'guide.js'), liner = k < 3;
  const fly = each => { const a = P.scene(liner ? 'final' : 'approach'), note = D.recorder(id, P); let q = null; if (id === 'f14') P.act(a, 'apvec', 'ACL'); for (let i = 0; i < 27000 && !q; i++) { if (!a.ground) { if (id === 'f14') { if (P.coupler(a) && !a.on.acl && !a.quit) P.act(a, 'apref'); } else if (!liner) G.glide(a); each?.(a); } else { P.act(a, 'lever', 0); a.stick.x = a.stick.y = 0; if (id !== 'f14') a.brakePedal = 1; } P.step(a, DT); q = note(a); } return q; };
  const q = fly(); ok(q?.film.length > 60, id + ' film ' + q?.film.length); if (!q) continue; const f = q.film, i = f.findIndex(v => v.g); ok(i > 40 && f.slice(0, i).every(v => !v.g) && f.slice(i).every(v => v.g), id + ' air, then ground'); ok(f.every((v, j) => !j || v.t > f[j - 1].t && Math.abs(v.z - f[j - 1].z) < 2 && Math.abs(v.x - f[j - 1].x) < 20), id + ' no jumps'); ok(f.every(v => Object.values(v).every(u => typeof u === 'boolean' || Number.isFinite(u))), id + ' numbers'); ok(Math.abs(f[i].z) < .3, id + ' on the ground at ' + f[i].z); ok(f.every(v => v.w), id + ' wheels');
  const sky = { hour: HOURS[k % 4], weather: WEATHER[k % 5] }, S = R.stage(q, P, sky); ok(S.long > 8 && S.long < 26, id + ' lasts ' + S.long); for (const v of ['side', 'back']) for (const s of [0, S.touch - .1, S.touch + 2, S.long]) { const r = S.frame(s, v); whole(r, `${id} ${v} ${s.toFixed(1)}`); for (const L of [0, 1]) ok(!/NaN|undefined/.test(R.caption(r, L)), id + ' caption'); }
  ok(S.frame(S.touch + .1).f.g && !S.frame(S.touch - .2).f.g, id + ' the touch is where the bar says');
  // the main wheels stand on the ground whatever the nose does; a right bank drops the right wing; a right heading points right
  const w = p => { const B = R.pose({ x: 0, y: 0, z: 0, p: 0, b: 0, h: 0, ...p }, id, true); return v => { let o = B.into([0, 0, 0]), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1]; return [X, Y, Z].map(e => { const q = B.turn(e); return v.reduce((s, c, j) => s + (c - o[j]) * q[j], 0); }); }; };
  for (const p of [0, 5, 12]) ok(Math.abs(w({ p })([STAND[id][0], 0, 0])[2]) < 1e-6, id + ' wheels at pitch ' + p); ok(w({ b: 20 })([0, -5, 0])[2] < -1, id + ' right wing down'); ok(w({ h: 20 })([10, 0, 0])[1] < -1, id + ' nose right'); ok(w({ p: 10 })([10, 0, 0])[2] > 1, id + ' nose up');
  if (!liner) { const B = fly(a => { if (a.x > -1500) { if (id === 'f14' && !a.quit) { a.quit = true; if (a.on.acl) P.act(a, 'apref'); } a.stick.y = -1; } }); ok(B?.over && B.film.length > 20, id + ' broken film'); const s = R.stage(B, P, { hour: 'day', weather: 'fair' }); for (const v of ['side', 'back']) for (const t of [s.touch, s.long - 1.5]) whole(s.frame(t, v), id + ' broken ' + v); ok(s.frame(s.long - 1).gone, id + ' it ends'); }
  const up = structuredClone(q); up.film.forEach(v => { v.w = false; }); whole(R.stage(up, P, sky).frame(3), id + ' wheels up');
}
console.log(bad ? `replay: ${bad} of ${n} failed` : `replay all good: ${n} checks`); process.exit(bad ? 1 : 0);
