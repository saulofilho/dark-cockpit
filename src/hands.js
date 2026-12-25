// Everything a hand can reach. A control either acts at once (tap) or offers a few moves (picks).
import * as P from './plane.js';
import { DU, HOT, ECP, ecpBox, OH, leverY } from './panel.js';
import { RANGES, NDMODES, PAGES } from './screens.js';
import { OV } from './overhead.js';
import { KEYS, key } from './mcdu.js';
export const MOVES = { push: ['Push', 'Empurrar'], pull: ['Pull', 'Puxar'], up: ['Up', 'Em cima'], down: ['Down', 'Embaixo'], arm: ['Arm', 'Armar'], more: ['More', 'Mais'], less: ['Less', 'Menos'] };
const L = (id, what, how, on) => ({ id: String(id), f: a => P.act(a, what, how), on }), U = (id, f, on) => ({ id: String(id), f, on });
export const ecpKey = (a, ui, id) => { if (id === 'CLR') P.act(a, 'master'); else if (id === 'TO CONFIG') P.act(a, 'config'); else if (PAGES.includes(id)) ui.page = ui.page === id ? null : id; };
export const PICKS = {
  fcuspd: [L('−10', 'spd', -10), L('−1', 'spd', -1), L('+1', 'spd', 1), L('+10', 'spd', 10), L('push', 'spd', 'push'), L('pull', 'spd', 'pull'), L('SPD/MACH', 'spdmach')],
  fcuhdg: [L('−10', 'hdg', -10), L('−1', 'hdg', -1), L('+1', 'hdg', 1), L('+10', 'hdg', 10), L('push', 'hdg', 'push'), L('pull', 'hdg', 'pull')],
  fcualt: [L('−', 'alt', -1), L('+', 'alt', 1), L('push', 'alt', 'push'), L('pull', 'alt', 'pull'), L('100 / 1000', 'alt', 'step')],
  fcuvs: [L('−', 'vs', -5), L('+', 'vs', 5), L('push', 'vs', 'push'), L('pull', 'vs', 'pull')],
  baro: [L('−', 'baro', -1), L('+', 'baro', 1), L('push', 'baro', 'push'), L('pull', 'baro', 'pull')],
  ndmode: NDMODES.map(m => U(m, (a, ui) => { ui.mode = m; }, (a, ui) => ui.mode === m)), ndrange: RANGES.map(r => U(r, (a, ui) => { ui.range = r; }, (a, ui) => ui.range === r)),
  gearlever: [L('up', 'gear', 0, a => !a.gearDown), L('down', 'gear', 1, a => a.gearDown)],
  thrust: [L('REV', 'lever', -20, a => a.lever < 0), L('0', 'lever', 0, a => a.lever === 0), U('less', a => P.act(a, 'lever', a.lever - 1)), U('more', a => P.act(a, 'lever', a.lever + 1)), L('CL', 'lever', 25, a => a.lever === 25), L('FLX/MCT', 'lever', 35, a => a.lever === 35), L('TOGA', 'lever', 45, a => a.lever === 45), L('ENG 1 → 0', 'idle', 0, a => a.idle[0]), L('ENG 2 → 0', 'idle', 1, a => a.idle[1])],
  flaps: ['0', '1', '2', '3', 'FULL'].map((n, i) => L(n, 'flaps', i, a => a.flapLever === i)), spdbrk: [L('0', 'spdbrk', 0, a => !a.spd && !a.spdArm), L('1/2', 'spdbrk', .5, a => a.spd === .5), L('FULL', 'spdbrk', 1, a => a.spd === 1), L('arm', 'spdbrk', 'arm', a => a.spdArm)],
  engmode: [L('CRANK', 'mode', -1, a => a.sys.mode === -1), L('NORM', 'mode', 0, a => a.sys.mode === 0), L('IGN/START', 'mode', 1, a => a.sys.mode === 1)],
};
export const CONTROLS = [], ONE = {};
const add = (id, lesson, name, b, tap, on) => { const c = { id, lesson, name, b, tap, on, picks: tap ? null : PICKS[id] }; CONTROLS.push(c); ONE[id] ||= c; };
const T = (what, how) => a => P.act(a, what, how);
for (const id of ['fcuspd', 'fcuhdg', 'fcualt', 'fcuvs', 'baro', 'ndmode', 'ndrange', 'gearlever', 'thrust', 'flaps', 'spdbrk']) for (const h of HOT.filter(h => h.id === id)) add(id, id, null, h.b);
add('engmode', 'engmaster', 'ENG MODE', [656, 882, 48, 44]);
add('ap1', 'ap', 'AP1', [650, 154, 29, 24], T('ap1'), a => a.ap[0]); add('ap2', 'ap', 'AP2', [681, 154, 29, 24], T('ap2'), a => a.ap[1]); add('athr', 'athrbtn', 'A/THR', [660, 181, 40, 24], T('athr'), a => a.athr); add('loc', 'loc', 'LOC', [585, 189, 38, 20], T('loc')); add('appr', 'appr', 'APPR', [805, 189, 42, 20], T('appr'));
for (const l of [374, 948]) { add('fd', 'fdls', 'FD', [l - 1, 184, 20, 20], T('fd'), a => a.fd); add('ls', 'fdls', 'LS', [l + 19, 184, 20, 20], T('ls'), a => a.ls); }
['LO', 'MED', 'MAX'].forEach((m, i) => add('abrk' + m, 'autobrk', 'AUTO BRK ' + m, [794 + i * 27, 296, 26, 32], T('abrk', m), a => a.abrk === m)); for (const x of [292, 1034]) add('master', 'master', 'MASTER', [x, 142, 34, 44], T('master'));
add('eng1', 'engmaster', 'ENG 1 MASTER', [610, 882, 40, 46], T('eng', 0), a => a.eng[0].on); add('eng2', 'engmaster', 'ENG 2 MASTER', [712, 882, 40, 46], T('eng', 1), a => a.eng[1].on); add('park', 'parkbrk', 'PARK BRK', [640, 936, 84, 42], T('park'), a => a.park);
ECP.forEach(([, k], i) => { if (PAGES.includes(k) || k === 'CLR' || k === 'TO CONFIG') add('ecp' + k, 'ecp', k, ecpBox(i), (a, ui) => ecpKey(a, ui, k), (a, ui) => ui.page === k); });
for (const o of OV) add(o.key, o.id, o.name, [o.b[0], o.b[1] - OH, o.b[2], o.b[3]], T('ov', o.key));
for (const x of [446, 784]) for (const q of KEYS) add('k' + q.k, 'mcdu', q.k === ' ' ? 'SP' : /^[LR]\d$/.test(q.k) ? 'LINE ' + q.k.slice(1) + q.k[0] : q.k, [x + q.b[0], 668 + q.b[1], q.b[2], q.b[3]], a => key(a, q.k));
export const reach = (x, y) => CONTROLS.filter(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]).sort((p, q) => p.b[2] * p.b[3] - q.b[2] * q.b[3])[0];
export const forLesson = id => { const l = id === 'nd' ? ['ndmode', 'ndrange'] : id === 'sd' ? ['ecp'] : id === 'ilsdev' ? ['fdls'] : [id]; const seen = new Set(); return CONTROLS.filter(c => l.includes(c.lesson) && c.lesson !== 'mcdu' && !seen.has(c.id) && seen.add(c.id)); };
export { DU, leverY };
