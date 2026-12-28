// The page around the panel: looking, reading, flying, testing.
import { W, H, px } from './gfx.js';
import * as S from './sound.js';
import * as Air from './world.js';
import { blow, report } from './gusts.js';
import { spreads, TEXT as BT } from './book.js';
import { ease, fine } from './touch.js';
import * as D from './debrief.js';
import * as PG from './progress.js';
import * as GP from './gamepad.js';
import { screening } from './replay.js';
import { parse } from './stars.js';
// one aircraft for each visit: the address says which, and the last one is remembered
const ask0 = new URLSearchParams(location.search), PLANES = [['a320', 'A320'], ['b738', '737-800'], ['e190', 'E190'], ['f14', 'F-14A'], ['rio', 'F-14A RIO'], ['a29', 'A-29'], ['f5', 'F-5E'], ['m3', 'Mirage III']], memo = (() => { try { return localStorage.getItem('darkcockpit.plane'); } catch { return null; } })();
const PLANE = [ask0.get('plane'), memo].find(k => PLANES.some(p => p[0] === k)) || 'a320', kit = (await (PLANE === 'b738' ? import('./b738/kit.js') : PLANE === 'e190' ? import('./e190/kit.js') : PLANE === 'f14' ? import('./f14/kit.js') : PLANE === 'a29' ? import('./a29/kit.js') : PLANE === 'f5' ? import('./f5/kit.js') : PLANE === 'm3' ? import('./m3/kit.js') : PLANE === 'rio' ? import('./rio/kit.js') : import('./a320.js'))).default;
// the same instrument in the other aircraft: every one of them points at the A320's name for it
const OTHERS = await Promise.all(PLANES.filter(([k]) => k !== PLANE && k !== 'a320').map(async ([k, n]) => [k, n, (await (k === 'b738' ? import('./b738/words.js') : k === 'f14' ? import('./f14/words.js') : k === 'a29' ? import('./a29/words.js') : k === 'f5' ? import('./f5/words.js') : k === 'm3' ? import('./m3/words.js') : k === 'rio' ? import('./rio/words.js') : import('./e190/words.js'))).WORDS]));
const { P, N, RANGES, WORDS, GROUPS, UI, SCENE_NAMES, COLOURS, round, TASKS, KEYS, key } = kit, { CONTROLS, ONE, PICKS, MOVES, reach, forLesson } = kit.H, { CHAPTERS, assist, begin, spotsOf } = kit.G, { newRun, judge } = await import('./solo.js');
S.use(kit.ears);
const own = k => PLANE !== 'a320' && ['best', 'done', 'solo'].includes(k) ? PLANE + '.' + k : k;
const $ = s => document.querySelector(s), store = { get: k => { try { return localStorage.getItem('darkcockpit.' + own(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('darkcockpit.' + own(k), v); } catch { /* private window */ } } };
let L = store.get('lang') === 'pt' || !store.get('lang') && /^pt/i.test(navigator.language) ? 1 : 0, tab = 'guide', a = P.scene(kit.start), rate = 1, frozen = false, quiz = null;
const ui = { mode: kit.map, range: 80, page: null, sel: null, selBox: null, good: undefined, now: 0 }, t = k => UI[k][L];
const el = (tag, p = {}, ...kids) => { const e = document.createElement(tag); for (const k in p) k === 'on' ? Object.entries(p.on).forEach(([n, f]) => e.addEventListener(n, f)) : k in e && k !== 'list' ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
const btn = (label, f, on) => el('button', { type: 'button', className: on ? 'on' : '', on: { click: f } }, label);

// ---- picture
const cv = $('#c'), g = cv.getContext('2d'), img = new ImageData(new Uint8ClampedArray(px.buffer), W, H), stage = $('#stage');
N.paint(); const sky = new ImageData(new Uint8ClampedArray(N.top.buffer), W, N.OH);
cv.height = N.OH + H; cv.style.height = cv.height + 'px';
const cam = { x: 0, y: 0, k: 1, tx: 0, ty: 0, tk: 1, area: 'whole' }, calm = matchMedia('(prefers-reduced-motion: reduce)');
const fitTo = ([x, y, w, h], pad = 14) => { cam.box = [x, y, w, h]; cam.pad = pad; const r = stage.getBoundingClientRect(), high = r.height - $('#goal').offsetHeight, top = $('#areas').offsetHeight + 12, k = Math.min((r.width - pad * 2) / w, (high - pad - top) / h, 5); cam.tk = k; cam.tx = r.width / 2 - (x + w / 2) * k; cam.ty = (high + top - pad) / 2 - (y + h / 2) * k; if (!N.AREAS.overhead) cam.ty = Math.min(cam.ty, top + Math.max(0, (high - top - H * k) / 2)); if (calm.matches || !cam.ready) { cam.x = cam.tx; cam.y = cam.ty; cam.k = cam.tk; cam.ready = true; } };
const look = area => { ui.side = 0; cam.area = area; fitTo(N.AREAS[area]); drawAreas(); };
const spot = id => id === 'overhead' ? N.AREAS.overhead : ONE[id]?.b || N.boxOf(id), inside = (b, q, m = 20) => b[0] >= q[0] - m && b[1] >= q[1] - m && b[0] + b[2] <= q[0] + q[2] + m && b[1] + b[3] <= q[1] + q[3] + m;
const homeOf = bs => ['mcdu', 'captain', 'centre', 'shield', 'pedestal', 'rpanel', 'lconsole', 'rconsole', 'front', 'overhead'].find(k => N.AREAS[k] && bs.every(b => inside(b, N.AREAS[k], k === 'mcdu' ? 8 : 20))) || 'whole', home = id => homeOf([spot(id)]);
function drawAreas() { const kids = Object.keys(N.AREAS).map(k => btn(t(k), () => look(k), cam.area === k)); if (canGlance()) kids.splice(1, 0, ...[-1, 1].map(s => { const b = btn(LOOK[s][L], () => glance(ui.side === s ? 0 : s), ui.side === s); b.setAttribute('aria-pressed', ui.side === s); return b; })); $('#areas').replaceChildren(...kids); }
// ---- a look over the wing: held with a key, or switched with a button. The panel comes back where it was
const LOOK = { [-1]: ['‹ Look left', '‹ Olhar à esquerda'], 1: ['Look right ›', 'Olhar à direita ›'], tip: ['Hold Q or E to look left or right.', 'Segure Q ou E para olhar à esquerda ou à direita.'], kt: ['kt', 'nós'], ft: ['ft', 'pés'], level: ['wings level', 'asas niveladas'], bank: ['banked', 'inclinado'], to: { [-1]: ['left', 'à esquerda'], 1: ['right', 'à direita'] } };
let ahead = null; const canGlance = () => !!N.SIDES && tab !== 'read' && !(tab === 'test' && !solo);
function glance(s) { if (s && !canGlance() || (ui.side || 0) === s) return; if (!ui.side) ahead = [cam.area, cam.box, cam.pad]; closePop(); $('#tip').hidden = true; ui.side = s; tickUi(); cam.area = s ? null : ahead[0]; fitTo(s ? [0, 0, W, H] : ahead[1] || N.AREAS.whole, s ? 14 : ahead[2]); Object.assign(cam, { x: cam.tx, y: cam.ty, k: cam.tk }); drawAreas(); place(); }
// the panel is out of sight, so the three figures you need go under the picture
const figures = () => { const b = Math.round(a.bank); return `${Math.round(P.cas(a))} ${LOOK.kt[L]} · ${(Math.round(P.altFt(a) / 10) * 10).toLocaleString(L ? 'pt-BR' : 'en-US')} ${LOOK.ft[L]} · ${Math.abs(b) < 3 ? LOOK.level[L] : `${LOOK.bank[L]} ${Math.abs(b)}° ${LOOK.to[Math.sign(b)][L]}`}`; };
let jolt = [0, 0];
function place() { cv.style.transform = `translate(${cam.x + jolt[0] * cam.k}px,${cam.y - (N.OH - jolt[1]) * cam.k}px) scale(${cam.k})`; placePop(); const q = cam.k * devicePixelRatio, soft = q < 1.9 && Math.abs(q - 1) > .02 ? 'auto' : 'pixelated'; if (cv.style.imageRendering !== soft) cv.style.imageRendering = soft; }
new ResizeObserver(() => { cam.ready = false; cam.area || ui.side ? fitTo(cam.box || N.AREAS[cam.area], cam.pad) : cam.ready = true; place(); }).observe(stage);

// ---- pointing: click selects, drag moves the picture, wheel or pinch zooms
const pts = new Map(); let moved = 0, pinch = 0;
const world = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left - cam.x) / cam.k, (e.clientY - r.top - cam.y) / cam.k]; };
function zoom(f, cx, cy) { const k = Math.min(6, Math.max(.12, cam.tk * f)), q = k / cam.tk; cam.tx = cx - (cx - cam.tx) * q; cam.ty = cy - (cy - cam.ty) * q; cam.tk = k; Object.assign(cam, { x: cam.tx, y: cam.ty, k, area: null }); drawAreas(); place(); }
stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .002), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); moved = pts.size > 1 ? 99 : 0; pinch = 0; });
cv.addEventListener('pointermove', e => {
  const o = pts.get(e.pointerId); if (!o && ui.side) return; if (!o) { const w = world(e), c = tab === 'read' ? null : reach(...w), h = N.hit(...w), tip = $('#tip'); tip.hidden = !h || tab === 'test'; if (h && tab !== 'test') { const r = stage.getBoundingClientRect(); tip.textContent = c?.name || WORDS[h.id].name[L]; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 6) + 'px'; tip.style.top = Math.max(4, e.clientY - r.top - 34) + 'px'; } return; }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), r = stage.getBoundingClientRect(); if (pinch) zoom(d / pinch, (p[0] + q[0]) / 2 - r.left, (p[1] + q[1]) / 2 - r.top); pinch = d; return; }
  moved += Math.hypot(dx, dy); if (moved > 6) { cam.tx = cam.x += dx; cam.ty = cam.y += dy; if (cam.area) { cam.area = null; drawAreas(); } place(); }
});
const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && moved <= 6 && !pts.size && !ui.side) { const w = world(e); if (e.pointerType !== 'touch' || tab === 'read') return press(...w); const n = nearest(...w); if (!comeNear(...n)) press(...n); } };
// from far away the first touch only brings the panel closer; the next one uses the control
const isKey = c => c && KEYS?.length && N.AREAS.mcdu && /^k/.test(c.id) && inside(c.b, N.AREAS.mcdu, 24);
function comeNear(x, y) {
  if (tab === 'guide' && ui.marks?.some(b => x >= b[0] && y >= b[1] && x <= b[0] + b[2] && y <= b[1] + b[3])) return false; if (tab === 'test' && !solo && (!quiz?.cur || quiz.done)) return false;
  const c = reach(x, y), b = c?.b || N.hit(x, y)?.b; if (!b || Math.max(b[2], b[3]) * cam.k >= 24) return false; closePop();
  if (isKey(c)) { if (cam.area === 'mcdu') return false; look('mcdu'); return true; }
  if (!closeBoxes([b])) return false; cam.area = null; drawAreas(); return true;
}
// a finger is wide: when it lands beside a control, take the closest one within 16 pixels of the glass
function nearest(x, y) { if (reach(x, y)) return [x, y]; let best = null, d0 = 16 / cam.k; for (const { b } of CONTROLS) { if (!b) continue; const qx = Math.max(b[0] + 1, Math.min(b[0] + b[2] - 1, x)), qy = Math.max(b[1] + 1, Math.min(b[1] + b[3] - 1, y)), d = Math.hypot(qx - x, qy - y); if (d < d0 && reach(qx, qy)) { d0 = d; best = [qx, qy]; } } return best || [x, y]; }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { $('#tip').hidden = true; });
function press(x, y) {
  const h = N.hit(x, y); if (tab === 'test' && !solo) { if (!quiz?.cur || quiz.done) return; if (quiz.cur.ctl) { const c = reach(x, y); if (c || h) settle(!!c && quiz.cur.ctl.includes(c.id)); } else if (quiz.cur.kind === 'find' && h) answerFind(h); return; }
  const c = reach(x, y); if (tab === 'read') { if (c?.lesson === 'ecp') c.tap(a, ui); if (h) choose(h.id, h.b, false); return; }
  // flying: a click is a hand on the control
  if (c?.tap) { closePop(); S.click(); c.tap(a, ui); settleNow(); stepBack(); } else if (c) openPop(c); else if (h) openPop({ id: h.id, lesson: h.id, b: h.b, picks: [] }); else closePop();
}
// the hand has done its part: step back and watch what it does
const stepBack = () => { if (!G?.close || !step()?.wait) return; G.close = false; show0(); };
const settleNow = () => { if (frozen) P.step(a, 1e-4); tickUi(); };

