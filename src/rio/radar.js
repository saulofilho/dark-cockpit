// The AWG-9, simplified: a beam that sweeps, echoes that fade, tracks that a computer keeps, and a panel of buttons to ask it questions.
import { KT, FT, NM, RAD, clamp, wrap, hdg360 } from '../plane.js';
import * as Y from './systems.js';
export const MODES = ['PD STT', 'PULSE STT', 'PD SRCH', 'RWS', 'TWS AUTO', 'TWS MAN', 'PULSE SRCH'], SCANS = [10, 20, 40, 65], BARS = [1, 2, 4, 8], RNGS = [5, 10, 20, 50, 100, 200], TIDS = [25, 50, 100, 200, 400], TMODES = ['GND STAB', 'A/C STAB', 'ATTK', 'TV'], VCS = { 'X-4': [-800, 4000], NORM: [-200, 1000], VID: [-50, 250] }, ASPECTS = { NOSE: [-600, 1800], BEAM: [-1200, 1200], TAIL: [-1800, 600] }, CATS = ['BIT', 'SPL', 'NAV', 'TAC DATA', 'D/L', 'TGT DATA'], DESTS = ['1', '2', '3', 'FP', 'IP', 'ST', 'HB', 'MAN'], HCUS = ['IR/TV', 'RDR', 'DDD', 'TID'];
export const DRUM = { BIT: ['DISP 1', 'CMPTR 2', 'AMCS CONF 3', 'MAS MOAT 4', 'FAULT DISP', 'RCVR 5', 'XMTR 6', 'ANT IR 7', 'STT 8', 'SPL TEST'], SPL: ['IP TO TGT', 'OBC BIT', 'MAINT DISP', 'OBC DISPL', '', '', '', '', '', ''], NAV: ['OWN A/C', 'STORED HDG', 'WIND', 'MAG VAR', '', 'TACAN FIX', 'RDR FIX', 'VIS FIX', 'FIX ENABLE', ''], 'TAC DATA': ['WAY PT 1', 'WAY PT 2', 'WAY PT 3', 'FIX PT', 'IP', 'HOME BASE', 'DEF PT', 'HOST AREA', 'SURF TGT', 'PT TO PT'], 'D/L': ['WILCO', 'CANTCO', 'POINT', 'ENGAGE', 'NAV GRID', 'TID AVIA', 'F/F NAV', '', '', ''], 'TGT DATA': ['FRIEND', 'UNK', 'HOST', 'MULT TGT', 'DO NOT ATTK', 'DATA TRANS', 'TEST TGT', 'SYM DELETE', 'IFT AUX', 'GND MAP'] };
export const WPKEY = { 'WAY PT 1': '1', 'WAY PT 2': '2', 'WAY PT 3': '3', 'FIX PT': 'FP', IP: 'IP', 'HOME BASE': 'HB', 'DEF PT': 'DP', 'HOST AREA': 'HA', 'SURF TGT': 'ST' }, PRE = { 1: 'LAT', 3: 'SPD', 4: 'ALT', 5: 'RNG', 6: 'LONG', 8: 'HDG', 0: 'BRG' };
export const newRadar = () => ({ mode: 'TWS AUTO', scan: 20, bars: 4, azc: 0, elc: 0, vern: 0, az: 0, dir: 1, bar: 0, el: 0, rng: 50, vc: 'NORM', aspect: 'NOSE', mlc: 'AUTO', echoes: [], tracks: [], stt: null, last: null, seek: null, erase: 6, chalT: -99, answers: [] });
export const newTid = () => ({ mode: 'A/C STAB', rng: 100, off: [0, 0], c: [0, 0], show: { ALT: true, SYM: true, DL: true, JAM: false, NON: true, VEC: true, ZONE: false, RID: false }, hold: false, clsn: false, dest: '1', hook: null, cat: 'TGT DATA', pre: 'RNG', buf: '', sign: 1 }), newHcu = () => ({ mode: 'DDD', half: false, x: 0, y: 0 });

