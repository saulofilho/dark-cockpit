// The entrance page: a door, then the choice. The address decides: nothing is the door, #inside is the choice, ?plane= is the simulator.
import { px, W } from './gfx.js';
import { paint, doorway, VW, VH } from './home.js';
import { portrait, SW, SH } from './portraits.js';
import { FLEET, EXTRA, CHART, TEXT } from './fleet.js';
import { welcome } from './intro.js';
import { diary } from './notebook.js';
const root = document.querySelector('#home'), calm = matchMedia('(prefers-reduced-motion: reduce)'), get = k => { try { return localStorage.getItem('darkcockpit.' + k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem('darkcockpit.' + k, v); } catch { /* private window */ } };
const el = (tag, p = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, p); e.append(...kids.flat().filter(Boolean)); return e; };
let L = get('lang') === 'pt' || !get('lang') && /^pt/i.test(navigator.language) ? 1 : 0, raf = 0, p = 0;
const bar = () => el('div', { className: 'bar' }, el('h1', {}, el('a', { href: './' }, 'LEARN TO FLY')), el('div', { className: 'lang' }, ['EN', 'PT'].map((s, i) => { const b = el('button', { type: 'button', className: L === i ? 'on' : '', onclick: e => { e.stopPropagation(); L = i; put('lang', i ? 'pt' : 'en'); show(); } }, s); b.setAttribute('aria-pressed', L === i); return b; })));

// ---- the door
paint();
function doorView() {
  const cv = el('canvas', { width: VW, height: VH }), g = cv.getContext('2d'), dark = el('div', { className: 'dark' }), enter = el('button', { type: 'button', className: 'enter' }, TEXT.enter[L]), box = el('div', { className: 'door' }, cv, bar(), enter, dark), view = new ImageData(new Uint8ClampedArray(px.buffer), W, px.length / W); let going = false, at = 0, k = 1;
  const draw = t => { doorway(p, t, L); g.putImageData(view, 0, 0, 0, 0, VW, VH); }, place = (z = 1) => { cv.style.transform = `translate(-50%, -50%) scale(${k * z})`; };
  const size = () => { const r = devicePixelRatio, w = box.clientWidth, h = box.clientHeight, raw = Math.max(w / VW, h / VH), whole = Math.ceil(raw * r - .01) / r; k = h / whole > 415 ? whole : raw; place(); };
  const frame = now => { if (!box.isConnected) return; if (!at) at = now; const s = (now - at) / 1000; p = s < .45 ? s / .45 : s < .95 ? 1 + (s - .45) / .5 : Math.min(3, 2 + (s - .95) / 1.1); draw(s); const z = Math.max(0, Math.min(1, (s - 1.75) / 1.05)); place(1 + z * z * 7); dark.style.opacity = Math.max(0, (z - .55) / .45); if (z < 1) raf = requestAnimationFrame(frame); else location.hash = 'inside'; };
  const open = () => { if (going) return; going = true; if (calm.matches) { location.hash = 'inside'; return; } box.classList.add('go'); clunk(); raf = requestAnimationFrame(frame); };
  cv.onclick = enter.onclick = open; p = 0; draw(0); new ResizeObserver(size).observe(box); return box;
}
// a lever, a heavy door, and the hum behind it
function clunk() {
  if (get('sound') === 'off') return; try {
    const c = new AudioContext(), out = c.createGain(), t = c.currentTime, n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); out.gain.value = .5; out.connect(c.destination); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hiss = (when, len, f, q, v, up = .005) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t + when); g.gain.linearRampToValueAtTime(v, t + when + up); g.gain.exponentialRampToValueAtTime(.001, t + when + len); s.connect(b).connect(g).connect(out); s.start(t + when); s.stop(t + when + len); };
    const thud = (when, f, v) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t + when); o.frequency.exponentialRampToValueAtTime(f * .45, t + when + .2); g.gain.setValueAtTime(v, t + when); g.gain.exponentialRampToValueAtTime(.001, t + when + .28); o.connect(g).connect(out); o.start(t + when); o.stop(t + when + .3); };
    hiss(.02, .09, 1900, 3, .5); hiss(.36, .12, 900, 2, .8); thud(.38, 130, .8); hiss(.45, .7, 2600, .7, .12, .12); hiss(.95, 1.1, 320, 1, .35, .3); thud(1.98, 95, .7); hiss(.9, 2, 180, .8, .5, .9); setTimeout(() => c.close(), 3400);
  } catch { /* no sound here */ }
}

// ---- behind it
const thumb = id => { const cv = el('canvas', { width: SW, height: SH, 'aria-hidden': 'true' }); cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(portrait(id).buffer), SW, SH), 0, 0); return cv; };
function insideView() {
  const last = get('plane'), card = ([id, name, line, all]) => { const n = Math.min(all, new Set((get((id === 'a320' ? '' : id + '.') + 'done') || '').split(',').filter(Boolean)).size); return el('a', { href: '?plane=' + id, onclick: e => { put('plane', id); if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); welcome(name, L, get('sound') === 'off', () => { location.href = '?plane=' + id; }); } }, thumb(id), el('div', {}, el('b', {}, name), el('span', {}, line[L]), n > 0 && el('i', {}, `${n}/${all} ${TEXT.of[L]}`))); };
  return el('div', { className: 'cabin' }, bar(), el('div', { className: 'aboard' }, el('h2', {}, TEXT.hello[L]), el('p', {}, TEXT.what[L]), el('p', {}, TEXT.name[L]), el('ul', { className: 'ways' }, TEXT.ways.map(([b, s]) => el('li', {}, el('b', {}, b[L]), s[L]))), el('div', { className: 'begin' }, el('div', {}, el('h3', {}, TEXT.never[L]), el('p', {}, TEXT.course[L])), el('a', { href: '?plane=a29&course=1', onclick: () => put('plane', 'a29') }, TEXT.begin[L] + ' ›')), el('div', { className: 'begin' }, el('div', {}, el('h3', {}, TEXT.note[L]), el('p', {}, TEXT.noteLine[L])), el('a', { href: '#notebook' }, TEXT.open[L] + ' ›')), FLEET.flatMap(f => [el('h3', {}, f.title[L]), el('div', { className: 'fleet' }, f.list.map(card))]), el('h3', {}, CHART.title[L]), el('a', { className: 'chartcard', href: 'map.html' }, el('img', { src: 'media/chart.png', alt: '', width: 640, height: 280 }), el('div', {}, el('b', {}, CHART.name[L]), el('span', {}, CHART.line[L]))), el('h3', {}, EXTRA.title[L]), el('div', { className: 'fleet' }, el('a', { href: 'ufo.html' }, thumb('ufo'), el('div', {}, el('b', {}, EXTRA.name[L]), el('span', {}, EXTRA.line[L])))), el('p', { className: 'legal' }, TEXT.legal[L])));
}
function show() { cancelAnimationFrame(raf); document.documentElement.lang = L ? 'pt-BR' : 'en'; root.replaceChildren(location.hash === '#notebook' ? el('div', { className: 'cabin' }, bar(), diary(L, get, put, show)) : location.hash === '#inside' ? insideView() : doorView()); }
addEventListener('hashchange', () => { show(); scrollTo(0, 0); }); addEventListener('pageshow', e => { if (e.persisted) { document.querySelector('.hello')?.remove(); show(); } }); show();