// ---- the little menu that opens beside a knob or a lever
let pop = null; const popEl = $('#pop'), moveName = id => MOVES[id]?.[L] ?? id;
function openPop(c) { pop = c; const read = btn(t('readIt'), () => { const w = WORDS[c.lesson]; read.replaceWith(el('p', { className: 'hint' }, w.what[L])); placePop(); }); popEl.replaceChildren(el('b', {}, c.name || WORDS[c.lesson].name[L]), el('div', { className: 'row' }, c.picks.map(q => pick(q)), read)); popEl.hidden = false; $('#tip').hidden = true; placePop(); tickUi(); }
function closePop() { pop = null; popEl.hidden = true; }
function placePop() { if (!pop) return; const r = stage.getBoundingClientRect(), [x, y, w, h] = pop.b, W0 = popEl.offsetWidth, H0 = popEl.offsetHeight, px0 = cam.x + (x + w / 2) * cam.k - W0 / 2, below = cam.y + (y + h) * cam.k + 8, above = cam.y + y * cam.k - H0 - 8; popEl.style.left = Math.max(6, Math.min(r.width - W0 - 6, px0)) + 'px'; popEl.style.top = Math.max(6, Math.min(r.height - H0 - 6, below + H0 < r.height - 6 ? below : above)) + 'px'; }

// ---- buttons that mirror the controls
let lights = [];
const mirror = (label, f, on) => { const e = btn(label, () => { S.click(); f(a, ui); settleNow(); }); if (on) lights.push([e, () => on(a, ui)]); return e; };
const pick = q => mirror(moveName(q.id), q.f, q.on), picks = (id, ...ids) => PICKS[id].filter(q => !ids.length || ids.includes(q.id)).map(pick), taps = (...ids) => ids.map(id => mirror(ONE[id].name, ONE[id].tap, ONE[id].on));
const tries = id => forLesson(id).flatMap(c => c.tap ? [mirror(c.name, c.tap, c.on)] : c.picks.map(pick));

