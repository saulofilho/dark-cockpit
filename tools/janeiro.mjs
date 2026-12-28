// media/janeiro.png: Rio through the canopy of the A-29, with Botafogo and Sugarloaf ahead. Needs ffmpeg.
import { spawnSync } from 'child_process';
import * as P from '../src/a29/plane.js';
import * as R from '../src/a29/rio.js';
import * as N from '../src/a29/panel.js';
import * as A from '../src/world.js';
import { px, W, H } from '../src/gfx.js';
export function shot(file, o, air = {}, rows = 740) { const a = P.scene('cruise'); Object.assign(A.sky, { hour: 'day', weather: 'fair' }, air); R.start(a, 'sdu20'); a.ap = false; a.lat = a.ver = ''; Object.assign(a, o); a.field = R.choose(a); a.floor = R.ground(a.x, a.y); N.draw(a, { range: 10, page: null, now: 1, mode: '' }); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', `crop=${W}:${rows}:0:0`, '-frames:v', '1', file], { input: Buffer.from(px.buffer, 0, W * H * 4) }); }
N.paint(); const c = R.ROUTE[1], s = R.ROUTE[0], v = { ground: false, tas: 88, gear: 0, gearLever: 0, flap: 0, flapLever: 0 };
if (process.argv[2]) { const d = process.argv[2], g = R.end('gig10'), u = R.end('sdu20'); const at = (e, m, h) => ({ ...v, x: e.x - e.ux * m, y: e.y - e.uy * m, hdg: e.hdg, alt: h, pitch: 2, gamma: -3, alpha: 5, gear: 1, flap: 1 });
  shot(d + '/n.png', at(g, 1500, 95), { hour: 'night' }, 420); shot(d + '/r.png', at(u, 1500, 88), { weather: 'rain' }, 420); shot(d + '/f.png', at(u, 500, 36), { weather: 'fog' }, 420); shot(d + '/s.png', { ...v, x: s.x + 900, y: s.y - 3200, hdg: 318, alt: 520, bank: 24, pitch: 3 }, {}, 420); }
else shot(new URL('../media/janeiro.png', import.meta.url).pathname, { ...v, x: s.x + 1500, y: s.y + 300, hdg: 262, alt: 560, bank: -8, pitch: 2 });
// media/cabin.png: the third ring of the race along the beaches, over Copacabana
if (!process.argv[2]) { const M = await import('../src/a29/missions.js'), r = M.begin(M.MISSIONS[1]), a = r.a; r.demo = true; while (r.s.i < 2 || Math.hypot(a.x - a.goal.x, a.y - a.goal.y) > 620) { M.show(r); P.step(a, 1 / 30); M.tick(r, 1 / 30); } Object.assign(A.sky, { hour: 'day', weather: 'fair' }); N.draw(a, { range: 10, page: null, now: 1, mode: '' }); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', `crop=${W}:740:0:0`, '-frames:v', '1', new URL('../media/cabin.png', import.meta.url).pathname], { input: Buffer.from(px.buffer, 0, W * H * 4) }); }
// media/side.png: around the Christ, looking left
if (!process.argv[2]) { const M = await import('../src/a29/missions.js'), r = M.begin(M.MISSIONS[0]), a = r.a; r.demo = true; while ((r.s.t || 0) < 70) { M.show(r); P.step(a, 1 / 30); M.tick(r, 1 / 30); } a.goal = null; N.draw(a, { range: 10, page: null, now: 1, mode: '', side: -1 }); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-frames:v', '1', new URL('../media/side.png', import.meta.url).pathname], { input: Buffer.from(px.buffer, 0, W * H * 4) }); }
