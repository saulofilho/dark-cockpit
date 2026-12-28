// Rio de Janeiro for the whole cockpit: the sheet of the map (chart/land.js) as ground, and its two airports, each with two ways in.
// Heights here start at the runways, four metres above the sea.
import { RUNWAYS, PLACES, K, floor, kindAt, ready } from '../chart/land.js';
const RAD = Math.PI / 180, SEA = 4, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = d => ((d + 540) % 360 + 360) % 360 - 180;
export const ENDS = RUNWAYS.flatMap(r => [1, -1].map(s => { const hdg = (r.hdg + (s < 0 ? 180 : 0)) % 360, ux = Math.sin(hdg * RAD), uy = Math.cos(hdg * RAD); return { id: r.id + String(Math.round(hdg / 10)).padStart(2, '0'), airport: r.id, name: r.name, hdg, ux, uy, x: r.x - ux * r.len / 2, y: r.y - uy * r.len / 2, len: r.len, half: r.half, tdz: r.len < 2000 ? 200 : 300 }; }));
export const end = id => ENDS.find(e => e.id === id);
export const along = (a, f) => (a.x - f.x) * f.ux + (a.y - f.y) * f.uy, side = (a, f) => (a.y - f.y) * f.ux - (a.x - f.x) * f.uy;   // side: to the left
export const ground = (x, y) => floor(x, y) - SEA;
const place = id => PLACES.find(p => p.id === id), G10 = ENDS.find(e => e.airport === 'gig' && e.hdg < 180), S20 = ENDS.find(e => e.airport === 'sdu' && e.hdg > 180);
// 01 Sugarloaf, 02 the Christ, 03 the line into Galeão, 00 Santos Dumont, 04 Galeão
export const ROUTE = [['01', place('sugar')], ['02', place('cristo')], ['03', { x: G10.x - G10.ux * 9000, y: G10.y - G10.uy * 9000 }], ['00', S20], ['04', G10]].map(([id, p]) => ({ id, x: p.x, y: p.y }));
export function start(a, id) { ready(); const f = end(id); Object.assign(a, { map: true, field: f, x: f.x + f.ux * 60, y: f.y + f.uy * 60, hdg: f.hdg, hdgBug: f.hdg, crs: f.hdg, route: ROUTE, wp: 0, floor: 0 }); }
// the runway you are coming to: the one in front of you, or else the closest
export function choose(a) {
  let best = null, n = 1e9; for (const f of ENDS) { const d = f.tdz - along(a, f), off = Math.abs(wrap(a.hdg - f.hdg)), y = Math.abs(side(a, f)), v = d > 5 && d < 33000 && off < 90 && y < (d + f.len) * .45 ? Math.atan(y / d) / RAD + off * .25 + d / 6000 : 500 + Math.hypot(a.x - f.x, a.y - f.y) / 100 + off; if (v < n) { n = v; best = f; } } return best;
}
// what was hit
export const hit = a => { const k = kindAt(a.x, a.y), h = ground(a.x, a.y); return k === K.SEA || k === K.SHOAL || k === K.VOID ? 'WATER' : k === K.TOWER || k === K.BRIDGE || k === K.HOUSES || k === K.BLOCK ? 'CITY' : h > 20 ? 'HILL' : 'FIELDS'; };
// is there something higher than us in the next eight seconds
export const ahead = (a, g, climb) => { for (let t = 1; t <= 8; t++) if (ground(a.x + g.vx * t, a.y + g.vy * t) > Math.max(12, a.alt + climb * t)) return true; return false; };
export const outside = a => kindAt(a.x, a.y) === K.VOID;
const T = { ahead: ['ahead', 'em frente'], right: ['to the right', 'à direita'], left: ['to the left', 'à esquerda'], back: ['behind', 'atrás'], out: ['The map ends here. Turn back.', 'O mapa acaba aqui. Volte.'], near: ['Closest', 'Mais perto'] };
export function sights(a, L) {
  const say = (n, x, y) => { const dx = x - a.x, dy = y - a.y, b = wrap(Math.atan2(dx, dy) / RAD - a.hdg), k = (Math.hypot(dx, dy) / 1000).toFixed(1); return `${n}: ${L ? k.replace('.', ',') : k} km ${T[Math.abs(b) < 20 ? 'ahead' : Math.abs(b) > 140 ? 'back' : b > 0 ? 'right' : 'left'][L]}`; };
  const p = [...PLACES].sort((q, r) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(r.x - a.x, r.y - a.y))[0]; return [outside(a) && T.out[L], `${T.near[L]}: ${say(p.name[L], p.x, p.y)}`, ...RUNWAYS.map(r => say(r.name, r.x, r.y))].filter(Boolean).join(' · ');
}
