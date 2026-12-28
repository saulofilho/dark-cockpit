// The missions: every one can be done, by a pilot that uses the same stick; none finishes by itself; the stars are kept well.
import * as M from '../src/chart/missions.js';
let n = 0, bad = 0; const ok = (v, s) => { n++; if (!v) { bad++; console.error('  ✗ missions:', s); } }, D30 = 1 / 30, two = (v, s) => ok(Array.isArray(v) && v.length === 2 && v.every(q => q && !/undefined|NaN/.test(q)), s), say = process.argv.includes('-v');
const only = process.argv.find(q => q.startsWith('id='))?.slice(3);
ok(new Set(M.MISSIONS.map(m => m.id)).size === M.MISSIONS.length, 'ids');
for (const m of M.MISSIONS) { if (only && only !== m.id) continue;
  two(m.name, m.id + ' name'); two(m.brief, m.id + ' brief'); two(m.tip, m.id + ' tip');
  const r = M.begin(m); r.demo = true; let t = 0, z = r.a.z; for (; t < 700 && !r.over; t += D30) { M.step(r, D30); if (Math.round(t * 30) % 90 === 0) { if (m.line) two(m.line(r.a, r.s), m.id + ' line'); const p = m.mark(r.a, r.s); two(p.name, m.id + ' mark'); ok(isFinite(p.x + p.y + p.z), m.id + ' mark place'); } z = Math.max(z, r.a.z); }
  if (say || !(r.over?.stars >= 3)) console.log(m.id, Math.round(t) + ' s', r.a.over, JSON.stringify(r.over), JSON.stringify(r.s), Math.round(z), Math.round(r.a.x), Math.round(r.a.y), Math.round(r.a.z));
  ok(r.over?.stars === 3, `${m.id}: the demonstration gets three stars`); if (r.over?.why) two(r.over.why, m.id + ' why');
  const q = M.begin(m); for (let t = 0; t < 120 && !q.over; t += D30) M.step(q, D30); ok(!q.over?.stars, `${m.id}: hands off is not enough`);
}
{ let all = M.keep({}, 'x', { stars: 2, n: 300 }); ok(all.x.s === 2, 'first'); ok(M.keep(all, 'x', { stars: 1, n: 1 }) === all, 'worse is not kept'); all = M.keep(all, 'x', { stars: 3, n: 50, less: true }); ok(all.x.s === 3, 'better is kept'); ok(M.keep(all, 'x', { stars: 3, n: 40, less: true }).x.n === 40, 'faster is kept'); ok(M.keep(all, 'x', { stars: 0 }) === all, 'nothing is not kept'); }
console.log(`${bad ? '✗' : '✓'} missions: ${n - bad}/${n}`); process.exit(bad ? 1 : 0);
