// The E190's metal: painted once, then the moving parts and the tubes laid on top every frame.
import { W, H, px, C, rgb, onto, clip, box, rim, line, thick, arc, at, disc, poly, text, tiny, dot, bayer } from '../gfx.js';
import { M, LAB, LIT, BLK, KNOB, tone, seed, metal, screw, plate, knob, outside, light, shieldTop } from '../panel.js';
import * as P from './plane.js';
import * as Q from './screens.js';
import { OH, CEIL, top, PANELS, BATTS, paint as paintTop, draw as drawTop } from './overhead.js';
import { plateKeys, screen } from './fms.js';
const { clamp, RAD } = P, IVORY = [rgb(120, 122, 118), rgb(204, 206, 198), rgb(236, 238, 230)], HAZ = rgb(222, 170, 40), HORN = [rgb(70, 82, 92), rgb(112, 126, 136), rgb(150, 164, 172), rgb(190, 202, 206)], { SW, SH } = Q;
export { OH, top };
export const DU = { pfd1: [70, 246], mfd1: [276, 246], eicas: [592, 246], mfd2: [908, 246], pfd2: [1114, 246] };
const pfdParts = ([x, y]) => [['fma', x, y, SW, 28], ['speedtape', x, y + 29, 38, 122], ['attitude', x + 43, y + 40, 82, 100], ['ilsdev', x + 48, y + 140, 80, 10], ['alttape', x + 131, y + 29, 34, 122], ['vsi', x + 166, y + 36, 10, 108], ['hsi', x, y + 152, SW, 80]];
const mfdParts = ([x, y]) => [['mfd', x, y, SW, SH], ['mfdmenu', x, y, SW, 13], ['profile', x, y + 165, SW, 67]];
export const flapY = i => 786 + i * 19, leverY = d => 790 + (50 - d) / 70 * 84, brakeY = a => 786 + a.spdLever * 78;
export const HOT = [
  ...['pfd1', 'pfd2'].flatMap(k => [['pfd', ...DU[k], SW, SH], ...pfdParts(DU[k])]), ...['mfd1', 'mfd2'].flatMap(k => mfdParts(DU[k])),
  ['eicas', ...DU.eicas, SW, SH], ['n1', 592, 246, 91, 58], ['itt', 592, 305, 91, 40], ['n2ff', 592, 346, 91, 25], ['fuel', 592, 372, 91, 32], ['oilvib', 592, 404, 91, 46], ['flapind', 592, 451, 91, 27], ['cas', 685, 246, 83, 125], ['gearind', 685, 372, 83, 39], ['cabin', 685, 412, 83, 30], ['trimind', 685, 443, 83, 35],
  ['iess', 482, 242, 84, 84], ['autobrk', 482, 334, 84, 78], ['clock', 794, 242, 84, 70], ['gearlever', 794, 318, 84, 106], ['placard', 22, 270, 40, 100], ['master', 268, 142, 58, 34], ['master', 1034, 142, 58, 34],
  ['gp', 352, 118, 656, 90], ['baro', 356, 146, 34, 44], ['baro', 970, 146, 34, 44], ['minim', 436, 124, 32, 44], ['minim', 892, 124, 32, 44], ['fdbtn', 476, 124, 26, 20], ['fdbtn', 858, 124, 26, 20], ['crs', 474, 152, 30, 44], ['crs', 856, 152, 30, 44],
  ['navbtn', 510, 124, 28, 20], ['hdgbtn', 546, 124, 28, 20], ['appbtn', 510, 150, 28, 20], ['bank', 510, 178, 28, 20], ['hdgsel', 544, 152, 34, 44], ['ap', 592, 124, 28, 20], ['yd', 592, 150, 28, 20], ['src', 592, 178, 28, 20],
  ['atbtn', 632, 124, 28, 20], ['vnavbtn', 666, 124, 30, 20], ['altbtn', 704, 124, 28, 20], ['fpabtn', 740, 124, 28, 20], ['spdsel', 628, 150, 38, 48], ['flch', 670, 162, 28, 20], ['altsel', 702, 152, 34, 44], ['fpasel', 740, 152, 30, 44], ['vswheel', 776, 146, 28, 56], ['vsbtn', 812, 124, 28, 20],
  ['yoke', 58, 560, 196, 180], ['yoke', 1106, 560, 196, 180], ['trimsw', 82, 590, 24, 26], ['trimsw', 1130, 590, 24, 26], ['apdisc', 104, 606, 18, 18], ['apdisc', 1152, 606, 18, 18],
  ['mcdu', 440, 556, 130, 196], ['mcdu', 790, 556, 130, 196], ['fltmode', 576, 556, 208, 38], ['stallwarn', 576, 596, 208, 30], ['engstart', 576, 628, 208, 66], ['ignition', 576, 696, 208, 56],
  ['parkbrk', 438, 766, 54, 160], ['speedbrake', 502, 766, 56, 128], ['thrust', 566, 766, 160, 128], ['rat', 734, 766, 52, 128], ['flaps', 794, 766, 66, 160], ['trims', 502, 900, 284, 78],
  ...PANELS.map(p => [p.id, p.b[0], p.b[1] - OH, p.b[2], p.b[3]]), ['ovbat', BATTS[0], BATTS[1] - OH, BATTS[2], BATTS[3]],
].map(([id, x, y, w, h]) => ({ id, b: [x, y, w, h] }));
export const boxOf = id => HOT.find(h => h.id === id)?.b;
export const hit = (x, y) => HOT.filter(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]).sort((m, n) => m.b[2] * m.b[3] - n.b[2] * n.b[3])[0];
export { CEIL };
export const AREAS = { whole: [0, -236, W, H + 236], window: [0, -236, W, 350], overhead: [228, -OH, 904, CEIL], front: [18, -170, 1324, 930], captain: [52, 236, 416, 254], centre: [474, 236, 412, 254], shield: [256, 104, 848, 112], pedestal: [430, 550, 500, 435], mcdu: [436, 552, 138, 204] };

