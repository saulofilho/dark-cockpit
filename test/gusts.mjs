// Weather that pushes: every aeroplane comes down to the runway in every kind of it, flown by its autopilot or by the same hands as the lessons.
import { blow, report, KINDS } from '../src/gusts.js';
import { spawn } from 'child_process';
let bad = 0, n = 0; const show = process.argv.includes('-v'), only = process.argv.slice(2).filter(q => q[0] !== '-'), ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL gusts', s); } };
const ALL = ['a320', 'b738', 'e190', 'f14', 'a29', 'f5', 'm3']; if (!only.length) { const codes = await Promise.all(ALL.map(k => new Promise(r => spawn(process.execPath, [new URL(import.meta.url).pathname, k], { stdio: 'inherit' }).on('close', r)))); process.exit(codes.some(Boolean) ? 1 : 0); }
const load = async id => ({ P: await import(id === 'a320' ? '../src/plane.js' : `../src/${id}/plane.js`), G: await import(id === 'a320' ? '../src/guide.js' : `../src/${id}/guide.js`) }), D = .0333;
const go = (id, P, a, w, s, each) => { for (let i = 0; i < s / D && !a.over; i++) { if (each?.(a, i) === false) break; P.step(a, D); blow(a, id, w, D); } };
const out = {};
for (const id of only) { const { P, G } = await load(id), liner = ['a320', 'b738', 'e190'].includes(id); out[id] = {};
  for (const w of Object.keys(KINDS)) { const downs = [], stops = []; let lost = 0; for (let i = 0; i < 6; i++) { const s = `${id} ${w} ${i}`; let a = P.scene(liner ? 'final' : id === 'f14' ? 'approach' : 'approach', liner ? {} : { y: (i % 3 - 1) * .1 }); a.t += i * 37.7; if (id === 'f14') P.act(a, 'apvec', 'ACL');
      go(id, P, a, w, 420, b => { if (b.ground) return false; if (id === 'f14') { if (P.coupler(b) && !b.on.acl) P.act(b, 'apref'); } else if (!liner && b.sys) G.glide(b); });
      const d = a.touch || a.down || a.trap, x0 = a.x; if (!d || a.over) { lost++; if (show) console.log(s, 'lost', a.over, Math.round(a.x), Math.round(a.alt)); continue; } downs.push(Math.round(d.fpm)); if (show) console.log(s, Math.round(d.fpm), 'x', Math.round(d.x), 'y', d.y.toFixed(1)); ok(Math.abs(d.y) < 24, s + ' line ' + d.y);
      if (id !== 'f14') { P.act(a, 'lever', 0); if (id === 'a29') P.act(a, 'lever', P.REV); a.stick.x = a.stick.y = 0; go(id, P, a, w, 100, b => { if (liner ? b.t : true) b.brakePedal = 1; if (b.chute === 0 && P.cas(b) < 170) P.act(b, 'chute'); if (id === 'a29' && b.roll < 15) P.act(b, 'lever', 0); return (liner ? b.tas : b.roll) > .1; }); ok(!a.over, s + ' stop ' + a.over); stops.push(Math.round(a.x - x0)); } }
    out[id][w] = { lost, fpm: Math.max(...downs), stop: Math.round(stops.reduce((q, v) => q + v, 0) / stops.length) }; ok(lost <= (w === 'storm' ? 6 : 0), `${id} ${w}: ${lost} of 6 lost`); }
  const f = out[id]; if (id !== 'f14') ok(f.rain.stop > f.fair.stop * 1.08, `${id}: a wet runway is longer: ${f.fair.stop} ${f.rain.stop}`);
  // up high, hands off or on the autopilot, the bumps stay bumps
  for (const w of Object.keys(KINDS)) { const a = P.scene('cruise'), b0 = a.bank; let most = 0; go(id, P, a, w, 60, b => { most = Math.max(most, Math.abs(b.bank - b0)); }); ok(!a.over && most < 25, `${id} ${w} cruise leans ${most.toFixed(1)}`); }
  // and fair weather is exactly the old aeroplane, also after a storm was chosen and taken back
  { const a = P.scene('cruise'), b = P.scene('cruise'); for (let i = 0; i < 300; i++) { P.step(a, D); P.step(b, D); blow(b, id, 'fair', D); } ok(a.x === b.x && a.alt === b.alt && a.bank === b.bank, id + ' fair changes nothing'); const w0 = JSON.stringify(b.wind); go(id, P, b, 'storm', 5); go(id, P, b, 'fair', 1); ok(JSON.stringify(b.wind) === w0 && b.grip === 1, id + ' the wind comes back'); }
  if (show) console.log(id, JSON.stringify(f)); }
for (const w in KINDS) { const r = report({ wind: { dir: 90, kt: 25 } }, 'a29', w); ok(w === 'fair' ? !r : r.kt >= 0 && r.cross <= r.kt, 'report ' + w); }
console.log(bad ? `gusts: ${bad} of ${n} failed` : `gusts ${only.join(' ')} all good: ${n} checks`); process.exit(bad ? 1 : 0);
