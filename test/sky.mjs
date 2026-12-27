// The sky: every hour and every weather, in every aeroplane, leaves no hole in the picture. One process for each aeroplane.
import { spawn } from 'child_process';
import { px, W, H } from '../src/gfx.js';
import * as A from '../src/world.js';
const ALL = ['a320', 'b738', 'e190', 'f14', 'rio', 'a29', 'f5', 'm3'], id = process.argv[2]; let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL sky', s); } };
if (!id) { const codes = await Promise.all(ALL.map(k => new Promise(r => spawn(process.execPath, [new URL(import.meta.url).pathname, k], { stdio: 'inherit' }).on('close', r)))); process.exit(codes.some(Boolean) ? 1 : 0); }
{ const kit = (await import(id === 'a320' ? '../src/a320.js' : `../src/${id}/kit.js`)).default, { P, N } = kit; N.paint(); const ui = { mode: kit.map, range: 20, page: null, now: 1, over: true }; for (const hour of A.HOURS) for (const weather of A.WEATHER) for (const s of ['cruise', id === 'f14' ? 'groove' : id === 'rio' ? 'cat' in P.SCENES ? 'cat' : 'climb' : 'final']) { Object.assign(A.sky, { hour, weather }); const a = P.scene(s); px.fill(0); let err = ''; try { N.draw(a, ui); } catch (e) { err = e.stack.slice(0, 300); } ok(!err, `${id} ${hour} ${weather} ${s} ${err}`); let holes = 0; for (let i = 0; i < W * H; i++) if (!px[i]) holes++; if (N.CEIL) for (let i = 0; i < N.top.length; i++) if (!N.top[i]) holes++; ok(!holes, `${id} ${hour} ${weather} ${s}: ${holes} holes`); } }
console.log(bad ? `sky ${id}: ${bad} of ${n} failed` : `sky ${id} all good: ${n} pictures`); process.exit(bad ? 1 : 0);
