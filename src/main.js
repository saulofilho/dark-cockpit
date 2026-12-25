// The page around the panel: looking, reading, flying, testing.
import { W, H, px } from './gfx.js';
import * as P from './plane.js';
import * as N from './panel.js';
import { RANGES, NDMODES, PAGES } from './screens.js';
import { WORDS, GROUPS, UI, SCENE_NAMES, COLOURS } from './words.js';
import { round } from './quiz.js';
const $ = s => document.querySelector(s), store = { get: k => { try { return localStorage.getItem('darkcockpit.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('darkcockpit.' + k, v); } catch { /* private window */ } } };
let L = store.get('lang') === 'pt' || !store.get('lang') && /^pt/i.test(navigator.language) ? 1 : 0, tab = 'read', a = P.scene('cruise'), frozen = false, quiz = null;
const ui = { mode: 'ARC', range: 80, page: null, sel: null, selBox: null, good: undefined, now: 0 }, t = k => UI[k][L];
const el = (tag, p = {}, ...kids) => { const e = document.createElement(tag); for (const k in p) k === 'on' ? Object.entries(p.on).forEach(([n, f]) => e.addEventListener(n, f)) : k in e && k !== 'list' ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
const btn = (label, f, on) => el('button', { type: 'button', className: on ? 'on' : '', on: { click: f } }, label);

// ---- picture
const cv = $('#c'), g = cv.getContext('2d'), img = new ImageData(new Uint8ClampedArray(px.buffer), W, H), stage = $('#stage');
N.paint();
const cam = { x: 0, y: 0, k: 1, tx: 0, ty: 0, tk: 1, area: 'whole' }, calm = matchMedia('(prefers-reduced-motion: reduce)');
const fitTo = ([x, y, w, h], pad = 14) => { const r = stage.getBoundingClientRect(), top = $('#areas').offsetHeight + 12, k = Math.min((r.width - pad * 2) / w, (r.height - pad - top) / h, 5); cam.tk = k; cam.tx = r.width / 2 - (x + w / 2) * k; cam.ty = (r.height + top - pad) / 2 - (y + h / 2) * k; if (calm.matches || !cam.ready) { cam.x = cam.tx; cam.y = cam.ty; cam.k = cam.tk; cam.ready = true; } };
const look = area => { cam.area = area; fitTo(N.AREAS[area]); drawAreas(); };
const home = id => { const b = N.boxOf(id); return Object.keys(N.AREAS).slice(1).find(k => { const q = N.AREAS[k]; return b[0] >= q[0] - 20 && b[1] >= q[1] - 20 && b[0] + b[2] <= q[0] + q[2] + 20 && b[1] + b[3] <= q[1] + q[3] + 20; }) || 'whole'; };
function drawAreas() { $('#areas').replaceChildren(...Object.keys(N.AREAS).map(k => btn(t(k), () => look(k), cam.area === k))); }
function place() { cv.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`; const q = cam.k * devicePixelRatio, soft = q < 1.9 && Math.abs(q - 1) > .02 ? 'auto' : 'pixelated'; if (cv.style.imageRendering !== soft) cv.style.imageRendering = soft; }
new ResizeObserver(() => { cam.ready = false; cam.area ? fitTo(N.AREAS[cam.area]) : cam.ready = true; place(); }).observe(stage);

// ---- pointing: click selects, drag moves the picture, wheel or pinch zooms
const pts = new Map(); let moved = 0, pinch = 0;
const world = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left - cam.x) / cam.k, (e.clientY - r.top - cam.y) / cam.k]; };
function zoom(f, cx, cy) { const k = Math.min(6, Math.max(.2, cam.tk * f)), q = k / cam.tk; cam.tx = cx - (cx - cam.tx) * q; cam.ty = cy - (cy - cam.ty) * q; cam.tk = k; Object.assign(cam, { x: cam.tx, y: cam.ty, k, area: null }); drawAreas(); place(); }
stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .002), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); moved = pts.size > 1 ? 99 : 0; pinch = 0; });
cv.addEventListener('pointermove', e => {
  const o = pts.get(e.pointerId); if (!o) { const h = N.hit(...world(e)), tip = $('#tip'); tip.hidden = !h || tab === 'test'; if (h && tab !== 'test') { const r = stage.getBoundingClientRect(); tip.textContent = WORDS[h.id].name[L]; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 6) + 'px'; tip.style.top = Math.max(4, e.clientY - r.top - 34) + 'px'; } return; }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), r = stage.getBoundingClientRect(); if (pinch) zoom(d / pinch, (p[0] + q[0]) / 2 - r.left, (p[1] + q[1]) / 2 - r.top); pinch = d; return; }
  moved += Math.hypot(dx, dy); if (moved > 6) { cam.tx = cam.x += dx; cam.ty = cam.y += dy; if (cam.area) { cam.area = null; drawAreas(); } place(); }
});
const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && moved <= 6 && !pts.size) press(...world(e)); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { $('#tip').hidden = true; });
function press(x, y) {
  const h = N.hit(x, y); if (tab === 'test') { if (quiz?.cur?.kind === 'find' && !quiz.done && h) answerFind(h); return; } if (!h) return;
  if (h.id === 'ecp') { const i = N.ECP.findIndex((_, k) => { const b = N.ecpBox(k); return x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]; }); if (i >= 0) ecpKey(N.ECP[i][1]); }
  choose(h.id, h.b, false);
}
const ecpKey = id => { if (id === 'CLR') P.act(a, 'master'); else if (PAGES.includes(id)) ui.page = ui.page === id ? null : id; };

// ---- what each control can do, as buttons
const lamp = (label, what, how, on) => ({ label, f: () => P.act(a, what, how), on });
const TRY = {
  fcuspd: () => [lamp('−10', 'spd', -10), lamp('+10', 'spd', 10), lamp(t('push'), 'spd', 'push'), lamp(t('pull'), 'spd', 'pull'), lamp('SPD/MACH', 'spdmach')],
  fcuhdg: () => [lamp('−10°', 'hdg', -10), lamp('+10°', 'hdg', 10), lamp(t('push'), 'hdg', 'push'), lamp(t('pull'), 'hdg', 'pull')],
  fcualt: () => [lamp('−', 'alt', -1), lamp('+', 'alt', 1), lamp(t('push'), 'alt', 'push'), lamp(t('pull'), 'alt', 'pull'), lamp('100 / 1000', 'alt', 'step')],
  fcuvs: () => [lamp('−', 'vs', -5), lamp('+', 'vs', 5), lamp(t('push'), 'vs', 'push'), lamp(t('pull'), 'vs', 'pull')],
  ap: () => [lamp('AP1', 'ap1', 0, () => a.ap[0]), lamp('AP2', 'ap2', 0, () => a.ap[1])], athrbtn: () => [lamp('A/THR', 'athr', 0, () => a.athr)], loc: () => [lamp('LOC', 'loc')], appr: () => [lamp('APPR', 'appr')],
  baro: () => [lamp('−', 'baro', -1), lamp('+', 'baro', 1), lamp(t('push'), 'baro', 'push'), lamp(t('pull'), 'baro', 'pull')], fdls: () => [lamp('FD', 'fd', 0, () => a.fd), lamp('LS', 'ls', 0, () => a.ls)], ilsdev: () => [lamp('LS', 'ls', 0, () => a.ls)],
  ndmode: () => NDMODES.map(m => ({ label: m, f: () => { ui.mode = m; }, on: () => ui.mode === m })), ndrange: () => RANGES.map(r => ({ label: r, f: () => { ui.range = r; }, on: () => ui.range === r })),
  ecp: () => [...PAGES.filter(p => p !== 'CRUISE').map(p => ({ label: p, f: () => ecpKey(p), on: () => ui.page === p })), { label: 'CLR', f: () => ecpKey('CLR') }], master: () => [lamp('MASTER', 'master')],
  gearlever: () => [lamp(t('up'), 'gear', 0, () => !a.gearDown), lamp(t('down'), 'gear', 1, () => a.gearDown)], autobrk: () => ['LO', 'MED', 'MAX'].map(m => lamp(m, 'abrk', m, () => a.abrk === m)),
  thrust: () => [['REV', -20], ['0', 0], ['CL', 25], ['MCT', 35], ['TOGA', 45]].map(([n, v]) => lamp(n, 'lever', v, () => a.lever === v)), flaps: () => ['0', '1', '2', '3', 'FULL'].map((n, i) => lamp(n, 'flaps', i, () => a.flapLever === i)),
  spdbrk: () => [lamp('0', 'spdbrk', 0, () => !a.spd && !a.spdArm), lamp('1/2', 'spdbrk', .5, () => a.spd === .5), lamp('FULL', 'spdbrk', 1, () => a.spd === 1), lamp(t('arm'), 'spdbrk', 'arm', () => a.spdArm)], engmaster: () => [0, 1].map(i => lamp('ENG ' + (i + 1), 'eng', i, () => a.eng[i].on && !a.eng[i].fail)), parkbrk: () => [lamp('PARK BRK', 'park', 0, () => a.park)],
};
TRY.nd = () => [...TRY.ndmode(), ...TRY.ndrange()]; TRY.sd = TRY.ecp;
let lights = [];
const tries = id => (TRY[id]?.() || []).map(b => { const e = btn(String(b.label), () => { b.f(); if (!frozen) return tickUi(); P.step(a, 1e-4); tickUi(); }); if (b.on) lights.push([e, b.on]); return e; });

// ---- side column
const side = $('#side'); let nowBox = null, vals = [];
const ORDER = GROUPS.flatMap(q => q[2]);
function choose(id, b, move = true) { ui.sel = id; ui.selBox = b || null; ui.good = undefined; if (move) look(home(id)); if (tab !== 'read') { tab = 'read'; tabs(); } render(); }
function setScene(id, over) { a = P.scene(id, over); ui.page = null; ui.range = { takeoff: 20, final: 20, approach: 20, cruise: 80 }[id] || 40; frozen = false; stick(0, 0); }
function tabs() { $('#tabs').replaceChildren(...['read', 'fly', 'test'].map(k => { const b = btn(t(k), () => go(k), tab === k); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === k); return b; })); $('#lang').replaceChildren(...['EN', 'PT'].map((s, i) => btn(s, () => { L = i; store.set('lang', i ? 'pt' : 'en'); all(); }, L === i))); document.documentElement.lang = L ? 'pt-BR' : 'en'; }
function go(k) { if (tab === 'test' && k !== 'test') { quiz = null; frozen = false; } tab = k; ui.sel = null; ui.good = undefined; tabs(); render(); }
function render() { lights = []; vals = []; nowBox = null; side.replaceChildren(...(tab === 'read' ? readView() : tab === 'fly' ? flyView() : testView()).flat().filter(Boolean)); side.scrollTop = 0; tickUi(); }
function readView() {
  const id = ui.sel; if (!id) return [el('p', {}, t('intro')), el('h3', {}, t('colours')), el('div', { className: 'cols' }, COLOURS.flatMap(([c, s]) => { const i = el('i'); i.style.background = { green: '#40e848', cyan: '#38d0f8', mag: '#f868f0', white: '#ecece8', yel: '#ffe830', amber: '#ffa020', red: '#ff3828' }[c]; return [i, el('span', {}, s[L])]; })), GROUPS.map(([, n, ids]) => [el('h3', {}, n[L]), el('div', { className: 'list' }, ids.map(i => btn(WORDS[i].name[L], () => choose(i))))]).flat(), el('p', { className: 'hint legal' }, t('legal'))];
  const w = WORDS[id], i = ORDER.indexOf(id), out = [el('div', { className: 'row' }, btn('‹ ' + t('back'), () => { ui.sel = null; render(); }), btn(t('next') + ' ›', () => choose(ORDER[(i + 1) % ORDER.length]))), el('h2', { style: 'margin-top:18px' }, w.name[L]), el('p', {}, w.what[L])]; if (w.now) { nowBox = el('p', { className: 'now' }); out.push(el('h3', {}, t('now')), nowBox); }
  out.push(el('h3', {}, t('how')), el('ul', { className: 'how' }, w.read[L].map(s => el('li', {}, s)))); const b = tries(id); if (b.length) out.push(el('h3', {}, t('use')), el('div', { className: 'row' }, b)); if (w.see) out.push(el('h3', {}, t('see')), el('div', { className: 'row' }, btn(SCENE_NAMES[w.see][0][L], () => setScene(w.see)))); return out;
}
let pad = null;
function stick(x, y) { a.stick.x = x; a.stick.y = y; if (pad) { pad.style.left = 50 + x * 40 + '%'; pad.style.top = 50 + y * 40 + '%'; } }
function flyView() {
  const ctl = (n, ...k) => el('div', { className: 'ctl' }, el('span', {}, n), el('div', { className: 'row' }, k.flat())), val = f => { const e = el('span', { className: 'val' }); vals.push([e, f]); return e; }, two = (id, i, j) => tries(id).slice(i, j);
  pad = el('i'); const box = el('div', { className: 'pad' }, pad); let on = false; const mv = e => { const r = box.getBoundingClientRect(), c = v => Math.max(-1, Math.min(1, v)); a.demo = 0; stick(c(((e.clientX - r.left) / r.width - .5) * 2.5), c(((e.clientY - r.top) / r.height - .5) * 2.5)); }; box.addEventListener('pointerdown', e => { on = true; box.setPointerCapture(e.pointerId); mv(e); }); box.addEventListener('pointermove', e => on && mv(e)); for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, () => { on = false; stick(0, 0); });
  const f = a.fcu, knobs = [['spd', 'fcuspd', () => f2(a).mspd ? '---' : f2(a).mach ? '.' + f2(a).spd : f2(a).spd], ['hdg', 'fcuhdg', () => f2(a).mhdg ? '---' : String(f2(a).hdg).padStart(3, '0')], ['alt', 'fcualt', () => f2(a).alt], ['vs', 'fcuvs', () => f2(a).vsOpen ? f2(a).vs : '-----']].map(([n, id, v]) => { const b = tries(id); return ctl(t(n), b[0], val(v), b[1], b[2], b[3]); });
  const fr = btn('', () => { frozen = !frozen; tickUi(); }); vals.push([fr, () => frozen ? t('resume') : t('freeze')]);
  return [el('h3', { style: 'margin-top:0' }, t('situation')), el('div', { className: 'scenes' }, Object.keys(SCENE_NAMES).map(k => btn(SCENE_NAMES[k][0][L], () => { setScene(k); render(); }, a.id === k))), a.id && el('p', { className: 'note' }, SCENE_NAMES[a.id][1][L]), el('div', { className: 'row gap' }, fr), el('h3', {}, t('stick')), el('div', { className: 'row', style: 'flex-wrap:nowrap;gap:14px' }, box, el('p', { className: 'hint' }, t('stickHint'))), el('h3', {}, t('levers')), ctl(t('thrustL'), two('thrust', 0, 5)), ctl(t('flapsL'), two('flaps', 0, 5)), ctl(t('gearL'), two('gearlever', 0, 2)), ctl(t('brakeL'), two('spdbrk', 0, 4)), el('h3', {}, t('autopilot')), ctl('', two('ap', 0, 2), two('athrbtn', 0, 1), two('appr', 0, 1)), knobs];
}
const f2 = q => q.fcu;

// ---- test
function startQuiz(seed = Date.now()) { quiz = { list: round(seed), i: 0, marks: [], done: false }; ask(); }
function ask() { const q = quiz.cur = quiz.list[quiz.i]; quiz.done = false; a = q.a; frozen = true; ui.page = null; ui.mode = 'ARC'; ui.range = 80; const w = P.toWp(a); if (w) ui.range = RANGES.find(r => r > w.nm * 1.1) || 320; ui.sel = null; ui.good = undefined; look(q.kind === 'read' ? home(q.id) : 'whole'); render(); }
function settle(ok, given) { quiz.done = true; quiz.ok = ok; quiz.given = given; quiz.marks.push(ok); ui.sel = quiz.cur.id; ui.selBox = null; ui.good = ok; look(home(quiz.cur.id)); render(); }
const answerFind = h => { const want = quiz.cur.id, ok = h.id === want || want === 'nd' && h.id === 'nd' || want === 'memo' && h.id === 'ewd'; settle(ok, WORDS[h.id].name); };
function testView() {
  const best = store.get('best'); if (!quiz) return [el('h2', {}, t('test')), el('p', {}, t('testIntro')), best && el('p', { className: 'note' }, `${t('best')}: ${best}/10`), el('div', { className: 'row gap' }, btn(t('start'), () => startQuiz()))];
  if (quiz.i >= quiz.list.length) { const n = quiz.marks.filter(Boolean).length; if (n > (+best || 0)) store.set('best', n); const miss = [...new Set(quiz.list.filter((_, i) => !quiz.marks[i]).map(q => q.id))]; return [el('h2', {}, t('score')), el('p', { className: 'big' }, `${n}/10`), miss.length ? el('h3', {}, t('study')) : null, el('div', { className: 'list' }, miss.map(i => btn(WORDS[i].name[L], () => { quiz = null; frozen = false; choose(i); }))), el('div', { className: 'row gap' }, btn(t('again'), () => startQuiz()))]; }
  const q = quiz.cur, out = [el('div', { className: 'dots' }, quiz.list.map((_, i) => el('i', { className: i < quiz.marks.length ? quiz.marks[i] ? 'good' : 'bad' : i === quiz.i ? 'cur' : '' }))), el('p', { className: 'q' }, q.q[L])];
  if (q.kind === 'find') { if (!quiz.done) out.push(el('p', { className: 'hint' }, t('clickOn'))); } else out.push(el('div', { className: 'opts' }, q.options.map(o => { const b = btn(o[L], () => settle(o[0] === q.right[0], o)); if (quiz.done) { b.disabled = true; if (o[0] === q.right[0]) b.classList.add('good'); else if (o === quiz.given) b.classList.add('bad'); } return b; })));
  if (quiz.done) { const w = WORDS[q.id]; out.push(el('div', { className: 'verdict ' + (quiz.ok ? 'good' : 'bad') }, el('b', {}, t(quiz.ok ? 'right' : 'wrong')), el('p', {}, q.why ? q.why[L] : q.kind === 'find' ? `${w.name[L]}. ${w.what[L]}` : (w.now ? w.now(a)[L] : '')), q.kind === 'read' && !quiz.ok ? el('p', { className: 'hint note' }, w.read[L][0]) : null)); const n = btn(t('next') + ' ›', () => { quiz.i++; if (quiz.i < quiz.list.length) ask(); else { ui.sel = null; look('whole'); render(); } }); out.push(n); requestAnimationFrame(() => n.focus({ preventScroll: true })); } return out;
}
function tickUi() { if (nowBox) { const s = WORDS[ui.sel].now(a)[L]; if (nowBox.textContent !== s) nowBox.textContent = s; } for (const [e, f] of lights) { const v = !!f(); if (e.classList.contains('on') !== v) { e.classList.toggle('on', v); e.setAttribute('aria-pressed', v); } } for (const [e, f] of vals) { const s = String(f()); if (e.textContent !== s) e.textContent = s; } }

// ---- keys
const held = new Set(), ARROWS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
const keys = () => { a.demo = 0; stick((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0), (held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0)); };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || tab === 'test') return; if (ARROWS[e.key]) { e.preventDefault(); held.add(e.key); keys(); } else if (e.key === 'Escape') { ui.sel = null; look('whole'); render(); } });
addEventListener('keyup', e => { if (held.delete(e.key)) keys(); }); addEventListener('blur', () => { if (held.size) { held.clear(); keys(); } });

// ---- time
let last = 0, due = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; const m = 1 - Math.exp(-dt * 9); if (Math.abs(cam.tk - cam.k) + Math.abs(cam.tx - cam.x) + Math.abs(cam.ty - cam.y) > .01) { cam.k += (cam.tk - cam.k) * m; cam.x += (cam.tx - cam.x) * m; cam.y += (cam.ty - cam.y) * m; place(); }
  if (!frozen) { acc += dt; if (a.demo && !pts.size) { a.stick.y = a.demo; if (a.floor) a.demo = 0, stick(0, 0); } while (acc > .0333) { P.step(a, .0333); acc -= .0333; } }
  due += dt; if (due < .032) return; due = 0; ui.now = now / 1000; N.draw(a, ui); g.putImageData(img, 0, 0); tickUi();
}
function all() { tabs(); drawAreas(); render(); }
drawAreas(); all(); look('whole'); place(); requestAnimationFrame(frame);
window.cockpit = { get a() { return a; }, ui, scene: setScene, choose, go, quiz: startQuiz, get q() { return quiz; }, look, set frozen(v) { frozen = v; }, cam };