const base = new Uint32Array(W * H), ring = (x, y, r) => { disc(x, y + 1, r + 2, M[1]); arc(x, y, r + 3, 0, 360, M[5]); }, mir = s => (x, w = 0) => s ? 1360 - x - w : x;
const tall = (x, y) => { plate(x - 8, y - 8, SW + 16, SH + 16, 3.8); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) screw(x - 5 + i * (SW + 9), y - 5 + j * (SH + 9)); box(x - 3, y - 3, SW + 6, SH + 6, M[0]); };
const hazard = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, (i + j) % 10 < 5 ? HAZ : BLK); };
const L = (s, x, y, al = 1) => tiny(s, x, y, LAB, al);
export const paint = () => {
  paintTop();
  onto(base); clip(); box(0, 0, W, H, rgb(9, 11, 14)); for (let y = 536; y < H; y++) for (let x = 0; x < W; x++) dot(x, y, bayer(x, y) < .35 - (y - 536) / 900 ? rgb(20, 24, 30) : rgb(11, 13, 17));
  for (let x = 0; x < W; x++) { const t = Math.round(shieldTop(x)); for (let y = t; y < 216; y++) dot(x, y, tone(y < t + 5 ? .6 : y < t + 8 ? 2.4 : 3 - (y - t) / 90 + (seed(x, y) > .985 ? .6 : 0), x, y)); box(x, 216, 1, 6, BLK); }
  for (let y = 222; y < 536; y++) for (let x = 14; x < 1346; x++) dot(x, y, tone(3.5 - (y - 222) / 500 + (seed(x, y) > .988 ? .7 : 0), x, y)); for (let x = 14; x < 1346; x++) for (let y = 536; y < 550; y++) dot(x, y, tone(y < 539 ? 4.4 : 1.8 - (y - 539) / 12, x, y));
  for (const k in DU) tall(...DU[k]);
  // under the shield: dimmers, warning lights, and one long panel without a single window
  for (const s of [0, 1]) { const X = mir(s); plate(X(96, 152), 140, 152, 36, 3.6); for (let i = 0; i < 5; i++) ring(X(114 + i * 28), 160, 6); L('LIGHTING', X(170), 144); box(X(268, 26), 144, 26, 26, BLK); box(X(300, 26), 144, 26, 26, BLK); }
  plate(352, 118, 656, 90, 3.6); for (const x of [470, 506, 586, 624, 852, 888]) box(x, 120, 1, 86, M[1]);
  for (const s of [0, 1]) { const X = mir(s); L('BARO SET', X(373), 142); ring(X(373), 168, 9); L('PUSH STD', X(373), 196); L('MINIMUMS', X(452), 122); ring(X(452), 146, 9); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = X(396 + i * 19, 16); box(x, 126 + j * 26, 16, 12, BLK); rim(x, 126 + j * 26, 16, 12, M[2]); tiny([['HSI', 'WX'], ['BRG', 'PRV'], ['FMS', 'V/L']][j][i], x + 8, 130 + j * 26, LIT, 1); } ring(X(489), 172, 9); L('CRS', X(489), 152); L('PUSH DIR', X(489), 198); }
  L('HDG SEL', 562, 152); ring(562, 174, 10); L('PUSH SYNC', 562, 198); L('SPEED', 647, 150); L('FMS   MAN', 647, 157); ring(647, 176, 10); L('IAS-MACH', 647, 198); L('ALT SEL', 719, 152); ring(719, 174, 10); L('FPA SEL', 755, 152); ring(755, 174, 8); L('DN', 790, 142); box(782, 149, 16, 48, BLK); rim(781, 148, 18, 50, M[5]); L('UP', 790, 201);
  // columns beside the engine screen
  plate(482, 242, 84, 84, 3.6); plate(482, 334, 84, 78, 3.5); L('AUTOBRAKE', 524, 338); ring(524, 376, 11); P.BRAKES.forEach((n, i) => { const p = at(524, 376, 25, -80 + i * 40); L(n, p[0], p[1] - 2); }); plate(482, 420, 84, 58, 3.3); for (const [x, l] of [[494, 'GND PROX'], [530, 'SPLR']]) { box(x, 442, 24, 20, BLK); rim(x, 442, 24, 20, M[5]); L(l, x + 12, 430); }
  plate(794, 242, 84, 70, 3.5); for (let i = 0; i < 3; i++) box(810, 247 + i * 21, 52, 16, BLK); plate(794, 318, 84, 106, 3.5); box(831, 334, 10, 76, BLK); L('LANDING GEAR', 836, 322); L('UP', 820, 340); L('DN', 820, 396); disc(808, 364, 4, C.red); L('DN LOCK', 812, 372); L('REL', 808, 379); plate(794, 432, 84, 46, 3.3); L('LG WRN INHIB', 836, 437); box(824, 447, 24, 20, BLK); rim(824, 447, 24, 20, C.red);
  plate(22, 270, 40, 100, 3.2); L('FLAP KT', 42, 274); P.CONF.slice(1).forEach((c, i) => { tiny(c.name === 'FULL' ? 'FL' : c.name, 26, 283 + i * 9, LAB); tiny(c.vfe, 59, 283 + i * 9, C.white, 2); }); L('GEAR KT', 42, 341); tiny('UP', 26, 350, LAB); tiny(P.VLO[0], 59, 350, C.white, 2); tiny('DN', 26, 359, LAB); tiny(P.VLO[1], 59, 359, C.white, 2); plate(626, 498, 108, 20, 2); text('E190', 680, 504, IVORY[1], 1);
  // pedestal
  metal(430, 550, 500, 435, 3, .5); box(429, 550, 1, 435, M[0]); box(930, 550, 1, 435, M[0]);
  for (const x of [440, 790]) { plate(x, 556, 130, 196, 3.3); box(x + 13, 561, 104, 93, M[0]); plateKeys(x, 556, LIT, BLK); disc(x + 118, 668, 6, KNOB[0]); disc(x + 117, 667, 4, KNOB[1]); }
  plate(576, 556, 208, 38, 3.4); L('FLIGHT CONTROLS MODE', 680, 559); [['ELEVATORS', 612], ['RUDDER', 680], ['SPOILERS', 748]].forEach(([l, x]) => { L(l, x, 567); box(x - 13, 575, 26, 15, rgb(120, 22, 18)); rim(x - 13, 575, 26, 15, C.red); box(x - 1, 575, 2, 15, C.red); }); plate(576, 596, 208, 30, 3.2); L('STALL WARNING', 680, 599); for (const [x, l] of [[632, 'SHAKER 1 CUTOUT'], [728, 'SHAKER 2 CUTOUT']]) { L(l, x, 606); box(x - 12, 613, 24, 11, BLK); rim(x - 12, 613, 24, 11, M[5]); }
  hazard(576, 628, 208, 66); for (const x of [632, 728]) { plate(x - 40, 633, 80, 56, 3.4); L('STOP', x - 26, 644); L('RUN', x, 637); L('START', x + 26, 644); ring(x, 666, 12); } L('ENGINE 1', 632, 683); L('ENGINE 2', 728, 683);
  plate(576, 696, 208, 56, 3.3); L('IGNITION', 680, 700); for (const x of [632, 728]) { L('AUTO', x, 710); L('OFF', x - 20, 726); L('OVRD', x + 22, 726); ring(x, 730, 9); }
  plate(438, 766, 54, 160, 2.8); L('EMERGENCY', 465, 770); L('PRKG BRAKE', 465, 777); box(460, 786, 10, 134, BLK); plate(502, 766, 56, 128, 3); L('SPEED BRAKE', 530, 770); box(532, 782, 6, 90, BLK); [['CLOSE', 797], ['1/2', 825], ['FULL', 864]].forEach(([n, y]) => { L(n, 526, y - 2, 2); }); L('OPEN', 530, 884);
  plate(566, 766, 160, 128, 2.9); for (const x of [616, 676]) box(x - 4, 780, 8, 106, BLK); [['MAX', 50], ['TO/GA', 45], ['IDLE', 0], ['MIN REV', -8], ['MAX REV', -20]].forEach(([n, d]) => { const y = leverY(d); box(626, y, 4, 1, LAB); box(662, y, 4, 1, LAB); L(n, 646, y - 2); }); plate(734, 766, 52, 128, 3.2); L('RAT', 760, 800); L('MANUAL', 760, 808); L('DEPLOY', 760, 816); rim(740, 776, 40, 108, M[1]);
  plate(794, 766, 66, 160, 3); L('SLAT/FLAP', 827, 770); box(810, 780, 6, 126, BLK); P.CONF.forEach((c, i) => { text(c.name, 826, flapY(i) - 3, LAB); box(819, flapY(i), 4, 1, LAB); });  L('DOWN', 813, 914);
  plate(502, 900, 284, 78, 3.2); L('TRIM', 644, 904); [['ROLL', 550], ['YAW', 644], ['PITCH BACKUP', 738]].forEach(([l, x]) => { L(l, x, 914); box(x - 14, 924, 28, 18, BLK); }); L('SYS 1 CUTOUT', 598, 954); L('SYS 2 CUTOUT', 690, 954); for (const x of [598, 690]) { box(x - 10, 962, 20, 12, rgb(120, 22, 18)); rim(x - 10, 962, 20, 12, C.red); }
  for (const [x, y] of [[356, 122], [1003, 122], [356, 203], [1003, 203], [506, 770], [782, 904], [506, 973], [782, 973], [798, 770], [856, 770], [798, 921], [856, 921]]) screw(x, y); onto();
};
function sq(x, y, w, l, on, c = C.green) { box(x, y, w, 15, BLK); rim(x, y, w, 15, M[2]); box(x, y, w, 1, M[5]); tiny(l, x + w / 2 + .5, y + 5, LIT, 1); box(x + 3, y - 3, w - 6, 2, on ? c : M[1]); }
// the ram's horn: two arms that rise from the hub, turn outwards and end in drooping grips
function yoke(a, x) {
  const t = a.stick.x * 40 * RAD, cy = 652 + a.stick.y * 12, r = (u, v) => [x + u * Math.cos(t) - v * Math.sin(t), cy + u * Math.sin(t) + v * Math.cos(t)], quad = (p, c) => poly(p.map(q => r(...q)), c);
  for (let y = Math.round(cy); y < H; y++) { const w = 15 + (y - cy) * .02; box(x - w, y, w * 2, 1, HORN[1]); box(x - w, y, 4, 1, HORN[3]); box(x + w - 5, y, 5, 1, HORN[0]); }
  for (const s of [-1, 1]) { const q = (p, c) => quad(p.map(([u, v]) => [u * s, v]), c); q([[0, -4], [12, -14], [40, -54], [56, -54], [54, -38], [26, 14], [0, 24]], HORN[1]); q([[4, -6], [14, -14], [41, -54], [49, -54], [20, -8]], HORN[3]); q([[40, -54], [58, -58], [72, -44], [66, -30], [50, -36]], HORN[2]); q([[62, -52], [92, -14], [88, 0], [76, -6], [54, -36]], HORN[0]); q([[66, -47], [88, -16], [83, -10], [60, -38]], HORN[2]); q([[74, -8], [94, -16], [96, -2], [84, 4]], HORN[1]); }
  const c = r(0, 4); disc(c[0], c[1], 13, IVORY[1]); disc(c[0], c[1], 11, IVORY[2]); text('190', c[0] + 1, c[1] - 3, BLK, 1); const b = r(-43, -36), d = r(-62, -50); disc(b[0], b[1], 4, BLK); disc(b[0], b[1], 3, C.red); box(d[0] - 3, d[1] - 5, 7, 10, BLK); box(d[0] - 1, d[1] - 4, 3, 8, KNOB[2]);
}
const copy = ([x0, y0], [x1, y1]) => { for (let j = 0; j < SH; j++) px.copyWithin((y1 + j) * W + x1, (y0 + j) * W + x0, (y0 + j) * W + x0 + SW); };
export function draw(a, ui) {
  outside(a, top); for (let x = 0; x < W; x++) { const t = Math.round(shieldTop(x)); for (let y = t; y < 126; y++) px[y * W + x] = base[y * W + x]; } px.set(base.subarray(126 * W), 126 * W);
  // a screen without its bus is black glass
  const tb = a.sys.tube, dc = a.sys.pw.dc, up = (k, f) => { if (tb[k] > 1.5) f(); else box(...DU[k], SW, SH, C.black); }; if (tb.pfd1 > 1.5) { Q.pfd(a, ...DU.pfd1); copy(DU.pfd1, DU.pfd2); } else for (const k of ['pfd1', 'pfd2']) box(...DU[k], SW, SH, C.black); up('mfd1', () => Q.mfd(a, ...DU.mfd1, ui.mode, ui.range, ui.page)); up('mfd2', () => Q.mfd(a, ...DU.mfd2, 'MAP', ui.range, null)); up('eicas', () => Q.eicas(a, ...DU.eicas)); if (dc) Q.iess(a, 486, 246); else box(486, 246, 76, 76, C.black);
  for (const [k, x] of [['mcdu1', 455], ['mcdu2', 805]]) if (tb[k] > 1.5) k === 'mcdu1' ? screen(a, x, 562) : Q.radio(a, x, 562); else box(x, 562, 100, 90, C.black); drawTop(a);
  const f = a.gp, blink = a.t * 2 % 1 < .6, T = P.targetSpeed(a), un = l => a.cas.some(m => m.lvl === l && !a.ack[m.s]), red = un(3) || a.warn.includes('config'), amb = un(2);
  for (const s of [0, 1]) { const X = mir(s); for (let i = 0; i < 5; i++) knob(X(114 + i * 28), 160, 6, 20); const r = red && blink, m = amb && blink; box(X(270, 22), 146, 22, 22, r ? C.red : BLK); tiny('WARN', X(281) + .5, 155, r ? C.white : M[2], 1); box(X(302, 22), 146, 22, 22, m ? C.amber : BLK); tiny('CAUT', X(313) + .5, 155, m ? BLK : M[2], 1); knob(X(373), 168, 9, a.qnh * 8); knob(X(452), 146, 9, a.mins); knob(X(489), 172, 9, 90); sq(X(478, 22), 129, 22, 'FD', a.fd && dc); }
  const appOn = a.armVert.includes('GS') || ['GS', 'FLARE'].includes(a.vert); sq(512, 129, 24, 'NAV', a.lat === 'LNAV' || a.armLat === 'LNAV'); sq(548, 129, 24, 'HDG', a.lat === 'HDG'); sq(512, 155, 24, 'APP', appOn); sq(512, 183, 24, 'BANK', a.lowBank); sq(594, 129, 24, 'AP', P.apOn(a)); sq(594, 155, 24, 'YD', a.yd); sq(594, 183, 24, 'SRC', false); sq(634, 129, 24, 'AT', a.atArm); sq(668, 129, 26, 'VNAV', a.vnav || a.vnavArm); sq(706, 129, 24, 'ALT', a.vert === 'ALT'); sq(742, 129, 24, 'FPA', a.vert === 'FPA'); sq(672, 167, 24, 'FLCH', a.vert === 'FLCH' || a.vert === 'PTH'); sq(814, 129, 24, 'VS', a.vert === 'VS');
  knob(562, 174, 10, f.hdg * 3); knob(647, 176, 10, T.kt * 6); const fm = at(647, 176, 15, f.fms ? -50 : 50); disc(fm[0], fm[1], 2, C.white); knob(719, 174, 10, f.alt * .072); knob(755, 174, 8, f.fpa * 30); for (let i = 0; i < 8; i++) { const y = 151 + ((i * 6 - f.vs / 100 * 3) % 44 + 44) % 44; box(784, y, 12, 2, KNOB[1]); }
  knob(524, 376, 11, -80 + P.BRAKES.indexOf(a.abrk) * 40); const [hh, mm, ss] = Q.clock(a), p2 = v => String(v).padStart(2, '0'); if (dc) { text('--:--', 837, 252, C.cyan, 1); text(`${p2(hh)}:${p2(mm)}:${p2(ss)}`, 837, 273, C.white, 1); text(p2(Math.floor(a.t / 60) % 60) + ':' + p2(Math.floor(a.t % 60)), 837, 294, C.cyan, 1); } ['CHR', 'UTC', 'ET'].forEach((s, i) => tiny(s, 795, 253 + i * 21, LAB));
  const gy = 342 + a.gearLever * 56; box(834, Math.min(gy, 372), 5, Math.abs(gy - 372), M[4]); box(826, gy - 7, 21, 15, IVORY[0]); box(826, gy - 7, 21, 5, IVORY[2]); box(827, gy - 2, 19, 7, IVORY[1]);
  yoke(a, 156); yoke(a, 1204);
  a.eng.forEach((e, i) => { const x = i ? 728 : 632, g0 = e.start ? 55 : e.on ? 0 : -55, d = at(x, 666, 9, g0), u = at(x, 666, 9, g0 + 180); disc(x, 666, 12, KNOB[1]); disc(x, 665, 11, KNOB[2]); thick(u[0], u[1], d[0], d[1], HAZ); knob(x, 730, 9, 0); });
  // quadrant
  const pk = a.park ? 802 : 850; box(457, pk, 16, 66, BLK); hazard(459, pk + 2, 12, 62); box(457, pk - 6, 16, 8, KNOB[0]); if (a.park) disc(484, 792, 3, C.red); const by = brakeY(a); box(533, by, 4, 870 - by, M[4]); poly([[522, by - 7], [548, by - 7], [546, by + 5], [524, by + 5]], IVORY[1]); box(523, by - 7, 24, 3, IVORY[2]);
  const ly = leverY(a.lever); for (const [i, x] of [[0, 616], [1, 676]]) { box(x - 5, ly, 10, 886 - ly, M[2]); box(x - 5, ly, 2, 886 - ly, M[5]); box(x - 27, ly - 9, 54, 20, IVORY[0]); box(x - 26, ly - 9, 52, 13, IVORY[1]); box(x - 26, ly - 9, 52, 4, IVORY[2]); tiny('A/T DISC', x + .5, ly - 1, BLK, 1); disc(x + (i ? 29 : -29), ly + 1, 3, KNOB[0]); }
  const fy = flapY(a.flapLever); box(811, Math.min(fy, 906), 4, 4, M[4]); poly([[799, fy - 7], [827, fy - 7], [825, fy + 6], [801, fy + 6]], IVORY[1]); box(800, fy - 7, 26, 3, IVORY[2]); for (const [x, v] of [[550, 0], [644, 0], [738, 0]]) { box(x - 3, 927 + v, 7, 12, KNOB[1]); box(x - 3, 927 + v, 7, 3, KNOB[2]); }
  light(a, ui.over === false ? null : top);
  for (const b0 of ui.marks || (ui.sel ? [ui.selBox || boxOf(ui.sel)] : [])) { if (!b0) continue; const sky = b0[1] < 0, b = sky ? [b0[0], b0[1] + OH, b0[2], b0[3]] : b0; if (sky) { onto(top); clip(0, 0, W, OH); } const t = Math.floor(ui.now * 3) % 2, [x, y, w2, hh2] = [b[0] - 3 - t, b[1] - 3 - t, b[2] + 6 + t * 2, b[3] + 6 + t * 2], n = Math.max(3, Math.min(14, w2 / 3 | 0, hh2 / 3 | 0)), c = ui.good === false ? C.red : ui.good ? C.green : C.yel; for (const [X, Y, sx, sy] of [[x, y, 1, 1], [x + w2 - 1, y, -1, 1], [x, y + hh2 - 1, 1, -1], [x + w2 - 1, y + hh2 - 1, -1, -1]]) { box(sx > 0 ? X : X - n + 1, sy > 0 ? Y : Y - 1, n, 2, c); box(sx > 0 ? X : X - 1, sy > 0 ? Y : Y - n + 1, 2, n, c); } if (sky) { clip(); onto(); } }
}
