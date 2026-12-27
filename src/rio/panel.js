// The back office of the Tomcat: one wide green window, one big round tube, a small stick, and a keyboard from 1973.
import { W, H, px, C, rgb, onto, clip, box, rim, line, thick, arc, at, disc, poly, text, tiny, dot, bayer } from '../gfx.js';
import * as SK from '../world.js';
import { BLK, KNOB, seed, knob } from '../panel.js';
import * as P from './plane.js';
import * as Q from './screens.js';
const { R, clamp, RAD, FT, NM, DECK } = P, { DDD, TID, ECMD, DIALS, INK, DIM, GR } = Q;
export const OH = 1, top = new Uint32Array(W);              // no ceiling: only the canopy
const GY = [[30, 34, 38], [56, 62, 66], [84, 92, 96], [112, 121, 125], [138, 148, 152], [164, 174, 177], [192, 200, 201]].map(c => rgb(...c)), DK = [[8, 9, 11], [18, 20, 23], [28, 31, 35], [40, 44, 49], [58, 63, 69], [86, 92, 98]].map(c => rgb(...c)), YEL = rgb(236, 190, 40), RED = rgb(172, 32, 30);

// ---- square buttons: control, words, box, what it does, when it is lit, lesson
const B = (id, words, x, y, w, h, what, how, on, lesson, area) => ({ id, words: words.split('/'), b: [x, y, w, h], what, how, on, lesson, area }), mode = (m, x, y) => B(m.replace(' ', ''), m.replace(' ', '/'), x, y, 44, 27, 'mode', m, a => a.rdr.mode === m, 'wcsmode');
export const BTN = [
  ...R.RNGS.map((n, i) => B('r' + n, String(n), 548 + i * 48, 70, 24, 22, 'rrng', n, a => a.rdr.rng === n, 'rangeb')),
  B('chal', 'IFF', 1004, 158, 44, 25, 'chal', 0, a => a.t - a.rdr.chalT < 10, 'iffb'),
  mode('PD STT', 868, 212), mode('PULSE STT', 914, 212), mode('PD SRCH', 962, 212), mode('RWS', 1008, 212), mode('TWS AUTO', 914, 242), mode('TWS MAN', 962, 242), mode('PULSE SRCH', 1008, 242),
  B('hold', 'TRACK/HOLD', 506, 520, 32, 26, 'hold', 0, a => a.tid.hold, 'hold'), B('clsn', 'CLSN', 822, 520, 32, 26, 'clsn', 0, a => a.tid.clsn, 'clsn'),
  ...[['RID', 'RID/DSBL'], ['ALT', 'ALT/NUM'], ['SYM', 'SYM/ELEM'], ['DL', 'DATA/LINK'], ['JAM', 'JAM/STROBE'], ['NON', 'NON/ATTK'], ['ZONE', 'LAUNCH/ZONE'], ['VEC', 'VEL/VECTOR']].map(([k, s], i) => B('d' + k, s, 546 + (i < 6 ? i : i - 4) * 45, i < 6 ? 712 : 738, 42, 24, 'show', k, a => a.tid.show[k], 'tidbtn')),
  ...[['IR/TV', 'IR TV'], ['RDR', 'RDR'], ['DDD', 'DDD/CURSOR'], ['TID', 'TID/CURSOR']].map(([k, s], i) => B('h' + k.slice(0, 3).replace('/', ''), s, 512 + (i % 2) * 50, 852 + (i / 2 | 0) * 28, 46, 25, 'hcu', k, a => a.hcu.mode === k, 'hcub')),
  B('kCLEAR', 'CLEAR', 24, 456, 60, 30, 'cap', 'CLEAR', null, 'keys'), B('kS', 'S/-W', 92, 456, 44, 30, 'cap', 'S', a => a.tid.sign < 0, 'keys'), B('kN', 'N/+E', 140, 456, 44, 30, 'cap', 'N', null, 'keys'), B('kENTER', 'ENTER', 200, 456, 80, 30, 'cap', 'ENTER', null, 'keys'),
  ...[['1', 'LAT/1'], ['2', 'NBR/2'], ['3', 'SPD/3'], ['4', 'ALT/4'], ['5', 'RNG/5'], ['6', 'LONG/6'], ['7', '7'], ['8', 'HDG/8'], ['9', '9'], ['0', 'BRG/0']].map(([k, s], i) => B('k' + k, s, 24 + i % 5 * 52, i < 5 ? 492 : 528, 48, 30, 'cap', k, a => !a.tid.buf && R.PRE[k] && R.PRE[k] === a.tid.pre, 'keys')),
  B('rwr', 'PWR', 1088, 688, 34, 22, 'rwr', 0, a => a.sys.rwr, 'rwr'),
  ...[...P.TALK.map((s, i) => ['t' + 'ABCDE'[i], s.replace(' ', '/'), 876 + i * 36, 726, 33, 'turn', s, null]), ...P.LEVELS.map((s, i) => ['v' + 'ABCD'[i], s.replace(' ', '/') + '000', 876 + i * 45, 766, 42, 'level', s, null]), ['slow', 'SLOWER', 876, 806, 58, 'pace', 'SLOWER', null], ['fast', 'FASTER', 937, 806, 58, 'pace', 'FASTER', null], ['follow', 'FOLLOW/STEERING', 998, 806, 56, 'follow', 0, a => a.pilot === 'FOLLOW'], ['join', 'JOIN/HIM', 876, 846, 58, 'join', 0, a => a.pilot === 'JOIN'], ['boat', 'LAND', 937, 846, 58, 'boat', 0, a => a.pilot === 'BOAT'], ['go', 'READY/ DONE', 998, 846, 56, 'go', 0, a => ['TAXI', 'CAT', 'QUIET'].includes(a.pilot)]].map(([id, s, x, y, w, what, how, on]) => B(id, s, x, y, w, 30, what, how, on, 'talk')),
];
// ---- turning knobs: control, name, centre, radius, positions, first angle, step, how to read it, what it sends, lesson
const K = (id, name, x, y, r, opts, a0, da, get, what, lesson, short) => ({ id, name, x, y, r, opts, a0, da, get, what, lesson, short: short || opts });
export const KNOBS = [
  K('navmode', 'NAV MODE', 536, 446, 12, P.NAVS, -120, 40, a => a.sys.nav, 'nav', 'navmode'), K('dest', 'DEST', 824, 446, 12, R.DESTS, -90, 30, a => a.tid.dest, 'dest', 'dest'),
  K('tmode', 'TID MODE', 588, 782, 11, R.TMODES, -60, 50, a => a.tid.mode, 'tmode', 'tidmode', ['GND', 'A/C', 'ATTK', 'TV']), K('trng', 'RANGE', 772, 782, 11, R.TIDS, -90, 45, a => a.tid.rng, 'trng', 'tidrange'),
  K('scan', 'AZ SCAN', 366, 706, 11, R.SCANS, -70, 46, a => a.rdr.scan, 'scan', 'sensor'), K('bars', 'EL BARS', 444, 706, 11, R.BARS, -70, 46, a => a.rdr.bars, 'bars', 'sensor'),
  K('cat', 'CATEGORY', 152, 840, 14, R.CATS, -130, 52, a => a.tid.cat, 'cat', 'category'), K('tac', 'TACAN', 396, 868, 11, P.TACS, -70, 46, a => a.sys.tac, 'tac', 'tacan'), K('iff', 'MASTER', 1112, 812, 11, ['OFF', 'STBY', 'NORM'], -60, 60, a => a.sys.iff, 'iff', 'iff'),
];
// ---- small switches: control, name, centre, word above, word below, up?, lesson
const S = (id, name, x, y, up, dn, on, what, lesson) => ({ id, name, x, y, up, dn, on, what, lesson });
export const SWS = [
  S('cool', 'LIQ COOLING', 334, 868, 'AWG-9', 'OFF', a => a.sys.cool, 'cool', 'cooling'), S('uhf', 'UHF', 462, 868, 'BOTH', 'OFF', a => a.sys.uhf, 'uhf', 'radio'), S('stabsw', 'STAB', 322, 706, 'IN', 'OUT', a => a.sys.stab, 'stab', 'sensor'), S('slave', 'SLAVE', 436, 776, 'RDR', 'INDEP', a => a.sys.slave, 'slave', 'tcs'), S('fov', 'FOV', 474, 776, 'WIDE', 'NAR', a => a.sys.fov === 'WIDE', 'fov', 'tcs'),
  S('dl', 'DATA LINK', 1250, 700, 'ON', 'OFF', a => a.sys.dl, 'dl', 'dlink'), S('oxy', 'OXYGEN', 334, 952, 'ON', 'OFF', a => a.sys.oxy, 'oxy', 'oxygen'), S('eject', 'EJECT CMD', 396, 952, 'MCO', 'PILOT', a => a.sys.eject === 'MCO', 'eject', 'eject'), S('flood', 'RED FLOOD', 1200, 940, 'BRT', 'OFF', a => a.sys.flood, 'flood', 'lights'),
];
const dial = k => { const [x, y, r] = DIALS[k]; return [x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6]; };
export const CAUT = i => [874 + i % 2 * 92, 588 + (i / 2 | 0) * 14, 88, 12], MSG = i => [i < 5 ? 50 : 254, 590 + i % 5 * 38];
export const HOT = [
  ['ddd', ...DDD], ['thresh', 310, 66, 150, 288], ['elev', 464, 66, 42, 288], ['rangeb', 540, 62, 280, 34], ['locklamps', 512, 98, 336, 26], ['gains', 512, 134, 76, 74], ['aspect', 512, 208, 76, 60], ['vc', 772, 208, 76, 60], ['erase', 772, 280, 76, 70], ['iraudio', 866, 66, 186, 82], ['iffb', 866, 150, 186, 38], ['wcsmode', 862, 196, 194, 80], ['modedrum', 868, 284, 180, 26],
  ['tid', TID[0] - 100, TID[1] - 106, 200, 212], ['alignlamp', 506, 380, 62, 32], ['navmode', 502, 414, 72, 66], ['readdrum', 640, 378, 80, 34], ['dest', 786, 378, 72, 102], ['hold', 502, 514, 40, 40], ['clsn', 818, 514, 40, 40], ['tidbtn', 542, 706, 276, 60], ['tidmode', 544, 768, 92, 40], ['tidrange', 726, 768, 92, 40],
  ['hcu', 628, 816, 104, 169], ['hcub', 506, 818, 112, 92], ['light', 506, 914, 112, 70], ['wcspower', 740, 818, 114, 92], ['tvpower', 740, 914, 114, 70],
  ...Object.keys(DIALS).map(k => [k, ...dial(k)]), ['remote', 398, 484, 92, 60], ['fuel', 872, 432, 62, 28], ['mcaution', 872, 466, 62, 28], ['caution', 868, 568, 192, 122],
  ['keys', 18, 450, 268, 112], ['message', 18, 566, 268, 212], ['category', 80, 784, 144, 96], ['program', 18, 784, 58, 96], ['canopyh', 14, 890, 132, 95], ['cabin', 152, 890, 138, 95],
  ['arm', 300, 568, 192, 84], ['sensor', 300, 658, 192, 80], ['antenna', 304, 742, 108, 68], ['tcs', 416, 742, 76, 68], ['cooling', 302, 818, 62, 88], ['tacan', 366, 818, 62, 88], ['radio', 430, 818, 62, 88], ['oxygen', 302, 910, 62, 75], ['eject', 366, 910, 126, 75],
  ['talk', 868, 698, 192, 186], ['ddi', 868, 890, 192, 95], ['ecmd', 1070, 440, 276, 210], ['rwr', 1070, 658, 130, 100], ['dlink', 1206, 658, 140, 100], ['iff', 1070, 766, 140, 116], ['decm', 1216, 766, 130, 116], ['lights', 1070, 890, 276, 95],
].map(([id, x, y, w, h]) => ({ id, b: [x, y, w, h] }));
export const boxOf = id => HOT.find(h => h.id === id)?.b;
export const hit = (x, y) => HOT.filter(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]).sort((m, n) => m.b[2] * m.b[3] - n.b[2] * n.b[3])[0];
export const AREAS = { whole: [0, 0, W, H], front: [290, 50, 780, 770], shield: [290, 50, 780, 320], captain: [290, 366, 250, 290], centre: [494, 366, 372, 450], rpanel: [862, 366, 484, 330], lconsole: [8, 436, 490, 549], rconsole: [862, 650, 484, 335], pedestal: [494, 696, 372, 289] };