// ---- side column
const side = $('#side'); let nowBox = null, vals = [];
const ORDER = GROUPS.flatMap(q => q[2]);
function choose(id, b, move = true) { ui.sel = id; ui.marks = null; ui.selBox = b || null; ui.good = undefined; if (move) look(home(id)); if (tab !== 'read') { tab = 'read'; tabs(); } render(); }
function setScene(id, over) { leaveGuide(); job = null; a = P.scene(id, over); ui.page = null; ui.range = { takeoff: 20, final: 20, approach: 20, cruise: 80, cold: 20, janeiro: 10 }[id] || 40; frozen = false; rate = 1; closePop(); stick(0, 0); a.brakePedal = 0; }
const soundBtn = () => { const b = btn(t('sound'), () => { S.set(!S.isOn()); store.set('sound', S.isOn() ? 'on' : 'off'); tabs(); }, S.isOn()); b.setAttribute('aria-pressed', S.isOn()); return b; };
function tabs() { drawAreas(); $('#tabs').replaceChildren(...['guide', 'read', 'fly', 'test', 'book'].map(k => { const b = btn(t(k), () => go(k), tab === k); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === k); return b; })); $('#lang').replaceChildren(...['EN', 'PT'].map((s, i) => btn(s, () => { L = i; store.set('lang', i ? 'pt' : 'en'); all(); }, L === i)), soundBtn()); $('#planes').replaceChildren(...PLANES.map(([k, n]) => { const b = btn(n, () => { if (k !== PLANE) fly2(k); }, k === PLANE); b.setAttribute('aria-pressed', k === PLANE); return b; })); document.documentElement.lang = L ? 'pt-BR' : 'en'; $('#back').title = L ? 'Voltar à escolha do avião' : 'Back to the choice of aeroplane'; }
function leaveGuide() { if (G) { G = null; ui.marks = null; rate = 1; ui.good = undefined; } }
function go(k) { if (k === 'book') return openBook(); glance(0); if (job && k !== 'read' && k !== 'fly') quitJob(); if (tab === 'test') { quiz = null; frozen = false; if (solo) endSolo(); } if (k === 'fly' || k === 'test') { if (G) frozen = false; leaveGuide(); } if (G) frozen = k === 'read'; closePop(); tab = k; ui.sel = null; ui.marks = null; ui.good = undefined; tabs(); if (k === 'guide' && step()) { show(); if (G.done) ui.good = true; } render(); }
const air = (h, w) => { store.set('hour', h); store.set('weather', w); render(); }, clear = () => tab === 'guide' || tab === 'test' || !!G;
let pushes = 'fair';
function setAir() { const own = G?.c.air; if (own) { Air.sky.hour = own[0]; Air.sky.weather = own[1]; pushes = own[2]; Air.sky.calm = calm.matches; return; } const f = !clear() && !job; Air.sky.hour = f && Air.HOURS.includes(store.get('hour')) ? store.get('hour') : 'day'; Air.sky.weather = f && Air.WEATHER.includes(store.get('weather')) ? store.get('weather') : 'fair'; pushes = Air.sky.weather; Air.sky.calm = calm.matches; }
const airView = () => [el('h3', {}, t('hourL')), el('div', { className: 'row' }, Air.HOURS.map(h => btn(t(h), () => air(h, Air.sky.weather), Air.sky.hour === h))), el('div', { className: 'row', style: 'margin-top:6px' }, Air.WEATHER.map(w => btn(t(w), () => air(Air.sky.hour, w), Air.sky.weather === w))), el('p', { className: 'q', id: 'atis' }, atis()), el('p', { className: 'hint note' }, t(PLANE === 'rio' ? 'skyRio' : 'skyNote'))].filter(e => e.id !== 'atis' || e.textContent);
function atis() { const w = report(a, PLANE, pushes); if (!w) return ''; return t('windIs').replace('{d}', String(w.dir).padStart(3, '0')).replace('{k}', w.kt) + (w.gust ? t('gusts').replace('{g}', w.gust) : '') + (w.cross > 3 && PLANE !== 'f14' ? t('fromSide').replace('{x}', w.cross).replace('{s}', t(w.side > 0 ? 'sideR' : 'sideL')) : '') + (w.wet && PLANE !== 'f14' ? t('wetRwy') : '.') + (Air.sky.weather === 'storm' ? t('stormNote') : ''); }
function render() { setAir(); lights = []; vals = []; nowBox = null; side.replaceChildren(...(tab === 'guide' ? guideView() : tab === 'read' ? readView() : tab === 'fly' ? flyView() : testView()).flat().filter(Boolean)); side.scrollTop = 0; tickUi(); }
const rates = () => [1, 4, 8, 16].map(n => mirror('×' + n, () => { rate = n; }, () => rate === n));
// the same instrument in the other aircraft
const fly2 = (plane, read) => { store.set('plane', plane); location.search = '?plane=' + plane + (read ? '&read=' + read : ''); };
function twins(id) {
  const q = PLANE === 'a320' ? null : WORDS[id].twin, base = PLANE === 'a320' ? id : q?.[0], out = q ? [{ to: 'a320', plane: 'A320', id: base, text: q[1][L] }] : []; if (!base) return out;
  for (const [k, n, words] of OTHERS) { const m = words[id]?.twin?.[0] === base ? id : Object.keys(words).find(w => words[w].twin?.[0] === base); if (m) out.push({ to: k, plane: n, id: m, text: `${words[m].name[L]}. ${words[m].what[L]}` }); } return out;
}
function readView() {
  const id = ui.sel; if (!id) return [el('p', {}, t('intro')), el('h3', {}, t('colours')), el('div', { className: 'cols' }, COLOURS.flatMap(([c, s]) => { const i = el('i'); i.style.background = { green: '#40e848', cyan: '#38d0f8', blue: '#50b0ff', mag: '#f868f0', white: '#ecece8', yel: '#ffe830', amber: '#ffa020', red: '#ff3828' }[c]; return [i, el('span', {}, s[L])]; })), GROUPS.map(([, n, ids]) => [el('h3', {}, n[L]), el('div', { className: 'list' }, ids.map(i => btn(WORDS[i].name[L], () => choose(i))))]).flat(), el('p', { className: 'hint legal' }, t('legal'))];
  const w = WORDS[id], i = ORDER.indexOf(id), out = [el('div', { className: 'row' }, btn('‹ ' + t('back'), () => { ui.sel = null; render(); }), btn(t('next') + ' ›', () => choose(ORDER[(i + 1) % ORDER.length]))), el('h2', { style: 'margin-top:18px' }, w.name[L]), el('p', {}, w.what[L])]; if (w.now) { nowBox = el('p', { className: 'now' }); out.push(el('h3', {}, t('now')), nowBox); }
  out.push(el('h3', {}, t('how')), el('ul', { className: 'how' }, w.read[L].map(s => el('li', {}, s)))); const b = tries(id); if (b.length) out.push(el('h3', {}, t('use')), el('div', { className: 'row' }, b)); for (const tw of twins(id)) out.push(el('h3', {}, `${t('other')} ${tw.plane}`), el('p', {}, tw.text), el('div', { className: 'row gap' }, btn(t('goSee') + ' ›', () => fly2(tw.to, tw.id)))); if (w.see) out.push(el('h3', {}, t('see')), el('div', { className: 'row' }, btn(SCENE_NAMES[w.see][0][L], () => setScene(w.see)))); return out;
}
let pad = null;
function stick(x, y) { a.stick.x = x; a.stick.y = y; if (pad) { pad.style.left = 50 + x * 40 + '%'; pad.style.top = 50 + y * 40 + '%'; } }
function padBox(brake) {
  pad = el('i'); const box = el('div', { className: 'pad' }, pad); let on = false; const mv = e => { const r = box.getBoundingClientRect(), c = v => Math.max(-1, Math.min(1, v)); a.demo = 0; const x = c(((e.clientX - r.left) / r.width - .5) * 2.5), y = c(((e.clientY - r.top) / r.height - .5) * 2.5); stick(fine(x), fine(y)); pad.style.left = 50 + x * 40 + '%'; pad.style.top = 50 + y * 40 + '%'; }; box.addEventListener('pointerdown', e => { on = true; box.setPointerCapture(e.pointerId); mv(e); }); box.addEventListener('pointermove', e => on && mv(e)); for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, () => { on = false; stick(0, 0); });
  return el('div', { className: 'row', style: 'flex-wrap:nowrap;gap:14px' }, box, el('div', {}, el('p', { className: 'hint' }, t('stickHint')), brake && brakeBtn()));
}
function brakeBtn() { const b = btn(t('brakes'), () => {}); b.style.marginTop = '8px'; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); a.brakePedal = 1; }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { a.brakePedal = 0; }); return b; }
// ---- missions in the cockpit: only the A-29 has them, over Rio
let job = null; const JOBS = kit.JOBS, goalEl = $('#goal'), kept = () => parse(store.get('cabin.missions')), JT = { head: ['Missions over Rio', 'Missões no Rio'], sum: ['Always by day, in clear and calm weather.', 'Sempre de dia, com tempo claro e sem vento.'], all: ['All situations', 'Todas as situações'], restart: ['Start again', 'Recomeçar'], see: ['Show me how', 'Ver como se faz'], mine: ['Now I fly', 'Agora eu voo'], demo: ['The aeroplane is flying the mission by itself. Watch the glass and the line under it.', 'O avião está voando a missão sozinho. Observe o vidro e a linha embaixo dele.'], shown: ['That is how it is done', 'É assim que se faz'], done: ['Mission done', 'Missão cumprida'], not: ['Not this time', 'Desta vez não deu'], next: ['Next mission', 'Próxima missão'] };
const stars = n => { const e = el('span', { className: 'stars', role: 'img', 'aria-label': n + '/3' }, '★'.repeat(n) + '☆'.repeat(3 - n)); return e; };
function startJob(m, demo) { leaveGuide(); if (solo) endSolo(); quiz = null; told = null; job = JOBS.begin(m); job.demo = !!demo; a = job.a; frozen = false; rate = 1; push = null; ui.page = null; ui.range = 10; ui.sel = ui.marks = null; ui.good = undefined; closePop(); a.brakePedal = 0; if (tab !== 'fly') { tab = 'fly'; tabs(); } render(); look(m.rings || m.id === 'cristo' ? 'front' : 'whole'); settleTop(); }
function quitJob() { if (!job) return; a.goal = null; if (job.demo) stick(0, 0); a.brakePedal = 0; job = null; rate = 1; }
function jobTick(dt) { if (!job || job.over) return; JOBS.tick(job, dt); const r = job.over; if (!r) return; if (!job.demo) store.set('cabin.missions', JSON.stringify(JOBS.keep(kept(), job.m.id, r))); rate = 1; stick(0, 0); a.brakePedal = a.ground ? 1 : 0; render(); settleTop(); }
const jobList = () => { const have = kept(); return JOBS && [el('h3', {}, JT.head[L]), el('div', { className: 'jobs' }, JOBS.MISSIONS.map(m => { const b = btn(m.name[L], () => startJob(m)); b.append(stars(have[m.id]?.s || 0)); return b; })), el('p', { className: 'hint note' }, JT.sum[L])]; };
function jobView() {
  const { m, over: r, demo } = job, i = JOBS.MISSIONS.indexOf(m), n = JOBS.MISSIONS[i + 1];
  return [el('div', { className: 'row' }, btn('‹ ' + JT.all[L], () => { setScene('janeiro'); render(); }), btn(JT.restart[L], () => startJob(m, demo && !r)), !demo && btn(JT.see[L], () => startJob(m, true)), demo && btn(JT.mine[L], () => startJob(m))), el('h2', { style: 'margin-top:18px' }, m.name[L]), el('p', {}, m.brief[L]), el('p', { className: 'note' }, m.tip[L]), demo && !r && el('p', { className: 'q' }, JT.demo[L]),
    r && el('div', { className: 'verdict ' + (r.stars ? 'good' : 'bad') }, el('b', {}, JT[demo ? 'shown' : r.stars ? 'done' : 'not'][L]), !demo && el('p', { className: 'big stars' }, stars(r.stars)), el('p', {}, r.why[L]), !demo && r.stars > 0 && n && el('div', { className: 'row gap' }, btn(JT.next[L] + ' ›', () => startJob(n))))];
}
const lookTip = () => canGlance() && el('p', { className: 'hint note' }, LOOK.tip[L]);
function flyView() {
  const ctl = (n, ...k) => el('div', { className: 'ctl' }, el('span', {}, n), el('div', { className: 'row' }, k.flat())), val = f => { const e = el('span', { className: 'val' }); vals.push([e, f]); return e; };
  const knobs = kit.knobs.map(([n, id, v, lo, hi]) => ctl(t(n), picks(id, ...lo), val(() => v(a)), picks(id, ...hi)));
  const fr = btn('', () => { frozen = !frozen; tickUi(); }); vals.push([fr, () => frozen ? t('resume') : t('freeze')]);
  if (job) return [jobView(), toldView(), !job.demo && !job.over && [el('h3', {}, t('stick')), padBox(true), lookTip()], el('div', { className: 'row gap' }, fr, rates()), !job.demo && !job.over && [typing(), el('h3', {}, t('levers')), kit.levers.map(([n, ...q]) => ctl(t(n), picks(...q))), el('h3', {}, t('autopilot')), ctl('', taps(...kit.buttons)), knobs]].flat(3);
  return [toldView(), el('p', { className: 'hint' }, t('flyIntro'), narrow() ? ' ' + t('twice') : ''), jobList(), el('h3', {}, t('situation')), el('div', { className: 'scenes' }, Object.keys(SCENE_NAMES).map(k => btn(SCENE_NAMES[k][0][L], () => { setScene(k); render(); }, a.id === k))), a.id && el('p', { className: 'note' }, SCENE_NAMES[a.id][1][L]), a.map && el('p', { className: 'q', id: 'sights' }, P.sights(a, L)), el('div', { className: 'row gap' }, fr, rates()), typing(), airView(), el('h3', {}, t('stick')), padBox(true), lookTip(), el('h3', {}, t('levers')), kit.levers.map(([n, ...q]) => ctl(t(n), picks(...q))), el('h3', {}, t('autopilot')), ctl('', taps(...kit.buttons)), knobs];
}

