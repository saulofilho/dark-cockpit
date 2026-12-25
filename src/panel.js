// The metal: painted once, then the moving parts and the tubes laid on top every frame.
import { W, H, px, C, rgb, onto, clip, box, rim, line, thick, arc, at, disc, poly, outline, text, tiny, dot, bayer } from './gfx.js';
import * as P from './plane.js';
import * as Q from './screens.js';
const { clamp, RAD, KT, FT, NM } = P;
const M = [[24, 29, 35], [38, 46, 54], [54, 65, 75], [70, 83, 95], [88, 102, 114], [108, 122, 133], [136, 149, 158]].map(c => rgb(...c));
const LAB = rgb(208, 214, 212), LIT = rgb(255, 190, 96), BLK = rgb(18, 20, 23), KNOB = [rgb(52, 56, 60), rgb(150, 152, 146), rgb(206, 206, 196), rgb(238, 238, 228)];
const tone = (v, x, y) => M[clamp(Math.floor(v + bayer(x, y)), 0, 6)];
const seed = (x, y) => { let n = Math.imul(x * 374761393 + y * 668265263, 1274126177); n ^= n >>> 13; return ((Math.imul(n, 1103515245) >>> 16) & 255) / 255; };
function metal(x, y, w, h, v, fall = .5) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const g = seed(x + i, y + j); dot(x + i, y + j, tone(v - fall * j / h + (g > .985 ? .7 : g < .012 ? -.8 : 0), x + i, y + j)); } }
const screw = (x, y) => { disc(x, y, 2, M[1]); dot(x, y - 1, M[6]); line(x - 1, y + 1, x + 1, y - 1, BLK); };
function plate(x, y, w, h, v = 3.4) { box(x - 1, y - 1, w + 2, h + 2, M[0]); metal(x, y, w, h, v); box(x, y, w, 1, M[5]); box(x, y, 1, h, M[4]); box(x, y + h - 1, w, 1, M[1]); box(x + w - 1, y, 1, h, M[1]); }
function tube(x, y, s) { const f = 9; plate(x - f, y - f, s + f * 2, s + f * 2, 3.7); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) screw(x - 5 + i * (s + 9), y - 5 + j * (s + 9)); box(x - 3, y - 3, s + 6, s + 6, M[1]); box(x - 2, y - 2, s + 4, s + 4, BLK); }

// where everything is
export const DU = { pfd1: [56, 240], nd1: [272, 240], ewd: [580, 240], sd: [580, 452], nd2: [888, 240], pfd2: [1104, 240] };
const pfdParts = ([x, y]) => [['fma', x, y, 200, 29], ['speedtape', x, y + 30, 49, 146], ['attitude', x + 51, y + 40, 90, 122], ['ilsdev', x + 50, y + 160, 92, 11], ['ilsdev', x + 142, y + 62, 10, 80], ['alttape', x + 151, y + 30, 34, 158], ['vsi', x + 186, y + 42, 14, 120], ['hdgtape', x + 51, y + 172, 92, 28]];
export const HOT = [
  ...['pfd1', 'pfd2'].flatMap(k => [['pfd', ...DU[k], 200, 200], ...pfdParts(DU[k])]),
  ['nd', ...DU.nd1, 200, 200], ['nd', ...DU.nd2, 200, 200],
  ['ewd', ...DU.ewd, 200, 200], ['n1', 580, 240, 130, 52], ['egt', 580, 292, 130, 36], ['fuelflow', 580, 330, 130, 32], ['rating', 716, 240, 64, 26], ['fob', 710, 280, 70, 18], ['flapind', 708, 302, 72, 58], ['memo', 580, 364, 200, 76],
  ['sd', ...DU.sd, 200, 200], ['isis', 484, 246, 84, 84], ['placard', 484, 344, 84, 84], ['gearlights', 788, 238, 92, 42], ['autobrk', 788, 288, 92, 42], ['clock', 788, 344, 92, 84], ['gearlever', 788, 452, 48, 124], ['brkpress', 840, 452, 40, 60],
  ['baro', 372, 118, 42, 62], ['baro', 946, 118, 42, 62], ['fdls', 372, 182, 42, 26], ['fdls', 946, 182, 42, 26], ['ndmode', 418, 138, 36, 48], ['ndmode', 870, 138, 36, 48], ['ndrange', 455, 138, 36, 48], ['ndrange', 907, 138, 36, 48],
  ['fcu', 500, 118, 360, 90], ['fcuspd', 504, 118, 62, 72], ['fcuhdg', 572, 118, 64, 72], ['ap', 648, 150, 64, 28], ['athrbtn', 662, 182, 36, 24], ['fcualt', 716, 118, 70, 72], ['fcuvs', 792, 118, 66, 72], ['loc', 584, 192, 40, 16], ['exped', 736, 192, 34, 16], ['appr', 806, 192, 40, 16],
  ['master', 292, 142, 34, 44], ['master', 1034, 142, 34, 44], ['sidestick', 60, 500, 84, 150], ['sidestick', 1216, 500, 84, 150],
  ['mcdu', 446, 668, 130, 204], ['mcdu', 784, 668, 130, 204], ['ecp', 584, 668, 192, 66], ['thrust', 610, 742, 140, 130], ['trim', 586, 742, 22, 130], ['trim', 752, 742, 22, 130],
  ['spdbrk', 446, 880, 130, 98], ['engmaster', 584, 880, 192, 48], ['parkbrk', 584, 934, 192, 44], ['flaps', 784, 880, 130, 98],
].map(([id, x, y, w, h]) => ({ id, b: [x, y, w, h] }));
export const boxOf = id => HOT.find(h => h.id === id)?.b;
export const hit = (x, y) => HOT.filter(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]).sort((m, n) => m.b[2] * m.b[3] - n.b[2] * n.b[3])[0];
export const AREAS = { whole: [0, 0, W, H], captain: [40, 226, 450, 226], centre: [472, 226, 416, 440], shield: [286, 96, 788, 120], pedestal: [436, 660, 488, 325] };
const shieldTop = x => 98 + ((x - 680) / 680) ** 2 * 26;

