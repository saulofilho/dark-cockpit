// Everything a hand can reach in the E190. Buttons act at once; knobs and levers offer a few moves.
import * as P from './plane.js';
import { HOT, DU, boxOf } from './panel.js';
import { RANGES, TABS } from './screens.js';
export const MOVES = { std: ['STD: push', 'STD: apertar'], more: ['More', 'Mais'], less: ['Less', 'Menos'], noseup: ['Nose up', 'Nariz p/ cima'], nosedown: ['Nose down', 'Nariz p/ baixo'], sync: ['SYNC: push', 'SYNC: apertar'], src: ['FMS / MANUAL: turn the ring', 'FMS / MANUAL: girar o anel'], push: ['Push forward', 'Empurrar à frente'], toga: ['TO/GA button', 'Botão TO/GA'], less5: ['−5', '−5'], more5: ['+5', '+5'] };
const L = (id, what, how, on) => ({ id: String(id), f: a => P.act(a, what, how), on }), U = (id, f, on) => ({ id: String(id), f, on }), steps = (what, ns) => ns.map(n => L((n < 0 ? '−' : '+') + Math.abs(n), what, n));
export const PICKS = {
  spdsel: [L('src', 'src', 0, a => !a.gp.fms), ...steps('spd', [-10, -1, 1, 10]), L('IAS/MACH', 'co')], hdgsel: [...steps('hdg', [-10, -1, 1, 10]), L('sync', 'hdg', 'sync')], altsel: steps('alt', [-1000, -100, 100, 1000]), vswheel: steps('wheel', [-5, -1, 1, 5]), fpasel: steps('fpa', [-1, -.1, .1, 1]), baro: [...steps('baro', [-1, 1]), L('std', 'baro', 'std', a => a.std)], minim: steps('mins', [-50, -10, 10, 50]),
  mfd: RANGES.map(r => U(r, (a, ui) => { ui.range = r; }, (a, ui) => ui.range === r)), gearlever: P.GEAR.map((g, i) => L(g, 'gear', i, a => a.gearLever === i)), autobrk: P.BRAKES.map(b => L(b, 'abrk', b, a => a.abrk === b)), flaps: P.CONF.map((c, i) => L(c.name, 'flaps', i, a => a.flapLever === i)),
  thrust: [L('REV', 'lever', -20, a => a.lever < 0), L('IDLE', 'lever', 0, a => a.lever === 0), U('less', a => P.act(a, 'lever', a.lever - 2)), U('more', a => P.act(a, 'lever', a.lever + 2)), L('push', 'lever', 30), L('TO/GA', 'lever', 45, a => a.lever === 45), L('toga', 'toga'), L('A/T OFF', 'atoff')],
  speedbrake: [L('CLOSE', 'spdbrk', 0, a => !a.spdLever), L('1/2', 'spdbrk', .5, a => a.spdLever === .5), L('FULL', 'spdbrk', 1, a => a.spdLever === 1)], trimsw: [L('noseup', 'trim', 1), L('nosedown', 'trim', -1)],
};
export const CONTROLS = [], ONE = {};
const add = (id, lesson, name, b, tap, on) => { const c = { id, lesson, name, b, tap, on, picks: tap ? null : PICKS[id] }; CONTROLS.push(c); ONE[id] ||= c; }, T = (what, how) => a => P.act(a, what, how), each = (id, f) => HOT.filter(h => h.id === id).forEach(h => f(h.b));
for (const id of Object.keys(PICKS)) if (id !== 'mfd') each(id, b => add(id, id, null, b));
add('mfd', 'mfd', null, [276, 262, 176, 146]);
for (const [id, name, what, on] of [['navbtn', 'NAV', 'navb', a => a.lat === 'LNAV' || a.armLat === 'LNAV'], ['hdgbtn', 'HDG', 'hdgb', a => a.lat === 'HDG'], ['appbtn', 'APP', 'app', a => a.armVert.includes('GS') || ['GS', 'FLARE'].includes(a.vert)], ['bank', 'BANK', 'bank', a => a.lowBank], ['ap', 'AP', 'ap', P.apOn], ['yd', 'YD', 'yd', a => a.yd], ['atbtn', 'A/T', 'atb', a => a.atArm], ['vnavbtn', 'VNAV', 'vnavb', a => a.vnav || a.vnavArm], ['altbtn', 'ALT', 'altb', a => a.vert === 'ALT'], ['fpabtn', 'FPA', 'fpab', a => a.vert === 'FPA'], ['flch', 'FLCH', 'flch', a => a.vert === 'FLCH'], ['vsbtn', 'VS', 'vsb', a => a.vert === 'VS'], ['fdbtn', 'FD', 'fd', a => a.fd], ['apdisc', 'AP/PTY/TCS/TRIM DISC', 'apoff'], ['master', 'MASTER WARNING / CAUTION', 'master'], ['parkbrk', 'PARKING BRAKE', 'park', a => a.park]]) each(id, b => add(id, id, name, b, T(what), on));
for (const [n, x, w] of TABS) add('tab' + n.replace(' ', ''), 'mfdmenu', 'MFD ' + n, [DU.mfd1[0] + x, 247, w, 11], (a, ui) => { if (n === 'MAP' || n === 'PLAN') { ui.mode = n; ui.page = null; } else ui.page = n; }, (a, ui) => (ui.page || ui.mode) === n);
[0, 1].forEach(i => add('start' + (i + 1), 'engstart', 'ENGINE START/STOP ' + (i + 1), [i ? 688 : 592, 633, 80, 56], T('start', i), a => a.eng[i].on));
export const reach = (x, y) => CONTROLS.filter(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]).sort((p, q) => p.b[2] * p.b[3] - q.b[2] * q.b[3])[0];
export const forLesson = id => { const l = { yoke: ['trimsw', 'apdisc'], fma: ['ap', 'atbtn'], gp: ['ap', 'atbtn', 'flch'], cas: ['master'], trimind: ['trimsw'], flapind: ['flaps'], gearind: ['gearlever'] }[id] || [id], seen = new Set(); return CONTROLS.filter(c => l.includes(c.lesson) && !seen.has(c.id) && seen.add(c.id)); };
export { boxOf };
