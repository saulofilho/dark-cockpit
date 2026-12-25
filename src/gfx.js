// A flat picture of 1360 by 985 pixels and the few tools that draw on it.
import { F5, F3 } from './font.js';
export const W = 1360, H = 985;
export const px = new Uint32Array(W * H);
export const rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
export const C = {
  black: rgb(6, 8, 10), white: rgb(236, 238, 232), green: rgb(64, 232, 72), cyan: rgb(56, 208, 248), mag: rgb(248, 104, 240), amber: rgb(255, 160, 32), red: rgb(255, 56, 40), yel: rgb(255, 232, 48),
  grey: rgb(92, 100, 108), tape: rgb(62, 70, 78), sky: rgb(28, 132, 224), earth: rgb(124, 78, 32), dim: rgb(120, 128, 134), lcd: rgb(255, 176, 56), lcd0: rgb(38, 26, 12), hole: rgb(12, 14, 16),
};
let K = [0, 0, W, H], buf = px;
export const clip = (x, y, w, h) => { K = x === undefined ? [0, 0, W, H] : [x, y, x + w, y + h]; };
export const onto = b => { buf = b || px; };
export const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= K[0] && y >= K[1] && x < K[2] && y < K[3]) buf[y * W + x] = c; };
export function box(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); const x1 = Math.min(K[2], x + Math.round(w)), y1 = Math.min(K[3], y + Math.round(h)); for (let j = Math.max(K[1], y); j < y1; j++) buf.fill(c, j * W + Math.max(K[0], x), Math.max(j * W + Math.max(K[0], x), j * W + x1)); }
export const rim = (x, y, w, h, c) => { box(x, y, w, 1, c); box(x, y + h - 1, w, 1, c); box(x, y, 1, h, c); box(x + w - 1, y, 1, h, c); };
export function line(x0, y0, x1, y1, c, on = 0, off = 0) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
  if (dx - dy > 6000) return; for (;;) { if (!on || n % (on + off) < on) dot(x0, y0, c); n++; if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } }
}
export const thick = (x0, y0, x1, y1, c) => { line(x0, y0, x1, y1, c); if (Math.abs(x1 - x0) > Math.abs(y1 - y0)) line(x0, y0 + 1, x1, y1 + 1, c); else line(x0 + 1, y0, x1 + 1, y1, c); };
// angles in degrees, clockwise from straight up
export function arc(x, y, r, a0, a1, c, on = 0, off = 0) { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 57.3 * r * 1.3)); for (let i = 0; i <= n; i++) { if (on && i % (on + off) >= on) continue; const t = (a0 + (a1 - a0) * i / n) / 57.2958; dot(x + Math.sin(t) * r, y - Math.cos(t) * r, c); } }
export const at = (x, y, r, a) => [x + Math.sin(a / 57.2958) * r, y - Math.cos(a / 57.2958) * r];
export function disc(x, y, r, c) { for (let j = -Math.ceil(r); j <= r; j++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - j * j))); if (Math.abs(j) <= r) box(x - w, y + j, w * 2 + 1, 1, c); } }
export function poly(p, c) {
  let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  for (let y = Math.max(K[1], Math.floor(y0)); y <= Math.min(K[3] - 1, Math.ceil(y1)); y++) { const xs = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) box(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1, c); }
}
export const outline = (p, c) => p.forEach((q, i) => { const n = p[(i + 1) % p.length]; line(q[0], q[1], n[0], n[1], c); });
// align: 0 left, 1 centre, 2 right
export function text(s, x, y, c, al = 0, k = 1) {
  s = String(s).toUpperCase(); x = Math.round(x - (s.length * 6 - 1) * k * al / 2); y = Math.round(y);
  for (const ch of s) { if (ch === '°') { rim(x, y, 3, 3, c); dot(x, y, c); } else if (ch !== ' ') { const g = F5[ch.charCodeAt(0) - 32] || F5[31]; for (let i = 0; i < 5; i++) for (let b = g[i], j = 0; b; b >>= 1, j++) if (b & 1) k === 1 ? dot(x + i, y + j, c) : box(x + i * k, y + j * k, k, k, c); } x += 6 * k; } return x;
}
export function tiny(s, x, y, c, al = 0) { s = String(s).toUpperCase(); x = Math.round(x - (s.length * 4 - 1) * al / 2); y = Math.round(y); for (const ch of s) { const g = F3[ch]; if (g) for (let j = 0; j < 5; j++) { const b = +g[j]; if (b & 4) dot(x, y + j, c); if (b & 2) dot(x + 1, y + j, c); if (b & 1) dot(x + 2, y + j, c); } x += 4; } return x; }
export const fit = (s, x, y, w, c) => s.length * 6 - 1 <= w ? text(s, x, y, c, 1) : tiny(s, x, y + 1, c, 1);
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B[(y & 3) * 4 + (x & 3)] + .5) / 16;
