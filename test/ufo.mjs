// The saucer, flown through its lesson by its own "do it for me", and drawn from every height and side.
import * as U from '../src/ufo/craft.js';
import * as V from '../src/ufo/view.js';
import { px, W } from '../src/gfx.js';
let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL ufo', s); } };
for (let v = 0; v < 1296; v += 7) ok(U.reads(U.sixes(v)) === v, 'counting in sixes: ' + v);
let a = U.make(); U.act(a, 'beam'); U.act(a, 'gear', 3); U.step(a, .1); ok(!a.beam && !a.gear, 'asleep, nothing answers');
a = U.make(); for (const [i, s] of U.STEPS.entries()) {
  for (const w of [s.say, s.why]) ok(w.length === 2 && w.every(Boolean), i + ' both languages'); ok(V.BUTTONS.some(b => b.id === s.id) || V.SPOTS[s.id], `${i}: nothing on the panel called ${s.id}`);
  if (s.quiz) { const o = s.quiz(a); ok(new Set(o).size === 3 && Math.abs(o[0] - a.h) <= 5, 'the question: ' + o + ' at ' + a.h); continue; }
  const m = U.mark(a); a.film = !!s.film; ok(!s.ok(a, m), i + ' is not done by itself'); let t = 0, held = 0; for (; t < 120 && held < (s.hold || .1); t += .05) { s.fly(a, m); U.step(a, .05); held = s.ok(a, m) ? held + .05 : 0; } a.lift = a.turn = 0; ok(t < 90, `step ${i + 1} ${s.id} took ${t.toFixed(0)} s`);
  if (process.env.V) console.log(i + 1, s.id, t.toFixed(1), 's h', a.h | 0);
}
ok(a.cows.every(c => c.y === 0), 'every cow is home'); ok(a.photos && a.last === 'blurry', 'the photo is blurry');
const full = s => { let holes = 0; for (let y = 0; y < V.VH; y++) for (let x = 0; x < V.VW; x++) if (!px[y * W + x]) holes++; ok(!holes, `${s}: ${holes} holes`); };
for (const out of [false, true]) for (const h of [0, 60, 900, 9000]) for (const hdg of [0, 135]) { const b = U.make(); Object.assign(b, { h, hdg, core: h > 0, warm: h ? 1 : 0, beam: h === 60, x: 400, z: 700 }); px.fill(0); V.draw(b, { out, now: 1.3, L: 0 }); full(`${out} ${h} ${hdg}`); }
{ const b = U.make(); b.gone = 1; px.fill(0); V.draw(b, { out: false, now: 1, L: 0 }); full('leaving'); }
for (const b of V.BUTTONS) { const [x, y] = [b.b[0] + b.b[2] / 2, b.b[1] + b.b[3] / 2]; ok(V.hit(x, y)?.id === b.id && b.name.length === 2, b.id + ' can be touched'); }
console.log(bad ? `ufo: ${bad} of ${n} failed` : `ufo all good: ${n} checks`); process.exit(bad ? 1 : 0);