const base = new Uint32Array(W * H);
function knobBase(x, y, r, label) { disc(x, y + 1, r + 3, M[1]); arc(x, y, r + 4, 0, 360, M[5]); if (label) tiny(label, x, y - r - 10, LAB, 1); }
export function paint() {
  onto(base); clip(); box(0, 0, W, H, rgb(9, 11, 14));
  for (let y = 440; y < H; y++) for (let x = 0; x < W; x++) dot(x, y, bayer(x, y) < .35 - (y - 440) / 900 ? rgb(20, 24, 30) : rgb(11, 13, 17));   // the dark under the panel
  for (let x = 0; x < W; x++) { const t = Math.round(shieldTop(x)); for (let y = t; y < 216; y++) { const v = y < t + 5 ? .6 : y < t + 8 ? 1.4 : 3.2 - (y - t) / 90 + (seed(x, y) > .985 ? .6 : 0); dot(x, y, tone(v, x, y)); } box(x, 216, 1, 6, BLK); }
  for (let y = 222; y < 456; y++) for (let x = 20; x < 1340; x++) { const s = seed(x, y); dot(x, y, tone(3 - (y - 222) / 500 + (s > .988 ? .7 : 0), x, y)); } metal(472, 456, 416, 204, 2.7); box(20, 455, 452, 2, M[0]); box(888, 455, 452, 2, M[0]); box(471, 222, 1, 438, M[0]); box(888, 222, 1, 438, M[0]);
  for (const k in DU) tube(...DU[k], 200);
  // ledges and trays
  for (const m of [0, 1]) { const X = (x, w) => m ? W - x - w : x; plate(X(160, 280), 474, 280, 26, 1.9); plate(X(200, 200), 500, 200, 12, 1.2); disc(X(300, 0), 487, 3, M[4]); for (const y of [540, 548, 556, 564]) for (let i = 0; i < 9; i++) box(X(176 + i * 9, 4), y, 4, 4, BLK); plate(X(250, 74), 560, 74, 100, 1.4); plate(X(350, 74), 560, 74, 100, 1.4); for (let y = 568; y < 652; y += 6) { box(X(256, 62), y, 62, 2, M[0]); box(X(356, 62), y, 62, 2, M[0]); } plate(X(40, 124), 650, 124, 16, 2.2); plate(X(48, 108), 636, 108, 14, 1.8); plate(X(58, 88), 624, 88, 12, 1.4); }
  // glareshield furniture
  for (const x of [372, 868]) plate(x, 118, 120, 90, 3.5); plate(500, 118, 360, 90, 3.6); box(505, 121, 350, 22, BLK); for (const x of [280, 1022]) plate(x, 132, 58, 62, 3.1);
  for (const x of [292, 1034]) { box(x, 142, 34, 20, BLK); box(x, 165, 34, 20, BLK); } for (const x of [120, 210, 1140, 1230]) { box(x, 150, 14, 14, BLK); rim(x, 150, 14, 14, M[5]); } for (const x of [502, 857]) { screw(x + 1, 121 + 80); }
  for (const s of [0, 1]) { const X = x => s ? 1360 - x : x; box(X(377) - (s ? 36 : 0), 122, 36, 13, C.lcd0); knobBase(X(394), 163, 9); knobBase(X(436), 163, 9); knobBase(X(473), 163, 9); tiny('MODE', X(436), 141, LAB, 1); tiny('RANGE', X(473), 141, LAB, 1); tiny('BARO', X(394), 141, LAB, 1); for (let i = 0; i < 5; i++) { const x = X(424 + i * 13) - (s ? 11 : 0); box(x, 122, 11, 9, BLK); rim(x, 122, 11, 9, M[2]); } for (const x of [436, 473]) { box(X(x) - 3, 190, 6, 11, BLK); disc(X(x), 192, 2, KNOB[2]); tiny('ADF-VOR', X(x), 203, LAB, 1); } }
  knobBase(535, 170, 13); knobBase(604, 170, 13); knobBase(751, 170, 13); knobBase(825, 170, 13); tiny('100', 734, 154, LAB, 1); tiny('1000', 772, 154, LAB, 1); tiny('UP', 846, 162, LAB); tiny('DN', 846, 176, LAB); disc(680, 147, 2, KNOB[1]);
  // centre furniture
  plate(480, 242, 92, 92, 3.8); plate(480, 340, 92, 92, 3.5); placard(); plate(480, 452, 92, 128, 3.2); screw(485, 457); screw(566, 457); screw(485, 574); screw(566, 574); plate(480, 590, 92, 62, 2.7); plate(788, 590, 92, 62, 2.7);
  plate(784, 236, 98, 46, 3.6); tiny('LDG GEAR', 834, 240, LAB, 1); plate(784, 286, 98, 46, 3.6); tiny('AUTO BRK', 834, 290, LAB, 1); plate(784, 340, 98, 92, 3.7); plate(784, 450, 54, 128, 3.4); plate(840, 450, 42, 64, 3.6); plate(840, 518, 42, 60, 3.1);
  box(804, 474, 8, 78, BLK); tiny('UP', 812, 464, LAB, 1); tiny('DOWN', 812, 558, LAB, 1); tiny('L/G', 797, 454, LAB, 1); disc(861, 482, 18, BLK); arc(861, 482, 19, 0, 360, M[5]); tiny('ACCU', 861, 470, LAB, 1); tiny('BRAKES', 861, 505, LAB, 1);
  // pedestal
  metal(436, 660, 488, 325, 2.6, .4); box(435, 660, 1, 325, M[0]); box(924, 660, 1, 325, M[0]); for (const x of [446, 784]) mcduPlate(x, 668); plate(584, 668, 192, 66, 3.5); plate(584, 740, 192, 134, 2.6); plate(446, 880, 130, 98, 3.4); plate(584, 880, 192, 48, 3.4); plate(584, 934, 192, 44, 3.3); plate(784, 880, 130, 98, 3.4);
  for (const x of [589, 755]) { box(x, 744, 16, 126, BLK); } box(616, 744, 128, 126, M[1]); for (const x of [651, 685]) box(x, 748, 24, 118, BLK);
  for (const [n, d] of [['TOGA', 45], ['FLX', 35], ['CL', 25], ['0', 0]]) { const y = leverY(d); text(n, 647, y - 3, n === '0' ? LAB : C.white, 2); box(676, y, 8, 1, LAB); text(n === 'FLX' ? 'MCT' : n, 714, y - 3, LAB); } text('REV', 714, leverY(-20) - 3, C.red); tiny('A/THR', 632, leverY(12) - 2, C.green, 1);
  tiny('SPEED BRAKE', 511, 885, LAB, 1); box(508, 896, 6, 72, BLK); ['RET', '1/2', 'FULL'].forEach((s, i) => { text(s, 494, 900 + i * 30, LAB, 2); box(498, 903 + i * 30, 7, 1, LAB); }); tiny('GND SPLRS', 547, 898, LAB, 1); tiny('ARMED', 547, 906, LAB, 1);
  tiny('FLAPS', 849, 885, LAB, 1); box(846, 896, 6, 72, BLK); ['0', '1', '2', '3', 'FULL'].forEach((s, i) => { text(s, 838, 899 + i * 15, LAB, 2); text(s, 862, 899 + i * 15, LAB); });
  tiny('ENG 1', 628, 885, LAB, 1); tiny('ENG 2', 732, 885, LAB, 1); tiny('MODE', 680, 885, LAB, 1); tiny('CRANK', 658, 898, LAB, 1); tiny('NORM', 680, 893, LAB, 1); tiny('IGN', 700, 898, LAB, 1); tiny('ON', 610, 900, LAB, 1); tiny('OFF', 610, 916, LAB, 1); tiny('PARKING BRK', 680, 939, LAB, 1); text('OFF', 640, 955, LAB, 2); text('ON', 720, 955, LAB); for (const [x, y] of [[588, 884], [772, 884], [588, 938], [772, 938], [450, 884], [572, 884], [788, 884], [910, 884]]) screw(x, y);
  onto();
}
function placard() { box(486, 346, 80, 80, BLK); rim(486, 346, 80, 80, M[4]); tiny('SPEED LIMIT', 526, 350, C.white, 1); [['VMO', '350/.82'], ['VLE', '280/.67'], ['1', '230 KT'], ['1+F', '215 KT'], ['2', '200 KT'], ['3', '185 KT'], ['FULL', '177 KT']].forEach(([a, b], i) => { tiny(a, 491, 361 + i * 9, LAB); tiny(b, 561, 361 + i * 9, C.white, 2); }); }
function mcduPlate(x, y) { plate(x, y, 130, 204, 3.3); box(x + 9, y + 7, 112, 76, M[0]); for (let i = 0; i < 6; i++) { box(x + 2, y + 19 + i * 10, 5, 5, BLK); box(x + 123, y + 19 + i * 10, 5, 5, BLK); } const K = ['DIR', 'PROG', 'PERF', 'INIT', 'DATA', '', 'F-PL', 'RAD', 'FUEL', 'SEC', 'ATC', 'MENU']; K.forEach((s, i) => { const bx = x + 8 + (i % 6) * 19, by = y + 90 + (i / 6 | 0) * 12; box(bx, by, 17, 10, BLK); rim(bx, by, 17, 10, M[1]); tiny(s, bx + 9, by + 3, LAB, 1); }); 'ABCDEFGHIJKLMNOPQRSTUVWXYZ/'.split('').forEach((s, i) => { const bx = x + 56 + (i % 5) * 14, by = y + 118 + (i / 5 | 0) * 14; box(bx, by, 11, 11, BLK); tiny(s, bx + 6, by + 3, LAB, 1); }); '123456789.0+'.split('').forEach((s, i) => { const cx = x + 15 + (i % 3) * 14, cy = y + 146 + (i / 3 | 0) * 14; disc(cx, cy, 5, BLK); tiny(s, cx + .5, cy - 2, LAB, 1); }); }
export const leverY = d => 752 + (45 - d) / 65 * 104;

