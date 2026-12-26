// Turns a photo into the small picture of the intro: node tools/pixelize.mjs photo.webp (needs ffmpeg). 300 pixels wide, 64 colours, nothing redrawn.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const w = 300, h = 222, n = 64, r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', process.argv[2], '-vf', `scale=${w}:${h}:flags=area,eq=gamma=1.12:saturation=1.05,unsharp=3:3:0.7,split[a][b];[a]palettegen=max_colors=${n}:reserve_transparent=0[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 }); if (r.status) throw new Error(String(r.stderr));
const pal = [], ids = new Map(); let s = ''; for (let i = 0; i < w * h * 3; i += 3) { const k = r.stdout.subarray(i, i + 3).toString('hex'); if (!ids.has(k)) { ids.set(k, pal.length); pal.push(k); } s += String.fromCharCode(48 + ids.get(k)); }
writeFileSync(new URL('../src/photo.js', import.meta.url), `// Made by tools/pixelize.mjs: one character for each pixel.\nexport const PW = ${w}, PH = ${h}, PAL = ${JSON.stringify(pal)};\nexport const DOTS = ${JSON.stringify(s)};\n`); console.log(pal.length, 'colours');
