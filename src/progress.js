// The notebook: what is kept of each landing flown by hand, and what a row of them says. Nothing leaves this browser.
export const MAX = 200, PARTS = ['speed', 'path', 'touch', 'place', 'line'], WORTH = [100, 60, 20];
export const PART = { speed: ['Speed', 'Velocidade'], path: ['Path', 'Rampa'], touch: ['Touch', 'Toque'], place: ['Where it touched', 'Ponto do toque'], line: ['Centre line', 'Eixo da pista'], end: ['Ended badly', 'Terminou mal'] };
// from the explained landing (debrief.js) to one line of the notebook. 0 to 100 points; one that ended badly is worth nothing
export function entry(q, told, { w = 'fair', d = new Date().toISOString().slice(0, 10) } = {}) {
  const m = {}; for (const r of told.rows) if (PARTS.includes(r[4])) m[r[4]] = r[1]; const v = Object.values(m), bad = told.rows.some(r => r[4] === 'end' && r[1] === 2);
  return { d, p: q.id, w, m, f: Math.round(q.down?.fpm || 0), s: bad || !v.length ? 0 : Math.round(v.reduce((n, k) => n + WORTH[k], 0) / v.length), ...(bad ? { x: 1 } : {}) };
}
export const add = (list, e) => [...list, e].slice(-MAX);
export const read = s => { try { const v = JSON.parse(s); return Array.isArray(v) ? v.filter(e => e && typeof e.s === 'number' && e.m && e.p) : []; } catch { return []; } };
const mean = l => l.reduce((n, e) => n + e.s, 0) / l.length;
// the last five against the five before them, and the part that goes wrong most often in the last ten
export function sum(list) {
  const n = list.length; if (!n) return { n }; const last = list.slice(-5), prev = list.slice(-10, -5), ten = list.slice(-10), now = Math.round(mean(last)), then = prev.length > 1 ? Math.round(mean(prev)) : null;
  const parts = [...PARTS, 'end'].map(k => { const seen = k === 'end' ? ten : ten.filter(e => k in e.m), c = [0, 0, 0]; seen.forEach(e => c[k === 'end' ? e.x ? 2 : 0 : e.m[k]]++); return { k, of: seen.length, c, weight: c[1] + c[2] * 2 }; }), worst = parts.filter(q => q.c[1] + q.c[2] >= 2).sort((a, b) => b.weight - a.weight)[0] || null;
  return { n, now, then, trend: then === null ? 0 : now - then > 5 ? 1 : now - then < -5 ? -1 : 0, best: Math.max(...list.map(e => e.s)), parts, worst };
}
// which lesson to take again: the course in the A-29 teaches every one of these
export const LESSON = { speed: 'speeds', path: 'coming', touch: 'coming', place: 'again', line: 'side', end: 'again' };
export const SAY = {
  title: ['Your notebook', 'O seu caderno'], few: ['Land a few more times and the notebook will say whether you are getting better.', 'Pouse mais algumas vezes e o caderno dirá se você está melhorando.'], up: ['You are getting better: the last five landings were worth {a} points on average, against {b} before.', 'Você está melhorando: os últimos cinco pousos valeram {a} pontos em média, contra {b} antes.'], same: ['Steady: the last five landings were worth {a} points on average, against {b} before.', 'Estável: os últimos cinco pousos valeram {a} pontos em média, contra {b} antes.'], down: ['The last five were worth {a} points on average, against {b} before. Go back to calm air for a while.', 'Os últimos cinco valeram {a} pontos em média, contra {b} antes. Volte ao tempo calmo por um tempo.'],
  worst: ['What repeats most: {k}, in {n} of the last {t}.', 'O que mais se repete: {k}, em {n} dos últimos {t}.'], clean: ['No fault repeats itself in the last ten.', 'Nenhuma falha se repete nos últimos dez.'], lesson: ['Take the lesson again', 'Refazer a lição'],
};
export const fill = (s, v) => s.replace(/\{(\w)\}/g, (_, k) => v[k]);
export function words(list, L) { const q = sum(list); if (!q.n) return null; const v = { a: q.now, b: q.then }; return { q, trend: q.then === null ? SAY.few[L] : fill(SAY[q.trend > 0 ? 'up' : q.trend < 0 ? 'down' : 'same'][L], v), worst: q.worst ? fill(SAY.worst[L], { k: PART[q.worst.k][L].toLowerCase(), n: q.worst.c[1] + q.worst.c[2], t: q.worst.of }) : q.n > 4 ? SAY.clean[L] : '' }; }
// the drawing: one column for each landing, taller is better, and a line for the average of five
export const PW = 320, PH = 110; const rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0, BACK = rgb(14, 20, 30), GRID = rgb(38, 48, 62), GOOD = rgb(64, 232, 72), FAIR = rgb(255, 160, 32), POOR = rgb(255, 90, 72), WHITE = rgb(233, 236, 230);
export function chart(list) {
  const o = new Uint32Array(PW * PH).fill(BACK), box = (x, y, w, h, c) => { for (let j = Math.max(0, y); j < Math.min(PH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(PW, x + w); i++) o[j * PW + i] = c; }, Y = s => 100 - Math.round(s * .9), l = list.slice(-30), step = 10, x0 = 10, from = list.length - l.length;
  for (const s of [0, 50, 100]) for (let x = 4; x < PW - 4; x += s ? 3 : 1) o[Y(s) * PW + x] = GRID; l.forEach((e, i) => { const x = x0 + i * step, c = e.s >= 80 ? GOOD : e.s >= 50 ? FAIR : POOR, h = 100 - Y(e.s); if (e.x) for (let k = -3; k <= 3; k++) { box(x + 3 + k, 94 + k, 2, 1, POOR); box(x + 3 + k, 94 - k, 2, 1, POOR); } else for (let j = 0; j < h; j++) for (let k = 0; k < 7; k++) if (j < 2 || j >= h - 2 || k === 0 || k === 6 || (j + k & 1)) o[(99 - (h - 1 - j)) * PW + x + k] = c; });
  let was = null; l.forEach((_, i) => { const n = from + i + 1; if (n < 5) { was = null; return; } const y = Y(mean(list.slice(n - 5, n))), x = x0 + i * step + 3; if (was) { const [a, b] = was; for (let k = 0; k <= step; k++) box(a + k, Math.round(b + (y - b) * k / step), 1, 2, WHITE); } was = [x, y]; }); return { w: PW, h: PH, o };
}
