// The four missions from the cockpit: a pilot with the same stick gets three stars in each, and hands off gets none.
import * as M from '../src/a29/missions.js';
import * as P from '../src/a29/plane.js';
import * as N from '../src/a29/panel.js';
import { blow } from '../src/gusts.js';
import { px } from '../src/gfx.js';
let n = 0, bad = 0; const ok = (v, s) => { n++; if (!v) { bad++; console.error('  ✗ cabin:', s); } }, DT = 1 / 30, two = (v, s) => ok(Array.isArray(v) && v.length === 2 && v.every(q => q && !/undefined|NaN|null/.test(q)), s + ' ' + v), say = process.argv.includes('-v');
ok(new Set(M.MISSIONS.map(m => m.id)).size === 4, 'ids'); N.paint(); const ui = { range: 10, page: null, now: 1, mode: '' };
for (const m of M.MISSIONS) {
  two(m.name, m.id); two(m.brief, m.id); two(m.tip, m.id); const r = M.begin(m); r.demo = true; let t = 0, top = 0, slow = 999, g = 0;
  for (; t < 1100 && !r.over; t += DT) { M.show(r); P.step(r.a, DT); blow(r.a, 'a29', 'fair', DT); M.tick(r, DT); if (!r.a.ground) slow = Math.min(slow, P.cas(r.a)); top = Math.max(top, r.a.alt); g = Math.max(g, r.a.nz); if (Math.round(t * 30) % 300 === 0 && !r.over) { for (const L of [0, 1]) ok(!/undefined|NaN/.test(M.line(r, L)), 'line ' + M.line(r, L)); N.draw(r.a, ui); let h = 0; for (let i = 0; i < px.length; i += 97) if (!px[i]) h++; ok(!h, m.id + ' drawn'); } if (say && Math.round(t * 30) % 600 === 0) console.log('  ', Math.round(t), M.line(r, 0), Math.round(r.a.bank), JSON.stringify(r.s)); }
  if (say || r.over?.stars !== 3) console.log(m.id, Math.round(t) + ' s', r.a.over, JSON.stringify(r.over), 'slowest', Math.round(slow), 'G', g.toFixed(1)); ok(r.over?.stars === 3, m.id + ': the demonstration gets three stars'); if (r.over) two(r.over.why, m.id + ' why');
  const q = M.begin(m); for (let t = 0; t < 240 && !q.over; t += DT) { P.step(q.a, DT); M.tick(q, DT); } ok(!q.over?.stars, m.id + ': hands off is not enough');
}
{ const a = P.scene('final'); ok(!a.goal, 'nothing in the forest'); }
console.log(`${bad ? '✗' : '✓'} cabin: ${n - bad}/${n}`); process.exit(bad ? 1 : 0);
