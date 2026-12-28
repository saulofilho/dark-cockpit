// The Super Tucano's front office: blue-grey metal, two tall colour screens, one lever for the engine, and the forest outside.
import { W, H, px, C, rgb, onto, clip, box, rim, line, thick, arc, at, disc, poly, outline, text, tiny, dot, bayer } from '../gfx.js';
import * as S from '../world.js';
import { BLK, KNOB, seed, knob } from '../panel.js';
import * as P from './plane.js';
import * as Q from './screens.js';
import { rio } from './riowin.js';
import { side } from './side.js';
const { clamp, RAD, FT, NM } = P, { HUD, EYE, DEG, INK, DIM, GR, LEFT, RIGHT, YEL } = Q;
export const OH = 1, top = new Uint32Array(W);              // no ceiling: only the canopy
const BL = [[36, 42, 50], [58, 66, 76], [80, 90, 102], [98, 109, 122], [116, 128, 141], [138, 150, 162], [168, 178, 187]].map(c => rgb(...c)), DK = [[8, 9, 11], [16, 18, 20], [26, 28, 31], [38, 41, 45], [54, 58, 63], [78, 83, 88]].map(c => rgb(...c)), LG = [[96, 102, 108], [128, 135, 141], [160, 167, 172], [186, 192, 196]].map(c => rgb(...c)), RED = rgb(170, 34, 28), WHT = rgb(214, 218, 214), TEAL = rgb(56, 128, 140);
// every switch on the walls: control, name on the metal, centre, the word above and the word below
export const SW = [
  ['ltTaxi', 'TAXI', 50, 674, 'ON', 'OFF'], ['ltLdg', 'LDG', 84, 674, 'ON', 'OFF'], ['ltSearch', 'SEARCH', 118, 674, 'ON', 'OFF'], ['ltBeacon', 'BEACON', 152, 674, 'ON', 'OFF'], ['ltStrobe', 'STROBE', 186, 674, 'ON', 'OFF'], ['ltNav', 'NAV', 218, 674, 'ON', 'OFF'],
  ['pmu', 'PMU', 54, 758, 'AUTO', 'MAN'], ['sep', 'INRTL SEP', 206, 758, 'OPEN', 'CLSD'], ['autorud', 'AUTO RUD', 356, 860, 'ON', 'OFF'],
  ['batt', 'BATT', 1154, 494, 'ON', 'OFF'], ['gen', 'GEN', 1206, 494, 'ON', 'OFF'], ['ext', 'EXT PWR', 1258, 494, 'ON', 'OFF'], ['bkp', 'BKP BAT', 1310, 494, 'AUTO', 'OFF'], ['emer', 'EMER BUS', 1180, 560, 'EMER', 'AUTO'], ['intc', 'ACFT INTC', 1284, 560, 'ON', 'OFF'],
  ['mdp1', 'MDP 1', 1152, 659, 'ON', 'OFF'], ['mdp2', 'MDP 2', 1204, 659, 'ON', 'OFF'], ['mst', 'AVIONICS', 1258, 659, 'ON', 'OFF'], ['sms', 'SMS', 1312, 659, 'ON', 'OFF'],
  ['prop', 'PROP', 1152, 762, 'ON', 'OFF'], ['wshld', 'WSHLD', 1204, 762, 'ON', 'OFF'], ['pitot1', 'PITOT PRI', 1258, 762, 'ON', 'OFF'], ['pitot2', 'PITOT SEC', 1312, 762, 'ON', 'OFF'], ['ac', 'AIR COND', 908, 868, 'ON', 'OFF'], ['fan', 'RECIRC FAN', 908, 936, 'ON', 'OFF'], ['pump', 'MAIN PUMP', 852, 776, 'AUTO', 'OFF'], ['xfr', 'XFR', 996, 776, 'AUTO', 'OFF'], ['ralt', 'RALT', 771, 346, 'XMIT', 'OFF'],
];
export const isOn = (a, id) => { const q = a.sys; return { ltTaxi: q.lt.taxi, ltLdg: q.lt.ldg, ltSearch: q.lt.search, ltBeacon: q.lt.beacon, ltStrobe: q.lt.strobe, ltNav: q.lt.nav, autorud: a.autoRud, mdp1: q.mdp[0], mdp2: q.mdp[1], pitot1: q.pitot[0], pitot2: q.pitot[1] }[id] ?? q[id]; };
export const HOT = [
  ['hud', ...HUD], ['prop', 520, 40, 40, 150], ['ufc', 612, 250, 136, 66], ['modes', 568, 248, 42, 66], ['warnrst', 750, 248, 42, 20], ['baro', 750, 270, 42, 20], ['unit', 750, 292, 42, 20], ['wypt', 568, 318, 42, 38], ['keypad', 612, 318, 136, 38], ['ralt', 750, 318, 42, 38], ['egi', 568, 358, 76, 44], ['hudknobs', 646, 358, 146, 44],
  ['lamps', 298, 322, 132, 20], ['firelamp', 432, 322, 44, 20], ['salvo', 264, 320, 30, 24], ['adhsi', LEFT[0], LEFT[1], 220, 134], ['hsi', LEFT[0], LEFT[1] + 134, 220, 182], ['crs', 264, 506, 27, 40], ['hdgbug', 264, 614, 27, 40], ['pageL', 344, 692, 56, 30], ['dh', 514, 446, 27, 40],
  ['msgs', RIGHT[0], RIGHT[1], 220, 48], ['tq', RIGHT[0], RIGHT[1] + 48, 74, 76], ['t5', RIGHT[0] + 74, RIGHT[1] + 48, 84, 76], ['ng', RIGHT[0], RIGHT[1] + 124, 132, 26], ['oil', RIGHT[0] + 158, RIGHT[1] + 48, 62, 74], ['volts', RIGHT[0] + 132, RIGHT[1] + 122, 88, 28], ['config', RIGHT[0], RIGHT[1] + 150, 104, 142], ['fuel', RIGHT[0] + 104, RIGHT[1] + 150, 116, 142], ['joker', 1070, 566, 27, 40], ['pageR', 900, 692, 56, 30],
  ['bfi', 616, 408, 128, 116], ['qnh', 716, 524, 32, 20], ['stby', 580, 552, 84, 84], ['vsi', 696, 552, 84, 84], ['audio', 570, 652, 220, 72], ['mass', 570, 730, 114, 62], ['parkbrk', 690, 730, 100, 62],
  ['ap', 330, 734, 212, 72], ['fuelpanel', 818, 734, 212, 72], ['canopyh', 30, 440, 50, 176], ['shutoff', 88, 440, 54, 80], ['emergear', 88, 530, 54, 86], ['gearlever', 150, 440, 84, 176], ['lights', 30, 626, 204, 76], ['engpanel', 30, 712, 204, 92],
  ['thrust', 20, 814, 176, 171], ['flaps', 204, 814, 60, 171], ['trimpanel', 272, 814, 124, 84], ['spdbrk', 272, 906, 124, 79], ['oxygen', 404, 814, 136, 171], ['stick', 616, 806, 128, 179],
  ['elec', 1124, 440, 216, 160], ['avionics', 1124, 610, 216, 90], ['ice', 1124, 710, 216, 94], ['ecs', 820, 814, 150, 171], ['intl', 978, 814, 120, 171], ['almtest', 1106, 814, 112, 171], ['breakers', 1226, 814, 114, 171],
].map(([id, x, y, w, h]) => ({ id, b: [x, y, w, h] }));
export const boxOf = id => HOT.find(h => h.id === id)?.b;
export const hit = (x, y) => HOT.filter(({ b }) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]).sort((m, n) => m.b[2] * m.b[3] - n.b[2] * n.b[3])[0];
export const AREAS = { whole: [0, 0, W, H], front: [244, 0, 872, 810], shield: [500, 10, 360, 398], captain: [246, 314, 304, 498], centre: [552, 226, 256, 572], rpanel: [810, 314, 304, 498], lconsole: [14, 430, 546, 555], rconsole: [800, 430, 546, 555], pedestal: [560, 720, 240, 265] };

