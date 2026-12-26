// Between the choice and the cockpit: the captain says hello. A click or a key skips him; with reduced motion he does not come at all.
import { px, W } from './gfx.js';
import { captain, CW, CH, LONG } from './captain.js';
const HINT = ['Click to skip', 'Clique para pular'];
let busy = false;
export function welcome(name, lang, quiet, then) {
  if (busy) return; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { then(); return; } busy = true;
  const make = (t, c) => Object.assign(document.createElement(t), { className: c }), box = make('div', 'hello'), cv = Object.assign(make('canvas', ''), { width: CW, height: CH }), hint = make('button', ''), g = cv.getContext('2d'), view = new ImageData(new Uint8ClampedArray(px.buffer), W, px.length / W); hint.type = 'button'; hint.textContent = HINT[lang]; box.append(cv, hint); let at = 0, done = false;
  // fill the window when that hides almost nothing; otherwise show the whole picture
  const size = () => { const w = innerWidth, h = innerHeight, k = w / h > 1.75 ? Math.max(w / CW, h / CH) : Math.min(w / CW, h / CH); cv.style.width = CW * k + 'px'; cv.style.height = CH * k + 'px'; };
  const end = () => { if (done) return; done = true; busy = false; removeEventListener('keydown', key, true); removeEventListener('resize', size); then(); }, key = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); end(); };
  const draw = t => { captain(t, { name }); g.putImageData(view, 0, 0, 0, 0, CW, CH); cv.style.opacity = Math.min(1, t / .3, Math.max(0, (LONG - t) / .35)); };
  const frame = now => { if (done || !box.isConnected) return; at ||= now; const t = (now - at) / 1000; draw(Math.min(t, LONG)); if (t < LONG) requestAnimationFrame(frame); else end(); };
  box.onclick = end; addEventListener('keydown', key, true); addEventListener('resize', size); size(); draw(0); document.body.append(box); hint.focus({ preventScroll: true }); if (!quiet) chime(); requestAnimationFrame(frame); setTimeout(end, LONG * 1000 + 1500);
}
// the soft bell of the cabin, and a glint when he winks
function chime() {
  try { const c = new AudioContext(), out = c.createGain(), t = c.currentTime; out.gain.value = .22; out.connect(c.destination); const bell = (when, f, v, len) => [1, 2.01, 3].forEach((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t + when); g.gain.linearRampToValueAtTime(v / (i * 3 + 1), t + when + .01); g.gain.exponentialRampToValueAtTime(.0008, t + when + len / (i + 1)); o.connect(g).connect(out); o.start(t + when); o.stop(t + when + len); }); bell(.3, 622, .8, 1.2); bell(.72, 494, .8, 1.6); bell(1.2, 2093, .25, .7); setTimeout(() => c.close(), 3600); } catch { /* no sound here */ }
}
