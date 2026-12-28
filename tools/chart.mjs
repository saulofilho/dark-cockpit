// media/chart.png: one moment over the map for the welcome page. media/chart.gif: the tour around the Sugarloaf.   node tools/chart.mjs
import { spawnSync } from 'child_process';
import * as C from '../src/chart/craft.js';
import * as D from '../src/chart/draw.js';
import { floor } from '../src/chart/land.js';
const FAR = { a29: 30 }, out = n => new URL('../media/' + n, import.meta.url).pathname, ff = (b, w, h, args, n) => { const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', '10', '-i', '-', ...args, out(n)], { input: b, maxBuffer: 1 << 28 }); if (r.status) { console.error(String(r.stderr)); process.exit(1); } };
function shot(a, W, H, l, c) { const d = 30, r = c.hdg * C.RAD; c = { ...c, f: W * .8, x: a.x - Math.sin(r) * d, y: a.y - Math.cos(r) * d, z: a.z + d * .24 }; a.floor = floor(a.x, a.y); const o = new Uint32Array(W * H); D.scene(o, W, H, c, l, a.t); D.things(o, W, H, c, l, a.t); D.plane(o, W, H, c, a, l, d); return Buffer.from(o.buffer); }
{ const a = C.make('a29', 'bay'); Object.assign(a, { x: 5000, y: -5300, z: 330, hdg: 322, bank: -12, thr: .5 }); ff(shot(a, 640, 280, D.look('paper'), { hdg: 326, roll: -4, pit: -5 }), 640, 280, ['-frames:v', '1'], 'chart.png'); }
const a = C.make('a29', 'bay'), fr = [], c = { hdg: a.hdg, roll: 0, pit: -5 }; a.tour = true; for (let i = 0; i < 30 * 41; i++) { C.step(a, 1 / 30); c.hdg = a.hdg - C.wrap(a.hdg - c.hdg) * .92; c.roll += (a.bank * .32 - c.roll) * .08; c.pit += (C.clamp(a.gamma * .55, -16, 14) - 5 - c.pit) * .08; if (i > 30 * 26 && i % 4 === 0) fr.push(shot(a, 400, 225, D.look('paper'), c)); }
ff(Buffer.concat(fr), 400, 225, ['-vf', 'scale=800:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=48[p];[b][p]paletteuse=dither=none', '-loop', '0'], 'chart.gif');