// ---- where things are, seen from here
const len = Math.hypot;
export function see(a, w) { const dx = w.x - a.x, dy = w.y - a.y, d = Math.max(1, len(dx, dy)), brg = hdg360(Math.atan2(dx, dy) / RAD), az = wrap(brg - a.hdg), ux = dx / d, uy = dy / d, own = (a.tas * Math.sin(a.hdg * RAD) * ux + a.tas * Math.cos(a.hdg * RAD) * uy) / KT, his = -(w.tas * Math.sin(w.hdg * RAD) * ux + w.tas * Math.cos(w.hdg * RAD) * uy) / KT; return { d, nm: d / NM, brg, az, el: Math.atan2(w.alt - a.alt, d) / RAD - d / 6371000 / 2 / RAD, his, own, vc: his + own }; }
const REACH = { 'PD SRCH': 110, RWS: 90, 'TWS AUTO': 90, 'TWS MAN': 90, 'PULSE SRCH': 60, 'PD STT': 90, 'PULSE STT': 50 }, SIZE = { airliner: 40, cargo: 60, tomcat: 10, jet: 4 };
export const isPulse = m => m.startsWith('PULSE'), filter = (a, el) => a.rdr.mlc === 'IN' || a.rdr.mlc === 'AUTO' && el < 3;
// flooded: the filter is off and the beam looks at the sea, so the computer has nothing but sea to work with
export const flooded = a => !isPulse(a.rdr.mode) && a.rdr.mlc === 'OUT' && a.rdr.el < 1;
// why a target gives no echo; '' when it does
export function blind(a, w, mode = a.rdr.mode) {
  const s = see(a, w), r = a.rdr, top = 1.23 * (Math.sqrt(Math.max(0, a.alt / FT)) + Math.sqrt(Math.max(0, w.alt / FT))); if (Math.abs(s.az) > 65) return 'ANGLE'; if (s.nm > top) return 'HORIZON'; if (s.nm > REACH[mode] * (SIZE[w.kind] / 5) ** .25) return 'FAR';
  if (isPulse(mode)) return s.el < -1 && w.alt < 1500 ? 'SEA' : ''; const [lo, hi] = ASPECTS[r.aspect]; if (s.his < lo || s.his > hi) return 'WINDOW'; if (filter(a, s.el) && Math.abs(s.his) < 133) return 'NOTCH'; if (Math.abs(s.vc) < 100) return 'SAME SPEED'; return flooded(a) ? 'FLOOD' : '';
}
// ---- the scan
export const tws = r => r.mode.startsWith('TWS'), hunting = a => a.hcu.half && a.hcu.mode === 'RDR' && !a.rdr.stt;
export function volume(a) { const r = a.rdr; if (r.seek) return { az: r.seek.az, w: 10, bars: 4, el: r.seek.el }; if (hunting(a)) return { az: a.hcu.x * 65, w: 10, bars: r.bars, el: r.elc + r.vern }; if (tws(r)) return { az: r.azc, w: r.scan === 40 && r.bars === 2 ? 40 : 20, bars: r.scan === 40 && r.bars === 2 ? 2 : 4, el: r.elc }; return { az: r.scan === 65 ? 0 : r.azc, w: r.scan, bars: r.bars, el: r.elc }; }
export const tall = bars => 2.3 + (bars - 1) * 1.33, limits = v => [Math.max(-65, v.az - v.w), Math.min(65, v.az + v.w)];
export const layer = (a, nm) => { const v = volume(a), h = tall(v.bars) / 2, f = e => (a.alt + Math.tan(e * RAD) * nm * NM) / FT / 1000; return [Math.max(0, Math.round(f(v.el - h))), Math.max(0, Math.round(f(v.el + h)))]; };
const find = (a, id) => a.world.find(w => w.id === id);
function hit(a, w, s) {
  const r = a.rdr; r.echoes.push({ id: w.id, az: s.az, his: s.his, nm: s.nm, t: a.t }); if (r.echoes.length > 90) r.echoes.shift();
  if (isPulse(r.mode) || r.mode === 'PD SRCH' || !Y.knows(a)) return; mark(a, w);
}
function mark(a, w) { const r = a.rdr; let k = r.tracks.find(q => q.id === w.id); if (!k) r.tracks.push(k = { id: w.id, n: 0, cls: 'UNK', mult: false, dna: false, first: a.t }); if (a.t - (k.seen ?? -9) > .7) k.n++; Object.assign(k, { x: w.x, y: w.y, alt: w.alt, tas: w.tas, hdg: w.hdg, seen: a.t }); }
export const shown = (a, k) => a.rdr.stt ? k.id === a.rdr.stt.id || k.n > 1 : a.rdr.mode === 'RWS' ? a.t - k.seen < 2 : k.n > 1;
export function lock(a, id, kind) { const w = find(a, id), r = a.rdr; if (!w || blind(a, w, kind)) { r.stt = null; r.mode = kind === 'PD STT' ? 'PD SRCH' : 'PULSE SRCH'; tell(a, 'NO LOCK'); return false; } r.stt = { id, bad: 0 }; r.last = { id, t: a.t }; r.mode = kind; r.seek = null; a.hcu.half = false; mark(a, w); return true; }
export const tell = (a, s) => { a.call = s; a.callT = a.t; };
export function drop(a) { const r = a.rdr; if (r.stt) { r.last = { id: r.stt.id, t: a.t }; r.mode = r.mode === 'PD STT' ? 'PD SRCH' : 'PULSE SRCH'; r.stt = null; } }
export function tick(a, dt) {
  const r = a.rdr, h = a.hcu, T = a.tid; if (h.half) { h.x = clamp(h.x + a.stick.x * dt * .6, -1, 1); h.y = clamp(h.y - a.stick.y * dt * .6, -1, 1); if (h.mode === 'TID') { const d = len(h.x, h.y); if (d > .96) { h.x *= .96 / d; h.y *= .96 / d; } } }
  const keep = T.hold ? 120 : 14; for (const k of r.tracks) { if (a.t !== k.seen) { k.x += Math.sin(k.hdg * RAD) * k.tas * dt; k.y += Math.cos(k.hdg * RAD) * k.tas * dt; } } r.tracks = r.tracks.filter(k => a.t - k.seen < keep && (k.n > 1 || a.t - k.seen < 6) && !k.gone); r.echoes = r.echoes.filter(e => a.t - e.t < r.erase * 1.5); if (T.hook?.k === 'trk' && !r.tracks.some(k => k.id === T.hook.id)) T.hook = null;
  if (a.t - r.chalT > 10) r.answers = [];
  if (!Y.radarOn(a)) { if (r.stt) drop(a); r.seek = null; if (Y.tubes(a) && a.sys.wcs !== 'XMT') { r.echoes = []; } return; }
  if (r.stt) { const w = find(a, r.stt.id), s = w && see(a, w), why = !w || blind(a, w, r.mode); r.stt.bad = why ? r.stt.bad + dt : 0; if (w) { if (!why) { r.az = s.az; r.el = s.el; mark(a, w); r.echoes = r.echoes.filter(e => e.id !== w.id); r.echoes.push({ id: w.id, az: s.az, his: s.his, nm: s.nm, t: a.t }); r.last = { id: w.id, t: a.t }; } if (a.t - r.chalT < 10 && Math.abs(s.az) < 65 && w.iff) heard(a, w, s); } if (r.stt.bad > 4 || !w) { drop(a); tell(a, 'LOST LOCK'); } return; }
  if (r.mode === 'TWS AUTO') { const L = r.tracks.filter(k => k.n > 1), hk = L.find(k => T.hook?.k === 'trk' && T.hook.id === k.id), on = hk ? [hk] : L; if (on.length) { const p = on.map(k => see(a, k)); r.azc += (clamp(p.reduce((s, q) => s + q.az, 0) / p.length, -45, 45) - r.azc) * Math.min(1, dt); r.elc += (p.reduce((s, q) => s + q.el, 0) / p.length - r.elc) * Math.min(1, dt); } }
  const v = volume(a), [lo, hi] = limits(v), z0 = r.az, floor = v.el - (v.bars - 1) * 1.33 / 2; r.bar = Math.min(r.bar, v.bars - 1); r.el = floor + r.bar * 1.33; if (r.az < lo - 5 || r.az > hi + 5) r.az = clamp(r.az, lo, hi); r.az += r.dir * 80 * dt; if (r.az >= hi || r.az <= lo) { r.az = clamp(r.az, lo, hi); r.dir = r.az >= hi ? -1 : 1; r.bar = (r.bar + 1) % v.bars; }
  const a0 = Math.min(z0, r.az) - .01, a1 = Math.max(z0, r.az) + .01; for (const w of a.world) { const s = see(a, w); if (s.az < a0 || s.az > a1 || Math.abs(s.el - r.el) > 1.15) continue; if (a.t - r.chalT < 10 && w.iff) heard(a, w, s); if (!blind(a, w)) hit(a, w, s); }
  if (r.seek && a.t - r.seek.t > 1.5) { const k = r.seek; r.seek = null; lock(a, k.id, k.kind); }
}
function heard(a, w, s) { const r = a.rdr; r.answers = r.answers.filter(q => q.id !== w.id); r.answers.push({ id: w.id, az: s.az, nm: s.nm, t: a.t }); a.ident[w.id] ||= 'IFF'; a.asked[w.id] = 1; }
// ---- the round screen: from the world to a disc of radius 1
export function onTid(a, p) { const T = a.tid, R = T.rng / 2 * NM; if (T.mode === 'GND STAB') return [(p.x - T.c[0]) / R + T.off[0], (p.y - T.c[1]) / R + T.off[1]]; const dx = p.x - a.x, dy = p.y - a.y, s = Math.sin(a.hdg * RAD), c = Math.cos(a.hdg * RAD); return [(dx * c - dy * s) / R + T.off[0], (dx * s + dy * c) / R - .6 + T.off[1]]; }
export const ownAt = a => onTid(a, a);
export function symbols(a) {
  if (!Y.tubes(a) || !Y.knows(a) || a.tid.mode === 'TV') return []; const T = a.tid, o = []; for (const k of a.rdr.tracks) if (shown(a, k)) o.push({ k: 'trk', id: k.id, x: k.x, y: k.y, alt: k.alt, tas: k.tas, hdg: k.hdg, cls: k.cls, mult: k.mult, dna: k.dna, old: a.t - k.seen > 8 });
  if (T.show.DL && Y.link(a)) for (const w of a.world) if (w.dl) { const p = a.links[w.id]; if (p) o.push({ k: 'dl', id: w.id, ...p, cls: w.dl }); } if (T.show.SYM) for (const id in a.wps) o.push({ k: 'wp', id, ...a.wps[id] }); return o.map(s => ({ ...s, at: onTid(a, s) }));
}
export const hooked = a => { const h = a.tid.hook; if (!h) return null; if (h.k === 'own') return { k: 'own', x: a.x, y: a.y, alt: a.alt, tas: a.tas, hdg: a.hdg }; const s = symbols(a).find(q => q.k === h.k && q.id === h.id); return s || (h.k === 'wp' && a.wps[h.id] ? { k: 'wp', id: h.id, ...a.wps[h.id] } : null); };
export const target = a => { const r = a.rdr, h = a.tid.hook, id = r.stt?.id ?? (h?.k === 'trk' ? h.id : null); return id ? r.tracks.find(k => k.id === id) : null; };
function hookNear(a) { const h = a.hcu; let best = null, d0 = .13; for (const s of [...symbols(a), { k: 'own', at: ownAt(a) }]) { const d = len(s.at[0] - h.x, s.at[1] - h.y) + (s.k === 'dl' ? .015 : 0); if (d < d0) { d0 = d; best = s; } } a.tid.hook = best && { k: best.k, id: best.id }; if (best) { h.half = false; a.tid.pre ||= 'RNG'; } else tell(a, 'NOTHING THERE'); }
export const frac = (a, e) => { const r = a.rdr; if (isPulse(r.mode) || a.t - r.chalT < 10) return e.nm / r.rng; const [lo, hi] = VCS[r.vc]; return (e.his - lo) / (hi - lo); };
export function full(a) {
  const h = a.hcu, r = a.rdr; if (!h.half) return; if (h.mode === 'TID') return hookNear(a); if (h.mode !== 'RDR' || !Y.radarOn(a) || r.stt) return; let best = null, d0 = 1; for (const e of r.echoes) { if (a.t - e.t > 6) continue; const d = len((e.az - h.x * 65) / 8, (frac(a, e) - (h.y + 1) / 2) / .12); if (d < d0) { d0 = d; best = e; } }
  if (best) lock(a, best.id, isPulse(r.mode) ? 'PULSE STT' : 'PD STT'); else tell(a, 'NO LOCK');
}
// ---- the camera in the nose: what fills the picture, and how much of it
export function camera(a) { if (!Y.tvOn(a) || !a.sys.slave) return null; const k = target(a), w = k && find(a, k.id); if (!w) return null; const s = see(a, w), fov = a.sys.fov === 'NAR' ? .44 : 1.42; if (Math.abs(s.az) > 15 || Math.abs(s.el) > 15) return { w, s, off: true, size: 0 }; const size = { airliner: 40, cargo: 32, tomcat: 19, jet: 15 }[w.kind] / s.d / RAD / fov; return { w, s, size, off: false }; }

