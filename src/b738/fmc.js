// The 737's flight computer: scratchpad, line keys, and EXEC, the key that makes a change real.
import { C, rgb, box, rim, text, tiny, clip } from '../gfx.js';
import * as P from './plane.js';
const done = { from: 'DARK', to: 'DARK', flt: 'DRK738', zfw: 56, res: 2, ci: 30, cg: 24, perf: true, exec: '', pad: '', msg: '', sub: 0 };
export const newFms = () => ({ ...done, page: 'LEGS' }), emptyFms = () => ({ ...done, from: '', to: '', flt: '', zfw: 0, res: 0, ci: null, crz: 0, cg: 0, perf: false, page: 'IDENT' }), HERE = 'N0012.3E00045.6';
// keys, in pixels from the corner of the 130 by 204 plate
export const KEYS = [];
for (let i = 0; i < 6; i++) KEYS.push({ k: 'L' + (i + 1), b: [0, 21 + i * 13, 8, 10] }, { k: 'R' + (i + 1), b: [122, 21 + i * 13, 8, 10] });
['INIT', 'RTE', 'CLB', 'CRZ', 'DES', 'EXEC', 'LEGS', 'DEP', 'N1', 'PROG', 'PREV', 'NEXT'].forEach((k, i) => KEYS.push({ k, s: k, fn: true, b: [5 + (i % 6) * 20, 112 + (i / 6 | 0) * 12, 19, 11] }));
'123456789.0-'.split('').forEach((k, i) => KEYS.push({ k, s: k, round: true, b: [7 + (i % 3) * 14, 141 + (i / 3 | 0) * 14, 13, 13] }));
[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ/', 'CLR'].forEach((k, i) => KEYS.push({ k, s: k, b: [51 + (i % 6) * 12.5, 139 + (i / 6 | 0) * 12, k === 'CLR' ? 25 : 12, 11] }));
const n1 = v => v.toFixed(1), VALID = 'INVALID ENTRY';
export function key(a, k) {
  const m = a.fms; if (!a.sys.pw.stby) return;
  if (k === 'CLR') { if (m.msg) m.msg = ''; else m.pad = m.pad.slice(0, -1); return; }
  if (k.length === 1) { m.msg = ''; if (m.pad.length < 18) m.pad += k; return; }
  if (/^[LR]\d$/.test(k)) { const f = page(a).keys[k]; if (f) f(); else if (m.pad) m.msg = VALID; return; }
  m.msg = ''; m.sub = 0;
  if (k === 'INIT') m.page = !a.ground ? 'APPROACH' : !a.sys.posSet ? 'POS' : !m.perf ? 'PERF' : a.phase === 'LANDING' ? 'IDENT' : 'TAKEOFF';
  else if (['RTE', 'LEGS', 'PROG', 'CLB', 'CRZ', 'DES'].includes(k)) m.page = k; else if (k === 'N1') m.page = 'N1';
  else if (k === 'EXEC') { if (m.exec === 'RTE') { a.route = P.CIRCUIT; a.wp = 0; m.exec = ''; } else if (m.exec === 'PERF') { a.crz = m.crz; m.perf = true; m.exec = ''; } }
  else if (k === 'PREV' || k === 'NEXT') m.sub = m.page === 'LEGS' ? P.clamp((k === 'NEXT' ? 1 : 0), 0, Math.max(0, a.route.length - a.wp - 5)) : 0; else m.msg = 'NOT IN THIS MODEL';
}
function take(a, re, put, free) { const m = a.fms; if (!m.pad) { if (free) m.pad = free; return; } const q = re.exec(m.pad); if (!q) { m.msg = VALID; return; } const e = put(q); if (e) m.msg = e; else m.pad = ''; }
const num = (lo, hi, put) => q => { const v = +q[1]; if (!(v >= lo && v <= hi)) return VALID; put(v); };
export const QRH = { v1: 141, vr: 142, v2: 148 }, TRIM = '5.60';
// a title, up to six pairs of lines, and what each line key does. '#' is an empty box: the computer needs it
export function page(a) {
  const m = a.fms, p = a.perf, L = [], R = [], keys = {}, W = C.white, G = C.green, go = (k, s) => { R[5] = ['', s + '>', W]; keys.R6 = () => { m.page = k; m.msg = ''; }; }, need = (v, n) => v ? [v, W] : ['#'.repeat(n), W], check = () => { if (m.zfw && m.res && m.ci !== null && m.crz) m.exec = 'PERF'; }; let t = m.page;
  if (m.page === 'IDENT') { t = 'IDENT'; L[0] = ['MODEL', '737-800', W]; R[0] = ['ENG RATING', '26K', W]; L[1] = ['NAV DATA', 'DARK-01', W]; L[5] = ['', '<INDEX', W]; keys.L6 = () => { m.page = 'INDEX'; }; go('POS', 'POS INIT'); }
  else if (m.page === 'INDEX') { t = 'INIT/REF INDEX'; [['IDENT', 'IDENT'], ['POS', 'POS'], ['PERF', 'PERF'], ['TAKEOFF', 'TAKEOFF'], ['APPROACH', 'APPROACH']].forEach(([k, s], i) => { L[i] = ['', '<' + s, W]; keys['L' + (i + 1)] = () => { m.page = k; }; }); }
  else if (m.page === 'POS') { t = 'POS INIT'; R[0] = ['LAST POS', HERE, W]; L[1] = ['REF AIRPORT', 'DARK', W]; if (!a.sys.posSet) { R[3] = ['SET IRS POS', '#'.repeat(15), W]; keys.R4 = () => take(a, /^(N\d{4}\.\dE\d{5}\.\d)$/, q => { if (q[1] !== HERE) return VALID; if (!a.sys.irs.some(Boolean)) return 'IRS OFF'; a.sys.posSet = true; }); } keys.R1 = () => { if (!m.pad) m.pad = HERE; }; L[4] = ['TIME', '1432Z', W]; L[5] = ['', '<INDEX', W]; keys.L6 = () => { m.page = 'INDEX'; }; go('RTE', 'ROUTE'); }
  else if (m.page === 'RTE') { const act = a.route.length > 0; t = (act ? 'ACT ' : '') + 'RTE 1'; L[0] = ['ORIGIN', ...need(m.from, 4)]; R[0] = ['DEST', ...need(m.to, 4)]; R[1] = ['FLT NO', m.flt || '--------', W]; L[2] = ['RUNWAY', m.from ? 'RW09' : '-----', W]; L[1] = ['CO ROUTE', '--------', W];
    const port = k => () => take(a, /^([A-Z]{4})$/, q => { if (q[1] !== 'DARK') return 'NOT IN DATA BASE'; m[k] = q[1]; }); if (a.ground) { keys.L1 = port('from'); keys.R1 = port('to'); } keys.R2 = () => take(a, /^([A-Z0-9]{2,8})$/, q => { m.flt = q[1]; });
    if (act) go('PERF', 'PERF INIT'); else { R[5] = ['', m.exec === 'RTE' ? 'PRESS EXEC' : 'ACTIVATE>', W]; keys.R6 = () => { if (m.from && m.to) m.exec = 'RTE'; else m.msg = VALID; }; } }
  else if (m.page === 'PERF') { t = 'PERF INIT'; L[0] = ['GR WT', m.zfw ? n1(m.zfw + a.fuel / 1000) : '###.#', W]; R[0] = ['CRZ ALT', m.crz || a.crz ? 'FL' + String((m.crz || a.crz) / 100).padStart(3, '0') : '#####', W]; L[1] = ['FUEL', n1(a.fuel / 1000), W]; L[2] = ['ZFW', ...need(m.zfw && n1(m.zfw), 5)]; L[3] = ['RESERVES', ...need(m.res && n1(m.res), 4)]; L[4] = ['COST INDEX', ...need(m.ci === null ? '' : String(m.ci), 3)]; R[3] = ['TRANS ALT', '5000', W]; go('N1', 'N1 LIMIT'); if (m.exec === 'PERF') R[4] = ['', 'PRESS EXEC', W];
    keys.R1 = () => take(a, /^(?:FL)?(\d{3,5})$/, q => { const v = +q[1] < 1000 ? q[1] * 100 : +q[1]; if (v < 3000 || v > 41000) return VALID; m.crz = v; check(); }); keys.L3 = () => take(a, /^(\d{2}(?:\.\d)?)$/, num(41, 62.7, v => { m.zfw = v; check(); }), n1((a.m - a.fuel) / 1000)); keys.L4 = () => take(a, /^(\d{1,2}(?:\.\d)?)$/, num(1, 9, v => { m.res = v; check(); })); keys.L5 = () => take(a, /^(\d{1,3})$/, num(0, 500, v => { m.ci = v; check(); })); }
  else if (m.page === 'N1') { t = 'N1 LIMIT'; L[0] = ['SEL/OAT', '----/+15°C', W]; R[0] = ['26K N1', '97.0/97.0', G]; L[1] = ['26K', '<TO  <ACT>', W]; R[1] = ['', '<SEL> CLB>', W]; go('TAKEOFF', 'TAKEOFF'); }
  else if (m.page === 'TAKEOFF') { t = 'TAKEOFF REF'; L[0] = ['FLAPS', ...need(p.flaps && p.flaps + '°', 2)]; L[1] = ['26K N1', '97.0/97.0', G]; L[2] = ['CG', ...need(m.cg && n1(m.cg) + '%', 4)]; L[3] = ['TRIM', m.cg && p.flaps ? TRIM : '----', G]; L[4] = ['GW', n1(a.m / 1000), W]; const ok = m.perf && p.flaps && m.cg; [['v1', 'V1'], ['vr', 'VR'], ['v2', 'V2']].forEach(([k, s], i) => { R[i] = [s, p[k] ? String(p[k]) : ok ? QRH[k] + '>###' : '---', W]; if (a.ground) keys['R' + (i + 1)] = () => { if (!ok && !m.pad) { m.msg = 'PERF INCOMPLETE'; return; } if (!m.pad) p[k] = QRH[k]; else take(a, /^(\d{3})$/, num(110, 170, v => { p[k] = v; })); }; });
    if (a.ground) { keys.L1 = () => take(a, /^(\d{1,2})$/, q => { if (![1, 5, 10, 15, 25].includes(+q[1])) return VALID; p.flaps = +q[1]; p.v1 = p.vr = p.v2 = 0; }); keys.L3 = () => take(a, /^(\d{1,2}(?:\.\d)?)$/, num(8, 34, v => { m.cg = v; })); } L[5] = ['', '<INDEX', W]; keys.L6 = () => { m.page = 'INDEX'; }; }
  else if (m.page === 'APPROACH') { t = 'APPROACH REF'; const v = P.speeds(a); L[0] = ['GROSS WT', n1(a.m / 1000), W]; R[0] = ['FLAPS  VREF', '30°  ' + Math.round(v.v30) + 'KT', G]; R[1] = ['', '40°  ' + Math.round(v.v40) + 'KT', G]; L[3] = ['DARK 09', '3000M', W]; L[4] = ['ILS 09/CRS', P.FIELD.freq + '/090°', W]; L[5] = ['', '<INDEX', W]; keys.L6 = () => { m.page = 'INDEX'; }; }
  else if (m.page === 'LEGS') { t = (a.route.length ? 'ACT ' : '') + 'RTE LEGS'; let d = 0, x = a.x, y = a.y; const rows = a.route.slice(a.wp).map(r => { const s = Math.hypot(r.x - x, r.y - y) / P.NM; d += s; x = r.x; y = r.y; return [r.id, n1(s) + 'NM']; }).slice(m.sub * 5, m.sub * 5 + 5); rows.forEach(([id, s], i) => { L[i] = ['', id, i || m.sub ? W : C.mag]; R[i] = ['', s, W]; }); if (!rows.length) L[1] = ['', 'NO ROUTE', W]; }
  else if (m.page === 'PROG') { t = 'PROGRESS'; const w = P.toWp(a); L[0] = ['TO', w ? w.id : '-----', C.mag]; R[0] = ['DTG', w ? n1(w.nm) + 'NM' : '---', W]; let d = 0, x = a.x, y = a.y, hit = false; for (const r of a.route.slice(a.wp)) { d += Math.hypot(r.x - x, r.y - y) / P.NM; x = r.x; y = r.y; if (r.id === 'RW09' && d > 1) { hit = true; break; } } L[1] = ['DEST', 'DARK', W]; R[1] = ['DTG', hit ? Math.round(d) + 'NM' : '---', W]; L[3] = ['FUEL QTY', n1(a.fuel / 1000), W]; const wd = P.windAt(a); R[3] = ['WIND', a.ground ? '---°/--' : String(Math.round(wd.dir)).padStart(3, '0') + '°/' + Math.round(wd.kt), W]; }
  else { const h = a.crz ? 'FL' + String(a.crz / 100).padStart(3, '0') : '-----'; t = { CLB: 'ECON CLB', CRZ: 'ECON CRZ', DES: 'ECON DES' }[m.page]; L[0] = [m.page === 'DES' ? 'E/D ALT' : 'CRZ ALT', m.page === 'DES' ? '1000' : h, W]; L[1] = ['TGT SPD', m.page === 'CRZ' ? '.785' : m.page === 'CLB' ? '290/.785' : '.785/290', C.mag]; R[2] = ['BELOW 10000', '250KT', W]; R[0] = ['N1', m.page === 'CLB' ? '91.0' : '90.0', G]; }
  return { t, L, R, keys };
}
function put(s, x, y, c, al = 0) { const w = s.length * (s.length > 11 ? 4 : 6); let X = al === 2 ? x - w : x; if (!s.includes('#')) return s.length > 11 ? tiny(s, x, y + 1, c, al) : text(s, x, y, c, al); const st = s.length > 11 ? 4 : 6; for (const ch of s) { if (ch === '#') rim(X, y, st - 1, 7, c); else (st === 4 ? tiny : text)(ch, X, y + (st === 4 ? 1 : 0), c); X += st; } }
export function screen(a, x, y) {
  box(x, y, 112, 96, C.black); clip(x, y, 112, 96); const m = a.fms, q = page(a); text(q.t, x + 56, y + 1, C.white, 1);
  for (let i = 0; i < 6; i++) { const v = y + 9 + i * 13, l = q.L[i], r = q.R[i]; if (l) { tiny(l[0], x + 3, v, C.dim); put(l[1], x + 1, v + 5, l[2]); } if (r) { tiny(r[0], x + 110, v, C.dim, 2); put(r[1], x + 111, v + 5, r[2], 2); } }
  const s = m.msg || m.pad; put(s, x + 2, y + 88, C.white); clip();
}
export function plateKeys(x, y, lab, blk, edge, disc) { for (const q of KEYS) { const [i, j, w, h] = q.b, X = Math.round(x + i), Y = y + j; if (/^[LR]\d$/.test(q.k)) { box(X + 1, Y + 2, 6, 6, blk); box(X + 2, Y + 4, 4, 1, lab); continue; } if (q.round) disc(X + 6, Y + 5, 5, blk); else { box(X, Y, w - 1, h - 1, blk); rim(X, Y, w - 1, h - 1, edge); } tiny(q.s, X + w / 2, Y + 3, lab, 1); } }
