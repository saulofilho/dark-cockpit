// From fingers to the stick. A key is all or nothing, and a real stick is not: a held key starts soft and grows,
// a short tap is a small correction, and the pad is finer near its middle.
export const SOFT = .16, GROW = 1.5, BACK = 7;
export const ease = (v, to, dt) => to === 0 || v * to < 0 ? (Math.abs(v) <= BACK * dt ? (to ? to * SOFT : 0) : v - Math.sign(v) * BACK * dt) : Math.abs(v) < SOFT ? to * SOFT : Math.sign(to) * Math.min(Math.abs(to), Math.abs(v) + GROW * dt);
export const fine = v => Math.sign(v) * Math.abs(v) ** 1.6;
