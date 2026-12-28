// A video-game controller as a stick. Pure except for read(): the rest can be tested without one.
// Left stick flies (pull towards you to raise the nose), right trigger adds power, left trigger takes it away.
import { fine } from './touch.js';
export const DEAD = .12, NAMES = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, start: 9, up: 12, down: 13 };
const soft = v => { const m = Math.abs(v); return m < DEAD ? 0 : fine(Math.sign(v) * Math.min(1, (m - DEAD) / (1 - DEAD - .03))); };
export function decode(pad, was = {}) {
  const v = k => { const b = pad.buttons[NAMES[k]]; return b ? Math.max(b.value || 0, b.pressed ? 1 : 0) : 0; }, now = {}, hit = {}; for (const k in NAMES) { now[k] = v(k) > .5; hit[k] = now[k] && !was[k]; }
  const std = pad.mapping === 'standard', up = std ? v('rt') || +now.up : 0, dn = std ? v('lt') || +now.down : 0;
  return { x: soft(pad.axes[0] || 0), y: soft(pad.axes[1] || 0), power: up > .08 || dn > .08 ? up - dn : 0, brake: now.a, now, hit: std ? hit : { a: hit.a, b: hit.b } };
}
let was = {}, id = null;
export function read() { if (!navigator.getGamepads) return null; let p = null; try { for (const q of navigator.getGamepads()) if (q && q.connected && q.axes.length > 1 && (!p || q.mapping === 'standard' && p.mapping !== 'standard')) p = q; } catch { return null; } if (!p) { was = {}; id = null; return null; } if (id !== p.id + p.index) { id = p.id + p.index; was = Object.fromEntries(Object.keys(NAMES).map(k => [k, true])); } const d = decode(p, was); was = d.now; return d; }
// the levers of a cockpit: they stop at each notch until the trigger is let go, as a hand would feel it
export function lever(at, power, dt, stops, st) { if (!power) { st.lock = null; return at; } const s = Math.sign(power); if (st.lock === s) return at; const to = at + power * 32 * dt, wall = stops.filter(v => s > 0 ? v > at + .01 && v <= to : v < at - .01 && v >= to).sort((a, b) => s * (a - b))[0]; if (wall !== undefined) { st.lock = s; return wall; } st.lock = null; return to; }