// ---- guide: one chapter at a time, one step at a time
let G = null; const doneSet = new Set((store.get('done') || '').split(',').filter(Boolean)), step = () => G && G.c.steps[G.i];
function openChapter(c, keep) {
  if (!keep) { a = begin(c, ui); } G = { c, i: -1 }; tab = 'guide'; frozen = false; rate = 1; ui.page = null; ui.mode = kit.map; ui.range = c.flight ? 20 : 40; if (c.id === 'cruise') ui.range = 40; stick(0, 0); a.brakePedal = 0; tabs(); next(); if (narrow()) scrollTo(0, $('#top').offsetHeight);
}
function next() {
  G.i++; G.save = keepPlane(); Object.assign(G, { lost: false, held: 0, done: 0, auto: 0, wrong: null, waiting: false }); rate = 1; closePop(); ui.good = undefined; ui.sel = null; a.stick.x = a.stick.y = 0; a.brakePedal = 0; const s = step();
  if (!s) { doneSet.add(G.c.id); store.set('done', [...doneSet].join(',')); ui.marks = null; look('whole'); } else { if (s.opts) G.order = null; show(); } render();
}
// a corner of the ceiling, close enough to read the labels
function zoomIn(b) { const O = N.AREAS.overhead, x0 = Math.min(...b.map(q => q[0])), y0 = Math.min(...b.map(q => q[1])), x1 = Math.max(...b.map(q => q[0] + q[2])), y1 = Math.max(...b.map(q => q[1] + q[3])), w = Math.max(400, x1 - x0 + 60), h = Math.max(260, y1 - y0 + 60), x = Math.max(O[0], Math.min(O[0] + O[2] - w, (x0 + x1 - w) / 2)), y = Math.max(O[1], Math.min(O[1] + O[3] - h, (y0 + y1 - h) / 2)); cam.area = 'overhead'; fitTo([x, y, w, h], 4); drawAreas(); }
// on a narrow screen the guide goes close to the control it asks for, until a finger fits on it
const narrow = () => stage.clientWidth < 600, FINGER = 34;
const closeUp = ids => closeBoxes(ids.map(spot));
function closeBoxes(b) { const k = FINGER / Math.min(...b.map(q => Math.max(q[2], q[3]))); if (k <= cam.tk) return false; const was = cam.tk, r = stage.getBoundingClientRect(), x0 = Math.min(...b.map(q => q[0])), y0 = Math.min(...b.map(q => q[1])), x1 = Math.max(...b.map(q => q[0] + q[2])), y1 = Math.max(...b.map(q => q[1] + q[3])), w = Math.max(r.width / k, 210, x1 - x0 + 24), h = Math.max(150, y1 - y0 + 24); fitTo([(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h], 4); return cam.tk > was * 1.15; }
const offGlass = b => cam.tx + b[0] * cam.tk < -2 || cam.ty + b[1] * cam.tk < 0 || cam.tx + (b[0] + b[2]) * cam.tk > stage.clientWidth + 2 || cam.ty + (b[1] + b[3]) * cam.tk > stage.clientHeight + 2;
function around(b) { const x0 = Math.min(...b.map(q => q[0])), y0 = Math.min(...b.map(q => q[1])), x1 = Math.max(...b.map(q => q[0] + q[2])), y1 = Math.max(...b.map(q => q[1] + q[3])), w = Math.max(400, x1 - x0 + 40), h = Math.max(260, y1 - y0 + 40); fitTo([(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h], 4); }
// what is still too small for a finger gets a full-size button under the words, and typing gets the phone's own keyboard
function bigHands(s) {
  if (!narrow() || !s.ok) return null; const small = spotsOf(s).map(k => ONE[k]).filter(c => c && Math.max(c.b[2], c.b[3]) * cam.tk < 26), out = small.flatMap(c => c.tap ? [mirror(c.name || WORDS[c.lesson].name[L], c.tap, c.on)] : c.picks.map(pick));
  if (s.type) out.unshift(...typeBox());
  return out.length ? el('div', { className: 'row gap hands' }, out) : null;
}
function typeBox() { const box = el('input', { type: 'text', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, placeholder: t('typeHere'), 'aria-label': t('typeHere') }); box.addEventListener('input', () => { for (const q of box.value.toUpperCase()) if (KEYS.some(o => o.k === q)) key(a, q); box.value = ''; settleNow(); }); for (const k of ['focus', 'input']) box.addEventListener(k, () => { if (cam.area !== 'mcdu') look('mcdu'); }); return [box, btn('CLR', () => { S.click(); key(a, 'CLR'); settleNow(); })]; }
const typing = () => narrow() && KEYS?.length && N.AREAS.mcdu ? el('div', { className: 'row gap hands' }, typeBox()) : null;
const settleTop = () => { if (narrow()) scrollTo(0, $('#top').offsetHeight); };
const focusOn = b => { const h = homeOf(b); h === 'overhead' ? zoomIn(b) : look(h); };
function show() { show0(); const s = step(), ids = spotsOf(s); G.close = narrow() && !!s.ok && !s.fly && cam.area !== 'mcdu' && ids.every(k => ONE[k]) && closeUp(ids); if (narrow() && (!s.fly || a.ground) && !G.close && ids.some(k => offGlass(spot(k)))) around(ids.map(spot)); if (narrow() && scrollY > $('#top').offsetHeight + 4) scrollTo(0, $('#top').offsetHeight); }
function show0() { const s = step(), b = spotsOf(s).map(spot), h = homeOf(b); ui.marks = b; if (h === 'overhead' && s.spot !== 'overhead') return zoomIn(b); look(s.area || (['taxi', 'takeoff', 'land'].includes(G.c.id) || G.c.pad ? { captain: 'front', centre: 'front', shield: 'front', rpanel: 'front', pedestal: 'whole' }[h] || h : h)); }
// each step remembers how it began, so that a crash costs one step and not the lesson
function keepPlane() { try { return structuredClone(a); } catch { return null; } }
function retry() { a = structuredClone(G.save); Object.assign(G, { lost: false, held: 0, done: 0, auto: 0, wrong: null, waiting: false }); rate = 1; ui.good = undefined; stick(0, 0); a.brakePedal = 0; show(); render(); }
const reading = () => G && tab === 'guide' && G.c.still && step() && !step().ok;
function finishStep() { if (G.done) return; G.done = performance.now(); ui.good = true; stick(0, 0); a.brakePedal = 0; rate = 1; render(); }
// called for every tick of the aeroplane, so that fast time stops at the right moment
function watch(dt) { const s = step(); if (!s || G.done) return; if (a.over) { if (!G.lost) { G.lost = true; G.auto = 0; stick(0, 0); rate = 1; render(); } return; } if (G.auto) { assist(a, ui, s, G.auto === 1); G.auto = 2; } if (s.ready && G.waiting !== !s.ready(a)) { G.waiting = !s.ready(a); render(); } if (!s.ok) return; if (s.ok(a, ui)) { G.held += dt; if (G.held >= (s.hold || .25)) finishStep(); } else G.held = 0; }
function guideView() {
  if (!G) { const card = c => { const n = CHAPTERS.indexOf(c) + 1, b = btn('', () => openChapter(c)); b.replaceChildren(el('i', {}, doneSet.has(c.id) ? '✓' : n), el('b', {}, c.name[L]), el('span', {}, c.sum[L])); if (doneSet.has(c.id)) b.classList.add('done'); return b; }, sec = (k, f) => [el('h3', {}, t(k)), el('div', { className: 'chapters' }, CHAPTERS.filter(f).map(card))]; return [el('h2', {}, t('guide')), el('p', {}, t('guideIntro')), kit.G.SECTIONS.flatMap(([k, ids]) => sec(k, c => ids.includes(c.id))), el('p', { className: 'hint legal' }, t('legal'))]; }
  const c = G.c, s = step(), head = [el('div', { className: 'row' }, btn('‹ ' + t('chapters'), () => { leaveGuide(); ui.page = null; look('whole'); render(); }), btn(t('restart'), () => openChapter(c))), el('div', { className: 'dots', style: 'margin-top:14px' }, c.steps.map((_, i) => el('i', { className: i < G.i ? 'good' : i === G.i ? 'cur' : '' })))];
  if (!s) { const n = CHAPTERS[CHAPTERS.indexOf(c) + 1], go = n && btn(`${n.name[L]} ›`, () => openChapter(n, n.flight && c.flight)); return [head, el('h2', { style: 'margin-top:18px' }, t('chapterDone')), el('p', {}, n ? t(n.flight && c.flight ? 'sameFlight' : 'nextUp') : t('allDone')), el('div', { className: 'row gap' }, go || btn(t('test'), () => go2test()))]; }
  const out = [head, el('p', { className: 'count' }, `${c.name[L]} · ${G.i + 1}/${c.steps.length}`)];
  if (G.lost) { out.push(el('p', { className: 'say' }, t('fell')), el('div', { className: 'row gap' }, G.save && btn(t('retry'), retry, true))); return out; }
  if (G.waiting) { out.push(el('p', { className: 'say' }, t('waitABit')), el('div', { className: 'row gap' }, rates())); return out; }
  if (c.air && G.i === 0 && report(a, PLANE, c.air[2])) out.push(el('p', { className: 'hint' }, atis()));
  out.push(el('p', { className: 'say' }, s.say[L])); const why = el('p', { className: 'why' }, s.why[L]);
  if (s.type) out.push(el('p', { className: 'typed' }, s.type), el('p', { className: 'hint' }, t('typeHint')));
  if (s.opts) { G.order ||= s.opts(a).map((o, i) => [o, i]).sort((p, q) => (p[0][0] < q[0][0] ? -1 : 1)); out.push(el('div', { className: 'opts' }, G.order.map(([o, i]) => { const b = btn(o[L], () => { if (i === s.right) { G.wrong = null; finishStep(); } else { G.wrong = i; render(); } }); if (G.done) { b.disabled = true; if (i === s.right) b.classList.add('good'); } else if (G.wrong === i) b.classList.add('bad'); return b; }))); if (G.wrong !== null && !G.done) out.push(el('p', { className: 'verdict bad' }, el('b', {}, t('lookAgain')))); if (G.done) { const n = btn(t('next') + ' ›', next); out.push(el('div', { className: 'verdict good' }, el('b', {}, t('right'))), why, el('div', { className: 'row gap' }, n)); } return out; }
  const big = !G.done && bigHands(s); if (big && s.type) out.push(big);
  out.push(why); if (G.done) { out.push(el('div', { className: 'verdict good' }, el('b', {}, t('doneStep')))); return out; }
  if (big && !s.type) out.push(big);
  const row = []; if (!s.ok) row.push(btn(t('gotIt') + ' ›', next, true)); else if (s.does || s.fly) row.push(btn(t('doIt'), () => { G.auto = 1; if (frozen) frozen = false; }, !!G.auto)); row.push(btn(t('showMe'), show)); out.push(el('div', { className: 'row gap' }, row));
  if (s.wait && !s.slow) out.push(el('div', { className: 'row gap' }, el('span', { className: 'hint' }, t('faster')), rates())); if (c.pad) out.push(el('div', { style: 'margin-top:18px' }, padBox(false))); if (s.brake) out.push(el('div', { className: 'row gap' }, brakeBtn())); return out;
}
const go2test = () => { leaveGuide(); go('test'); };

// ---- test: a flight without help
let solo = null; const soloDone = new Set((store.get('solo') || '').split(',').filter(Boolean));
function startSolo(task) { quiz = null; solo = newRun(task, ui, kit.G); a = solo.a; frozen = false; rate = 1; ui.page = null; ui.mode = kit.map; ui.range = 20; ui.sel = ui.marks = null; ui.good = undefined; stick(0, 0); a.brakePedal = 0; closePop(); look(task.pad ? 'front' : 'whole'); render(); settleTop(); }
function endSolo() { solo = null; ui.marks = null; ui.page = null; ui.good = undefined; rate = 1; closePop(); stick(0, 0); a.brakePedal = 0; }
function soloTick(dt) { if (!solo || solo.over || !judge(solo, a, dt)) return; if (!solo.hints) { soloDone.add(solo.task.id); store.set('solo', [...soloDone].join(',')); } rate = 1; ui.marks = null; render(); }
function hint() { const i = solo.ok.findIndex((v, k) => !v && (solo.task.items[k].after === undefined || solo.seen[solo.task.items[k].after])); if (i < 0) return; solo.hints++; ui.marks = solo.task.items[i].spots.map(spot); focusOn(ui.marks); if (narrow() && cam.area !== 'mcdu' && solo.task.items[i].spots.every(k => ONE[k])) closeUp(solo.task.items[i].spots); solo.hinted = i; }
function soloView() {
  const k = solo.task, clock = el('span', {}), hints = el('span', {}); vals.push([clock, () => `${Math.floor(solo.t / 60)}:${String(Math.floor(solo.t % 60)).padStart(2, '0')}`], [hints, () => `${t('hints')}: ${solo.hints}`]);
  const head = [el('div', { className: 'row' }, btn('‹ ' + t('test'), () => { endSolo(); look('whole'); render(); }), btn(t('restart'), () => startSolo(k))), el('h2', { style: 'margin-top:18px' }, k.name[L]), el('p', {}, k.sum[L]), el('p', { className: 'count' }, clock, ' · ', hints)];
  const list = el('ul', { className: 'checks' }, k.items.map((q, i) => { const e = el('li', {}, q.name[L]); lights.push([e, () => solo?.ok[i]]); return e; }));
  if (solo.over) return [...head, list, el('div', { className: 'verdict good' }, el('b', {}, t(solo.hints ? 'soloHelped' : 'soloClean'))), el('div', { className: 'row gap' }, btn(t('again'), () => startSolo(k)))];
  return [...head, list, el('div', { className: 'row gap' }, btn(t('hint'), hint)), el('div', { className: 'row gap' }, el('span', { className: 'hint' }, t('faster')), rates()), typing(), k.pad && el('div', { style: 'margin-top:18px' }, padBox(true))];
}

// ---- test: ten questions
function startQuiz(seed = Date.now()) { quiz = { list: round(seed), i: 0, marks: [], done: false }; ask(); }
function ask() { const q = quiz.cur = quiz.list[quiz.i]; quiz.done = false; a = q.a; frozen = true; ui.page = q.page || null; ui.mode = kit.map; ui.range = 80; const w = P.toWp(a); if (w) ui.range = RANGES.find(r => r > w.nm * 1.1) || 320; ui.sel = null; ui.marks = null; ui.good = undefined; look(q.area || (q.ctl ? homeOf(q.ctl.map(k => ONE[k].b)) : q.kind === 'read' ? home(q.id) : 'whole')); render(); settleTop(); }
function settle(ok, given) { quiz.done = true; quiz.ok = ok; quiz.given = given; quiz.marks.push(ok); ui.good = ok; const c = quiz.cur.ctl; if (c) { ui.marks = c.map(spot); focusOn(ui.marks); } else if (quiz.cur.area) { ui.sel = null; look(quiz.cur.area); } else { ui.sel = quiz.cur.id; ui.selBox = null; look(home(quiz.cur.id)); } render(); }
const answerFind = h => { const want = quiz.cur.id, ok = h.id === want || want === 'nd' && h.id === 'nd' || want === 'memo' && h.id === 'ewd'; settle(ok, WORDS[h.id].name); };
function testView() {
  if (solo) return soloView().filter(Boolean); const best = store.get('best'); if (!quiz) return [el('h2', {}, t('test')), el('p', {}, t('testIntro')), best && el('p', { className: 'note' }, `${t('best')}: ${best}/10`), el('div', { className: 'row gap' }, btn(t('start'), () => startQuiz())), el('h3', {}, t('solo')), el('p', { className: 'hint' }, t(TASKS.length ? 'soloIntro' : 'noSolo')), el('div', { className: 'chapters' }, TASKS.map((k, i) => { const b = btn('', () => startSolo(k)); b.replaceChildren(el('i', {}, soloDone.has(k.id) ? '✓' : i + 1), el('b', {}, k.name[L]), el('span', {}, k.sum[L])); if (soloDone.has(k.id)) b.classList.add('done'); return b; }))].filter(Boolean);
  if (quiz.i >= quiz.list.length) { const n = quiz.marks.filter(Boolean).length; if (n > (+best || 0)) store.set('best', n); const miss = [...new Set(quiz.list.filter((_, i) => !quiz.marks[i]).map(q => q.id))]; return [el('h2', {}, t('score')), el('p', { className: 'big' }, `${n}/10`), miss.length ? el('h3', {}, t('study')) : null, el('div', { className: 'list' }, miss.map(i => btn(WORDS[i].name[L], () => { quiz = null; frozen = false; choose(i); }))), el('div', { className: 'row gap' }, btn(t('again'), () => startQuiz()))]; }
  const q = quiz.cur, out = [el('div', { className: 'dots' }, quiz.list.map((_, i) => el('i', { className: i < quiz.marks.length ? quiz.marks[i] ? 'good' : 'bad' : i === quiz.i ? 'cur' : '' }))), el('p', { className: 'q' }, q.q[L])];
  if (q.kind === 'find' || q.ctl) { if (!quiz.done) out.push(el('p', { className: 'hint' }, t('clickOn'), narrow() ? ' ' + t('twice') : '')); } else out.push(el('div', { className: 'opts' }, q.options.map(o => { const b = btn(o[L], () => settle(o[0] === q.right[0], o)); if (quiz.done) { b.disabled = true; if (o[0] === q.right[0]) b.classList.add('good'); else if (o === quiz.given) b.classList.add('bad'); } return b; })));
  if (quiz.done) { const w = WORDS[q.id]; out.push(el('div', { className: 'verdict ' + (quiz.ok ? 'good' : 'bad') }, el('b', {}, t(quiz.ok ? 'right' : 'wrong')), el('p', {}, q.why ? q.why[L] : q.ctl ? `${q.ctl.map(k => ONE[k].name || WORDS[q.id].name[L]).join(', ')}. ${w.what[L]}` : q.kind === 'find' ? `${w.name[L]}. ${w.what[L]}` : (w.now ? w.now(a)[L] : '')), q.kind === 'read' && !quiz.ok ? el('p', { className: 'hint note' }, w.read[L][0]) : null)); const n = btn(t('next') + ' ›', () => { quiz.i++; if (quiz.i < quiz.list.length) ask(); else { ui.sel = null; look('whole'); render(); } }); out.push(n); requestAnimationFrame(() => { n.focus({ preventScroll: true }); if (narrow() && n.getBoundingClientRect().bottom > innerHeight) n.scrollIntoView({ block: 'end' }); }); } return out;
}
function tickUi() { { const s = [ui.side ? figures() : '', job && !job.over ? JOBS.line(job, L) : ''].filter(Boolean).join('\n'); if (goalEl.textContent !== s) goalEl.textContent = s; } if (a.map) { const e = $('#sights'), s = e && P.sights(a, L); if (e && e.textContent !== s) e.textContent = s; } if (nowBox) { const s = WORDS[ui.sel].now(a)[L]; if (nowBox.textContent !== s) nowBox.textContent = s; } for (const [e, f] of lights) { const v = !!f(); if (e.classList.contains('on') !== v) { e.classList.toggle('on', v); e.setAttribute('aria-pressed', v); } } for (const [e, f] of vals) { const s = String(f()); if (e.textContent !== s) e.textContent = s; } }

// ---- the pilot's book: it opens over everything, and the aeroplane waits
let bookAt = 0, bookOpen = false, wasFrozen = false; const bookEl = $('#book'), LOG = () => { try { return JSON.parse(store.get('log')) || []; } catch { return []; } };
const sister = PLANE === 'rio' ? await import('./f14/plane.js') : null;
function openBook(at = bookAt) { if (!bookOpen) { wasFrozen = frozen; frozen = true; } bookOpen = true; bookAt = at; closePop(); S.click(); drawBook(); bookEl.hidden = false; bookEl.focus({ preventScroll: true }); if (narrow()) scrollTo(0, 0); }
function closeBook() { if (!bookOpen) return; bookOpen = false; bookEl.hidden = true; frozen = wasFrozen; }
function follow(q) {
  closeBook(); if (q.read) { if (tab === 'test') { quiz = null; if (solo) endSolo(); } return choose(q.read); } if (q.course) { if (PLANE !== 'a29') { store.set('plane', 'a29'); location.search = '?plane=a29&course=1'; return; } return openChapter(CHAPTERS.find(c => c.id === kit.G.SCHOOL[0].id)); }
  if (q.chapter) { if (tab === 'test') go('guide'); return openChapter(CHAPTERS.find(c => c.id === q.chapter)); } if (q.task) { go('test'); return startSolo(TASKS.find(k => k.id === q.task)); } if (q.sky) { store.set('hour', q.sky[0]); store.set('weather', q.sky[1]); go('fly'); setScene(q.scene); look(N.AREAS.window ? 'window' : 'front'); render(); }
}
const leaf = q => q.pic ? (() => { const e = el('canvas', { width: q.pic.w, height: q.pic.h, 'aria-hidden': 'true' }); e.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(q.pic.o.buffer), q.pic.w, q.pic.h), 0, 0); return e; })() : q.table ? el('table', {}, el('tbody', {}, q.table.map(([a0, b]) => el('tr', {}, el('th', { scope: 'row' }, a0), el('td', {}, String(b)))))) : q.dl ? el('dl', {}, q.dl.map(([a0, b]) => [el('dt', {}, a0), el('dd', {}, b)])) : q.list ? el('div', { className: 'card' }, el('h4', {}, q.name), el('p', {}, q.sum), el('ul', {}, q.list.map(s => { const c = el('input', { type: 'checkbox' }); return el('li', {}, el('label', {}, c, s)); })), el('div', { className: 'row' }, q.chapter && btn(BT.help[L] + ' ›', () => follow({ chapter: q.chapter })), btn(BT.alone[L] + ' ›', () => follow({ task: q.task })))) : q.links ? el('div', {}, el('h4', {}, q.h), el('p', { className: 'links' }, q.links.map(([s, to]) => btn(s, () => follow(to))))) : q.go ? el('div', { className: 'row' }, q.go.map(([s, to]) => btn(s + ' ›', () => follow(to)))) : q.h ? el('h4', {}, q.h) : q.small ? el('p', { className: 'small' }, q.small) : el('p', {}, q.p);
function drawBook() {
  const all = spreads(kit, L, { log: LOG(), sister }), n = all.length, i = Math.max(0, Math.min(n - 1, bookAt)), [, title, l, r] = all[i], turn = d => { bookAt = i + d; S.click(); drawBook(); }, page = (kids, num) => el('div', { className: 'page' }, kids, el('span', { className: 'folio' }, num)), menu = el('select', { 'aria-label': BT.contents[L] }, all.map((q, k) => el('option', { value: k, selected: k === i }, q[1]))); menu.addEventListener('change', () => { bookAt = +menu.value; drawBook(); });
  const a0 = btn('‹ ' + BT.prev[L], () => turn(-1)), b = btn(BT.next[L] + ' ›', () => turn(1)); a0.disabled = i === 0; b.disabled = i === n - 1; bookEl.setAttribute('aria-label', BT.title[L]);
  bookEl.replaceChildren(el('div', { className: 'binding' }, el('div', { className: 'cover' }, el('b', {}, BT.title[L]), el('span', {}, kit.name || 'Airbus A320'), menu, btn(BT.close[L], closeBook)), el('div', { className: 'open' }, page([el('h2', {}, title), ...l.map(leaf)], i * 2 + 1), page(r.map(leaf), i * 2 + 2)), el('div', { className: 'cover' }, a0, el('span', {}, `${i + 1}/${n}`), b)));
}
bookEl.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') closeBook(); else if (e.target.tagName !== 'SELECT' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { bookAt += e.key === 'ArrowRight' ? 1 : -1; drawBook(); bookEl.focus(); } });
// every landing is written down, whoever flew it by hand
let flew = null; function landings() { const g = a.ground, v = flew; flew = { a, g, alt: a.alt, t: a.t, vs: v?.a === a && a.t > v.t ? (a.alt - v.alt) / (a.t - v.t) : 0 }; if (v?.a !== a || v.g || !g || a.over || PLANE === 'rio' || job?.demo) return; hit = Math.min(1, Math.abs(v.vs) / 4); if (tab !== 'fly' && !solo && !G?.c.pad) return; const d = new Date(), l = LOG(); l.unshift({ d: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, n: PLANES.find(p => p[0] === PLANE)[1], f: Math.round(Math.abs(v.vs) * 196.85), k: Math.round(P.cas(a)), w: Air.sky.weather }); store.set('log', JSON.stringify(l.slice(0, 14))); }
// when a landing in Fly is over, the panel explains it. Rolling again, or another situation, puts it away
let told = null, note = null, byHand = null; function explain() { if (PLANE === 'rio' || job?.demo) return; note ||= D.recorder(PLANE, P); if (byHand?.a !== a) byHand = { a, t: -999 }; if (!a.ground && Math.hypot(a.stick.x, a.stick.y) > .03) byHand.t = a.t; const q = note(a); if (q && !G && (tab === 'fly' || solo) && (q.down?.t ?? a.t) - byHand.t < 60) store.set('progress', JSON.stringify(PG.add(PG.read(store.get('progress')), PG.entry(q, D.judge(q, P), { w: Air.sky.weather })))); if (q && tab === 'fly' && !G && !solo) { told = { q, a, sky: { ...Air.sky } }; a.brakePedal = 0; stick(0, 0); render(); settleTop(); } }
function notebook() { const l = PG.read(store.get('progress')), w = PG.words(l, L); if (!w) return null; const k = w.q.worst?.k, go = k && el('a', { href: '?plane=a29&chapter=' + PG.LESSON[k] }, PG.SAY.lesson[L] + ' ›'); return el('div', { className: 'notes' }, el('h3', {}, PG.SAY.title[L]), leaf({ pic: PG.chart(l) }), el('p', {}, w.trend), w.worst && el('p', {}, w.worst, ' ', go), el('p', {}, el('a', { href: './#notebook' }, ['Open the whole notebook', 'Abrir o caderno inteiro'][L] + ' ›'))); }
function toldView() {
  if (told?.a !== a) return null; const { q } = told, v = D.judge(q, P), n = q.scene; return el('section', { className: 'told', 'aria-label': t('toldL') }, el('h3', {}, t('toldL')), (told.film ||= {})[L] ||= screening(q, P, L, told.sky, calm.matches), q.path.length > 5 && leaf({ pic: D.draw(q, P, L) }), q.path.length > 5 && el('p', { className: 'hint' }, t('toldKey')),
    el('dl', {}, v.rows.flatMap(([k, m, s]) => [el('dt', {}, el('i', { className: 'm' + m }, ['●', '◐', '○'][m]), k[L]), el('dd', {}, s[L])])), el('p', { className: 'verdict ' + (v.good ? 'good' : '') }, el('b', {}, t(v.good ? 'toldGood' : 'toldNext')), el('span', {}, v.tip[L])), notebook(), el('div', { className: 'row' }, n && btn(t('toldAgain'), () => { setScene(n); render(); }), btn(t('toldClose'), () => { told = null; render(); })));
}
let hit = 0;
function sway(dt) { hit = Math.max(0, hit - dt * 1.6); if (calm.matches || frozen || rate > 4) { if (jolt[0] || jolt[1]) { jolt = [0, 0]; place(); } return; } const [x, y] = Air.shake(a, a.t); const n = [x, y + Math.sin(hit * 26) * hit * 9].map(v => Math.round(v * 2) / 2); if (n[0] !== jolt[0] || n[1] !== jolt[1]) { jolt = n; place(); } }

