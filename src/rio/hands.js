// Everything the operator in the back can reach. Buttons and switches act at once; knobs offer their positions.
import * as P from './plane.js';
import { HOT, BTN, KNOBS, SWS, boxOf } from './panel.js';
const { R } = P;
export const MOVES = { less: ['Less', 'Menos'], more: ['More', 'Mais'], centre: ['Centre', 'Centro'], CLOSE: ['Close', 'Fechar'], OPEN: ['Open', 'Abrir'] };
const L = (id, what, how, on) => ({ id: String(id), f: a => P.act(a, what, how), on }), steps = (what, ns) => ns.map(n => L((n < 0 ? '−' : '+') + Math.abs(n), what, n));
export const PICKS = {
  mlc: ['IN', 'AUTO', 'OUT'].map(k => L(k, 'mlc', k, a => a.rdr.mlc === k)), aspect: Object.keys(R.ASPECTS).map(k => L(k, 'aspect', k, a => a.rdr.aspect === k)), vc: Object.keys(R.VCS).map(k => L(k, 'vc', k, a => a.rdr.vc === k)), erase: [L('less', 'erase', -2), L('more', 'erase', 2)],
  azc: [...steps('azc', [-20, -5]), L('centre', 'azc', 0), ...steps('azc', [5, 20])], elc: [...steps('elc', [-5, -1]), L('centre', 'elc', 0), ...steps('elc', [1, 5])], vern: steps('vern', [-1, 1]),
  wcs: P.WCS.map(k => L(k, 'wcs', k, a => a.sys.wcs === k)), tv: P.TVS.map(k => L(k, 'tv', k, a => a.sys.tv === k)), canopyh: [L('CLOSE', 'canopy', 1, a => a.sys.canopyTo === 1), L('OPEN', 'canopy', 0, a => !a.sys.canopyTo)],
};
for (const k of KNOBS) PICKS[k.id] = k.opts.map(o => L(o, k.what, o, a => k.get(a) === o));
export const CONTROLS = [], ONE = {};
const add = (id, lesson, name, b, tap, on) => { const c = { id, lesson, name, b, tap, on, picks: tap ? null : PICKS[id] }; CONTROLS.push(c); ONE[id] ||= c; }, T = (what, how) => a => P.act(a, what, how);
for (const q of BTN) add(q.id, q.lesson, q.words.join(' '), q.b, T(q.what, q.how), q.on ? a => !!q.on(a) : undefined);
for (const k of KNOBS) add(k.id, k.lesson, k.name, { navmode: [506, 418, 60, 62], dest: [794, 418, 62, 62], cat: [100, 812, 104, 60] }[k.id] || [k.x - 32, k.y - 24, 64, 40]);
for (const s of SWS) add(s.id, s.lesson, `${s.name}: ${s.up} / ${s.dn}`, [s.x - 15, s.y - 15, 30, 31], T(s.what), a => s.on(a));
add('mlc', 'thresh', 'MLC', [352, 78, 30, 28]); add('aspect', 'aspect', 'ASPECT', boxOf('aspect')); add('vc', 'vc', 'VC', boxOf('vc')); add('erase', 'erase', 'ERASE', boxOf('erase')); add('azc', 'antenna', 'AZ CTR', [308, 744, 48, 64]); add('elc', 'antenna', 'EL CTR', [360, 744, 48, 64]); add('vern', 'hcu', 'ELEV', [706, 918, 28, 64]); add('wcs', 'wcspower', 'WCS', [762, 830, 72, 58]); add('tv', 'tvpower', 'IR/TV', [762, 922, 72, 58]); add('canopyh', 'canopyh', 'CANOPY', boxOf('canopyh'));
add('half', 'hcu', 'HALF ACTION', [660, 853, 40, 20], T('half'), a => a.hcu.half); add('full', 'hcu', 'FULL ACTION', [660, 874, 40, 20], T('full')); add('offset', 'hcu', 'OFFSET', [666, 834, 28, 18], T('offset')); add('master', 'mcaution', 'MASTER CAUTION', boxOf('mcaution'), T('master')); add('ltest', 'light', 'LIGHT TEST', [520, 936, 28, 30], T('test')); add('reset', 'light', 'PWR RESET', [576, 936, 28, 30], T('reset')); add('cage', 'stby', '', boxOf('stby'), T('cage'), a => a.sys.caged);
for (let i = 0; i < 10; i++) add('msg' + i, 'message', String(i + 1), [(i < 5 ? 50 : 254) - 14, 590 + i % 5 * 38 - 14, 28, 28], T('msg', i), a => R.lit(a, i));
export const reach = (x, y) => CONTROLS.filter(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]).sort((p, q) => p.b[2] * p.b[3] - q.b[2] * q.b[3])[0];
export const forLesson = id => { const l = { ddd: ['wcsmode', 'rangeb', 'vc'], tid: ['tidrange', 'tidmode', 'hcu', 'hcub'], elev: ['antenna'], locklamps: ['hcu'], modedrum: ['wcsmode'], alignlamp: ['navmode'], readdrum: ['keys'], caution: ['mcaution', 'cooling'], ecmd: ['dest', 'dlink'], threat: ['rwr'], bdhi: ['tacan'], remote: ['radio'], ddi: ['category', 'message'], decm: ['rwr'], fuel: ['talk'], altimeter: ['talk'], airspeed: ['talk'] }[id] || [id], seen = new Set(); return CONTROLS.filter(c => l.includes(c.lesson) && !seen.has(c.id) && seen.add(c.id)); };
export { boxOf };
