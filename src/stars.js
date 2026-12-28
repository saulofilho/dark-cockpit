// What is kept of a mission: the most stars, and with the same stars the best number.
export function keep(all, id, r) { const o = all[id]; if (!r.stars || o && (o.s > r.stars || o.s === r.stars && (r.less || r.n === undefined ? o.n <= r.n : o.n >= r.n))) return all; return { ...all, [id]: { s: r.stars, n: r.n } }; }
export const parse = s => { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