// ---- metal
const base = new Uint32Array(W * H);
const gray = (x, y, v) => GY[clamp(Math.floor(v + bayer(x, y) * .9 + (seed(x, y) > .985 ? .6 : seed(y, x) > .992 ? -1 : 0)), 0, 6)], dark = (x, y, v) => DK[clamp(Math.floor(v + bayer(x, y)), 0, 5)];
const fill = (p, f) => { const ys = p.map(q => q[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)); for (let y = y0; y <= y1; y++) { const xs = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= xs[i + 1]; x++) dot(x, y, f(x, y)); } };
const slab = (x, y, w, h, v = 1.6) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, dark(x + i, y + j, v - j / h * .5)); rim(x, y, w, h, DK[0]); box(x, y, w, 1, DK[4]); };
const bolt = (x, y) => { disc(x, y, 2, GY[1]); dot(x, y - 1, GY[5]); line(x - 1, y + 1, x + 1, y - 1, DK[0]); }, bolts = (x, y, w, h) => { for (const [i, j] of [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]]) bolt(x + i, y + j); }, plate = (...b) => { slab(...b); bolts(...b); }, L = (s, x, y, al = 1, c = INK) => tiny(s, x + (al === 1 ? .5 : 0), y, c, al), ring = (x, y, r) => { disc(x, y + 1, r + 2, DK[0]); arc(x, y, r + 3, 0, 360, DK[4]); };
const mark = k => k.opts.forEach((o, i) => { const t = k.a0 + i * k.da, p = at(k.x, k.y, k.r + (String(k.short[i]).length > 2 ? 12 : 9), t), n = String(k.short[i]), dx = Math.sin(t * RAD) * Math.max(0, n.length - 2) * 2; L(n, p[0] + dx, p[1] - 2); });
const drawn = (x, y, r, t, s, up = 0) => { ring(x, y, r); knob(x, y, r, t); if (s) L(s, x, y - r - 11 - up); };
export const sill = x => 316 + Math.abs(x - 680) / 680 * 118;
export const paint = () => {
  onto(base); clip(); base.fill(0);
  // the walls of the cockpit, and the frames of the canopy
  for (let x = 0; x < W; x++) for (let y = Math.round(sill(x)); y < H; y++) { const d = y - sill(x); dot(x, y, d < 5 ? GY[6] : d < 16 ? gray(x, y, 4.4 - d * .08) : gray(x, y, 2.6 - (y - 330) / 420)); }
  for (const s of [0, 1]) for (let y = 0; y < 400; y++) { const u = y / 400, x = 176 + 92 * u ** 1.6, w = 15 + u * 6; for (let i = -w; i < w; i++) { const X = Math.round(s ? 1359 - x - i : x + i); if (y < sill(X) + 6) dot(X, y, i > w - 7 ? dark(X, y, 1.4) : gray(X, y, 4.7 - Math.abs(i + 4) * .16)); } if (y % 40 === 20) bolt(Math.round(s ? 1359 - x + 4 : x - 4), y); }
  // the pilot's seat, and the top of a helmet
  fill([[560, 58], [576, 16], [600, 6], [760, 6], [784, 16], [800, 58]], (x, y) => dark(x, y, 2.4 - y / 40)); disc(680, 26, 27, rgb(206, 208, 200)); disc(676, 22, 21, rgb(228, 230, 222)); box(664, 0, 32, 50, RED); box(664, 0, 3, 50, rgb(228, 230, 222)); box(693, 0, 3, 50, rgb(228, 230, 222)); fill([[600, 40], [760, 40], [770, 60], [590, 60]], (x, y) => dark(x, y, 1.6)); for (const s of [0, 1]) for (let i = 0; i < 20; i++) box(s ? 762 - i : 588 + i, 44 + i * .7, 8, 2, i % 6 < 3 ? YEL : BLK);
  // the wide panel, with a padded brow
  fill([[284, 74], [300, 48], [1060, 48], [1076, 74], [1070, 362], [290, 362]], (x, y) => dark(x, y, 1.5)); fill([[284, 74], [300, 48], [1060, 48], [1076, 74], [1060, 62], [300, 62]], (x, y) => dark(x, y, 3.2 - (y - 48) / 14)); slab(300, 62, 208, 296, 1.7); bolts(300, 62, 208, 296); slab(852, 62, 208, 296, 1.7); bolts(852, 62, 208, 296); slab(510, 62, 340, 296, 2.1); bolts(510, 62, 340, 296);
  for (const [s, x, u, d] of [['TGTS', 326, 'SMALL', 'LARGE'], ['MLC', 368, 'IN', 'OUT'], ['AGC', 408, 'NORM', 'FAST'], ['PARAMP', 444, 'ON', 'OFF']]) { L(s, x, 68); L(u, x, 76, 1, DIM); L(d, x, 106, 1, DIM); disc(x, 92, 6, DK[0]); arc(x, 92, 6, 0, 360, DK[5]); } L('PD THRLD', 376, 122); drawn(342, 150, 11, -30, 'CLEAR'); drawn(410, 150, 11, -30, 'CLUTTER'); drawn(342, 206, 11, -60, 'JAM/JET'); drawn(410, 206, 11, -120, 'ACM THRLD'); L('CCM MODES', 376, 240); ['SPL', 'ALT DIFF', 'VGS'].forEach((s, i) => { box(316 + i * 44, 252, 38, 24, DK[0]); rim(316 + i * 44, 252, 38, 24, DK[4]); L(s, 335 + i * 44, 262, 1, DIM); });
  L('EL', 484, 68); box(470, 78, 28, 268, DK[0]); rim(470, 78, 28, 268, DK[3]); for (let v = -80; v <= 60; v += 5) box(v % 20 ? 482 : 480, elY(v), v % 20 ? 5 : 9, 1, INK); for (let v = -80; v <= 60; v += 20) L(Math.abs(v), 484, elY(v) - 7, 1, DIM); L('RDR', 464, 350, 0); L('IR', 500, 350, 1);
  for (const [s, x] of [['ANT TRK', 540], ['RDROT', 594], ['JAT', 766], ['IROT', 820]]) L(s, x, 100); L('RANGE', 680, 98); L('PULSE VIDEO', 552, 136); ring(552, 164, 11); L('BRIGHT', 808, 136); ring(808, 164, 11); drawn(552, 330, 11, 0, 'PULSE GAIN'); L('ERASE', 808, 306); ring(808, 330, 11); L('ASPECT', 550, 210); L('NOSE', 550, 219, 1, DIM); L('BEAM', 576, 237, 1, DIM); L('TAIL', 550, 256, 1, DIM); disc(550, 238, 6, DK[0]); arc(550, 238, 6, 0, 360, DK[5]); L('VC', 808, 210); L('X-4', 808, 219, 1, DIM); L('NORM', 784, 237, 1, DIM); L('VID', 808, 256, 1, DIM); disc(808, 238, 6, DK[0]); arc(808, 238, 6, 0, 360, DK[5]); disc(680, 217, 0, BLK); box(DDD[0] - 5, DDD[1] - 5, DDD[2] + 10, DDD[3] + 10, DK[0]); rim(DDD[0] - 6, DDD[1] - 6, DDD[2] + 12, DDD[3] + 12, DK[4]);
  drawn(890, 100, 9, -80, 'IR AUDIO'); drawn(934, 100, 9, -20, 'VOL'); L('XMTR', 988, 76); L('CHAN', 988, 83); L('MSL', 1026, 76); L('CHAN', 1026, 83); for (const [x, n] of [[988, '5'], [1026, '2']]) { box(x - 7, 92, 14, 14, DK[0]); text(n, x + .5, 95, INK, 1); } L('DISPLAY', 976, 151); for (const [s, x] of [['RDR', 908], ['IR', 956]]) { box(x, 158, 44, 25, DK[0]); rim(x, 158, 44, 25, DK[4]); L(s, x + 22, 168, 1, DIM); } L('WCS MODE', 958, 202); L('THE COMPUTER IS IN', 912, 292); box(966, 286, 82, 16, DK[0]); rim(966, 286, 82, 16, DK[4]); L('AWG-9', 956, 330, 1, DIM);
  // the round tube
  slab(500, 372, 360, 330, 1.8); bolts(500, 372, 360, 330); disc(...TID.slice(0, 2), 152, DK[0]); for (let i = 0; i < 9; i++) arc(TID[0], TID[1], 143 + i, 0, 360, DK[i < 3 ? 1 : 3]); arc(TID[0], TID[1], 151, 110, 250, GY[5]); arc(TID[0], TID[1], 150, 120, 240, GY[4]); slab(538, 702, 284, 106, 1.7); bolts(538, 702, 284, 106); L('NAV MODE', 536, 412); L('ALIGN', 514, 482, 1, DIM); L('DEST', 824, 410); L('STEERING', 824, 380); L('DATA READOUT', 680, 372); L('TID MODE', 588, 799, 1, DIM); L('RANGE', 772, 799, 1, DIM); L('CONTRAST', 598, 382); ring(598, 402, 8); knob(598, 402, 8, 10); L('BRIGHT', 762, 382); ring(762, 402, 8); knob(762, 402, 8, 100);
  // the hand controller
  slab(500, 812, 360, 173, 1.5); bolts(500, 812, 360, 173); L('HAND CONTROL', 562, 822); L('LIGHT TEST', 534, 922); L('PWR RESET', 590, 922); L('WCS', 797, 822); L('IR/TV POWER', 797, 920); disc(680, 958, 38, DK[0]); arc(680, 958, 38, 0, 360, DK[4]); L('ELEV', 740, 966, 0, DIM);
  // left: clocks and what is only drawn
  slab(300, 372, 192, 188, 1.7); bolts(300, 372, 192, 188); slab(398, 484, 92, 60, 1.2); L('UHF REMOTE', 444, 489); plate(300, 568, 192, 84, 1.6); L('ARMAMENT', 396, 573); ['TGTS', 'ATTK', 'DLVY', 'STA'].forEach((s, i) => { const x = 324 + i * 42; drawn(x, 604, 9, i * 50 - 80, s); }); for (let i = 0; i < 4; i++) { box(306 + i * 31, 622, 24, 24, RED); rim(306 + i * 31, 622, 24, 24, DK[0]); box(310 + i * 31, 628, 16, 2, rgb(118, 18, 18)); } drawn(462, 634, 9, 30, ''); L('SAFE', 440, 646, 1, DIM);
  plate(300, 658, 192, 80, 1.6); L('SENSOR CONTROL', 396, 663); slab(304, 742, 108, 68, 1.4); L('AZ CTR', 332, 747); L('EL CTR', 384, 747); ring(332, 778, 11); ring(384, 778, 11); slab(416, 742, 76, 68, 1.4); L('TCS', 454, 803); plate(300, 816, 192, 169, 1.5); drawn(462, 944, 9, 40, 'VOL');
  // the keyboard
  plate(14, 440, 276, 446, 1.7); L('MESSAGE', 152, 566); L('CATEGORY', 152, 784); box(86, 574, 132, 194, DK[0]); rim(86, 574, 132, 194, DK[4]); for (let i = 0; i < 10; i++) { const [x, y] = MSG(i); disc(x, y, 14, DK[0]); arc(x, y, 14, 0, 360, GY[5]); arc(x, y, 13, 0, 360, GY[4]); line(x + (i < 5 ? 18 : -18), y, i < 5 ? 84 : 220, y, GY[5]); } for (const [s, t, x] of [['TUNE', 'DSBL', 26], ['PRGM', 'RESTRT', 236]]) { box(x, 818, 44, 28, DK[0]); rim(x, 818, 44, 28, DK[4]); L(s, x + 22, 825, 1, DIM); L(t, x + 22, 833, 1, DIM); }
  slab(14, 890, 132, 95, 1.4); L('CANOPY', 80, 896); slab(152, 890, 138, 95, 1.4); L('CABIN AIR', 221, 896); drawn(186, 936, 11, 20, 'TEMP'); disc(248, 940, 20, DK[0]); arc(248, 940, 20, 0, 360, DK[4]); L('CABIN', 248, 952, 1, DIM);
  // right
  slab(868, 372, 192, 188, 1.7); bolts(868, 372, 192, 188); L('FUEL LB', 903, 432); slab(868, 568, 192, 122, 1.2); L('CAUTION - ADVISORY', 964, 576); plate(868, 698, 192, 186, 1.9); L('INTERCOM: TELL THE PILOT', 964, 704, 1, YEL); L('TURN', 964, 717, 1, DIM); L('HEIGHT', 964, 757, 1, DIM); slab(868, 890, 192, 95, 1.3); L('LINK REPLY LAMPS', 964, 896); plate(1070, 440, 276, 210, 1.5); L('MULTIPLE DISPLAY', 1208, 444); L('BRT', 1090, 638, 0, DIM); L('CONT', 1310, 638, 0, DIM); box(ECMD[0] - 3, ECMD[1] - 3, ECMD[2] + 6, ECMD[3] + 6, DK[0]);
  plate(1070, 658, 130, 100, 1.6); L('WARNING RECEIVER', 1135, 664); drawn(1168, 706, 10, -40, 'VOL'); L('BIT', 1105, 730, 1, DIM); plate(1206, 658, 140, 100, 1.6); L('AN/ASW-27B', 1306, 688, 1, DIM); for (let i = 0; i < 4; i++) { box(1290 + i * 12, 702, 9, 12, DK[0]); L('3245'[i], 1294 + i * 12, 706); } plate(1070, 766, 140, 116, 1.6); L('IFF', 1170, 772); for (let i = 0; i < 4; i++) { box(1148 + i * 14, 800, 11, 14, DK[0]); L('4312'[i], 1153 + i * 14, 804); } L('CODE', 1176, 790, 1, DIM); L('IDENT', 1176, 844, 1, DIM); disc(1176, 860, 6, DK[4]);
  plate(1216, 766, 130, 116, 1.5); L('DECM', 1281, 772); drawn(1256, 824, 12, -60, 'STBY'); drawn(1312, 824, 9, 20, 'VOL'); plate(1070, 890, 276, 95, 1.5); L('LIGHTS', 1108, 896); drawn(1100, 940, 10, -60, 'ACM'); drawn(1144, 940, 10, 0, 'INSTR'); drawn(1250, 940, 10, 60, 'CONSOLE'); drawn(1306, 940, 10, -20, 'FORMAT');
  for (const k of KNOBS) { if (!['navmode', 'dest', 'tmode', 'trng', 'cat'].includes(k.id)) L(k.name, k.x, k.y - k.r - 24); ring(k.x, k.y, k.r); mark(k); } for (const s of SWS) { L(s.name, s.x, s.y - 29); L(s.up, s.x, s.y - 19, 1, DIM); L(s.dn, s.x, s.y + 16, 1, DIM); disc(s.x, s.y, 6, DK[0]); arc(s.x, s.y, 6, 0, 360, DK[5]); }
  Q.faces(); onto();
};
const elY = v => 90 + (60 - v) * 1.76;

