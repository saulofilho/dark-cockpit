// Rio through the A-29's canopy: take off, both airports from both sides, the hills that count, and a picture without holes at any attitude.
import * as P from '../src/a29/plane.js';
import * as R from '../src/a29/rio.js';
import * as N from '../src/a29/panel.js';
import * as D from '../src/debrief.js';
import * as A from '../src/world.js';
import { blow } from '../src/gusts.js';
import { px, W, H } from '../src/gfx.js';
let n = 0, bad = 0; const ok = (v, s) => { n++; if (!v) { bad++; console.error('  ✗ janeiro:', s); } }, DT = 1 / 30, show = process.argv.includes('-v');
// ---- up from Santos Dumont, in every weather
for (const w of ['fair', 'cloudy', 'rain', 'storm', 'fog']) { const a = P.scene('janeiro'); a.park = false; P.act(a, 'lever', 100); let used = 0, t = 0; for (; t < 90 && !a.over && P.ra(a) < 400; t += DT) { a.stick.y = a.ground ? P.cas(a) > 92 ? .6 : 0 : a.gamma < 6 ? .25 : 0; blow(a, 'a29', w, DT); P.step(a, DT); if (a.ground) used = P.along(a); } ok(!a.over && P.ra(a) >= 400 && used < 1200, `take-off ${w}: ${a.over} ${Math.round(used)} m`); if (show) console.log(w, 'off at', Math.round(used)); }
// ---- the autopilot brings it down on all four ends
for (const f of R.ENDS) {
  const a = P.scene('approach'), d = 7 * P.NM, rec = D.recorder('a29', P); R.start(a, f.id); Object.assign(a, { x: f.x - f.ux * d + f.uy * 300, y: f.y - f.uy * d - f.ux * 300, wind: { dir: f.hdg, kt: 5 } }); let q = null, low = 1e9, t = 0;
  for (; t < 500 && !q; t += DT) { if (!a.ground) { P.act(a, 'lever', P.clamp(34 + (P.speeds(a).vapp + 3 - P.cas(a)) * 5, 0, 100)); if (P.along(a) < -400) low = Math.min(low, a.alt - R.ground(a.x, a.y)); if (P.ra(a) < 35) { P.apOff(a); a.stick.y = a.gamma < -1 ? .22 : 0; P.act(a, 'lever', 0); } } else { a.stick.y = 0; P.act(a, 'lever', -20); a.brakePedal = 1; } P.step(a, DT); q = rec(a); }
  if (show) console.log(f.id, a.over, Math.round(low), a.down, P.along(a) | 0); ok(!a.over && a.down && a.field === f && P.along(a) < f.len, `${f.id} lands: ${a.over}`); ok(low > 12, `${f.id} clears the ground: ${Math.round(low)} m`); ok(q && q.path.length > 20 && q.field.len === f.len && D.judge(q, P).rows.length === 5, f.id + ' explained'); ok(Math.abs(a.down?.y) < 8, f.id + ' in the middle ' + a.down?.y);
}
// ---- hills, water and city are not the forest; PULL UP comes first
{ const c = R.ROUTE[1], a = P.scene('hand'); R.start(a, 'sdu20'); Object.assign(a, { x: c.x + 3000, y: c.y, hdg: 270, alt: 450, bank: 0, gamma: 0 }); let up = false; for (let i = 0; i < 1500 && !a.over; i++) { P.step(a, DT); up ||= a.call === 'PULL UP'; } ok(a.over === 'HILL', 'the Christ stands on a hill: ' + a.over); ok(up, 'PULL UP before the hill'); }
{ const a = P.scene('hand'); R.start(a, 'sdu20'); Object.assign(a, { x: 4000, y: -9000, hdg: 120, alt: 300 }); const rec = D.recorder('a29', P); let q = null; for (let i = 0; i < 1500 && !q; i++) { a.stick.y = -.4; P.step(a, DT); q = rec(a); } ok(a.over === 'WATER' && q && !q.film.length, 'the sea: ' + a.over); ok(D.judge(q, P).rows[0][4] === 'end', 'explained'); }
// ---- left is left: eight metres north of a runway that points east
{ const s = D.judge({ id: 'a29', path: [], over: '', down: { fpm: 200, x: 300, y: 8, v: 90, gear: 1 } }, P).rows.at(-1)[2]; ok(/left/.test(s[0]) && /esquerda/.test(s[1]), 'left: ' + s[0]); }
for (const L of [0, 1]) { const s = R.sights(P.scene('janeiro'), L); ok(/Santos Dumont/.test(s) && /Galeão/.test(s) && !/undefined|NaN/.test(s), s); } ok(P.sights(P.scene('cruise'), 0) === '', 'nothing over the forest');
{ const a = P.scene('janeiro'); ok(a.route.length === 5 && a.field.id === 'sdu20' && P.home(a).nm < 1, 'home is Santos Dumont'); }
// ---- the picture
N.paint(); const ui = { range: 10, page: null, now: 1, mode: '' }; let sum = 0, k = 0; const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };   // not the clock: other tests run beside this one
for (const hour of ['day', 'night']) for (const weather of ['fair', 'storm', 'fog']) for (const bank of [0, 30, 90, 180, -135]) for (const pitch of [-60, 0, 35, 80]) { Object.assign(A.sky, { hour, weather }); const a = P.scene('cruise'); R.start(a, 'gig10'); Object.assign(a, { x: 3000, y: -5000, alt: 900, bank, pitch, hdg: 290 }); px.fill(0); const t = cpu(); N.draw(a, ui); sum += cpu() - t; k++; let holes = 0; for (let i = 0; i < W * H; i++) if (!px[i]) holes++; ok(!holes, `${hour} ${weather} bank ${bank} pitch ${pitch}: ${holes} holes`); }
ok(sum / k < 60, 'quick enough: ' + (sum / k).toFixed(1) + ' ms'); console.log(`${bad ? '✗' : '✓'} janeiro: ${n - bad}/${n}, ${(sum / k).toFixed(1)} ms a picture`); process.exit(bad ? 1 : 0);
