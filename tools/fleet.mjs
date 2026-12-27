// media/fleet.png: the nine pictures of the welcome page on one sheet.   node tools/fleet.mjs
import { spawnSync } from 'child_process';
import { portrait, PLACES, SW, SH } from '../src/portraits.js';
const G = 6, w = SW * 3 + G * 4, h = SH * 3 + G * 4, o = new Uint32Array(w * h).fill(0xff1a1412);
PLACES.forEach((id, i) => { const p = portrait(id), X = G + (i % 3) * (SW + G), Y = G + (i / 3 | 0) * (SH + G); for (let y = 0; y < SH; y++) o.set(p.subarray(y * SW, (y + 1) * SW), (Y + y) * w + X); });
const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', 'scale=iw*2:-1:flags=neighbor', '-frames:v', '1', new URL('../media/fleet.png', import.meta.url).pathname], { input: Buffer.from(o.buffer) }); if (r.status) { console.error(String(r.stderr)); process.exit(1); }
