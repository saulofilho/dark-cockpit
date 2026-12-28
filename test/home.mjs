// The entrance: every aeroplane is there, the counts are right, both languages, no holes in the pictures.
import { readFileSync } from 'fs';
import { px, W } from '../src/gfx.js';
import { FLEET, TEXT } from '../src/fleet.js';
import * as H from '../src/home.js';
import { portrait, PLACES, SW, SH } from '../src/portraits.js';
let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL home', s); } }, two = (v, s) => ok(v.length === 2 && v.every(q => q && q.length), s);
// no holes, and a real picture
const drawn = id => { const o = portrait(id); ok(o.length === SW * SH && o.every(c => c >>> 24 === 255), id + ' picture'); ok(new Set(o).size > 60, id + ' has colours'); };
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), known = [...main.match(/PLANES = (\[\[.*?\]\])/)[1].matchAll(/\['(\w+)',/g)].map(m => m[1]), list = FLEET.flatMap(f => f.list);
ok(known.join() === list.map(f => f[0]).join(), 'the same aeroplanes as the simulator: ' + known); FLEET.forEach(f => two(f.title, 'title'));
for (const [id, name, line, all] of list) { two(line, id); ok(name, id + ' name'); const G = await import(id === 'a320' ? '../src/guide.js' : `../src/${id}/guide.js`); ok(G.CHAPTERS.length === all, `${id} has ${G.CHAPTERS.length} chapters, not ${all}`); drawn(id); }
for (const k in TEXT) if (k === 'ways') TEXT.ways.forEach(w => w.forEach(v => two(v, 'ways'))); else two(TEXT[k], k);
H.paint(); for (const L of [0, 1]) for (let p = 0; p <= 3; p += .25) { H.doorway(p, p, L); let holes = 0; for (let y = 0; y < H.VH; y++) for (let x = 0; x < H.VW; x++) if (!px[y * W + x]) holes++; ok(!holes, `door ${p}: ${holes} holes`); }
{ const C = await import('../src/captain.js'); for (const still of [true, false]) for (let t = 0; t <= C.LONG; t += .2) { px.fill(0); C.captain(t, { name: 'F-5E TIGER II', still }); let holes = 0; for (let y = 0; y < C.CH; y++) for (let x = 0; x < C.CW; x++) if (!px[y * W + x]) holes++; ok(!holes, `captain ${t.toFixed(1)}: ${holes} holes`); } }
{ const { EXTRA, CHART } = await import('../src/fleet.js'); for (const k in CHART) two(CHART[k], 'chart ' + k); for (const k in EXTRA) two(EXTRA[k], 'extra ' + k); drawn('ufo'); ok(PLACES.length === list.length + 1, 'a picture for everyone'); }
console.log(bad ? `home: ${bad} of ${n} failed` : `home all good: ${n} checks`); process.exit(bad ? 1 : 0);