// ---- outside: sea, sky, and the deck when you stand on it
const SKYC = [[44, 84, 140], [78, 122, 170], [122, 160, 194], [170, 194, 208], [214, 218, 210], [244, 226, 196]].map(c => rgb(...c)), SEA = [[18, 44, 66], [26, 60, 84], [38, 78, 102], [62, 104, 124], [104, 140, 152]].map(c => rgb(...c)), DKC = [rgb(52, 56, 60), rgb(66, 70, 74), rgb(84, 88, 92)], HULL = [rgb(74, 84, 90), rgb(98, 108, 112), rgb(122, 132, 134)], DEG = 9.6, EX = 680, EY = 150;
const puff = (u, v) => Math.sin(u * 1.7 + Math.sin(v * 2.3) * 1.4) * Math.sin(v * 3.1 + Math.sin(u * 1.1) * 1.7); let SEEN = null;
function after(a) { clip(0, 0, W, 440); SK.below(SEEN, px); SK.stars(px); if (SK.poor()) SK.deck(DECK * FT, 240); SK.glass(px); clip(); }
export function outside(a) {
  if (!SEEN) { SEEN = []; for (let y = 0; y < 440; y += 2) for (let x = 0; x < W; x += 2) if (!(base[y * W + x] && base[y * W + x + 1] && base[(y + 1) * W + x] && base[(y + 1) * W + x + 1])) SEEN.push(y * W + x); }
  const cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD), hi = clamp(P.altFt(a) / 40000, 0, 1), deckZ = DECK * FT, near = Math.hypot(a.x, a.y) < 5 * NM, eye = a.alt + 4.6, dip = a.ground ? .25 : Math.acos(6371000 / (6371000 + Math.max(1, a.alt))) / RAD, kc = cs / DEG, ks = sn / DEG, steep = .1 + hi * .14;
  SK.look(a, { ex: EX, ey: EY, deg: DEG, eye: a.alt + 4.6, day: SKYC, water: true, rows: 480, near: 1500 });
  for (const p of SEEN) { const x = p % W, y = (p - x) / W, i = x - EX, j = y - EY, e = i * ks - j * kc + a.pitch + dip, u = i * kc + j * ks + a.hdg, b = bayer(x >> 1, y >> 1); let c;
    if (e > 0) c = SK.above(u, e, b);
    else { const d = Math.min(200000, eye / Math.max(.0006, Math.tan(Math.min(80, dip - e) * RAD))), X = a.x + d * Math.sin(u * RAD), Y = a.y + d * Math.cos(u * RAD), k = Math.log2(d / 400), w = seed(Math.floor(X / (4 + d * .02)), Math.floor(Y / (4 + d * .02))); c = SEA[clamp(Math.floor(k * .42 + b + (w > .9 ? .8 : 0) - (w < .2 ? .4 : 0)), 0, 4)]; }
    if (near) { const q = e - dip, t = eye - deckZ, sx = Math.sin(u * RAD), sy = Math.cos(u * RAD); if (q < 0) { const d = t / Math.tan(-q * RAD), X = a.x + d * sx, Y = a.y + d * sy; if (t > 0 && X > 0 && X < 240 && Math.abs(Y) < 34) c = Math.abs(Y) > 32.6 || Math.abs(Math.abs(Y) - 13.4) < .5 ? C.white : Math.abs(Y - X * .16 + 26) < .4 ? YEL : DKC[Math.floor(b * 1.4 + (seed(X | 0, Y | 0) > .8 ? .6 : 0))]; }
      // the island, starboard side: a box met by the line of sight
      for (const [x0, x1, y0, y1, z, h] of [[96, 122, -31, -23, 19, 1], [90, 130, -33, -22, 13, 0]]) { const tx = [(x0 - a.x) / sx, (x1 - a.x) / sx].sort((m, n) => m - n), ty = [(y0 - a.y) / sy, (y1 - a.y) / sy].sort((m, n) => m - n), t0 = Math.max(tx[0], ty[0]), t1 = Math.min(tx[1], ty[1]); if (t0 > 0 && t0 < t1) { const z1 = eye - deckZ + t0 * Math.tan(q * RAD); if (z1 > 0 && z1 < z) { c = z1 > z - 5 && z1 < z - 3 ? rgb(24, 34, 40) : HULL[(tx[0] > ty[0] ? 1 : 0) + h]; break; } } } }
    px[p] = px[p + 1] = px[p + W] = px[p + W + 1] = c; }
  // a neighbour, if one is close
  for (const w of a.world) { const s = R.see(a, w); if (s.nm > 7) continue; const u = s.az * DEG, v = (a.pitch - s.el) * DEG, X = EX + u * cs - v * sn, Y = EY + v * cs + u * sn, k = clamp(1.6 / s.nm, 1, 5); if (Y < 0 || Y > 420 || X < 0 || X > W) continue; box(X - k * 2, Y, k * 4, Math.max(1, k * .4), rgb(40, 48, 56)); box(X - k * .5, Y - k, k, k * 1.6, rgb(40, 48, 56)); }
  after(a);
}