// ---- numbers and messages
export const LAT0 = -23, LON0 = -40, latOf = y => LAT0 + y / NM / 60, lonOf = x => LON0 + x / NM / 60 / Math.cos(LAT0 * RAD);
export const dm = v => { const s = v < 0 ? '-' : '+', m = Math.round(Math.abs(v) * 600); return s + String(Math.floor(m / 600)).padStart(2, '0') + ' ' + (m % 600 / 10).toFixed(1).padStart(4, '0'); };
export function readout(a) {
  const T = a.tid, h = hooked(a), p = T.pre; if (!h || !p) return ['', '']; const s = h.k === 'own' ? null : see(a, { tas: 0, hdg: 0, alt: 0, ...h }), pad = (v, n) => String(Math.round(v)).padStart(n, '0');
  if (p === 'RNG' || p === 'BRG') return h.k === 'own' ? ['RA ---', 'BR ---'] : ['RA ' + pad(s.nm, 3), 'BR ' + pad(s.brg % 360, 3)]; if (p === 'ALT') return h.alt === undefined ? ['AL -----', ''] : ['AL ' + pad(h.alt / FT / 100, 3) + '00', '']; if (p === 'SPD' || p === 'HDG') return h.tas === undefined ? ['GS ---', 'TC ---'] : ['GS ' + pad(h.tas / KT, 4), 'TC ' + pad(hdg360(h.hdg) % 360, 3)]; return ['LA' + dm(latOf(h.y)), 'LO' + dm(lonOf(h.x))];
}
function enter(a) {
  const T = a.tid, h = T.hook, v = +T.buf * T.sign; if (!T.buf || h?.k !== 'wp' || h.id === 'HB') { T.buf = ''; return; } const w = a.wps[h.id] ||= { x: a.x, y: a.y }, d = len(w.x - a.x, w.y - a.y), b = Math.atan2(w.x - a.x, w.y - a.y), put = (r, q) => { w.x = a.x + Math.sin(q) * r; w.y = a.y + Math.cos(q) * r; }, deg = () => { const m = Math.abs(v); return T.sign * (Math.floor(m / 1000) + m % 1000 / 10 / 60); };
  if (T.pre === 'RNG') put(Math.max(1, Math.min(400, v)) * NM, d < 1 ? w.b || 0 : b); else if (T.pre === 'BRG') put(d < 1 ? NM : d, v * RAD); else if (T.pre === 'LAT') w.y = (deg() - LAT0) * 60 * NM; else if (T.pre === 'LONG') w.x = (deg() - LON0) * 60 * NM * Math.cos(LAT0 * RAD); a.typed = (a.typed || 0) + 1; T.buf = ''; T.sign = 1;
}
export function cap(a, k) { const T = a.tid; if (!Y.tubes(a)) return; if (k === 'CLEAR') { if (T.buf) T.buf = ''; else T.pre = ''; T.sign = 1; } else if (k === 'ENTER') enter(a); else if (k === 'N' || k === 'S') T.sign = k === 'S' ? -1 : 1; else if (!T.pre) { if (PRE[k]) T.pre = PRE[k]; } else if (T.buf.length < 6) T.buf += k; }
export function message(a, i) {
  const T = a.tid, s = DRUM[T.cat][i], k = target(a); if (!s || !Y.tubes(a)) return;
  if (T.cat === 'TAC DATA' && WPKEY[s]) { const id = WPKEY[s]; a.wps[id] ||= { x: a.x, y: a.y }; T.hook = { k: 'wp', id }; T.pre = 'RNG'; T.buf = ''; } else if (s === 'OWN A/C') { T.hook = { k: 'own' }; T.pre = 'SPD'; T.buf = ''; } else if (T.cat === 'TGT DATA' && k) { if (['FRIEND', 'UNK', 'HOST'].includes(s)) { k.cls = s; a.named[k.id] = s; } else if (s === 'MULT TGT') k.mult = !k.mult; else if (s === 'DO NOT ATTK') k.dna = !k.dna; else if (s === 'SYM DELETE' && !a.rdr.stt) k.gone = true; }
  else if (T.cat === 'D/L' && Y.link(a)) { if (s === 'WILCO' && a.order) { a.order.ans = 'WILCO'; } else if (s === 'CANTCO' && a.order) a.order.ans = 'CANTCO'; else if (s === 'POINT' && k) { a.sent[k.id] = k.cls; if (a.order?.id === k.id && a.ident[k.id]) a.order = { msg: 'RET BASE' }; } }
}
export const lit = (a, i) => { const T = a.tid, s = DRUM[T.cat][i], h = T.hook; if (!s) return false; if (T.cat === 'TAC DATA') return h?.k === 'wp' && h.id === WPKEY[s]; if (s === 'OWN A/C') return h?.k === 'own'; if (T.cat === 'D/L') return s === a.order?.ans || s === 'POINT' && !!target(a) && a.sent[target(a).id] !== undefined; const k = target(a); return !!k && (s === k.cls || s === 'MULT TGT' && k.mult || s === 'DO NOT ATTK' && k.dna); };
export function handle(a, what, how) {
  const r = a.rdr, T = a.tid, h = a.hcu;
  if (what === 'mode') { if (how === 'PD STT' || how === 'PULSE STT') { if (!Y.radarOn(a)) return true; const k = target(a), id = k?.id ?? (r.last && a.t - r.last.t < 90 ? r.last.id : null), w = id && find(a, id); if (r.stt) lock(a, r.stt.id, how); else if (w) { const s = see(a, w); r.seek = { id, kind: how, az: s.az, el: s.el, t: a.t }; } else tell(a, 'HOOK ONE FIRST'); } else { if (r.stt) drop(a); r.seek = null; r.mode = how; r.echoes = []; if (tws(r) && r.scan === 65) { r.scan = 20; r.bars = 4; } } }
  else if (what === 'scan') r.scan = how; else if (what === 'bars') r.bars = how; else if (what === 'azc') r.azc = clamp(how === 0 ? 0 : r.azc + how, -55, 55); else if (what === 'elc') r.elc = clamp(how === 0 ? 0 : r.elc + how, -40, 40); else if (what === 'vern') r.vern = clamp(r.vern + how, -4, 4); else if (what === 'rrng') r.rng = how; else if (what === 'vc') r.vc = how; else if (what === 'aspect') r.aspect = how; else if (what === 'mlc') r.mlc = how; else if (what === 'erase') r.erase = clamp(r.erase + how, 2, 12);
  else if (what === 'chal') { if (Y.radarOn(a)) { r.chalT = a.t; r.answers = []; for (const k in a.asked) if (!a.world.some(w => w.id === k && w.iff)) delete a.asked[k]; } }
  else if (what === 'trng') T.rng = how; else if (what === 'tmode') { T.mode = how; T.off = [0, 0]; T.c = [a.x, a.y]; } else if (what === 'show') T.show[how] = !T.show[how]; else if (what === 'hold') T.hold = !T.hold; else if (what === 'clsn') T.clsn = !T.clsn; else if (what === 'dest') T.dest = how; else if (what === 'cat') T.cat = how; else if (what === 'cap') cap(a, how); else if (what === 'msg') message(a, how);
  else if (what === 'hcu') { h.mode = how; h.half = false; h.x = h.y = 0; } else if (what === 'half') { if (!Y.tubes(a)) return true; if (r.stt) { drop(a); h.half = false; } else h.half = !h.half; } else if (what === 'full') full(a); else if (what === 'offset') { const s = hooked(a); if (s) { const p = onTid(a, s); T.off = [T.off[0] - p[0], T.off[1] - p[1]]; } else T.off = [0, 0]; } else return false; return true;
}
