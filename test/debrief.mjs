// The landing explained: good ones are praised, spoiled ones get the right advice, and nothing is said when nothing landed.
import * as D from '../src/debrief.js';
let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL debrief', s); } }, DT = .0333, show = process.argv.includes('-v');
for (const id of ['a320', 'b738', 'e190', 'f14', 'a29', 'f5', 'm3']) {
  const at = id === 'a320' ? '../src/' : `../src/${id}/`, P = await import(at + 'plane.js'), G = await import(at + 'guide.js'), liner = ['a320', 'b738', 'e190'].includes(id);
  const fly = (each, max = 900) => { const a = P.scene(liner ? 'final' : 'approach'), note = D.recorder(id, P); let q = null, times = 0; if (id === 'f14') P.act(a, 'apvec', 'ACL');
    for (let i = 0; i < max / DT; i++) { if (!a.ground) { if (id === 'f14') { if (P.coupler(a) && !a.on.acl && !a.quit) P.act(a, 'apref'); } else if (!liner) G.glide(a); each?.(a); } else { if (liner || id !== 'f14') { P.act(a, 'lever', 0); if (id === 'a29') P.act(a, 'lever', a.roll > 15 ? P.REV : 0); } a.stick.x = a.stick.y = 0; if (id !== 'f14') a.brakePedal = 1; if (a.chute === 0 && P.cas(a) < 170) P.act(a, 'chute'); }
      P.step(a, DT); const r = note(a); if (r) { times++; q ||= r; } if (q && times > 0 && i % 200 === 0) break; if (a.over && !q) break; } return { a, q, times, v: q && D.judge(q, P) }; };
  const A = fly(); ok(A.q && A.times === 1, id + ' told once ' + A.times + ' ' + A.a.over + ' x ' + Math.round(A.a.x)); if (!A.q) continue; if (show) console.log(id, A.q.path.length, A.v.rows.map(r => r[1] + ' ' + r[2][1]).join(' | '), '=>', A.v.tip[1]);
  ok(A.q.path.length > 20, id + ' remembers the way ' + A.q.path.length); ok(A.v.rows.length >= 4, id + ' rows ' + A.v.rows.length); ok(A.v.rows.every(r => r[1] < 2), id + ' a good landing is not scolded: ' + A.v.rows.filter(r => r[1] > 1).map(r => r[2][0]));
  for (const L of [0, 1]) { const p = D.draw(A.q, P, L); ok(p.o.length === D.DW * D.DH && p.o.every(c => c >>> 24 === 255) && new Set(p.o).size > 8, id + ' picture'); }
  // the same flight, spoiled on paper: each fault must be named first
  const spoil = (f, g) => { const q = structuredClone(A.q); q.path.forEach(f || (() => {})); if (g) g(q.down); return D.judge(q, P); }, has = (v, s) => v.tip[0].includes(s) && !v.good;
  ok(has(spoil(p => { p.v = p.want - 14; }), 'speed starts to drop'), id + ' slow'); ok(has(spoil(p => { p.v = p.want + 25; }), 'power back earlier'), id + ' fast'); ok(has(spoil(p => { p.v = p.want; p.h += p.d * .025 / .3048; }), 'Start down earlier'), id + ' high'); ok(has(spoil(p => { p.v = p.want; p.h -= p.d * .02 / .3048; }), 'stop going down'), id + ' low');
  const clean = p => { p.v = p.want; p.h = Math.tan(D.road(id, P).slope / 57.2958) * p.d / .3048; }; const S = spoil(clean, d => { d.fpm = id === 'f14' ? 600 : 200; d.x = id === 'f14' ? 70 : 400; d.y = 0; d.wire = id === 'f14' ? 3 : undefined; }); ok(S.good, id + ' perfect is praised: ' + S.tip[0]);
  if (id !== 'f14') { ok(has(spoil(clean, d => { d.fpm = 800; d.x = 400; d.y = 0; }), 'Raise the nose'), id + ' hard'); ok(has(spoil(clean, d => { d.fpm = 200; d.x = D.road(id, P).len * .6; d.y = 0; }), 'floats'), id + ' long'); ok(has(spoil(clean, d => { d.fpm = 200; d.x = 400; d.y = 15; }), 'centre line'), id + ' side'); }
  // broken: pushed into the ground on the way
  if (!liner) { const B = fly(a => { if (a.x > -1500) { if (id === 'f14' && !a.quit) { a.quit = true; if (a.on.acl) P.act(a, 'apref'); } a.stick.y = -1; } }); ok(B.a.over && B.q?.over && B.v.rows[0][1] === 2, id + ' broken is explained ' + B.a.over + ' ' + !!B.q); if (show && B.v) console.log('   ', B.a.over, B.v.rows[0][2][1], B.v.tip[1]); D.draw(B.q, P, 0); }
  // taking off and cruising say nothing
  for (const s of ['cruise', liner ? 'takeoff' : id === 'f14' ? 'cat' : 'lineup']) { const a = P.scene(s), note = D.recorder(id, P); let said = 0; for (let i = 0; i < 40 / DT; i++) { P.step(a, DT); if (note(a)) said++; } ok(!said, id + ' silent in ' + s); }
}
console.log(bad ? `debrief: ${bad} of ${n} failed` : `debrief all good: ${n} checks`); process.exit(bad ? 1 : 0);
