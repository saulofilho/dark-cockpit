// The captain: a photo turned into pixels. Nothing in it is redrawn; only the camera, the cockpit lamps and the title move.
import { rgb, clip, box, rim, text, px, W } from './gfx.js';
import { PW, PH, DOTS } from './photo.js';
export const CW = PW, CH = 168, LONG = 3.4;
const RAW = atob(DOTS), PIC = Uint32Array.from({ length: PW * PH }, (_, i) => rgb(RAW.charCodeAt(i * 3), RAW.charCodeAt(i * 3 + 1), RAW.charCodeAt(i * 3 + 2)));
const INK = rgb(12, 7, 10), PAPER = rgb(255, 236, 206), GOLD = rgb(240, 176, 72), lim = v => Math.max(0, Math.min(1, v)), ease = v => { v = lim(v); return v * v * (3 - 2 * v); };
// where the real lamps are in the picture: x, y, size
const LAMPS = [[229, 0, 5], [240, 31, 6], [245, 0, 6], [264, 27, 4], [271, 195, 8], [290, 194, 9], [272, 214, 8], [290, 213, 8], [237, 214, 8]];
const lamp = LAMPS.flatMap(([x, y, r], i) => { const o = []; for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (j * j + k * k <= r * r && x + k >= 0 && x + k < PW && y + j >= 0 && y + j < PH) o.push([(y + j) * PW + x + k, i]); return o; });
const dim = (c, k) => rgb(Math.round((c & 255) * k), Math.round((c >> 8 & 255) * k), Math.round((c >> 16 & 255) * k)), LIT = lamp.map(([p, i]) => [p, i, PIC[p], dim(PIC[p], .45)]);
export function captain(t, { name = '', title = true, still = false } = {}) {
  clip(0, 0, CW, CH); const pic = PIC.slice(), top = still ? 4 : Math.round((1 - ease(t / 1.5)) * (PH - CH)) + Math.round(ease(t / 1.5) * 4), block = still ? 1 : [24, 16, 10, 6, 4, 3, 2][Math.floor(t / .09)] || 1;
  if (!still) for (const [p, i, on, off] of LIT) pic[p] = Math.sin(t * (2.2 + i % 4 * .9) + i * 2.1) > -.35 ? on : off;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const X = Math.min(PW - 1, x - x % block + (block >> 1)), Y = Math.min(PH - 1, y - y % block + (block >> 1) + top); px[y * W + x] = pic[Math.min(PH - 1, Y) * PW + X]; }
  if (title) sign(name, t, still);
}
// big letters with a hard shadow; under them, the aeroplane of today
function sign(name, t, still) { const x = 241 + Math.round((1 - (still ? 1 : ease((t - .9) / .5))) * 120); ['LEARN', 'TO FLY'].forEach((s, i) => { for (const [o, c] of [[2, INK], [1, INK], [0, PAPER]]) text(s, x + o, 88 + i * 26 + o, c, 1, 3); }); if (!name) return; const v = still ? 1 : ease((t - 1.3) / .5), w = name.length * 6 + 7, l = 241 - (w >> 1); if (v > 0) { box(l, 140, w, 13, INK); rim(l, 140, w, 13, GOLD); text(name.slice(0, Math.round(name.length * v)), l + 4, 143, PAPER); } }
