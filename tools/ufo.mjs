// The saucer borrows a cow, as a small film: node tools/ufo.mjs (needs ffmpeg)
import { spawnSync } from 'node:child_process';
import * as U from '../src/ufo/craft.js';
import * as V from '../src/ufo/view.js';
import { px, W } from '../src/gfx.js';
const a = Object.assign(U.make(), { core: true, warm: 1, h: 80, x: 420, z: 760, hdg: 348 }), fr = [];
for (let i = 0; i < 66; i++) { if (i === 8) U.act(a, 'beam'); if (i > 7) for (let k = 0; k < 4; k++) U.step(a, .031); V.draw(a, { out: true, now: i / 12 }); const f = new Uint32Array(V.VW * V.VH); for (let y = 0; y < V.VH; y++) f.set(px.subarray(y * W, y * W + V.VW), y * V.VW); fr.push(Buffer.from(f.buffer)); }
const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '640x400', '-r', '12', '-i', '-', '-vf', 'split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', new URL('../media/ufo.gif', import.meta.url).pathname], { input: Buffer.concat(fr), maxBuffer: 1e9 }); if (r.status) throw new Error(String(r.stderr));
