// Looking over the wing: the eyes turn with the aeroplane, the picture has no holes, and what you circle stays in sight.
import * as P from '../src/a29/plane.js';
import * as N from '../src/a29/panel.js';
import * as M from '../src/a29/missions.js';
import { gaze, lift, TURN, EY } from '../src/a29/side.js';
import * as A from '../src/world.js';
import { px, W } from '../src/gfx.js';
let n = 0, bad = 0; const ok = (v, s) => { n++; if (!v) { bad++; console.error('  ✗ side:', s); } }, near = (a, b, e = .2) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180) < e;
for (const s of [-1, 1]) for (const hdg of [0, 95, 270]) { const g = gaze({ hdg, pitch: 0, bank: 0 }, s); ok(near(g.hdg, hdg + s * TURN) && near(g.pitch, 0) && near(g.bank, 0), 'level ' + hdg); const k = gaze({ hdg, pitch: 0, bank: s * 40 }, s); ok(k.pitch < -38 && k.pitch > -41, 'the low wing points at the ground'); ok(gaze({ hdg, pitch: 0, bank: -s * 40 }, s).pitch > 38, 'the high wing at the sky'); }
ok(gaze({ hdg: 0, pitch: 20, bank: 0 }, 1).bank > 15 && gaze({ hdg: 0, pitch: 20, bank: 0 }, -1).bank < -15, 'nose up tilts the horizon');
for (const bank of [90, -90, 180]) for (const pitch of [-90, 0, 90]) ok(Object.values(gaze({ hdg: 10, pitch, bank }, 1)).every(isFinite), 'never lost');
N.paint(); const ui = { range: 10, page: null, now: 1, mode: '' }, holes = () => { let h = 0; for (let i = 0; i < px.length; i += 7) if (px[i] >>> 24 < 254) h++; return h; };
N.draw(P.scene('final'), ui); const front = px.slice(); for (const scene of ['final', 'cruise', 'lineup', 'janeiro']) for (const [hour, weather] of [['day', 'fair'], ['night', 'storm'], ['dusk', 'fog'], ['dawn', 'rain']]) for (const side of [-1, 1]) for (const bank of [0, 35, -120]) { Object.assign(A.sky, { hour, weather }); const a = P.scene(scene); a.bank = bank; px.fill(0); N.draw(a, { ...ui, side }); ok(!holes(), `${scene} ${hour} ${weather} ${side} ${bank}`); }
Object.assign(A.sky, { hour: 'day', weather: 'fair' }); N.draw(P.scene('final'), ui); ok(front.every((v, i) => v === px[i]), 'the panel is the same afterwards');
// around the Christ, looking left: the statue is on the screen almost all the time
{ const r = M.begin(M.MISSIONS[0]); r.demo = true; let all = 0, see = 0; for (let t = 0; t < 300 && !r.over; t += 1 / 30) { M.show(r); P.step(r.a, 1 / 30); M.tick(r, 1 / 30); if (!r.s.go || r.over) continue; const a = r.a, g = gaze(a, -1), c = r.m.mark(a, r.s), b = ((Math.atan2(c.x - a.x, c.y - a.y) / P.RAD - g.hdg + 540) % 360 + 360) % 360 - 180, y = EY + lift(g) + g.pitch * 8, x = W / 2 + Math.tan(b * P.RAD) * 458; all++; if (Math.abs(b) < 80 && x > 0 && x < W && y > 0 && y < 700) see++; } ok(see / all > .9, 'the Christ stays in the window: ' + Math.round(see / all * 100) + '%'); }
console.log(`${bad ? '✗' : '✓'} side: ${n - bad}/${n}`); process.exit(bad ? 1 : 0);
