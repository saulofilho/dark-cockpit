// media/replay.gif: an F-14 comes down to the ship, from the side and then from behind.   node tools/replay.mjs
import { spawnSync } from 'child_process';
import * as D from '../src/debrief.js';
import { stage } from '../src/replay.js';
import * as P from '../src/f14/plane.js';
const a = P.scene('approach'), note = D.recorder('f14', P); let q = null; P.act(a, 'apvec', 'ACL'); for (let i = 0; i < 27000 && !q; i++) { if (!a.ground) { if (P.coupler(a) && !a.on.acl && !a.quit) P.act(a, 'apref'); } else P.act(a, 'lever', 0); P.step(a, .0333); q = note(a); }
const S = stage(q, P, { hour: 'dusk', weather: 'fair' }), fr = []; for (const v of ['side', 'back']) for (let s = S.touch - 5.4; s < S.touch + 3.2; s += .1) fr.push(Buffer.from(S.frame(s, v).o.buffer));
const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '288x162', '-r', '10', '-i', '-', '-vf', 'scale=576:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none', '-loop', '0', new URL('../media/replay.gif', import.meta.url).pathname], { input: Buffer.concat(fr), maxBuffer: 1 << 28 }); if (r.status) { console.error(String(r.stderr)); process.exit(1); }