// ---- metal
const base = new Uint32Array(W * H);
const blue = (x, y, v) => BL[clamp(Math.floor(v + bayer(x, y) * .9 + (seed(x, y) > .988 ? .6 : 0)), 0, 6)], dark = (x, y, v) => DK[clamp(Math.floor(v + bayer(x, y)), 0, 5)];
const fill = (p, f) => { const ys = p.map(q => q[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)); for (let y = y0; y <= y1; y++) { const xs = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= xs[i + 1]; x++) dot(x, y, f(x, y)); } };
const slab = (x, y, w, h, v = 1.4) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, dark(x + i, y + j, v - j / h * .4)); rim(x, y, w, h, DK[0]); box(x, y, w, 1, DK[4]); };
const bolt = (x, y) => { disc(x, y, 2, LG[0]); dot(x, y - 1, LG[3]); line(x - 1, y + 1, x + 1, y - 1, DK[0]); }, bolts = (x, y, w, h) => { for (const [i, j] of [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]]) bolt(x + i, y + j); }, L = (s, x, y, al = 1, c = INK) => tiny(s, x + (al === 1 ? .5 : 0), y, c, al), ring = (x, y, r) => { disc(x, y + 1, r + 2, DK[0]); arc(x, y, r + 3, 0, 360, DK[4]); };
const stripes = (p, c = YEL) => fill(p, (x, y) => ((x + y) % 12 < 6 ? c : BLK)), cap = (x, y, w, h, s, c = DK[2]) => { box(x, y, w, h, DK[0]); box(x + 1, y + 1, w - 2, h - 2, c); box(x + 1, y + 1, w - 2, 1, DK[5]); if (s) L(s, x + w / 2, y + (h >> 1) - 2); };
const mirror = p => p.map(([x, y]) => [1360 - x, y]), SIDE = [[556, 222], [486, 228], [388, 258], [292, 302], [252, 356], [244, 812], [556, 812]];
function bezel([x, y, w, h], right) {
  fill([[x - 20, y - 28], [x + w + 20, y - 28], [x + w + 30, y - 18], [x + w + 30, y + h + 30], [x + w + 20, y + h + 40], [x - 20, y + h + 40], [x - 30, y + h + 30], [x - 30, y - 18]], (i, j) => dark(i, j, 1.7)); rim(x - 2, y - 2, w + 4, h + 4, DK[0]);
  for (let i = 0; i < 6; i++) for (const Y of [y - 23, y + h + 8]) { const X = x + 22 + i * 32; box(X, Y, 16, 14, DK[0]); rim(X + 2, Y + 2, 12, 10, INK); line(X + 8, Y > y ? y + h + 1 : y - 7, X + 8, Y > y ? y + h + 5 : y - 3, INK); } for (let i = 0; i < 9; i++) for (const X of [x - 25, x + w + 9]) { const Y = y + 16 + i * 33; box(X, Y, 16, 14, DK[0]); rim(X + 2, Y + 2, 12, 10, INK); }
  ring(x - 10, y - 14, 6); for (const [X, Y, s] of [[x + w + 6, y - 20, 'GAIN'], [x - 24, y + h + 12, 'BRT'], [x + w + 6, y + h + 12, 'SYM']]) { box(X, Y, 20, 18, DK[1]); rim(X, Y, 20, 18, DK[4]); L(s, X + 10, Y + 7); }
}
export const leverY = v => 958 - (v < 0 ? v * .7 : v / 100 * 118);
export const paint = () => {
  onto(base); clip(); base.fill(0); for (let y = 330; y < H; y++) for (let x = 0; x < W; x++) if (y > 420 || x > 246 && x < 1114) dot(x, y, dark(x, y, 1.1));
  // canopy sills and the windshield arch
  for (const m of [q => q, mirror]) { fill(m([[0, 398], [250, 398], [250, H], [0, H]]), (x, y) => y < 412 ? LG[clamp(Math.floor(3.4 - (y - 398) / 5 + bayer(x, y)), 0, 3)] : blue(x, y, 2.6 - (y - 412) / 500)); }
  for (let y = 0; y < 400; y++) { const u = Math.sqrt(Math.max(0, 1 - ((420 - y) / 640) ** 2)), x = 680 - 560 * u - 20; for (let i = -14; i < 14; i++) for (const s of [0, 1]) { const X = Math.round(s ? 1360 - x - i : x + i); if (X >= 0 && X < W) dot(X, y, LG[clamp(Math.floor(3.2 - Math.abs(i + 4) * .22 + bayer(X, y) * .8), 0, 3)]); } if (y % 48 === 20) for (const s of [0, 1]) bolt(Math.round(s ? 1360 - x : x), y); }
  // the panel under its black hood
  for (const m of [q => q, mirror]) { const p = m(SIDE); fill(p, (x, y) => blue(x, y, 4 - (y - 226) / 380)); outline(p, DK[0]); const q = m([[560, 212], [482, 216], [380, 246], [282, 292], [240, 354], [252, 356], [294, 304], [390, 262], [488, 232], [560, 230]]); fill(q, (x, y) => dark(x, y, 1.6)); }
  fill([[556, 224], [804, 224], [808, 330], [810, 806], [550, 806], [552, 330]], (x, y) => blue(x, y, 3.8 - (y - 226) / 380)); fill([[566, 210], [794, 210], [800, 228], [560, 228]], (x, y) => dark(x, y, 2)); for (const s of [-1, 1]) for (let y = 14; y < 214; y++) { const x = 680 + s * (116 - (y < 40 ? (40 - y) * .9 : 0)); box(x - 1, y, 3, 1, y % 3 ? DK[2] : DK[4]); } box(590, 13, 180, 2, DK[3]);
  // the keyboard under the glass
  slab(562, 236, 236, 170, 1.7); bolts(562, 236, 236, 170); rim(UF[0] - 2, UF[1] - 2, UF[2] + 4, UF[3] + 4, DK[0]); L('UP FRONT CONTROL', 680, 241); for (const [i, s] of ['VV 1', 'DA/H 2', 'F-ACK 3', 'CLR', 'CZ', 'WYPT 4', 'XPDR 5', 'TIME 6', 'ENTR', 'MARK 7', 'FIX 8', 'TIP 9', 'M-SEL 0', 'SEQ', 'MENU'].entries()) { const x = 614 + (i % 5) * 27, y = 319 + (i / 5 | 0) * 12.4; cap(x, y, 25, 11, ''); L(s.replace(/ (\d)$/, '').slice(0, 5), x + 12.5, y + 3); }
  L('WYPT', 589, 321); L('EGI', 582, 362); for (const [s, x] of [['UFC', 664], ['HUD', 694], ['SBS', 724]]) { ring(x, 382, 7); L(s, x, 364); } cap(744, 364, 44, 14, 'DAY'); cap(744, 382, 44, 14, 'DVR STB'); ring(606, 382, 8);
  // lamps, screens
  bezel(LEFT); bezel(RIGHT); L('OFF ON', 302, 350, 0, DIM); stripes([[264, 320], [294, 320], [294, 344], [264, 344]]); disc(279, 332, 7, BLK);
  // its own small screen and the two clocks
  fill([[624, 408], [736, 408], [744, 416], [744, 536], [736, 544], [624, 544], [616, 536], [616, 416]], (x, y) => dark(x, y, 1.5)); cap(622, 529, 26, 12, 'BRT', LG[0]); cap(652, 529, 26, 12, 'STD', LG[0]); L('BARO', 700, 533); for (const [x, y] of [[580, 552], [696, 552]]) { slab(x, y, 84, 84, 1.2); bolts(x, y, 84, 84); } Q.vsiFace(); box(652, 638, 56, 11, RED); rim(652, 638, 56, 11, WHT); L('FAB-0029', 680, 641);
  slab(570, 652, 220, 72, 1.5); bolts(570, 652, 220, 72); ['COM1', 'COM2', 'COM3', 'COM4', 'ADF', 'NAV', 'MSL', 'MKR', 'VOL', 'VOX', 'INPH'].forEach((s, i) => { const x = 596 + (i % 6) * 34, y = 672 + (i / 6 | 0) * 32; L(s, x, y - 13); disc(x, y, 7, DK[0]); disc(x, y - 1, 5, TEAL); thick(x, y, x + 3, y - 4, INK); }); slab(570, 730, 114, 62, 1.4); L('MASS', 600, 734); L('LATE ARM', 654, 734); ring(600, 766, 10); L('SAFE', 600, 748); L('LIVE', 620, 758, 0); L('SIM', 584, 758, 2); slab(690, 730, 100, 62, 1.3); L('EMER / PARK BRAKE', 740, 734);
  slab(330, 734, 212, 72, 1.5); bolts(330, 734, 212, 72); L('AUTOPILOT', 436, 737); slab(818, 734, 212, 72, 1.5); bolts(818, 734, 212, 72); L('FUEL', 924, 737); L('AUX', 924, 750); ring(924, 776, 9); L('LH', 906, 762); L('AUTO', 924, 792); L('RH', 942, 762);
  // walls and consoles
  slab(30, 440, 50, 176, 1.3); L('CANOPY', 55, 444); L('LOCK', 55, 456); L('OPEN', 55, 604); box(52, 466, 7, 134, DK[0]); slab(88, 440, 54, 80, 1.3); L('FUEL HYDR', 115, 444); L('BLEED', 115, 451); L('SHUTOFF', 115, 511); slab(88, 530, 54, 86, 1.3); L('EMER GEAR', 115, 534); slab(150, 440, 84, 176, 1.3); L('LANDING GEAR', 192, 444); L('UP', 168, 500); L('DN', 168, 598); box(186, 496, 9, 108, DK[0]); L('BEEP', 216, 500);
  slab(30, 626, 204, 76, 1.4); L('EXT LT', 132, 630); slab(30, 712, 204, 92, 1.4); L('ENG', 132, 716); L('IGN', 104, 732); ring(104, 762, 9); L('ON', 88, 750); L('AUTO', 104, 743); L('OFF', 122, 750); L('START', 156, 732); L('START', 156, 742); L('INTRPT', 156, 780);
  slab(20, 814, 176, 171, 1.2); box(88, 826, 12, 152, DK[0]); for (const [s, v] of [['MAX', 100], ['50', 50], ['IDLE', 0], ['ST', -10], ['CUT OFF', -20]]) { const y = v === -10 ? 966 : v === -20 ? 975 : leverY(v); L(s, 126, y - 2, 0); box(112, y, 10, 1, INK); } L('BETA REV', 24, 962, 0, YEL); L('POWER', 50, 820); slab(204, 814, 60, 171, 1.2); L('FLAP', 234, 818); L('UP', 252, 838); L('DN', 252, 960); box(226, 834, 7, 134, DK[0]);
  slab(272, 814, 124, 84, 1.4); L('EMER TRIM', 304, 818); disc(304, 852, 15, DK[0]); arc(304, 852, 16, 0, 360, DK[4]); L('DN', 304, 830); L('UP', 304, 872); slab(272, 906, 124, 79, 1.4); L('SPEED BRAKE', 334, 910); slab(404, 814, 136, 171, 1.4); L('OXYGEN', 472, 818); disc(446, 866, 22, DK[0]); arc(446, 866, 22, 240, 480, GR); L('PSI', 446, 874); for (const [x, s] of [[504, 'FLOW']]) { ring(x, 860, 8); L(s, x, 840); } cap(420, 916, 30, 16, 'NORM'); cap(456, 916, 30, 16, '100%'); cap(492, 916, 34, 16, 'EMERG', RED); L('ON', 435, 936); L('OBOGS', 472, 956);
  for (const [x, y, w, h, s] of [[1124, 440, 216, 160, 'ELECTRICAL'], [1124, 610, 216, 90, 'AVIONICS'], [1124, 710, 216, 94, 'ICE PROTECTION'], [820, 814, 150, 171, 'ECS'], [978, 814, 120, 171, 'INTL LT'], [1106, 814, 112, 171, 'ALM TEST'], [1226, 814, 114, 171, 'CIRCUIT BREAKERS']]) { slab(x, y, w, h, 1.4); bolts(x, y, w, h); L(s, x + w / 2, y + 4); }
  ring(854, 868, 12); L('TEMP', 854, 842); L('C', 838, 884); L('H', 870, 884); ring(854, 936, 9); L('AUTO', 854, 918); ['PNL', 'CSL', 'CHART', 'STORM'].forEach((s, i) => { const x = 1010 + i % 2 * 54, y = 868 + (i / 2 | 0) * 56; ring(x, y, 9); L(s, x, y - 20); }); for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = 1242 + i * 20, y = 838 + j * 20; disc(x, y, 5, DK[0]); disc(x, y - 1, 3, KNOB[1]); tiny('5', x, y - 3, INK, 1); }
  for (const [id, s, x, y, up, dn] of SW) { L(s, x, y - (id === 'ralt' ? 27 : 34)); L(up, x, y - (id === 'ralt' ? 20 : 24)); L(dn, x, y + (id === 'ralt' ? 10 : 18)); disc(x, y, 6, DK[0]); arc(x, y, 6, 0, 360, DK[5]); if (id === 'emer') { rim(x - 11, y - 16, 23, 31, RED); } }
  onto();
};
const UF = Q.UFC;