// ---- the moving parts
const toggle = (x, y, d) => { thick(x, y, x, y + d * 9, KNOB[1]); disc(x, y + d * 10, 2, KNOB[3]); }, side = (x, y, d) => { thick(x, y, x + d * 9, y, KNOB[1]); disc(x + d * 10, y, 2, KNOB[3]); }, bulb = (x, y, r, on, c, off) => { disc(x, y, r + 1, DK[0]); disc(x, y, r, on ? c : off); if (on) dot(x - 1, y - 1, C.white); }, drum = (s, x, y, w, on) => { box(x - w / 2, y, w, 13, C.black); rim(x - w / 2, y, w, 13, DK[4]); if (on) tiny(s, x + .5, y + 4, INK, 1); };
export function draw(a, ui) {
  const q = a.sys, r = a.rdr, T = a.tid, on = q.pw, lt = P.testing(a); outside(a); for (let i = 0; i < 480 * W; i++) if (base[i]) px[i] = base[i]; px.set(base.subarray(480 * W), 480 * W);
  Q.ddd(a); Q.tid(a); Q.ecmd(a); Q.needles(a);
  for (const { words, b: [x, y, w, h], on: f, lesson } of BTN) { const l = on && (lt || f?.(a)), k = lesson === 'talk'; box(x, y, w, h, DK[0]); box(x + 1, y + 1, w - 2, h - 2, l ? rgb(34, 92, 48) : k ? DK[3] : DK[2]); box(x + 1, y + 1, w - 2, 1, l ? GR : DK[5]); words.forEach((s, i) => tiny(s, x + w / 2 + .5, y + h / 2 - 2 + (i - (words.length - 1) / 2) * 7, l ? C.white : on || k ? INK : DIM, 1)); }
  for (const k of KNOBS) knob(k.x, k.y, k.r, k.a0 + k.opts.indexOf(k.get(a)) * k.da); for (const s of SWS) toggle(s.x, s.y, s.on(a) ? -1 : 1);
  // the wide panel
  toggle(326, 92, -1); r.mlc === 'AUTO' ? side(368, 92, -1) : toggle(368, 92, r.mlc === 'IN' ? -1 : 1); tiny('AUTO', 349, 90, DIM, 1); toggle(408, 92, -1); toggle(444, 92, -1); r.aspect === 'BEAM' ? side(550, 238, 1) : toggle(550, 238, r.aspect === 'NOSE' ? -1 : 1); r.vc === 'NORM' ? side(808, 238, -1) : toggle(808, 238, r.vc === 'X-4' ? -1 : 1); knob(552, 164, 11, 0); knob(808, 164, 11, 40); knob(808, 330, 11, (r.erase - 7) * 24); tiny(r.erase + ' S', 808, 348, DIM, 1);
  { const live = P.radarOn(a), y = elY(clamp(live ? r.el : 0, -80, 60)); poly([[471, y - 4], [471, y + 4], [479, y]], live ? C.white : DIM); const c = P.tvOn(a) && R.camera(a), v = elY(clamp(c ? c.s.el : 0, -80, 60)); poly([[497, v - 4], [497, v + 4], [489, v]], C.amber); }
  for (const [x, l] of [[540, r.stt], [594, r.stt], [766, 0], [820, 0]]) bulb(x, 114, 4, on && (l || lt), C.green, rgb(18, 50, 26)); drum(String(r.rng), 680, 108, 34, on); if (on && P.tubes(a)) text(r.seek ? 'LOOKING' : r.mode, 1007.5, 291, INK, 1);
  // round the big tube
  { const s = P.alignLamp(a); for (const [k, y, c] of [['STBY', 381, C.amber], ['READY', 396, C.green]]) { const l = s === k || lt; box(508, y, 58, 14, l ? c : DK[0]); rim(508, y, 58, 14, DK[4]); tiny(k, 537.5, y + 5, l ? BLK : DIM, 1); } } drum(T.pre || '---', 680, 380, 56, on); drum(P.goal(a) ? T.dest : 'NONE', 824, 389, 46, on);
  // the hand controller
  { const h = a.hcu, dx = a.stick.x * 9, dy = a.stick.y * 6, c = h.half ? rgb(214, 170, 40) : KNOB[1]; poly([[668, 960], [692, 960], [690 + dx, 900 + dy], [670 + dx, 900 + dy]], DK[2]); poly([[662 + dx, 836 + dy], [698 + dx, 836 + dy], [702 + dx, 860 + dy], [692 + dx, 912 + dy], [668 + dx, 912 + dy], [658 + dx, 860 + dy]], DK[4]); poly([[662 + dx, 836 + dy], [698 + dx, 836 + dy], [700 + dx, 844 + dy], [660 + dx, 844 + dy]], KNOB[1]); box(664 + dx, 856 + dy, 32, 14, DK[0]); box(665 + dx, 857 + dy, 30, 12, c); tiny('HALF', 680 + dx, 861 + dy, BLK, 1); box(664 + dx, 876 + dy, 32, 14, DK[0]); box(665 + dx, 877 + dy, 30, 12, h.half ? rgb(206, 70, 54) : KNOB[0]); tiny('FULL', 680 + dx, 881 + dy, C.white, 1); disc(680 + dx, 846 + dy, 5, DK[0]); disc(680 + dx, 846 + dy, 3, RED); for (let i = 0; i < 9; i++) box(712, 924 + (i * 5 + Math.round(-r.vern * 3) % 5 + 5) % 45, 14, 3, KNOB[1]); rim(711, 922, 16, 48, DK[5]); tiny((r.vern >= 0 ? '+' : '') + r.vern, 719, 974, INK, 1); }
  bulb(534, 950, 11, lt, C.green, KNOB[0]); tiny('TEST', 534, 970, DIM, 1); bulb(590, 950, 11, on && q.trip, C.amber, KNOB[0]); tiny(q.trip ? 'TRIPPED' : 'RESET', 590, 970, q.trip ? C.amber : DIM, 1);
  for (const [x, y, opts, v] of [[797, 866, P.WCS, q.wcs], [797, 954, P.TVS, q.tv]]) { ring(x, y, 12); knob(x, y, 12, -50 + opts.indexOf(v) * 50); opts.forEach((s, i) => { const p = at(x, y, 24, -50 + i * 50); tiny(s, p[0] + (i - 1) * 6, p[1] - 2, INK, 1); }); } bulb(752, 896, 4, P.wcsOn(a) && P.warmUp(a) < 1, C.amber, rgb(58, 38, 12)); tiny(P.wcsOn(a) ? P.warmUp(a) < 1 ? 'WARMING ' + Math.floor(P.warmUp(a) * 100) : 'WARM' : 'COLD', 806, 894, P.wcsOn(a) ? INK : DIM, 1);
  // clocks' neighbours
  box(404, 500, 80, 18, on && q.uhf ? rgb(8, 30, 16) : C.black); if (on && q.uhf) text('268.400', 444.5, 506, GR, 1); drum(String(Math.round(a.fuel / 100) * 100).padStart(5, '0'), 903, 440, 50, on); { const m = on && (P.fresh(a) || lt); box(874, 468, 58, 24, m ? C.amber : DK[1]); rim(874, 468, 58, 24, DK[4]); tiny('MASTER', 903.5, 473, m ? BLK : DIM, 1); tiny('CAUTION', 903.5, 482, m ? BLK : DIM, 1); }
  { const al = P.alerts(a); P.LIGHTS.forEach((s, i) => { const [x, y, w, h] = CAUT(i), l = on && (al.includes(s) || lt); box(x, y, w, h, l ? C.amber : DK[1]); rim(x, y, w, h, DK[3]); tiny(s.replace('&', '+'), x + w / 2 + .5, y + 4, l ? BLK : DK[5], 1); }); }
  knob(332, 778, 11, r.azc); tiny(Math.round(r.azc) + '°', 332, 800, INK, 1); knob(384, 778, 11, r.elc * 2); tiny(Math.round(r.elc) + '°', 384, 800, INK, 1);
  // the message drum and its ten buttons
  if (on) for (let i = 0; i < 10; i++) { const s = R.DRUM[T.cat][i], [x, y] = MSG(i), l = lt || P.tubes(a) && R.lit(a, i), X = i < 5 ? 119 : 185; disc(x, y, 11, l ? rgb(60, 190, 84) : DK[3]); disc(x - 2, y - 2, 6, l ? GR : DK[4]); if (s) { const w = s.length > 9 ? s.split(' ') : [s]; w.forEach((v, k) => tiny(v, X, y - 2 + (k - (w.length - 1) / 2) * 7, INK, 1)); } box(X - 32, y + 18, 64, i % 5 < 4 ? 1 : 0, DK[4]); }
  { const y = 968 - q.canopy * 44; box(74, 916, 12, 60, DK[0]); box(60, y - 8, 40, 16, YEL); rim(60, y - 8, 40, 16, BLK); tiny('OPEN', 118, 966, DIM, 1); tiny('CLOSE', 120, 922, DIM, 1); if (q.canopy > 0 && q.canopy < 1) tiny('MOVING', 32, 944, C.amber, 1); } thick(248, 940, ...at(248, 940, 14, 200 + clamp(P.altFt(a) / 45000, 0, 1) * 200), INK);
  // answers to the ship
  ['WILCO', 'CANTCO', 'NOGO', 'POINT', 'ENGAGE', 'FAILED', 'RETURN', 'IDENT'].forEach((s, i) => { const x = 876 + i % 2 * 90, y = 908 + (i / 2 | 0) * 18, l = lt || on && (a.order?.ans === s || s === 'POINT' && Object.keys(a.sent).length > 0 || s === 'RETURN' && a.order?.msg === 'RET BASE'); box(x, y, 86, 15, l ? rgb(60, 190, 84) : DK[1]); rim(x, y, 86, 15, DK[4]); tiny(s, x + 43.5, y + 5, l ? BLK : DIM, 1); });
  if (q.flood) for (let y = 440; y < H; y += 2) for (let x = y % 4; x < W; x += 4) { const i = y * W + x, v = px[i] & 255; if (v < 70) px[i] = rgb(v + 60, 10, 8); }
  pointer(a, ui);
}
function pointer(a, ui) {
  SK.sunbeam(a, px, 180, 760, base); SK.cabin(px, 0, W * H, { lit: a.sys.pw, glow: [1, .52, .38], base });
  for (const b of ui.marks || (ui.sel ? [ui.selBox || boxOf(ui.sel)] : [])) { if (!b) continue; const t = Math.floor(ui.now * 3) % 2, x = b[0] - 3 - t, y = b[1] - 3 - t, w = b[2] + 6 + t * 2, h = b[3] + 6 + t * 2, n = Math.max(3, Math.min(14, w / 3 | 0, h / 3 | 0)), c = ui.good === false ? C.red : ui.good ? C.green : C.yel; for (const [X, Y, sx, sy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) { box(sx > 0 ? X : X - n + 1, sy > 0 ? Y : Y - 1, n, 2, c); box(sx > 0 ? X : X - 1, sy > 0 ? Y : Y - n + 1, 2, n, c); } }
}
