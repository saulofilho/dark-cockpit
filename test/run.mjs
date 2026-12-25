// Flies the aeroplane, reads every sentence and answers every kind of question. No browser needed.
import * as P from '../src/plane.js';
import * as N from '../src/panel.js';
import { px, W, H } from '../src/gfx.js';
import { NDMODES, RANGES, PAGES } from '../src/screens.js';
import { WORDS, GROUPS, UI, SCENE_NAMES } from '../src/words.js';
import { round, FIND, FACTS, READ, makeRand, situation } from '../src/quiz.js';
import * as G from '../src/guide.js';
import { CONTROLS, ONE, PICKS, MOVES, reach } from '../src/hands.js';
let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL', s); } }, between = (v, a, b, s) => ok(v >= a && v <= b, `${s}: ${v} not in ${a}..${b}`);
const t0 = Date.now(), lap = s => console.log(s.padEnd(12), n, 'checks', Date.now() - t0, 'ms');

// air: textbook values
between(P.casOf(.78 * P.isa(35000 * P.FT).a, 35000 * P.FT) / P.KT, 263, 266, 'Mach .78 at FL350 in knots'); between(P.casOf(P.tasOf(150, 8000), 8000), 149.99, 150.01, 'speed there and back'); between(P.isa(11000).T, 216.6, 216.7, 'tropopause');
// numbers a line pilot would recognise
let a = P.run(P.scene('cruise'), 60), v = P.speeds(a); between(P.altFt(a), 34990, 35010, 'cruise level'); between(P.mach(a), .775, .785, 'cruise Mach'); between(a.eng[0].n1, 80, 90, 'cruise N1'); between(a.eng[0].ff * 2, 2100, 2900, 'cruise fuel'); between(a.pitch, 1.5, 3.5, 'cruise pitch'); between(v.gd, 220, 235, 'green dot');
a = P.run(P.scene('final'), 10); between(P.vsFpm(a), -900, -700, 'final descent'); between(a.pitch, 0, 4, 'final pitch'); between(a.eng[0].n1, 45, 60, 'final N1');
for (const id in P.SCENES) { const s = P.scene(id), q = P.speeds(s); if (!s.ground) ok(q.amax < q.prot && q.prot < q.vls && q.vls < q.vmax, `${id}: speeds in order`); }
lap('numbers');
// orders to the autopilot
a = P.scene('cruise'); P.act(a, 'alt', -4); P.run(a, 20); between(P.altFt(a), 34950, 35050, 'turning the knob alone does nothing'); P.act(a, 'alt', 'pull'); ok(a.vert === 'OP DES', 'pull descends'); P.run(a, 260); between(P.altFt(a), 30980, 31020, 'captures 31,000'); ok(a.vert === 'ALT', 'ALT after capture, got ' + a.vert);
P.act(a, 'hdg', 'pull'); P.act(a, 'hdg', 60); P.run(a, 120); ok(Math.abs(P.wrap(a.hdg - a.fcu.hdg)) < 1, 'flies the selected heading'); P.act(a, 'hdg', 'push'); ok(P.fma(a).lat === 'NAV', 'push gives NAV');
P.act(a, 'spd', 'pull'); P.act(a, 'spd', -3); const want = P.targetSpeed(a).kt; P.run(a, 120); between(P.cas(a), want - 3, want + 3, 'holds selected Mach');
P.act(a, 'vs', 'pull'); P.act(a, 'vs', -10); P.run(a, 15); between(P.vsFpm(a), -1080, -920, 'holds V/S -1000'); P.act(a, 'vs', 'push'); P.run(a, 15); between(P.vsFpm(a), -40, 40, 'push levels off');
P.act(a, 'ap1'); ok(!P.apOn(a), 'AP off'); lap('orders');
// what the computers will not allow
for (const x of [-1, 1]) { a = P.scene('climb'); a.stick.x = x; P.run(a, 20); between(Math.abs(a.bank), 60, 67.5, 'bank limit'); a.stick.x = 0; P.run(a, 20); between(Math.abs(a.bank), 30, 33.6, 'returns to 33'); }
a = P.scene('slow'); a.stick.y = 1; let low = 999, floor = false, worst = 0; for (let i = 0; i < 900; i++) { P.step(a, .05); low = Math.min(low, P.cas(a) - P.speeds(a).amax); floor ||= a.floor; worst = Math.max(worst, a.alpha - P.alphaMax(P.confOf(a), P.mach(a))); } ok(floor, 'alpha floor gives full thrust'); ok(worst < .6, 'angle of attack stays inside the limit: ' + worst.toFixed(2)); ok(P.fma(a).thr === 'A.FLOOR', 'A.FLOOR on the FMA');
a = P.scene('fast'); P.step(a, .05); ok(a.warn[0]?.id === 'vmo', 'overspeed warning'); P.run(a, 60); ok(P.cas(a) < P.speeds(a).vmo + 6, 'overspeed protection pulls up'); lap('limits');
// automatic landings, winds from everywhere
let landed = 0; for (let i = 0; i < 48; i++) { a = P.scene(i % 2 ? 'final' : 'approach', { wind: { dir: i * 30 % 360, kt: 5 + i % 6 * 7 } }); if (i % 2 === 0) { P.run(a, 60); P.act(a, 'flaps', 2); P.run(a, 20); P.act(a, 'gear', 1); P.act(a, 'flaps', 3); P.run(a, 20); P.act(a, 'flaps', 4); } let s = 0; while (a.tas > .5 && s++ < 700) P.run(a, 1); const q = a.touch; if (q && q.fpm < 420 && Math.abs(q.y) < 12 && q.x > 50 && q.x < 900 && a.x < P.FIELD.len) landed++; else console.log('  landing', i, a.wind, q, 'stopped', a.x); } ok(landed === 48, `${landed} of 48 landings on the runway`); lap('landings');
// a takeoff by hand
a = P.scene('takeoff'); P.act(a, 'lever', 45); let roll = 0; for (let i = 0; i < 1800; i++) { a.stick.y = a.ground ? (P.cas(a) > 141 ? 1 : 0) : a.pitch < 14 && P.ra(a) < 200 ? .25 : 0; P.step(a, .05); if (a.ground) roll = a.x; if (!a.ground && P.ra(a) > 300 && !P.apOn(a)) { P.act(a, 'gear', 0); P.act(a, 'ap1'); } if (P.ra(a) > 1500 && a.lever > 25) P.act(a, 'lever', 25); } between(roll, 800, 2600, 'takeoff roll'); ok(P.altFt(a) > 1800 && a.gear === 0, 'climbs away'); ok(P.fma(a).vert === 'CLB', 'CLB after takeoff');
a = P.scene('oneEngine'); P.run(a, 60); between(P.cas(a), 214, 226, 'holds speed on one engine'); lap('takeoff');
// words: every spot has a lesson, every lesson a spot, both languages complete
const spots = new Set(N.HOT.map(h => h.id)), listed = GROUPS.flatMap(g => g[2]); for (const id of spots) ok(WORDS[id], 'no words for ' + id); for (const id in WORDS) { ok(spots.has(id), 'no spot for ' + id); ok(listed.filter(x => x === id).length === 1, id + ' listed once'); const w = WORDS[id]; ok(w.name.length === 2 && w.what.length === 2 && w.read.length === 2 && w.read[0].length === w.read[1].length, id + ' in both languages'); if (w.see) ok(P.SCENES[w.see] && SCENE_NAMES[w.see], id + ' scene'); }
for (const k in UI) ok(UI[k].length === 2 && UI[k].every(Boolean), 'ui ' + k); for (const id in P.SCENES) for (const s of [0, 25]) { a = P.run(P.scene(id), s); for (const w in WORDS) if (WORDS[w].now) for (const x of WORDS[w].now(a)) ok(typeof x === 'string' && !/NaN|undefined|Infinity|null/.test(x), `${id}/${w}: ${x}`); }
for (const h of N.HOT) { const [x, y, w, hh] = h.b; ok(x >= 0 && y >= -N.OH && x + w <= W && y + hh <= H, h.id + ' on the panel'); } for (const id of spots) ok(N.HOT.filter(h => h.id === id).some(h => { for (let y = h.b[1] + 1; y < h.b[1] + h.b[3]; y += 3) for (let x = h.b[0] + 1; x < h.b[0] + h.b[2]; x += 3) if (N.hit(x, y).id === id) return true; }), id + ' can be clicked'); lap('words');
// every picture draws
N.paint(); for (const id in P.SCENES) { a = P.run(P.scene(id), 5); NDMODES.forEach((mode, i) => { px.fill(0); N.draw(a, { mode, range: RANGES[i], page: PAGES[i], now: 1, sel: 'pfd' }); ok(!px.includes(0), `${id}/${mode}: hole in the picture`); }); } a = P.scene('final'); const d0 = performance.now(); for (let i = 0; i < 30; i++) N.draw(a, { mode: 'ARC', range: 20, page: null, now: 1 }); console.log('  one picture', ((performance.now() - d0) / 30).toFixed(1), 'ms'); lap('pictures');
// the test: right answers are right, wrong ones are different
const seen = new Set(); for (let s = 1; s <= 60; s++) for (const q of round(s)) { seen.add(q.q[0]); ok(WORDS[q.id], 'question about ' + q.id); if (q.kind === 'find') continue; for (const l of [0, 1]) { const o = q.options.map(x => x[l]); ok(new Set(o).size === o.length && o.length >= 3, `twin answers: ${o}`); ok(o.filter(x => x === q.right[l]).length === 1, `one right answer: ${q.q[0]} ${q.right[l]} | ${o}`); } }
const all = Object.keys(FIND).length + FACTS.length + READ.length; ok(seen.size >= all - 2, `questions seen: ${seen.size} of ${all}`); for (const id in FIND) ok(spots.has(id), 'find ' + id); lap('questions');
// hands: every control can be clicked, and knows its lesson
for (const c of CONTROLS) { const [x, y, w, h] = c.b; ok(reach(x + w / 2, y + h / 2) === c, `${c.id}: something covers it`); ok(WORDS[c.lesson], c.id + ' has a lesson'); ok(c.tap || c.picks?.length, c.id + ' does something'); }
for (const id in P.SCENES) { a = P.scene(id); const ui = { mode: 'ARC', range: 40, page: null }; for (let k = 0; k < 2; k++) for (const c of CONTROLS) { c.tap ? c.tap(a, ui) : c.picks.forEach(q => q.f(a, ui)); P.step(a, .05); } P.run(a, 20); ok([a.x, a.alt ?? 0, a.tas, a.pitch, a.bank, a.eng[0].n1].every(Number.isFinite), id + ': survives every switch being thrown'); } lap('hands');
// the guide: flown as a pupil who always presses "do it for me", using only the controls on the panel
for (const both of [0, 1]) { for (const c of G.CHAPTERS) { const ui = { mode: 'ARC', range: 20, page: null }; if (c.scene || both) a = G.begin(c, ui); c.steps.forEach((s, i) => { const at = `${c.id} ${i + 1}`; ok([s.say, s.why].every(x => x.length === 2 && x.every(Boolean)), at + ' in both languages'); for (const k of G.spotsOf(s)) ok(ONE[k] || WORDS[k] || k === 'overhead', `${at}: no spot ${k}`); if (s.ok) ok(!s.ok(a, ui), at + ' is already done before the pupil acts'); ok(G.finish(a, ui, s), at + ' can be done'); if (s.opts) { const o = s.opts(a); for (const l of [0, 1]) ok(new Set(o.map(x => x[l])).size === o.length && o[s.right], at + ' options'); } }); if (c.id === 'land') { const q = a.touch; ok(q && q.fpm < 420 && Math.abs(q.y) < 12 && q.x > 50 && q.x < 900 && a.x < P.FIELD.len, 'the guide lands on the runway: ' + JSON.stringify(q)); } if (c.id === 'sleep') ok(!a.sys.pw.ac[0] && !a.sys.pw.ac[1], 'dark again'); } } lap('guide');
console.log(bad ? `${bad} of ${n} failed` : `all good: ${n} checks`); process.exit(bad ? 1 : 0);
