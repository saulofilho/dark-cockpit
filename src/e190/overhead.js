// The ceiling of the E190: three columns of panels. A knob at twelve o'clock and a button pressed in are normal, and dark.
import { W, C, rgb, onto, clip, box, rim, line, arc, at, disc, text, tiny, dot, bayer } from '../gfx.js';
import { M, metal, screw, knob } from '../overhead.js';
import { SEL } from './systems.js';
export const CEIL = 650, OH = CEIL + 236, top = new Uint32Array(W * OH); const base = new Uint32Array(W * OH);
const LAB = rgb(214, 220, 218), BLK = rgb(16, 18, 21), OFF = rgb(70, 74, 76), K2 = rgb(206, 206, 196), RED = rgb(200, 40, 32), DRED = rgb(92, 22, 20);
export const PANELS = [['ovelec', 'ELECTRICAL', 232, 4, 296, 250], ['ovfuel', 'FUEL', 232, 258, 296, 130], ['ovsigns', 'PASSENGER SIGNS', 232, 392, 296, 84], ['ovapu', 'APU CONTROL', 232, 480, 296, 84], ['ovother', 'WINDSHIELD WIPER', 232, 568, 296, 78],
  ['ovfire', 'FIRE EXTINGUISHER', 532, 4, 296, 120], ['ovother', 'DVDR CONTROL', 532, 128, 296, 60], ['ovother', 'COCKPIT LIGHTS', 532, 192, 296, 90], ['ovother', 'PASSENGER OXYGEN', 532, 286, 296, 70], ['ovother', 'CALLS', 532, 360, 296, 86], ['ovlights', 'EXTERNAL LIGHTS', 532, 450, 296, 196],
  ['ovhyd', 'HYDRAULIC', 832, 4, 296, 176], ['ovpress', 'PRESSURIZATION', 832, 184, 296, 104], ['ovice', 'ICE PROTECTION', 832, 292, 296, 130], ['ovair', 'AIR COND / PNEUMATIC', 832, 426, 296, 220]].map(([id, title, x, y, w, h]) => ({ id, title, b: [x, y, w, h] }));
