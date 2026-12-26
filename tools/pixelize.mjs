// Turns a photo into the small picture of the intro: node tools/pixelize.mjs photo.webp (needs ffmpeg). 300 pixels wide, true colour, no dither, nothing redrawn.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const w = 300, h = 222, r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', process.argv[2], '-vf', `scale=${w}:${h}:flags=area,eq=gamma=1.1:saturation=1.08,unsharp=3:3:0.6`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 }); if (r.status) throw new Error(String(r.stderr));
writeFileSync(new URL('../src/photo.js', import.meta.url), `// Made by tools/pixelize.mjs: red, green and blue for each pixel, in base64.\nexport const PW = ${w}, PH = ${h};\nexport const DOTS = '${r.stdout.toString('base64')}';\n`); const n = new Set(); for (let i = 0; i < w * h * 3; i += 3) n.add(r.stdout.readUIntBE(i, 3)); console.log(n.size, 'colours');
