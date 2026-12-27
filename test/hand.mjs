// A person at the keyboard, not a computer: late by a third of a second, only arrow keys or a thumb on the pad, never exact.
// Usage: node test/hand.mjs [aeroplane] [-v]   (WEATHER=rain in front: the same lessons, blown about)
import { spawn } from 'child_process';
import * as T from '../src/touch.js';
import { blow } from '../src/gusts.js';
const raw = process.env.RAW, ease = raw ? (v, to) => to : T.ease, fine = raw ? v => v : T.fine, unfine = v => Math.sign(v) * Math.abs(v) ** (raw ? 1 : 1 / 1.6);
const ALL = ['a320', 'b738', 'e190', 'f14', 'rio', 'a29', 'f5', 'm3'], id = process.argv[2], loud = process.argv.includes('-v');
if (!ALL.includes(id)) { const codes = await Promise.all(ALL.map(k => new Promise(r => spawn(process.execPath, [new URL(import.meta.url).pathname, k, ...(loud ? ['-v'] : [])], { stdio: 'inherit' }).on('close', r)))); process.exit(codes.some(Boolean) ? 1 : 0); }
const kit = (await import(id === 'a320' ? '../src/a320.js' : `../src/${id}/kit.js`)).default, { P, G } = kit, DT = 1 / 30, LATE = .3, BEAT = .4;
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// How long to hold a key, out of one beat, to get a push of a given strength: a person learns this in a minute.
const FEEL = [...Array(20)].map((_, i) => { let v = 0, sum = 0; for (let t = 0; t < BEAT; t += DT) { v = ease(v, t < (i + 1) * BEAT / 20 ? 1 : 0, DT); sum += v * DT / BEAT; } return sum; });
const press = w => { const k = FEEL.findIndex(v => v >= w); return k < 0 ? BEAT : (k + 1) * BEAT / 20; };
// What the person wants is seen late, and done with taps of a key or with a thumb that is a little off. Whoever swings from side to side starts to push less.
function hand(kind, r) {
  const past = []; let beat = 9, now = [0, 0], tap = [0, 0], v = [0, 0], calm = [1, 1], sign = [0, 0], swung = [-9, -9], t = 0;
  return (x, y) => { past.push([x, y]); t += DT; beat += DT; const old = past[Math.max(0, past.length - 1 - Math.round(LATE / DT))]; if (past.length > 60) past.shift();
    if (beat >= BEAT) { beat = 0; now = old.map((w, i) => { const s = Math.abs(w) < .05 ? 0 : Math.sign(w); if (s && s === -sign[i]) { if (t - swung[i] < 2.5) calm[i] = Math.max(.15, calm[i] * .7); swung[i] = t; } if (s) sign[i] = s; calm[i] = Math.min(1, calm[i] * 1.02); return w * calm[i]; }); tap = now.map(w => Math.abs(w) < .02 ? 0 : Math.max(.07, press(Math.abs(w)) * (.8 + r() * .4))); if (kind === 'pad') v = now.map(w => { const p = unfine(w); return Math.abs(w) < .01 ? 0 : fine(Math.max(-1, Math.min(1, p + (r() - .5) * .12))); }); }
    if (kind === 'keys') v = v.map((q, i) => ease(q, beat < tap[i] ? Math.sign(now[i]) : 0, DT)); return v; };
}
let bad = 0, n = 0; const rows = [];
for (const kind of ['keys', 'pad']) for (let seed = 1; seed <= 4; seed++) for (const c of G.CHAPTERS) {
  if (!c.steps.some(s => s.fly)) continue; const ui = { mode: kit.map, range: 20, page: null, now: 0 }, a = G.begin(c, ui), r = dice(seed * 97), move = hand(kind, r);
  for (const [i, s] of c.steps.entries()) { if (!s.ok) continue; if (!s.fly) { G.finish(a, ui, s); continue; }
    if (s.ready) for (let k = 0; k < 30000 && !s.ready(a); k++) P.step(a, DT);
    for (let k = 0; k < 30; k++) { [a.stick.x, a.stick.y] = move(0, 0); P.step(a, DT); }
    let held = 0, t = 0, again = 8, done = false, wish = [0, 0]; for (; t < 900 && !a.over; t += DT) { [a.stick.x, a.stick.y] = wish; G.assist(a, ui, s, t === 0 || t > again && !!(again += 8)); wish = [a.stick.x, a.stick.y]; const [x, y] = move(...wish); a.stick.x = x; a.stick.y = y; P.step(a, DT); { const w = process.env.WEATHER || a.air?.[2]; if (w) blow(a, id, w, DT); } if (s.ok(a, ui)) { held += DT; if (held >= (s.hold || .25)) { done = true; break; } } else held = 0; }
    a.stick.x = a.stick.y = 0; a.brakePedal = 0; n++; if (!done) bad++; rows.push({ kind, seed, c: c.id, i: i + 1, t, done, over: a.over }); if (!done) break; } }
if (process.env.TRACE) { const [cid, si] = process.env.TRACE.split(' '); const c = G.chapter ? G.chapter(cid) : G.CHAPTERS.find(k => k.id === cid), ui = { mode: kit.map, range: 20, now: 0 }, a = G.begin(c, ui), move = hand(process.env.KIND || 'keys', dice(97)); c.steps.slice(0, si).forEach((s, i) => { let t = 0, wish = [0, 0]; if (i < si - 1 && !s.fly) return G.finish(a, ui, s); for (; t < 60 && !a.over; t += DT) { [a.stick.x, a.stick.y] = wish; G.assist(a, ui, s, t === 0); wish = [a.stick.x, a.stick.y]; const [x, y] = move(...wish); a.stick.x = x; a.stick.y = y; P.step(a, DT); if (i === si - 1 && Math.abs(t % .5) < DT && t < 25) console.log(t.toFixed(1), 'wish', wish.map(v => v.toFixed(2)).join(), 'did', x.toFixed(2), y.toFixed(2), 'bank', a.bank.toFixed(1), 'gam', a.gamma.toFixed(1), 'kt', P.cas(a) | 0, 'ap', a.ap); if (s.ok(a, ui)) break; } }); }
const key = k => k.c + ' ' + k.i, by = {}; for (const q of rows) (by[key(q)] ||= []).push(q);
for (const [k, l] of Object.entries(by)) { const f = l.filter(q => !q.done); if (f.length) console.log(`FAIL ${id} ${k}: ${f.length} of ${l.length}  ${[...new Set(f.map(q => q.kind + ' ' + (q.over || 'never finished')))].join(', ')}`); if (loud) for (const kind of ['keys', 'pad']) { const m = l.filter(q => q.kind === kind).map(q => Math.round(q.t)); console.log(`   ${id} ${k} ${kind} ${m.join(' ')} s`); } }
console.log(bad ? `hand ${id}: ${bad} of ${n} failed` : `hand ${id}${process.env.WEATHER ? ' in ' + process.env.WEATHER : ''} all good: ${n} pieces of flying`); process.exit(bad ? 1 : 0);