export const BATTS = [262, 190, 236, 60];
const K = (key, id, name, kind, x, y, label, v, pos) => ({ key, id, name, kind, x, y, label, v, pos, b: kind === 'kn' ? [x - 16, y - 16, 32, 32] : kind === 'pb' ? [x - 14, y - 12, 28, 24] : kind === 'fh' ? [x - 26, y - 20, 52, 40] : [x - 12, y - 16, 24, 32] });
const kn = (key, id, name, x, y, label) => K(key, id, name, 'kn', x, y, label, a => a.sys.sel[key], SEL[key][0]), pb = (key, id, name, x, y, label) => K(key, id, name, 'pb', x, y, label, a => a.sys.btn[key]), tg = (key, id, name, x, y, label, v) => K(key, id, name, 'tg', x, y, label, v);
export const OV = [
  kn('idg1', 'ovelec', 'IDG 1', 272, 58, 'IDG 1'), K('gpu', 'ovelec', 'GPU', 'pb', 348, 58, 'GPU', a => !a.sys.gpu), pb('apugen', 'ovelec', 'APU GEN', 412, 58, 'APU GEN'), kn('idg2', 'ovelec', 'IDG 2', 488, 58, 'IDG 2'), kn('ties', 'ovelec', 'AC BUS TIES', 380, 116, 'AC BUS TIES'), kn('bat1', 'ovbat', 'BATT 1', 290, 228, 'BATT 1'), kn('bat2', 'ovbat', 'BATT 2', 470, 228, 'BATT 2'),
  kn('xfeed', 'ovfuel', 'XFEED', 380, 310, 'XFEED'), kn('ac1', 'ovfuel', 'AC PUMP 1', 272, 362, 'AC PUMP 1'), kn('ac2', 'ovfuel', 'AC PUMP 2', 424, 362, 'AC PUMP 2'), kn('dcp', 'ovfuel', 'DC PUMP', 492, 362, 'DC PUMP'),
  kn('emer', 'ovsigns', 'EMER LT', 272, 444, 'EMER LT'), tg('sterile', 'ovsigns', 'STERILE', 352, 440, 'STERILE', a => a.sys.sterile), tg('smoke', 'ovsigns', 'NO SMKG', 414, 440, 'NO SMKG', a => a.sys.smoke), tg('belts', 'ovsigns', 'FSTN BELTS', 478, 440, 'FSTN BELTS', a => a.sys.belts), kn('apu', 'ovapu', 'APU', 310, 534, ''),
  ...[0, 2, 1].map((i, j) => K('fire' + (i + 1), 'ovfire', ['ENGINE 1', 'ENGINE 2', 'APU'][i] + ' FIRE HANDLE', 'fh', 592 + j * 88, 60, ['ENGINE 1', 'ENGINE 2', 'APU'][i], a => a.pulled[i])), K('firetest', 'ovfire', 'FIRE TEST', 'pb', 680, 106, '', () => true),
  ...[['nav', 'NAV'], ['strobe', 'STROBE'], ['beacon', 'RED BCN'], ['logo', 'LOGO'], ['insp', 'INSP']].map(([k, l], i) => tg('l' + k, 'ovlights', l + ' LIGHT', 566 + i * 57, 506, l, a => a.sys.light[k])), ...[['ldg1', 'LDG 1'], ['ldgN', 'NOSE'], ['ldg2', 'LDG 2'], ['taxiN', 'TAXI NOSE'], ['taxiS', 'SIDE']].map(([k, l], i) => tg('l' + k, 'ovlights', ['LANDING 1', 'LANDING NOSE', 'LANDING 2', 'TAXI NOSE', 'TAXI SIDE'][i] + ' LIGHT', 566 + i * 57, 598, l, a => a.sys.light[k])),
  pb('edp1', 'ovhyd', 'ENG 1 PUMP SHUTOFF', 868, 58, 'ENG PUMP 1'), kn('el1', 'ovhyd', 'ELEC PUMP 1', 868, 136, 'ELEC PUMP 1'), kn('ptu', 'ovhyd', 'PTU', 928, 136, 'PTU'), pb('edp2', 'ovhyd', 'ENG 2 PUMP SHUTOFF', 988, 58, 'ENG PUMP 2'), kn('el2', 'ovhyd', 'ELEC PUMP 2', 988, 136, 'ELEC PUMP 2'), kn('p3a', 'ovhyd', 'ELEC PUMP 3A', 1050, 136, 'PUMP 3A'), kn('p3b', 'ovhyd', 'ELEC PUMP 3B', 1100, 136, 'PUMP 3B'),
  kn('press', 'ovpress', 'PRESSURIZATION MODE', 884, 244, 'MODE'), pb('ws1', 'ovice', 'WINDSHIELD 1', 868, 336, 'WINDSHLD 1'), kn('aimode', 'ovice', 'ICE PROTECTION MODE', 980, 344, 'MODE'), pb('ws2', 'ovice', 'WINDSHIELD 2', 1092, 336, 'WINDSHLD 2'), pb('ice1', 'ovice', 'ENGINE 1 ANTI-ICE', 900, 392, 'ENGINE 1'), pb('icew', 'ovice', 'WING ANTI-ICE', 980, 392, 'WING'), pb('ice2', 'ovice', 'ENGINE 2 ANTI-ICE', 1060, 392, 'ENGINE 2'),
  pb('pack1', 'ovair', 'PACK 1', 880, 530, 'PACK 1'), pb('recirc', 'ovair', 'RECIRC', 980, 530, 'RECIRC'), pb('pack2', 'ovair', 'PACK 2', 1080, 530, 'PACK 2'), pb('xbleed', 'ovair', 'XBLEED', 980, 582, 'XBLEED'), pb('bleed1', 'ovair', 'BLEED 1', 880, 620, 'BLEED 1'), pb('bleeda', 'ovair', 'APU BLEED', 940, 620, 'APU BLEED'), pb('bleed2', 'ovair', 'BLEED 2', 1080, 620, 'BLEED 2'),
];
export const OVK = Object.fromEntries(OV.map(o => [o.key, o]));
const ang = o => (i => (i - SEL[o.key][1]) * 48), wire = (...p) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; box(Math.min(a, c), Math.min(b, d), Math.abs(a - c) + 1, Math.abs(b - d) + 1, K2); } }, hole = (x, y) => { disc(x, y + 1, 15, M[1]); arc(x, y, 16, 0, 360, M[5]); }, dead = (x, y, l) => { hole(x, y); knob(x, y, 11, 0); tiny(l, x, y - 25, LAB, 1); };
export function paint() {
  onto(base); clip(0, 0, W, OH); for (let y = 0; y < OH; y++) for (let x = 0; x < W; x++) dot(x, y, M[bayer(x, y) < .2 + Math.min(x, W - x) / 460 ? 1 : 0]); box(228, 0, 904, OH, M[0]);
  for (const { title, b: [x, y, w, h] } of PANELS) { metal(x, y, w, h, 2.8); box(x, y, w, 1, M[5]); box(x, y + h - 1, w, 1, M[1]); for (const [i, j] of [[5, 5], [w - 6, 5], [5, h - 6], [w - 6, h - 6]]) screw(x + i, y + j); tiny(title, x + w / 2, y + 5, LAB, 1); }
  const L = (s, x, y) => tiny(s, x, y, LAB, 1);
  // electrical: sources on top, buses, converters, batteries
  wire([272, 76], [272, 92], [330, 92]); wire([488, 76], [488, 92], [430, 92]); wire([348, 72], [348, 92]); wire([412, 72], [412, 92]); wire([330, 92], [330, 116], [362, 116]); wire([430, 92], [430, 116], [398, 116]); for (const x of [290, 470]) wire([x === 290 ? 330 : 430, 116], [x, 116], [x, 138]); dead(290, 168, 'TRU 1'); dead(380, 168, 'TRU ESS'); dead(470, 168, 'TRU 2'); dead(380, 228, 'DC BUS TIES');
  wire([290, 362], [406, 362]); wire([380, 328], [380, 362]);
  L('EMER STOP', 440, 504); box(424, 516, 32, 26, BLK); rim(424, 516, 32, 26, RED); dead(292, 616, 'WIPER 1'); dead(468, 616, 'WIPER 2');
  for (const x of [556, 804]) { box(x - 16, 92, 32, 24, BLK); rim(x - 16, 92, 32, 24, M[2]); L(x < 600 ? 'CARGO FWD' : 'CARGO AFT', x, 84); } L('TEST', 680, 87);
  for (const [x, l] of [[590, 'TEST'], [680, 'CVR ERASE'], [770, 'HEADSET']]) { L(l, x, 146); box(x - 12, 156, 24, 18, BLK); rim(x - 12, 156, 24, 18, M[2]); } for (const [x, l] of [[580, 'DOME'], [646, 'OVERHEAD'], [714, 'PEDESTAL'], [780, 'CB PANEL']]) dead(x, 246, l); dead(620, 330, 'MASKS'); L('DEPLOYED', 740, 310); box(720, 320, 40, 18, BLK); rim(720, 320, 40, 18, M[2]);
  for (const [x, l] of [[576, 'CAB'], [646, 'RAMP'], [716, 'SELCAL'], [786, 'EMER']]) { L(l, x, 392); box(x - 12, 402, 24, 18, BLK); rim(x - 12, 402, 24, 18, l === 'EMER' ? RED : M[2]); } L('LANDING', 623, 562); L('TAXI', 766, 562); box(566, 568, 114, 1, LAB); box(737, 568, 58, 1, LAB);
  // hydraulics: three systems, two pumps each
  for (const [x, w, l] of [[840, 100, 'SYS 1'], [950, 72, 'SYS 2'], [1028, 96, 'SYS 3']]) { rim(x, 20, w, 152, M[5]); L(l, x + w / 2, 24); } for (const x of [868, 988]) { rim(x - 17, 43, 34, 30, RED); L('SHUTOFF', x, 78); }
  L('DUMP', 960, 212); box(946, 230, 28, 24, BLK); rim(945, 229, 30, 26, RED); dead(1030, 244, 'LFE'); dead(1094, 244, 'CABIN ALT');
  dead(880, 480, 'CKPT'); dead(1080, 480, 'PAX CABIN'); wire([880, 596], [880, 544]); wire([1080, 596], [1080, 544]); wire([880, 582], [964, 582]); wire([996, 582], [1080, 582]); wire([940, 596], [940, 582]); L('C                 H', 880, 498); L('C                 H', 1080, 498);
  for (const o of OV) { const { x, y, kind, label, pos } = o; if (label) L(label, x, kind === 'kn' ? y - 33 : kind === 'fh' ? y - 34 : kind === 'pb' ? y - 20 : y - 24);
    if (kind === 'kn') { hole(x, y); pos.forEach((s, i) => { const d = ang(o)(i), p = at(x, y, 22, d); tiny(s, d < 0 ? p[0] + 1 : d > 0 ? p[0] - 1 : p[0], p[1] - 2, LAB, d < 0 ? 2 : d > 0 ? 0 : 1); }); } else if (kind === 'pb') { box(x - 13, y - 11, 26, 22, BLK); rim(x - 13, y - 11, 26, 22, M[2]); } else if (kind === 'fh') { box(x - 26, y - 20, 52, 40, BLK); rim(x - 26, y - 20, 52, 40, M[5]); L('L', x - 21, y + 12); L('R', x + 22, y + 12); } else { box(x - 6, y - 12, 12, 24, BLK); L('OFF', x, y + 18); } }
  clip(); onto();
}
export function draw(a) {
  top.set(base.subarray(0, W * CEIL)); onto(top); clip(0, 0, W, OH); const s = a.sys, dc = s.pw.dc;
  for (const o of OV) { const { x, y, kind } = o, v = o.v(a);
    if (kind === 'kn') knob(x, y, 11, ang(o)(o.key === 'apu' && s.apu.start ? 1 : v));
    else if (kind === 'pb') { const out = !v && o.key !== 'gpu'; box(x - 12, y - 10, 24, 20, out ? M[2] : rgb(26, 30, 34)); box(x - 12, y - 10, 24, 1, M[3]); if (out && dc) for (let j = 0; j < 5; j++) for (let i = 0; i < 20; i++) if ((i + j) % 6 < 4) dot(x - 10 + i, y + 3 + j, C.white); if (o.key === 'gpu' && dc && (s.gpu || s.pw.plug && !s.apu.avail)) tiny(s.gpu ? 'IN USE' : 'AVAIL', x + .5, y - 4, s.gpu ? C.white : C.green, 1); if (o.key === 'firetest') tiny('TEST', x + .5, y - 2, OFF, 1); }
    else if (kind === 'fh') { const i = +o.key.slice(-1) - 1, hot = dc && (a.fire[i] || s.test > 0), d = a.pulled[i] ? 5 : 0; box(x - 20, y - 14 + d, 40, 22, M[1]); box(x - 20, y - 14 + d, 40, 17, hot ? RED : DRED); box(x - 20, y - 14 + d, 40, 2, hot ? rgb(255, 130, 110) : RED); tiny('FIRE', x + .5, y - 9 + d, hot ? C.white : OFF, 1); if (a.pulled[i]) tiny(a.shot ? 'BTL OFF' : 'PULLED', x, y + 12, C.white, 1); }
    else { box(x - 4, v ? y - 11 : y, 8, 11, K2); box(x - 4, v ? y - 11 : y, 8, 3, C.white); } }
  clip(); onto();
}