// ---- keys
const held = new Set(), ARROWS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
let push = null; const keys = () => { a.demo = 0; push = [(held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0), (held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0)]; };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || tab === 'test' && !solo) return;
  if (cam.area === 'mcdu' && tab !== 'read') { const k = e.key === 'Backspace' ? 'CLR' : e.key.toUpperCase(); if (k.length === 1 && k !== ' ' && KEYS.some(q => q.k === k) || k === 'CLR') { e.preventDefault(); key(a, k); return; } }
  if (N.SIDES && /^[qe]$/i.test(e.key)) { if (!held.has('look')) { held.add('look'); glance(/q/i.test(e.key) ? -1 : 1); } return; }
  if (e.key === 'b' || e.key === 'B') { a.brakePedal = 1; held.add(e.key); return; } if (ARROWS[e.key]) { e.preventDefault(); held.add(e.key); keys(); } else if (e.key === 'Escape') { if (pop) closePop(); else { ui.sel = null; look('whole'); if (!G && !solo) render(); } } });
addEventListener('keyup', e => { if (N.SIDES && /^[qe]$/i.test(e.key)) { if (held.delete('look')) glance(0); return; } if (held.delete(e.key)) { if (/^b$/i.test(e.key)) a.brakePedal = 0; else keys(); } }); addEventListener('blur', () => { if (held.delete('look')) glance(0); if (held.size) { held.clear(); keys(); } });

