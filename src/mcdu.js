// The flight computer's keyboard and screen. One field into the scratchpad, one line key to put it in place.
import { C, rgb, box, rim, text, tiny, clip } from './gfx.js';
import * as P from './plane.js';
export function newFms() { return { from: 'DARK/DARK', flt: 'DRK32', ci: 30, zfw: 56, cg: 28, block: 8, init: true, page: 'F-PLN', sub: 0, pad: '', msg: '', sure: false }; }
export function emptyFms() { return { from: '', flt: '', ci: null, zfw: null, cg: null, block: null, page: 'MENU', sub: 0, pad: '', msg: '', sure: false }; }
// keys, in pixels from the corner of the 130 by 204 plate
export const KEYS = [];
for (let i = 0; i < 6; i++) { KEYS.push({ k: 'L' + (i + 1), b: [0, 19 + i * 13, 8, 10] }, { k: 'R' + (i + 1), b: [122, 19 + i * 13, 8, 10] }); }
['DIR', 'PROG', 'PERF', 'INIT', 'DATA', '', 'F-PLN', 'RAD NAV', 'FUEL', 'SEC', 'ATC', 'MENU'].forEach((k, i) => k && KEYS.push({ k, s: { 'F-PLN': 'F-PL', 'RAD NAV': 'RAD' }[k] || k, b: [5 + (i % 6) * 20, 104 + (i / 6 | 0) * 12, 19, 11] }));
[['<', 'LEFT'], ['↑', 'UP'], ['>', 'RIGHT'], ['↓', 'DOWN']].forEach(([s, k], i) => KEYS.push({ k, s, arrow: i, b: [8 + (i % 2) * 21, 129 + (i / 2 | 0) * 12, 19, 11] }));
'123456789.0+'.split('').forEach((k, i) => KEYS.push({ k, s: k, round: true, b: [8 + (i % 3) * 14, 153 + (i / 3 | 0) * 12, 12, 11] }));
[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ/', ' ', 'OVF', 'CLR'].forEach((k, i) => KEYS.push({ k, s: k === ' ' ? 'SP' : k, b: [53 + (i % 5) * 15, 129 + (i / 5 | 0) * 12, 14, 11] }));
export const keyBox = k => KEYS.find(q => q.k === k).b;
const n1 = v => v.toFixed(1);
export function key(a, k) {
  const m = a.fms, digit = k.length === 1 && k !== '↑' && k !== '↓'; if (!a.sys.pw.dc && a.ground) return; m.sure = m.sure && k === 'L6';
  if (k === 'CLR') { if (m.msg) m.msg = ''; else if (m.pad) m.pad = m.pad === 'CLR' ? '' : m.pad.slice(0, -1); else m.pad = 'CLR'; return; }
  if (digit) { m.msg = ''; if (m.pad === 'CLR') m.pad = ''; if (m.pad.length < 18) m.pad += k; return; }
  if (['MENU', 'INIT', 'F-PLN', 'PERF', 'PROG', 'RAD NAV'].includes(k)) { m.page = k; m.sub = k === 'PERF' ? (a.ground && a.phase !== 'LANDING' ? 0 : 1) : 0; m.msg = ''; return; }
  if (k === 'LEFT' || k === 'RIGHT') { if (m.page === 'INIT' && !a.eng.some(e => e.run)) m.sub = 1 - m.sub; return; }
  if (k === 'UP' || k === 'DOWN') { if (m.page === 'F-PLN') m.sub = P.clamp(m.sub + (k === 'UP' ? 1 : -1), 0, Math.max(0, a.route.length - a.wp - 1)); return; }
  if (/^[LR][1-6]$/.test(k)) { const f = page(a).keys[k]; if (f) f(); else if (m.pad) m.msg = 'NOT ALLOWED'; return; }
  m.msg = 'NOT IN THIS MODEL';
}
function take(a, re, put, free) { const m = a.fms, s = m.pad; if (!s) { if (free) m.pad = free; return; } const q = re.exec(s); if (!q) { m.msg = 'FORMAT ERROR'; return; } const e = put(q); if (e) m.msg = e; else m.pad = ''; }
const num = (lo, hi, put) => q => { const v = +q[1]; if (v < lo || v > hi) return 'ENTRY OUT OF RANGE'; put(v); };
// every page: a title, up to six pairs of lines, and what each line key does
export function page(a) {
  const m = a.fms, p = a.perf, L = [], R = [], keys = {}, amber = n => ['_'.repeat(n), C.amber], G = C.green, B = C.cyan, W = C.white, V = P.speeds(a), sp = v => v ? [String(v), B] : amber(3); let t = m.page, tc = W;
  if (m.page === 'MENU') { t = 'MCDU MENU'; L[0] = ['', '<FMGC', G]; keys.L1 = () => { m.page = 'INIT'; m.sub = 0; }; }
  else if (m.page === 'INIT' && !m.sub) { t = 'INIT'; L[0] = ['CO RTE', '----------', W]; R[0] = ['FROM/TO', ...(m.from ? [m.from, B] : ['____/____', C.amber])]; L[1] = ['ALTN', '----', W]; L[2] = ['FLT NBR', ...(m.flt ? [m.flt, B] : amber(8))]; L[4] = ['COST INDEX', m.ci === null ? '---' : String(m.ci), m.ci === null ? W : B]; L[5] = ['CRZ FL', a.crz ? 'FL' + String(a.crz / 100).padStart(3, '0') : m.from ? '_____' : '-----', a.crz ? B : m.from ? C.amber : W]; R[4] = ['TROPO', '36090', B];
    keys.R1 = () => take(a, /^([A-Z]{4}\/[A-Z]{4})$/, q => { if (q[1] !== 'DARK/DARK') return 'NOT IN DATA BASE'; m.from = q[1]; if (a.ground) { a.route = P.CIRCUIT; a.wp = 0; } }); keys.L3 = () => take(a, /^([A-Z0-9]{2,8})$/, q => { m.flt = q[1]; }); keys.L5 = () => take(a, /^(\d{1,3})$/, num(0, 999, v => { m.ci = v; })); keys.L6 = () => m.from ? take(a, /^(?:FL)?(\d{2,3})$/, num(30, 390, v => { a.crz = v * 100; })) : m.msg = 'NOT ALLOWED'; }
  else if (m.page === 'INIT') { t = 'INIT FUEL PRED'; L[0] = ['TAXI', '0.2', B]; R[0] = ['ZFW/ZFWCG', ...(m.zfw ? [n1(m.zfw) + '/' + n1(m.cg), B] : ['__._/__._', C.amber])]; R[1] = ['BLOCK', ...(m.block ? [n1(m.block), B] : ['__._', C.amber])]; const ok = m.zfw && m.block; L[1] = ['TRIP/TIME', ok ? '2.1/0026' : '---.-/----', ok ? G : W]; L[4] = ['FINAL/TIME', '1.2/0030', B]; R[3] = ['TOW/LW', ok ? n1(m.zfw + m.block - .2) + '/' + n1(m.zfw + m.block - 2.3) : '---.-/---.-', ok ? G : W];
    keys.R1 = () => take(a, /^(\d{2}(?:\.\d)?)\/(\d{2}(?:\.\d)?)$/, q => { if (+q[1] < 37 || +q[1] > 62.5 || +q[2] < 15 || +q[2] > 45) return 'ENTRY OUT OF RANGE'; m.zfw = +q[1]; m.cg = +q[2]; }, n1((a.m - a.fuel) / 1000) + '/28.0'); keys.R2 = () => take(a, /^(\d{1,2}(?:\.\d)?)$/, num(1, 19, v => { m.block = v; }), n1(a.fuel / 1000)); }
  else if (m.page === 'F-PLN') { t = 'F-PLN'; const g = Math.max(150, P.groundVel(a).gs), s0 = 14 * 60 + 32 + a.t / 60; let d = 0, x = a.x, y = a.y, rows = a.route.slice(a.wp).map(r => { d += Math.hypot(r.x - x, r.y - y) / P.NM; x = r.x; y = r.y; const u = Math.floor(s0 + d / g * 60); return [r.id, String(Math.floor(u / 60) % 24).padStart(2, '0') + String(u % 60).padStart(2, '0'), d]; }); return { t, tc, plan: rows.slice(m.sub, m.sub + 6), first: m.sub === 0, keys, flt: m.flt }; }
  else if (m.page === 'PERF' && !m.sub) { t = 'TAKE OFF RWY 09'; tc = a.phase === 'TAKEOFF' ? G : W; L[0] = ['V1', ...sp(p.v1)]; L[1] = ['VR', ...sp(p.vr)]; L[2] = ['V2', ...sp(p.v2)]; L[3] = ['TRANS ALT', '5000', B]; L[4] = ['THR RED/ACC', '1620/1620', B]; R[0] = ['FLP RETR', 'F=' + Math.round(V.f), G]; R[1] = ['SLT RETR', 'S=' + Math.round(V.s), G]; R[2] = ['FLAPS/THS', p.flaps ? p.flaps + '/UP0.2' : '[ ]/[    ]', B]; R[3] = ['FLEX TO TEMP', p.flex ? p.flex + '°' : '[  ]°', B]; R[4] = ['CLEAN', 'O=' + Math.round(V.gd), G]; R[5] = ['', 'NEXT PHASE>', W];
    const put = k => () => take(a, /^(\d{3})$/, num(100, 180, v => { p[k] = v; })); if (a.ground) { keys.L1 = put('v1'); keys.L2 = put('vr'); keys.L3 = put('v2'); keys.R3 = () => take(a, /^([123])(?:\/.*)?$/, q => { p.flaps = +q[1]; }); keys.R4 = () => take(a, /^(\d{2})$/, num(30, 65, v => { p.flex = v; })); } keys.R6 = () => { m.sub = 1; }; }
  else if (m.page === 'PERF') { t = 'APPR'; tc = a.phase === 'APPROACH' ? G : W; L[0] = ['QNH', String(a.qnh), B]; L[1] = ['TEMP', '15°', B]; L[2] = ['MAG WIND', '285°/6', B]; L[4] = ['VAPP', String(Math.round(V.vapp)), B]; R[0] = ['FINAL', 'ILS09', G]; R[1] = ['MDA', '-----', B]; R[2] = ['DH', '200', B]; R[3] = ['LDG CONF', 'FULL', B]; R[4] = ['VLS', String(Math.round(V.vapp - 5)), G];
    if (a.ground) { L[5] = ['', '<PREV PHASE', W]; keys.L6 = () => { m.sub = 0; }; } else if (a.phase !== 'APPROACH') { L[5] = [m.sure ? 'CONFIRM' : 'ACTIVATE', m.sure ? '*APPR PHASE' : '<APPR PHASE', m.sure ? C.amber : B]; keys.L6 = () => { if (m.sure) { a.phase = 'APPROACH'; m.sure = false; } else m.sure = true; }; } }
  else if (m.page === 'PROG') { t = a.ground ? 'PREFLIGHT' : a.phase === 'CRUISE' ? 'CRZ' : a.phase.slice(0, 7); tc = G; const l = a.route.findLastIndex?.(r => r.id === 'RW09') ?? -1; let d = 0, x = a.x, y = a.y; for (let i = a.wp; i <= l; i++) { const r = a.route[i]; d += Math.hypot(r.x - x, r.y - y) / P.NM; x = r.x; y = r.y; } L[0] = ['CRZ', a.crz ? 'FL' + String(a.crz / 100).padStart(3, '0') : '-----', B]; R[0] = ['OPT', 'FL350', G]; L[2] = ['DEST DIST', l >= a.wp ? Math.round(d) + ' NM' : '----', G]; R[2] = ['EFOB', n1(Math.max(0, a.fuel / 1000 - d * .012)), G]; L[4] = ['GPS', a.sys.al.some(v => v >= 1) ? 'PRIMARY' : 'ALIGNING', G]; }
  else { t = 'RADIO NAV'; L[2] = ['ILS/FREQ', P.FIELD.ident + '/' + P.FIELD.freq, B]; L[3] = ['CRS', '090°', B]; R[2] = ['TUNED BY', 'COMPUTER', G]; }
  return { t, tc, L, R, keys };
}
function put(s, x, y, c, al = 0) { if (/_/.test(s)) { let X = al === 2 ? x - s.length * 6 : x; for (const ch of s) { if (ch === '_') rim(X, y, 5, 7, c); else text(ch, X, y, c); X += 6; } } else if (s.length > 11) tiny(s, x, y + 1, c, al); else text(s, x, y, c, al); }
export function screen(a, x, y) {
  box(x, y, 112, 95, C.black); if (!a.sys.pw.ac[0]) return; clip(x, y, 112, 95); const m = a.fms, q = page(a); text(q.t, x + 56, y + 1, q.tc, 1);
  if (q.plan) { tiny(q.flt || '', x + 111, y + 2, C.white, 2); if (!q.plan.length) { text('NO FLIGHT PLAN', x + 56, y + 36, C.white, 1); tiny('INIT, THEN FROM/TO', x + 56, y + 48, C.white, 1); } else { tiny('TIME', x + 52, y + 10, C.white); tiny('NM', x + 110, y + 10, C.white, 2); } q.plan.forEach(([id, t, d], i) => { const c = i || !q.first ? C.green : C.white, v = y + 17 + i * 11; text(id, x + 3, v, c); text(t, x + 48, v, c); text(Math.round(d), x + 111, v, c, 2); }); }
  else for (let i = 0; i < 6; i++) { const v = y + 9 + i * 13, l = q.L[i], r = q.R[i]; if (l) { tiny(l[0], x + 3, v, C.dim); put(l[1], x + 1, v + 6, l[2]); } if (r) { tiny(r[0], x + 110, v, C.dim, 2); put(r[1], x + 111, v + 6, r[2], 2); } }
  if (m.msg) text(m.msg, x + 2, y + 88, C.amber); else text(m.pad, x + 2, y + 88, C.white); clip();
}
export function plateKeys(x, y, lab, blk, edge, disc) {
  for (const q of KEYS) { const [i, j, w, h] = q.b, X = x + i, Y = y + j; if (/^[LR]\d$/.test(q.k)) { box(X + 1, Y + 2, 6, 6, blk); box(X + 2, Y + 4, 4, 1, lab); continue; } if (q.round) disc(X + 6, Y + 5, 5, blk); else { box(X, Y, w, h, blk); rim(X, Y, w, h, edge); }
    if (q.arrow !== undefined) { const v = q.arrow, cx = X + 9, cy = Y + 5; for (let n = 0; n < 4; n++) v === 1 ? box(cx - n, cy - 2 + n, n * 2 + 1, 1, lab) : v === 3 ? box(cx - n, cy + 2 - n, n * 2 + 1, 1, lab) : v === 0 ? box(cx - 2 + n, cy - n, 1, n * 2 + 1, lab) : box(cx + 2 - n, cy - n, 1, n * 2 + 1, lab); } else tiny(q.s, X + w / 2 + .5, Y + 3, lab, 1); }
}