// ---- the forest, the river, the field
const SKYC = [[46, 104, 168], [78, 140, 194], [116, 172, 212], [156, 200, 222], [196, 222, 226], [228, 236, 228]].map(c => rgb(...c)), FOR = [[22, 52, 30], [30, 68, 36], [40, 84, 42], [56, 100, 50], [84, 122, 74], [122, 152, 118], [162, 186, 170]].map(c => rgb(...c)), RIV = [[112, 88, 56], [138, 112, 74], [166, 144, 104]].map(c => rgb(...c)), FLD = [[112, 124, 60], [136, 144, 74]].map(c => rgb(...c)), FOC = DEG * 57.2958;
const puff = (u, v) => Math.sin(u * 1.7 + Math.sin(v * 2.3) * 1.4) * Math.sin(v * 3.1 + Math.sin(u * 1.1) * 1.7), river = x => 2600 + 1500 * Math.sin(x / 5200) + 420 * Math.sin(x / 1700);
let SEEN = null;
export const SIDES = true;            // this cockpit can look left and right
function after(a, v) { clip(0, 0, W, v.rows); S.below(v.seen, px); S.stars(px); S.runway({ len: P.LEN, half: P.HALF, papi: false }); S.glass(px); clip(); }
export function outside(a, v) {
  LENS = null; const front = !v; const { ex, ey, rows } = v ||= { ex: EYE[0], ey: EYE[1], rows: 400 }, cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD), hi = clamp(P.altFt(a) / 30000, 0, 1), dip = Math.acos(6371000 / (6371000 + Math.max(1, a.alt))) / RAD, eye = a.alt + 2.6;
  if (!SEEN) { SEEN = []; for (let y = 0; y < 400; y += 2) for (let x = 0; x < W; x += 2) if (!(base[y * W + x] && base[y * W + x + 1] && base[(y + 1) * W + x] && base[(y + 1) * W + x + 1])) SEEN.push(y * W + x); } if (front) v.seen = SEEN;
  const kc = cs / DEG, ks = sn / DEG, tilt = a.pitch + dip, steep = .1 + hi * .1;
  S.look(a, { ex, ey, deg: DEG, eye: a.alt + 2.6, day: SKYC, water: false, rows, near: 1500, side: v.side });
  if (a.map) { rio(a, { ex, ey, deg: DEG, rows, seen: v.seen }); clip(0, 0, W, rows); S.glass(px); clip(); return; }
  for (const p of v.seen) { const x = p % W, y = (p - x) / W, i = x - ex, j = y - ey, e = i * ks - j * kc + tilt, u = i * kc + j * ks + a.hdg, b = bayer(x >> 1, y >> 1); let c;
    if (e > 0) c = S.above(u, e, b);
    else { const d = Math.min(120000, eye / Math.max(.0006, Math.tan(Math.min(80, dip - e) * RAD))), ur = u * RAD, X = a.x + d * Math.sin(ur), Y = a.y + d * Math.cos(ur), haze = clamp(Math.log2(d / 2500) * .95, 0, 4), k = 2 ** Math.max(2, Math.ceil(Math.log2(d / 46))), g = seed(Math.floor(X / k), Math.floor(Y / k)), near = Math.abs(Y) < 420 && X > -900 && X < 3400, rv = d < 40000 && Math.abs(Y - 2600) < 2200 && Math.abs(Y - river(X)) < 170 + 60 * Math.sin(X / 900);
      if (rv) c = haze > 2.6 ? FOR[clamp(Math.floor(haze + 2.6 + b), 0, 6)] : RIV[clamp(Math.floor(g * 1.4 + b * .8 + haze * .3), 0, 2)]; else if (near && d < 14000) c = haze + b > 2.4 ? FOR[5] : FLD[g + b > 1 ? 1 : 0]; else c = FOR[clamp(Math.floor(g * 2.3 + b * .9 + haze), 0, 6)]; } px[p] = px[p + 1] = px[p + W] = px[p + W + 1] = c; }
  if (Math.hypot(a.x - 1200, a.y) < 16 * NM) field(a, v);
  after(a, v);
}
let LENS = null;
function field(a, v) {
  const { ex, ey } = v, cs = Math.cos(a.bank * RAD), sn = Math.sin(a.bank * RAD), hr = a.hdg * RAD, pt = a.pitch * RAD, eye = a.alt + 2.6, cam = ([X, Y, Z]) => { const dx = X - a.x, dy = Y - a.y, f = dx * Math.sin(hr) + dy * Math.cos(hr), r = dx * Math.cos(hr) - dy * Math.sin(hr), z = Z - eye; return [f * Math.cos(pt) + z * Math.sin(pt), r, z * Math.cos(pt) - f * Math.sin(pt)]; };
  const flat = ([f, r, z]) => { const v = z / f * FOC, u = r / f * FOC; return [ex + u * cs + v * sn, ey - v * cs + u * sn].map(q => clamp(q, -4000, 5000)); }, face = (pts, c) => { const p = pts.map(cam), out = [], near = 2; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; if (q[0] > near) out.push(q); if ((q[0] > near) !== (n[0] > near)) { const t = (near - q[0]) / (n[0] - q[0]); out.push(q.map((v, k) => v + (n[k] - v) * t)); } }); if (out.length > 2) poly(out.map(flat), c); }, on = (x0, x1, y0, y1, c) => { if (x1 > a.x - 200 || Math.abs(a.hdg - 90) > 60) face([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], c); };
  clip(0, 0, W, v.rows); const T = rgb(74, 76, 78), T2 = rgb(92, 94, 94), M = rgb(226, 228, 220), N = P.HALF; on(-220, P.LEN + 60, -N, N, T); on(-220, 0, -N, N, T2); on(200, 260, 20, 150, T2); on(60, 420, 150, 230, T2);
  for (let i = 0; i < 8; i++) on(6, 36, -17 + i * 4.5, -14.6 + i * 4.5, M); for (const s of [-1, 1]) { on(0, P.LEN, s * (N - 1.2), s * (N - .4), M); on(300, 345, s * 8, s * 12, M); on(-60, -58.5, s * 1, s * 6, YEL); } for (let x = 90; x < P.LEN - 60; x += 60) on(x, x + 30, -.6, .6, M); for (let x = -210; x < -10; x += 30) { on(x, x + 14, -4, -3, YEL); on(x, x + 14, 3, 4, YEL); }
  // the runway says its own number: 09
  for (const [y0, r] of [[1.5, ['111', '101', '101', '101', '111']], [-7.5, ['111', '101', '111', '001', '111']]]) r.forEach((q, i) => [...q].forEach((v, k) => { if (v === '1') on(62 - i * 4, 66 - i * 4, y0 + (2 - k) * 2, y0 + (2 - k) * 2 + 2, M); }));
  // hangars and a tower, on the left
  const HU = [rgb(120, 126, 126), rgb(156, 162, 160), rgb(186, 190, 184)], blk = (x0, x1, y0, y1, h, c) => { if (a.x < x0) face([[x0, y0, 0], [x0, y1, 0], [x0, y1, h], [x0, y0, h]], HU[c]); face(a.y < y0 ? [[x0, y0, 0], [x1, y0, 0], [x1, y0, h], [x0, y0, h]] : [[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]], HU[Math.max(0, c - 1)]); if (eye > h) face([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], HU[2]); }; blk(360, 420, 240, 290, 14, 1); blk(260, 320, 240, 290, 14, 1); blk(120, 136, 240, 256, 26, 2);
  LENS = { cam, flat }; clip();
}
function papi(a) { if (!LENS || a.ground || a.x > 280 || !P.ils(a).valid) return; const { cam, flat } = LENS, g = P.ils(a).gs; for (let i = 0; i < 4; i++) { const q = cam([300, 42 - i * 6, .5]); if (q[0] < 20 || q[0] > 9000) return; const [x, y] = flat(q); clip(0, 0, W, 212); disc(x + (i - 1.5) * Math.max(0, 5 - 9000 / q[0] * .4), y, clamp(1500 / q[0], 1, 3), g > -.5 + i * .33 ? C.white : C.red); clip(); } }
// five blades: you see them only when they turn slowly
function propeller(a) { const n = a.eng.np, cx = 680, cy = 330, c = n < 14 ? rgb(38, 42, 46) : 0; clip(0, 0, W, 400); if (c) { const s = a.t * n * 6; for (let k = 0; k < 5; k++) { const t = s + k * 72 + 10, p = at(cx, cy, 60, t - 6), q = at(cx, cy, 430, t - 1.6), r = at(cx, cy, 430, t + 1.6), o = at(cx, cy, 60, t + 6); poly([p, q, r, o], c); const u = at(cx, cy, 408, t - 1.7), v = at(cx, cy, 408, t + 1.7); poly([q, r, v, u], YEL); } } else { const s = a.t * 190; for (let k = 0; k < 5; k++) arc(cx, cy, 426, s + k * 72, s + k * 72 + 34, rgb(232, 220, 150), 1, 2); if (a.lever < 0) for (let k = 0; k < 3; k++) arc(cx, cy, 300 + k * 40, 290, 430, rgb(200, 206, 200), 1, 7); } clip(); }
// ---- the moving parts
let PNL = false, PW = false;
const toggle = (x, y, d) => { thick(x, y, x, y + d * 9, KNOB[1]); disc(x, y + d * 10, 2, KNOB[3]); }, lamp = (x, y, w, h, s, on, c) => { box(x, y, w, h, on ? c : DK[1]); rim(x, y, w, h, DK[5]); tiny(s, x + w / 2 + .5, y + h / 2 - 2, on ? c === C.red ? C.white : BLK : DK[5], 1); }, but = (x, y, w, h, s, on) => { on = on && PW || PNL; box(x, y, w, h, DK[0]); box(x + 1, y + 1, w - 2, h - 2, DK[2]); rim(x, y, w, h, on ? GR : DK[5]); if (on) box(x + 3, y + h - 4, w - 6, 2, GR); tiny(s, x + w / 2 + .5, y + h / 2 - 3, on ? GR : INK, 1); };
export const APB = [['rp', 'R/P'], ['apHDG', 'HDG'], ['apALT', 'ALT'], ['aptest', 'TEST'], ['apNAV', 'NAV'], ['apAPR', 'APR'], ['apGS', 'GS'], ['ap1', 'AP']].map(([id, s], i) => [id, s, 340 + i % 4 * 49, 746 + (i / 4 | 0) * 28, 46, 25]);
export function draw(a, ui) {
  if (ui.side) return side(a, ui.side, outside);
  const q = a.sys, lm = P.lampsOf(a); PW = P.main(a); PNL = lm.panel; outside(a); propeller(a); papi(a); for (let i = 0; i < 400 * W; i++) if (base[i]) px[i] = base[i]; px.set(base.subarray(400 * W), 400 * W);
  tint(); if (P.screens(a)) Q.hud(a); Q.ufc(a); Q.cmfd(a, 0); Q.cmfd(a, 1); Q.bfi(a); Q.stby(a); Q.vsi(a);
  lamp(300, 324, 62, 17, 'WARNING', lm.warning, C.red); lamp(366, 324, 62, 17, 'CAUTION', lm.caution, C.amber); lamp(434, 324, 40, 17, 'FIRE', lm.fire, C.red);
  ['NAV', 'A/A', 'A/G'].forEach((s, i) => but(570, 250 + i * 22, 38, 18, s, a.mode === s)); but(752, 250, 38, 18, 'WARN RST', false); but(752, 272, 38, 18, a.baro, true); but(752, 294, 38, 18, 'AIRSPD', false); for (const [y, d] of [[331, -1], [345, 1]]) { cap(570, y - 2, 38, 13, ''); poly([[589, y + 4 + d * 3], [585, y + 4 - d * 3], [593, y + 4 - d * 3]], INK); }
  const ei = P.STATES.egi.indexOf(q.egi); knob(606, 382, 8, -80 + ei * 40); tiny(q.egi, 582, 380, INK, 1); for (const x of [664, 694, 724]) knob(x, 382, 7, 40); for (const x of [282, 838]) knob(x, 360, 6, 90); knob(736, 534, 9, a.qnh * 4);
  // centre
  knob(600, 766, 10, { SIM: -60, SAFE: 0, LIVE: 60 }[a.mass]); disc(654, 766, 6, DK[0]); arc(654, 766, 6, 0, 360, DK[5]); toggle(654, 766, a.late === 'ON' ? -1 : 1); tiny('ON', 654, 746, INK, 1); tiny('SAFE', 654, 782, INK, 1); { const y = a.park ? 768 : 752; box(734, 744, 12, y - 740, KNOB[1]); for (let i = 0; i < 70; i++) for (let j = 0; j < 14; j++) dot(705 + i, y + j, (i + j) % 14 < 7 ? YEL : BLK); rim(705, y, 70, 14, DK[0]); }
  const lit = { rp: a.ap && !a.lat && !a.ver, apHDG: a.lat === 'HDG', apALT: a.ver === 'ALT', apNAV: a.lat === 'NAV', apAPR: a.lat === 'APR', apGS: a.ver === 'GS', ap1: a.ap }; for (const [id, s, x, y, w, h] of APB) but(x, y, w, h, s, lit[id]); knob(924, 776, 9, { LH: -50, AUTO: 180, RH: 50, BOTH: 90 }[q.aux]);
  for (const [id, , x, y] of SW) toggle(x, y, isOn(a, id) ? -1 : 1);
  // left wall
  { const y = 584 - q.canopy * 110; box(42, y, 27, 14, YEL); rim(42, y, 27, 14, BLK); for (let i = 0; i < 4; i++) line(44 + i * 7, y + 12, 50 + i * 7, y + 1, BLK); } if (a.cutoff) { box(96, 462, 38, 14, RED); disc(115, 490, 9, DK[0]); disc(115, 490, 7, C.red); box(114, 484, 3, 13, WHT); } else { box(94, 462, 42, 44, RED); rim(94, 462, 42, 44, DK[0]); for (let i = 0; i < 4; i++) box(98, 468 + i * 9, 34, 2, rgb(120, 20, 18)); } { const y = a.emerGear ? 590 : 566; box(113, 546, 5, y - 546, KNOB[1]); disc(115, y, 11, YEL); disc(115, y, 7, BLK); }
  for (const [i, [x, y]] of [[192, 462], [180, 478], [204, 478]].entries()) { const on = PNL || PW && a.gear === 1; disc(x, y, 6, DK[0]); disc(x, y, 4, on ? C.green : rgb(18, 50, 26)); } if (PW && a.gear > 0 && a.gear < 1) { box(214, 460, 14, 9, C.red); } cap(208, 508, 18, 12, ''); if (q.beep) box(211, 517, 12, 2, C.amber); { const y = 506 + a.gearLever * 86, c = PW && a.gear > 0 && a.gear < 1 ? C.red : WHT; box(188, Math.min(y, 550), 5, Math.abs(y - 550), KNOB[1]); disc(190, y, 11, c); disc(190, y, 7, KNOB[1]); }
  knob(104, 762, 9, { ON: -50, AUTO: 0, OFF: 50 }[q.ign]); disc(156, 762, 6, DK[0]); arc(156, 762, 6, 0, 360, DK[5]); q.crank ? toggle(156, 762, -1) : disc(156, 762, 3, KNOB[3]);
  // power lever, flaps, trim, speed brake
  { const y = a.pos === 'CUT' ? 975 : a.pos === 'ST' ? 966 : leverY(a.lever), x = 94; box(x - 4, Math.min(y, 900), 9, Math.abs(y - 900), KNOB[1]); poly([[x - 34, y - 10], [x + 14, y - 13], [x + 16, y + 9], [x - 34, y + 9]], DK[3]); box(x - 32, y - 9, 44, 3, DK[5]); for (let i = 0; i < 4; i++) disc(x - 26 + i * 10, y, 2.5, [C.red, KNOB[3], KNOB[2], TEAL][i]); } { const y = 846 + a.flapLever * 108; box(227, Math.min(y, 900), 5, Math.abs(y - 900), KNOB[1]); box(216, y - 7, 27, 14, WHT); box(216, y - 7, 27, 3, LG[1]); }
  disc(304, 852, 9, KNOB[1]); disc(304, 852, 6, KNOB[3]); { disc(334, 952, 6, DK[0]); arc(334, 952, 6, 0, 360, DK[5]); toggle(334, 952, a.spdSw ? 1 : -1); tiny('CLOSE', 334, 930, INK, 1); tiny('OPEN', 334, 972, INK, 1); } { const p = at(446, 866, 17, 60); thick(446, 866, p[0], p[1], INK); } knob(504, 860, 8, 40); disc(504, 890, 4, PW ? C.green : DK[0]);
  knob(854, 868, 12, 0); knob(854, 936, 9, 0); for (let i = 0; i < 4; i++) knob(1010 + i % 2 * 54, 868 + (i / 2 | 0) * 56, 9, 20); but(1118, 850, 88, 40, 'PNL', q.test === 'PNL'); but(1118, 906, 88, 40, 'FIRE', q.test === 'FIRE'); stick(a); pointer(a, ui);
}
// the glass takes a little light away, or the green would drown in the sky
function tint() { for (let y = 16; y < 212; y++) { const c = y < 40 ? (40 - y) * .9 : 0, l = Math.ceil(566 + c), e = Math.floor(794 - c); for (let x = l; x < e; x++) { const i = y * W + x; if (base[i]) continue; const v = px[i]; px[i] = (0xff000000 | ((v & 255) * .5) | (((v >> 8 & 255) * .54) << 8) | (((v >> 16 & 255) * .58) << 16)) >>> 0; } } }
function stick(a) {
  const dx = a.stick.x * 14, dy = a.stick.y * 7, X = v => 680 + v + dx, Y = v => v + dy; for (let y = 934; y < H; y++) { const w = 30 + (y - 934) * .5; box(680 - w + dx * .3, y, w * 2, 1, y % 5 < 2 ? DK[1] : DK[2]); } poly([[X(-9), Y(904)], [X(9), Y(904)], [688 + dx * .4, 960], [672 + dx * .4, 960]], DK[3]);
  poly([[X(-20), Y(812)], [X(22), Y(812)], [X(34), Y(826)], [X(30), Y(858)], [X(18), Y(876)], [X(16), Y(914)], [X(-14), Y(914)], [X(-16), Y(872)], [X(-32), Y(856)], [X(-32), Y(824)]], DK[2]); poly([[X(-18), Y(814)], [X(20), Y(814)], [X(30), Y(826)], [X(-28), Y(826)]], DK[4]); for (let i = 0; i < 5; i++) box(X(-12), Y(882 + i * 6), 26, 2, DK[1]);
  disc(X(1), Y(823), 7, DK[0]); disc(X(1), Y(822), 5, KNOB[1]); box(X(0), Y(817), 2, 10, KNOB[3]); box(X(-4), Y(821), 10, 2, KNOB[3]); disc(X(-20), Y(840), 6, DK[0]); disc(X(-20), Y(839), 4, RED); disc(X(20), Y(840), 6, DK[0]); disc(X(20), Y(839), 4, KNOB[2]); box(X(-8), Y(890), 18, 7, YEL); box(X(-5), Y(892), 12, 2, BLK);
}
function pointer(a, ui) {
  S.sunbeam(a, px, 180, 760, base); S.cabin(px, 0, W * H, { lit: P.main(a), glow: [.72, 1, .74], base });
  for (const b of ui.marks || (ui.sel ? [ui.selBox || boxOf(ui.sel)] : [])) { if (!b) continue; const t = Math.floor(ui.now * 3) % 2, x = b[0] - 3 - t, y = b[1] - 3 - t, w = b[2] + 6 + t * 2, h = b[3] + 6 + t * 2, n = Math.max(3, Math.min(14, w / 3 | 0, h / 3 | 0)), c = ui.good === false ? C.red : ui.good ? C.green : C.yel; for (const [X, Y, sx, sy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) { box(sx > 0 ? X : X - n + 1, sy > 0 ? Y : Y - 1, n, 2, c); box(sx > 0 ? X : X - 1, sy > 0 ? Y : Y - n + 1, 2, n, c); } }
}