function knob(x, y, r, ang, tip = true) { disc(x, y, r, KNOB[0]); disc(x, y - 1, r - 1, KNOB[1]); disc(x - 1, y - 2, r - 3, KNOB[2]); arc(x, y - 1, r - 1, 300, 420, KNOB[3]); if (tip) { const p = at(x, y - 1, r - 2, ang), q = at(x, y - 1, r * .3, ang); thick(q[0], q[1], p[0], p[1], BLK); } }
function button(x, y, w, h, s, lit, c = C.green) { box(x, y, w, h, BLK); rim(x, y, w, h, M[2]); box(x, y, w, 1, M[5]); if (lit) for (let i = 0; i < 3; i++) box(x + w / 2 - 7 + i * 5, y + 2, 4, 2, c); if (s.length * 6 < w) text(s, x + w / 2, y + h - 9, LIT, 1); else tiny(s, x + w / 2, y + h - 7, LIT, 1); }

const lat = (x, y) => seed(x + 9000, y + 500), ease = t => t * t * (3 - 2 * t);
function puff(x, y) { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (lat(i, j) * (1 - u) + lat(i + 1, j) * u) * (1 - v) + (lat(i, j + 1) * (1 - u) + lat(i + 1, j + 1) * u) * v; }
const EYE = 430;   // the window is seen from the left seat
function outside(a) {
  const f = 760, cy = 46, cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD), h = P.altFt(a), hi = clamp(h / 36000, 0, 1), sky = [rgb(18, 58, 128), rgb(34, 90, 168), rgb(64, 130, 200), rgb(118, 172, 220), rgb(176, 206, 226), rgb(224, 226, 214)], land = [rgb(120, 140, 128), rgb(86, 112, 88), rgb(66, 94, 66), rgb(54, 78, 58)], dip = Math.acos(6371000 / (6371000 + Math.max(1, a.alt))) / RAD;
  for (let y = 0; y < 126; y += 2) for (let x = 0; x < W; x += 2) { if (y > shieldTop(x) + 1) continue; const i = x - EYE, j = y - cy, e = (-(j * cs - i * sn)) / f / RAD + a.pitch + dip, u = (i * cs + j * sn) / f / RAD + a.hdg, b = bayer(x >> 1, y >> 1); let c;
    if (e > 0) { const cl = puff(u * .16, e * .75) + puff(u * .47 + 9, e * 2.1) * .5, v = 5 - e * (.42 + hi * .28); c = cl > .93 && e < 9 && e > .5 && (cl - .93) * 9 > b ? (puff(u * .47 + 9, e * 2.1 + .8) > .45 ? sky[4] : sky[5]) : sky[clamp(Math.floor(v + b), 0, 5)]; } else { const d = Math.max(60, a.alt - 30) / Math.tan(Math.max(.05, -e + .02) * RAD), n = seed(Math.floor((u * 9) / 3), Math.floor(Math.log(d) * 9)); c = land[clamp(Math.floor(Math.min(3, -e * .8) + b + (n > .7 ? .6 : 0)), 0, 3)]; } box(x, y, 2, 2, c); }
  // the runway, when it is in front of the nose
  const see = (X, Y) => { const dx = X - a.x, dy = Y - a.y, hr = a.hdg * RAD, fw = dx * Math.sin(hr) + dy * Math.cos(hr), rt = dx * Math.cos(hr) - dy * Math.sin(hr); return [fw, rt]; }, E = P.FIELD.elev * FT - a.alt - (a.ground ? 5 : 0), quad = (x0, x1, y0, y1, c) => { let p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(q => see(...q)); const out = []; p.forEach((q, i) => { const n = p[(i + 1) % 4], near = 25; if (q[0] > near) out.push(q); if ((q[0] > near) !== (n[0] > near)) { const t = (near - q[0]) / (n[0] - q[0]); out.push([near, q[1] + (n[1] - q[1]) * t]); } }); if (out.length < 3) return; const pt = Math.tan(a.pitch * RAD); poly(out.map(([fw, rt]) => { const v = (E / fw - pt) * f, r = rt / fw * f; return [EYE + r * cs + v * sn, cy - v * cs + r * sn].map(z => clamp(z, -3000, 4000)); }), c); };
  if (Math.hypot(a.x, a.y) < 15 * NM) { clip(0, 0, W, 124); quad(0, P.FIELD.len, -28, 28, rgb(70, 74, 78)); if (Math.abs(a.x) < 9000) { for (let i = 0; i < 24; i++) quad(120 + i * 120, 170 + i * 120, -1, 1, C.white); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) quad(12, 48, s * i * 5, s * i * 5 + 3 * s, C.white); } clip(); }
}
function post() { for (let y = 0; y < 104; y++) { const w = 13 + y * .06; box(680 - w, y, w * 2, 1, y % 2 ? M[1] : M[0]); box(680 - w, y, 2, 1, M[3]); } }

