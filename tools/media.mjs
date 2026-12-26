// Draws the pictures of the README without a browser: node tools/media.mjs (needs ffmpeg)
import { spawnSync } from 'node:child_process';
import * as P from '../src/plane.js';
import * as N from '../src/panel.js';
import { px, W } from '../src/gfx.js';
const dir = new URL('../media/', import.meta.url).pathname, crop = (x, y, w, h, k = 1) => { const o = new Uint32Array(w * k * h * k); for (let j = 0; j < h * k; j++) for (let i = 0; i < w * k; i++) o[j * w * k + i] = px[(y + (j / k | 0)) * W + x + (i / k | 0)]; return Buffer.from(o.buffer); };
const ff = (input, size, args, out) => { const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', size, '-r', '12', '-i', '-', ...args, dir + out], { input, maxBuffer: 1e9 }); if (r.status) throw new Error(String(r.stderr)); };
N.paint(); let a = P.run(P.scene('final'), 8); const ui = { mode: 'ARC', range: 20, page: null, now: 0 }; N.draw(a, ui); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel.png');
// the cover, and the captain who says hello
{ const E = await import('../src/captain.js'), fr = []; E.captain(1.6, { still: true }); ff(crop(0, 0, 300, 158, 4), '1200x632', ['-frames:v', '1', '-vf', 'crop=1200:630:0:0'], 'cover.png'); for (let i = 0; i < 40; i++) { E.captain(i / 12, { name: 'BOEING 737-800' }); fr.push(crop(0, 0, 300, 168, 2)); } ff(Buffer.concat(fr), '600x336', ['-vf', 'split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle'], 'captain.gif'); }
// from interception to the ground, eight times faster than life
a = P.scene('approach'); const f = []; let t = 0; for (let i = 0; i < 400 && !(a.ground && P.cas(a) < 60); i++) { if (t >= 85 && a.flapLever < 2) P.act(a, 'flaps', 2); if (t >= 115 && !a.gearDown) { P.act(a, 'gear', 1); P.act(a, 'flaps', 3); } if (t >= 135 && a.flapLever < 4) P.act(a, 'flaps', 4); const far = P.ra(a) > 1200 && t > 150 || t < 60; const s = far ? 2.4 : 1.1; P.run(a, s); t += s; ui.now = t; ui.range = 20; N.draw(a, ui); f.push(crop(44, 226, 444, 226, 2)); }
console.log('frames', f.length); ff(Buffer.concat(f), '888x452', ['-vf', 'split[a][b];[a]palettegen=max_colors=48:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle'], 'approach.gif');
// the ceiling, with everything normal: dark
a = P.run(P.scene('final'), 8); N.draw(a, { ...ui, over: true }); ff(Buffer.from(N.top.buffer), `${W}x${N.OH}`, ['-frames:v', '1', '-vf', 'crop=900:650:230:0'], 'overhead.png');
// the 737, on final
{ const Q = await import('../src/b738/plane.js'), M = await import('../src/b738/panel.js'); M.paint(); M.draw(Q.run(Q.scene('final'), 8), { mode: 'MAP', range: 20, page: null, now: 0 }); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel-737.png'); ff(Buffer.from(M.top.buffer), `${W}x${M.OH}`, ['-frames:v', '1', '-vf', 'crop=904:650:228:0'], 'overhead-737.png'); }
// the E190, on final
{ const Q = await import('../src/e190/plane.js'), M = await import('../src/e190/panel.js'); M.paint(); M.draw(Q.run(Q.scene('final'), 8), { mode: 'MAP', range: 20, page: null, now: 0 }); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel-190.png'); ff(Buffer.from(M.top.buffer), `${W}x${M.OH}`, ['-frames:v', '1', '-vf', 'crop=904:650:228:0'], 'overhead-190.png'); }
// the F-14, in the groove
{ const Q = await import('../src/f14/plane.js'), M = await import('../src/f14/panel.js'); M.paint(); M.draw(Q.run(Q.scene('groove'), 22), { now: 0 }); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel-f14.png'); }
// the back seat of the F-14, with five aeroplanes on the map
{ const Q = await import('../src/rio/plane.js'), M = await import('../src/rio/panel.js'); M.paint(); const b = Q.run(Q.scene('crowd'), 20); b.tid.hook = { k: 'trk', id: 'C' }; M.draw(b, { now: 0 }); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel-rio.png'); }
// the A-29, on short final
{ const Q = await import('../src/a29/plane.js'), M = await import('../src/a29/panel.js'); M.paint(); M.draw(Q.run(Q.scene('final'), 50), { now: 0 }); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel-a29.png'); }
// the F-5E, on short final
{ const Q = await import('../src/f5/plane.js'), M = await import('../src/f5/panel.js'); M.paint(); M.draw(Q.run(Q.scene('final'), 20), { now: 0 }); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel-f5.png'); }
// the Mirage III, on short final
{ const Q = await import('../src/m3/plane.js'), M = await import('../src/m3/panel.js'); M.paint(); M.draw(Q.run(Q.scene('final'), 18), { now: 0 }); ff(crop(0, 0, W, 985), `${W}x985`, ['-frames:v', '1'], 'panel-m3.png'); }
// the entrance: the door opens
{ const E = await import('../src/home.js'), fr = []; E.paint(); for (let i = 0; i < 48; i++) { const s = Math.max(0, i / 12 - .6); E.doorway(s < .45 ? s / .45 : s < .95 ? 1 + (s - .45) / .5 : Math.min(3, 2 + (s - .95) / 1.1), s, 0); fr.push(crop(200, 0, 720, 460)); } ff(Buffer.concat(fr), '720x460', ['-vf', 'split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none:diff_mode=rectangle'], 'door.gif'); }