// ---- time
const notch = {}, STOPS = [...new Set([0, ...(P.DETENT ? Object.values(P.DETENT).filter(v => v >= 0) : []), ...(P.MIL ? [P.MIL] : []), ...(P.LEVER?.TOGA ? [P.LEVER.TOGA] : [])])]; let padOn = false, padB = false, padLook = 0;
function controller(dt) {
  const p = GP.read(); if (!p) { if (padOn) { padOn = false; stick(0, 0); } if (padB) { padB = false; a.brakePedal = 0; } return; } if (reading() || PLANE === 'rio' || tab === 'read' || tab === 'test' && !solo) return; if (p.hit.start && tab === 'fly') { frozen = !frozen; render(); }
  { const s = N.SIDES ? +p.now.rb - +p.now.lb : 0; if (s !== padLook) { padLook = s; glance(s); } }
  if (frozen) return; const on = !!(p.x || p.y); if (on) { a.demo = 0; push = null; } if (on || padOn) stick(p.x, p.y); padOn = on; if (p.brake !== padB) { padB = p.brake; a.brakePedal = padB ? 1 : 0; } const to = GP.lever(a.lever, p.power, dt, STOPS, notch); if (p.power && to !== a.lever) P.act(a, 'lever', to);
}
let last = 0, due = 0, acc = 0, slow = 0; const callEl = $('#call');
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; const m = 1 - Math.exp(-dt * 9); if (Math.abs(cam.tk - cam.k) + Math.abs(cam.tx - cam.x) + Math.abs(cam.ty - cam.y) > .01) { cam.k += (cam.tk - cam.k) * m; cam.x += (cam.tx - cam.x) * m; cam.y += (cam.ty - cam.y) * m; place(); }
  controller(dt); if (push) { stick(ease(a.stick.x, push[0], dt), ease(a.stick.y, push[1], dt)); if (!push[0] && !push[1] && !a.stick.x && !a.stick.y) push = null; }
  if (!frozen && !reading()) { acc += dt; if (a.demo && !pts.size) { a.stick.y = a.demo; if (a.floor) a.demo = 0, stick(0, 0); } while (acc > .0333) { acc -= .0333; for (let n = 0; n < rate; n++) { if (job) JOBS.show(job); P.step(a, .0333); blow(a, PLANE, pushes, .0333); landings(); explain(); jobTick(.0333); if (G && tab === 'guide') watch(.0333); if (solo) soloTick(.0333); } } }
  if (G?.done && tab === 'guide' && !step()?.opts && now - G.done > 1100) next();
  due += dt; if (due < (ui.side ? Math.max(.032, slow * 1.6) : .032)) return;   // the side view is dearer: a slow machine draws it less often, and the flying keeps its pace
  sway(due); due = 0; if (bookOpen) { S.hear(a, false); return; } ui.now = now / 1000; const strip = cam.y > 0 || cam.area === 'overhead'; ui.over = strip && cam.y > (N.OH - (N.CEIL ?? N.OH)) * cam.k; S.hear(a, !frozen && (tab !== 'test' || !!solo)); { const t0 = performance.now(); N.draw(a, ui); if (ui.side) slow += (Math.min(.12, (performance.now() - t0) / 1000) - slow) * .2; } g.putImageData(img, 0, N.OH); if (strip) g.putImageData(sky, 0, 0); const c = a.call && a.t - a.callT < 2.2 ? a.call : ''; if (callEl.textContent !== c) callEl.textContent = c; tickUi();
}
function all() { tabs(); drawAreas(); render(); if (bookOpen) drawBook(); }
S.set(store.get('sound') !== 'off'); for (const k of ['pointerdown', 'keydown']) addEventListener(k, S.wake, true); document.addEventListener('visibilitychange', () => S.rest(document.hidden));
drawAreas(); all(); look('whole'); place(); requestAnimationFrame(frame);
if (WORDS[ask0.get('read')]) choose(ask0.get('read')); if (ask0.get('read')) history.replaceState(null, '', '?plane=' + PLANE);
{ const c = CHAPTERS.find(q => q.id === ask0.get('chapter')); if (c) { history.replaceState(null, '', '?plane=' + PLANE); openChapter(c); } } if (ask0.get('course') && kit.G.SCHOOL) { history.replaceState(null, '', '?plane=' + PLANE); openChapter(CHAPTERS.find(c => c.id === kit.G.SCHOOL[0].id)); }
if (JOBS) { const m = JOBS.MISSIONS.find(q => q.id === ask0.get('mission')); if (m) { history.replaceState(null, '', '?plane=' + PLANE); startJob(m); } else if (ask0.has('missions')) { history.replaceState(null, '', '?plane=' + PLANE); setScene('janeiro'); go('fly'); } }
window.cockpit = { get job() { return job; }, mission: (id, demo) => startJob(JOBS.MISSIONS.find(m => m.id === id), demo), Air, air, book: openBook, closeBook,  S, PLANE, solo: id => { go('test'); startSolo(TASKS.find(k => k.id === id)); }, get run() { return solo; }, chapters: CHAPTERS, open: id => openChapter(CHAPTERS.find(c => c.id === id)), get guide() { return G; }, jump: i => { G.i = i - 1; next(); }, press, reach, CONTROLS, set rate(v) { rate = v; }, get a() { return a; }, ui, scene: setScene, choose, go, quiz: startQuiz, get q() { return quiz; }, look, set frozen(v) { frozen = v; }, cam };