export function draw(a, ui) {
  outside(a); post();
  // lay the metal over the window, leaving the glass
  for (let x = 0; x < W; x++) { const t = Math.round(shieldTop(x)); for (let y = t; y < 126; y++) px[y * W + x] = base[y * W + x]; } px.set(base.subarray(126 * W), 126 * W);
  Q.pfd(a, ...DU.pfd1); copy(DU.pfd1, DU.pfd2); Q.nd(a, ...DU.nd1, ui.mode, ui.range); copy(DU.nd1, DU.nd2); Q.ewd(a, ...DU.ewd); Q.sd(a, ...DU.sd, ui.page || Q.autoPage(a)); Q.isis(a, 484, 246);
  // flight control unit
  const f = a.fcu, Y = C.lcd, T = P.targetSpeed(a), num = (s, x, dot1) => { text(s, x, 132, Y); if (dot1) disc(x + s.length * 6 + 5, 135, 2, Y); };
  tiny(f.mach && !f.mspd ? 'MACH' : 'SPD', 512, 124, Y); num(f.mspd ? '---' : f.mach ? '.' + String(f.spd).padStart(2, '0') : String(f.spd), 512, f.mspd); tiny('HDG', 580, 124, Y); num(f.mhdg ? '---' : String(f.hdg).padStart(3, '0'), 580, f.mhdg); tiny('LAT', 610, 124, Y); text('HDG V/S', 680, 132, Y, 1); tiny('ALT', 730, 124, Y); num(String(f.alt).padStart(5, '0'), 730, f.mvert); tiny('LVL/CH', 762, 124, Y); tiny('V/S', 812, 124, Y); num(f.vsOpen ? (f.vs < 0 ? '-' : '+') + String(Math.abs(f.vs)).padStart(4, '0') : '-----', 806);
  knob(535, 170, 13, T.kt * 6); knob(604, 170, 13, f.hdg * 3); knob(751, 170, 13, f.alt * .072); arc(751, 170, 16, f.step === 100 ? 310 : 30, f.step === 100 ? 330 : 50, C.white); knob(825, 170, 13, f.vs * .045);
  button(652, 158, 25, 17, 'AP1', a.ap[0]); button(683, 158, 25, 17, 'AP2', a.ap[1]); button(662, 184, 36, 18, 'A/THR', a.athr); button(588, 191, 32, 16, 'LOC', a.armLat === 'LOC' && !a.armVert.includes('G/S') || a.lat.startsWith('LOC') && !(a.vert.startsWith('G/S') || a.armVert.includes('G/S') || a.vert === 'LAND')); button(736, 191, 34, 16, 'EXPED', false); button(808, 191, 36, 16, 'APPR', a.armVert.includes('G/S') || a.vert.startsWith('G/S') || ['LAND', 'FLARE'].includes(a.vert));
  for (const s of [0, 1]) { const X = x => s ? 1360 - x : x; text(a.std ? 'STD' : a.qnh, X(395), 125, Y, 1); knob(X(394), 163, 9, a.qnh * 8); knob(X(436), 163, 9, -90 + Q.NDMODES.indexOf(ui.mode) * 60); knob(X(473), 163, 9, -100 + Q.RANGES.indexOf(ui.range) * 40); const l = s ? 948 : 374; button(l, 186, 18, 16, 'FD', a.fd); button(l + 20, 186, 18, 16, 'LS', a.ls);
    const w = a.warn.filter(q => !a.ack[q.id]), red = w.some(q => q.lvl === 3) && a.t * 2 % 1 < .6, amb = w.some(q => q.lvl === 2), x = s ? 1034 : 292; box(x + 1, 143, 32, 18, red ? C.red : BLK); tiny('MASTER', x + 17, 146, red ? C.white : M[2], 1); tiny('WARN', x + 17, 153, red ? C.white : M[2], 1); box(x + 1, 166, 32, 18, amb ? C.amber : BLK); tiny('MASTER', x + 17, 169, amb ? BLK : M[2], 1); tiny('CAUT', x + 17, 176, amb ? BLK : M[2], 1); }
  // gear, brakes, clock
  for (let i = 0; i < 3; i++) { const x = 795 + i * 27; box(x, 248, 24, 28, BLK); rim(x, 248, 24, 28, M[2]); const mv = a.gear > 0 && a.gear < 1 || (a.gearDown ? a.gear < 1 : a.gear > 0); if (mv) text('UNLK', x + 12, 251, C.red, 1); if (a.gear === 1) { outline([[x + 5, 264], [x + 18, 264], [x + 11.5, 273]], C.green); poly([[x + 7, 265], [x + 16, 265], [x + 11.5, 271]], C.green); } }
  ['LO', 'MED', 'MAX'].forEach((n, i) => { const x = 795 + i * 27, on = a.abrk === n; box(x, 298, 24, 28, BLK); rim(x, 298, 24, 28, M[2]); if (on && a.abrkOn) tiny('DECEL', x + 13, 302, C.green, 1); if (on) text('ON', x + 12, 309, C.cyan, 1); tiny(n, x + 12, 319, LIT, 1); });
  box(790, 346, 86, 80, BLK); const [h, m, s] = Q.clock(a), z = v => String(v).padStart(2, '0'); tiny('CHR', 833, 350, LAB, 1); box(800, 357, 66, 14, C.lcd0); text(z(Math.floor(a.t / 60) % 60) + ':' + z(Math.floor(a.t) % 60), 833, 361, C.green, 1); tiny('UTC', 833, 375, LAB, 1); box(796, 382, 74, 15, C.lcd0); text(z(h) + ':' + z(m) + ':' + z(s), 833, 386, C.green, 1); tiny('ET', 833, 401, LAB, 1); box(800, 408, 66, 14, C.lcd0); text('01:' + z(m), 833, 412, C.green, 1);
  const gy = a.gearDown ? 544 : 480; box(806, Math.min(gy, 512), 4, Math.abs(gy - 512), M[5]); disc(808, gy, 9, KNOB[0]); disc(808, gy - 1, 8, KNOB[1]); disc(807, gy - 2, 5, KNOB[2]); disc(808, gy - 1, 2, KNOB[0]);
  const p = at(861, 486, 14, -60 + 100); line(861, 486, p[0], p[1], C.white); for (const q of [-1, 1]) { const e = at(861, 488, 12, q * (130 - a.brake * 70)); line(861, 488, e[0], e[1], C.green); }
  for (const x of [102, 1258]) { const dx = a.stick.x * 14, dy = -a.stick.y * 7; poly([[x - 26, 624], [x + 26, 624], [x + 14 + dx * .4, 596], [x - 14 + dx * .4, 596]], M[1]); for (let i = 0; i < 4; i++) line(x - 24 + i * 3, 620 - i * 7, x + 24 - i * 3, 620 - i * 7, M[3]); poly([[x - 7 + dx * .4, 600], [x + 7 + dx * .4, 600], [x + 9 + dx, 528 + dy], [x - 6 + dx, 520 + dy]], BLK); poly([[x - 9 + dx, 540 + dy], [x + 9 + dx, 540 + dy], [x + 11 + dx, 514 + dy], [x + 2 + dx, 506 + dy], [x - 8 + dx, 512 + dy]], M[1]); line(x - 8 + dx, 512 + dy, x - 9 + dx, 540 + dy, M[4]); line(x - 7 + dx * .4, 600, x - 7 + dx, 541 + dy, M[3]); disc(x + 4 + dx, 514 + dy, 3, C.red); }
  // pedestal
  for (const x of [446, 784]) mcdu(a, x + 9, 675); ecp(a, ui);
  const ph = (a.alpha * 9 + a.x / 900) % 18; for (const x of [589, 755]) { for (let i = -1; i < 8; i++) { const y = 744 + i * 18 + ph, y0 = Math.max(744, y), y1 = Math.min(870, y + 9); if (y1 > y0) box(x + 2, y0, 12, y1 - y0, M[1]); if (i === 3) { box(x + 1, clamp(y, 744, 860), 14, 8, C.white); } } box(x, 744, 2, 126, M[4]); box(x + 14, 744, 2, 126, M[0]); }
  const ly = leverY(a.lever); for (const x of [651, 685]) { box(x + 9, ly, 6, 866 - ly, M[3]); box(x + 9, ly, 2, 866 - ly, M[5]); box(x - 2, ly - 9, 28, 17, BLK); box(x - 1, ly - 8, 26, 5, M[3]); box(x - 1, ly - 8, 26, 1, M[6]); box(x - 1, ly + 5, 26, 1, M[1]); } disc(649, ly - 1, 2, C.red); disc(711, ly - 1, 2, C.red);
  const sy = a.spdArm ? 900 : 903 + a.spd * 60; box(505, sy - 5, 12, 10, KNOB[0]); box(500, sy - (a.spdArm ? 10 : 6), 22, 9, BLK); box(501, sy - (a.spdArm ? 9 : 5), 20, 2, M[5]); if (a.spdArm) box(508, sy - 1, 6, 5, C.white);
  const fy = 902 + a.flapLever * 15; box(840, fy - 5, 18, 10, BLK); box(841, fy - 4, 16, 2, M[5]); poly([[838, fy - 4], [846, fy - 9], [853, fy - 9], [860, fy - 4]], M[2]);
  a.eng.forEach((e, i) => { const x = i ? 732 : 628, y = e.on ? 900 : 912; box(x - 4, 896, 9, 24, BLK); disc(x, y, 5, KNOB[1]); disc(x - 1, y - 1, 3, KNOB[3]); if (e.fail) { box(x - 12, 921, 25, 6, BLK); tiny('FAULT', x + 1, 921, C.amber, 1); } }); knob(680, 912, 8, a.eng.some(e => e.fail) ? 45 : 0); knob(680, 960, 11, a.park ? 60 : -60);
  // what is being looked at
  const b = ui.sel && (ui.selBox || boxOf(ui.sel)); if (b) { const t = Math.floor(ui.now * 3) % 2, [x, y, w, hh] = [b[0] - 3 - t, b[1] - 3 - t, b[2] + 6 + t * 2, b[3] + 6 + t * 2], n = Math.min(14, w / 3 | 0, hh / 3 | 0), c = ui.good === false ? C.red : ui.good ? C.green : C.yel; for (const [X, Yy, sx, sy2] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + hh - 1, 1, -1], [x + w - 1, y + hh - 1, -1, -1]]) { box(sx > 0 ? X : X - n + 1, sy2 > 0 ? Yy : Yy - 1, n, 2, c); box(sx > 0 ? X : X - 1, sy2 > 0 ? Yy : Yy - n + 1, 2, n, c); } }
}
const copy = ([x0, y0], [x1, y1]) => { for (let j = 0; j < 200; j++) px.copyWithin((y1 + j) * W + x1, (y0 + j) * W + x0, (y0 + j) * W + x0 + 200); };
function mcdu(a, x, y) {
  box(x, y, 112, 76, C.black); clip(x, y, 112, 76); text('F-PLN', x + 4, y + 2, C.white); text('DRK32', x + 78, y + 2, C.white); tiny('TIME  SPD/ALT', x + 52, y + 12, C.white); const w = P.targetSpeed(a); let t = 0, px0 = a.x, py = a.y; const g = Math.max(100, P.groundVel(a).gs), now = Q.clock(a);
  P.ROUTE.slice(a.wp, a.wp + 5).forEach((r, i) => { t += Math.hypot(r.x - px0, r.y - py) / NM / g * 60; px0 = r.x; py = r.y; const m = now[0] * 60 + now[1] + Math.round(t), c = i ? C.green : C.white; text(r.id, x + 2, y + 20 + i * 10, c); text(String(Math.floor(m / 60) % 24).padStart(2, '0') + String(m % 60).padStart(2, '0'), x + 44, y + 20 + i * 10, c); text(r.id === 'RW09' ? P.speeds(a).vapp.toFixed(0) : w.m && a.phase !== 'DESCENT' ? '.' + Math.round(w.m * 100) : P.ROUTE.indexOf(r) > 6 ? '250' : Math.round(w.kt), x + 108, y + 20 + i * 10, c, 2); }); clip();
}
export const ECP = [['T.O', 'TO CONFIG'], ['EMER', 'EMER CANC'], ['ENG', 'ENG'], ['BLED', 'BLEED'], ['PRES', 'PRESS'], ['ELEC', 'ELEC'], ['HYD', 'HYD'], ['FUEL', 'FUEL'], ['CLR', 'CLR'], ['STS', 'STS'], ['APU', 'APU'], ['COND', 'COND'], ['DOOR', 'DOOR'], ['WHL', 'WHEEL'], ['FCTL', 'F/CTL'], ['ALL', 'ALL']];
export const ecpBox = i => [591 + (i % 8) * 23, 684 + (i / 8 | 0) * 24, 20, 18];
function ecp(a, ui) { tiny('ECAM', 680, 673, LAB, 1); ECP.forEach(([s, id], i) => { const [x, y, w, h] = ecpBox(i), on = ui.page === id || id === 'CLR' && a.warn.length; box(x, y, w, h, BLK); rim(x, y, w, h, M[2]); tiny(s, x + 10.5, y + 9, on ? C.white : LIT, 1); if (on) box(x + 4, y + 3, 12, 2, id === 'CLR' ? C.amber : C.green); }); }
