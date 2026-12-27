// Draws the pictures of the README without a browser: node tools/media.mjs (needs ffmpeg)
import { spawnSync } from 'node:child_process';
import * as P from '../src/plane.js';
import * as N from '../src/panel.js';
import { px, W } from '../src/gfx.js';
const dir = new URL('../media/', import.meta.url).pathname, crop = (x, y, w, h, k = 1) => { const o = new Uint32Array(w * k * h * k); for (let j = 0; j < h * k; j++) for (let i = 0; i < w * k; i++) o[j * w * k + i] = px[(y + (j / k | 0)) * W + x + (i / k | 0)]; return Buffer.from(o.buffer); };
// an airliner has its windshield on the strip above the panel
const whole = M => Buffer.concat([Buffer.from(M.top.buffer, M.top.byteOffset + W * M.CEIL * 4, W * 236 * 4), crop(0, 0, W, 985)]);
const ff = (input, size, args, out) => { const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', size, '-r', '12', '-i', '-', ...args, dir + out], { input, maxBuffer: 1e9 }); if (r.status) throw new Error(String(r.stderr)); };
N.paint(); let a = P.run(P.scene('final'), 8); const ui = { mode: 'ARC', range: 20, page: null, now: 0 }; N.draw(a, { ...ui, over: true }); ff(whole(N), `${W}x1221`, ['-frames:v', '1'], 'panel.png');
// the cover, and the captain who says hello
{ const E = await import('../src/captain.js'), fr = []; E.captain(1.6, { still: true }); ff(crop(0, 0, 300, 158, 4), '1200x632', ['-frames:v', '1', '-vf', 'crop=1200:630:0:0'], 'cover.png'); for (let i = 0; i < 40; i++) { E.captain(i / 12, { name: 'BOEING 737-800' }); fr.push(crop(0, 0, 300, 168, 2)); } ff(Buffer.concat(fr), '600x336', ['-vf', 'split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle'], 'captain.gif'); }
// from interception to the ground, eight times faster than life
a = P.scene('approach'); const f = []; let t = 0; for (let i = 0; i < 400 && !(a.ground && P.cas(a) < 60); i++) { if (t >= 85 && a.flapLever < 2) P.act(a, 'flaps', 2); if (t >= 115 && !a.gearDown) { P.act(a, 'gear', 1); P.act(a, 'flaps', 3); } if (t >= 135 && a.flapLever < 4) P.act(a, 'flaps', 4); const far = P.ra(a) > 1200 && t > 150 || t < 60; const s = far ? 2.4 : 1.1; P.run(a, s); t += s; ui.now = t; ui.range = 20; N.draw(a, ui); f.push(crop(44, 226, 444, 226, 2)); }
console.log('frames', f.length); ff(Buffer.concat(f), '888x452', ['-vf', 'split[a][b];[a]palettegen=max_colors=48:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle'], 'approach.gif');
// the ceiling, with everything normal: dark
a = P.run(P.scene('final'), 8); N.draw(a, { ...ui, over: true }); ff(Buffer.from(N.top.buffer), `${W}x${N.OH}`, ['-frames:v', '1', '-vf', 'crop=900:650:230:0'], 'overhead.png');
// the 737, on final
{ const Q = await import('../src/b738/plane.js'), M = await import('../src/b738/panel.js'); M.paint(); M.draw(Q.run(Q.scene('final'), 8), { mode: 'MAP', range: 20, page: null, now: 0, over: true }); ff(whole(M), `${W}x1221`, ['-frames:v', '1'], 'panel-737.png'); ff(Buffer.from(M.top.buffer), `${W}x${M.OH}`, ['-frames:v', '1', '-vf', 'crop=904:650:228:0'], 'overhead-737.png'); }
// the E190, on final
{ const Q = await import('../src/e190/plane.js'), M = await import('../src/e190/panel.js'); M.paint(); M.draw(Q.run(Q.scene('final'), 8), { mode: 'MAP', range: 20, page: null, now: 0, over: true }); ff(whole(M), `${W}x1221`, ['-frames:v', '1'], 'panel-190.png'); ff(Buffer.from(M.top.buffer), `${W}x${M.OH}`, ['-frames:v', '1', '-vf', 'crop=904:650:228:0'], 'overhead-190.png'); }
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

// the same world at other hours and in other weather, and two drawings of the book
{ const S = await import('../src/world.js'), out = new Uint32Array(1360 * 600), put = (src, at, sx, sy, x, y) => { for (let j = 0; j < 298; j++) out.set(src.subarray((at + sy + j) * W + sx, (at + sy + j) * W + sx + 678), (y + j) * 1360 + x); };
  const shot = async (id, scene, sec, hour, weather, x, y, sx, sy) => { const Q = await import(`../src/${id}plane.js`), M = await import(`../src/${id}panel.js`); Object.assign(S.sky, { hour, weather }); M.paint(); M.draw(Q.run(Q.scene(scene), sec), { mode: id ? 'MAP' : 'ARC', range: 20, page: null, now: 0, over: true }); if (M.CEIL) { const both = new Uint32Array(W * 700); both.set(M.top.subarray(W * M.CEIL, W * (M.CEIL + 236))); both.set(px.subarray(0, W * 464), W * 236); put(both, 0, sx, sy, x, y); } else put(px, 0, sx, sy, x, y); };
  await shot('', 'final', 8, 'dusk', 'cloudy', 0, 0, 341, 0); await shot('b738/', 'takeoff', 1, 'night', 'fair', 682, 0, 341, 0); await shot('a29/', 'final', 40, 'day', 'rain', 0, 302, 341, 20); await shot('f14/', 'groove', 20, 'dawn', 'fair', 682, 302, 341, 20); Object.assign(S.sky, { hour: 'day', weather: 'fair' });
  ff(Buffer.from(out.buffer), '1360x600', ['-frames:v', '1'], 'sky.png');
  const { spreads } = await import('../src/book.js'), kit = (await import('../src/a29/kit.js')).default, all = Object.fromEntries(spreads(kit, 0).map(q => [q[0], q])), A = all.c2[2][0].pic, B = all.c5[2][0].pic, D = all.c2[3][0].pic, sheet = new Uint32Array(672 * 336).fill(0xffc4dee8), lay = (q, x, y) => { for (let j = 0; j < q.h; j++) sheet.set(q.o.subarray(j * q.w, (j + 1) * q.w), (y + j) * 672 + x); }; lay(A, 10, 10); lay(D, 10, 198); lay(B, 342, 72); ff(Buffer.from(sheet.buffer), '672x336', ['-frames:v', '1', '-vf', 'scale=1344:-1:flags=neighbor'], 'book.png'); }
// the landing, explained: the same approach flown well and flown badly
{ const D = await import('../src/debrief.js'), P9 = await import('../src/a29/plane.js'), G9 = await import('../src/a29/guide.js'); const tell = wild => { const a = P9.scene('approach'), note = D.recorder('a29', P9); let q = null; for (let i = 0; i < 24000 && !q; i++) { if (!a.ground) { G9.glide(a); if (wild) a.stick.y += Math.sin(a.t / 6) * .5; } else { a.stick.x = a.stick.y = 0; a.lever = 0; a.brakePedal = 1; } P9.step(a, .0333); q = note(a); } return D.draw(q, P9, 0).o; };
  const [x, y] = [tell(false), tell(true)], w = D.DW * 2 + 12, o = new Uint32Array(w * D.DH).fill(0xff14100e); for (let j = 0; j < D.DH; j++) { o.set(x.subarray(j * D.DW, (j + 1) * D.DW), j * w); o.set(y.subarray(j * D.DW, (j + 1) * D.DW), j * w + D.DW + 12); } ff(Buffer.from(o.buffer), `${w}x${D.DH}`, ['-frames:v', '1', '-vf', 'scale=iw*2:-1:flags=neighbor'], 'landing.png'); }
