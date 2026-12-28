// The landing, explained: it remembers the last three miles, draws them, and says one thing to try next time.
import { W, C, rgb, onto, clip, box, line, disc, text, bayer, dot } from './gfx.js';
const FT = .3048, NM = 1852, KT = .51444, LINER = ['a320', 'b738', 'e190'], abs = Math.abs, r0 = Math.round;
export const LOW = 1100;                       // feet above the ground where the memory begins
// where the path ends, how steep it is, how high the ground is (metres), the runway, and the speed to hold
export function road(id, P, F) {
  if (F) return { ...road(id, P), aim: F.tdz, len: F.len, half: F.half };
  if (id === 'f14') return { aim: P.AIM, slope: P.SLOPE, base: P.DECK * FT, len: P.LEN, half: 14, sea: true, want: a => P.speeds(a).on };
  if (LINER.includes(id)) return { aim: 300, slope: 3, base: P.FIELD.elev * FT, len: P.FIELD.len, half: 28, liner: true, want: a => { const s = P.speeds(a); return s.vapp ?? s.vref + 5; } };
  return { aim: P.TDZ, slope: P.SLOPE, base: 0, len: P.LEN, half: P.HALF, want: a => P.speeds(a).vapp };
}
// call note() after every step of the simulation. When a landing is finished (stopped, or broken) it gives it back once.
export function recorder(id, P) {
  const own = road(id, P); let R = own, was0 = null, of = null, path = [], film = [], shot = 0, due = 0, vs = 0, alt = 0, t = 0, was = true, down = null, sent = false;
  return a => {
    // over Rio the runway changes: everything is measured from the one in use
    const F = a.field; if (F !== was0) { was0 = F; R = F ? road(id, P, F) : own; path = []; film = []; } const ax = F ? P.along(a) : a.x, ay = F ? P.side(a) : a.y, way = F ? F.hdg : 90, spot = !F || !a.over || abs(ay) < 60 && ax > -300 && ax < R.len + 90;
    if (of !== a) { of = a; path = []; film = []; shot = due = 0; was = !!a.ground; down = null; sent = false; alt = a.alt; t = a.t; vs = 0; return null; }
    if (sent) return null; if (!a.ground && a.t > t) vs = (a.alt - alt) / (a.t - t); alt = a.alt; t = a.t;
    const h = (a.alt - R.base) / FT, d = R.aim - ax, out = () => { sent = true; return { id, ...(F ? { field: { tdz: F.tdz, len: F.len, half: F.half } } : {}), path: spot ? path : [], film: !spot ? [] : film.filter(f => !down || f.t < down.t + 9), down, over: a.over || '', len: R.len, scene: a.id }; };
    if (a.t >= shot || a.over || a.ground && !was) { shot = a.t + .1; if (!down || a.t < down.t + 9.2) film.push({ t: a.t, x: ax, y: ay, z: a.alt - R.base, p: a.pitch, b: (a.bank + 540) % 360 - 180, h: (a.hdg - way + 540) % 360 - 180, v: P.cas(a), w: a.gear > .5, g: !!a.ground }); while (!down && film.length && film[0].t < a.t - 14) film.shift(); }
    if (a.over) { if (!down && was) return null; return out(); }
    if (!a.ground) { if (was) { path = []; down = null; due = 0; } was = false; const off = d < -R.len || d > 4 * NM || h > LOW || abs(ay) > 400 + abs(d) * .4 || abs((a.hdg - way + 540) % 360 - 180) > 60; if (off) path = []; else if (a.t >= due) { due = a.t + .5; if (path.length && d > path[path.length - 1].d + 30) path = []; path.push({ d, h, y: ay, v: P.cas(a), want: R.want(a) }); } return null; }
    if (!was) { was = true; const k = a.touch || a.trap || a.down; down = { t: a.t, fpm: abs(k?.fpm ?? vs / FT * 60), x: ax, y: ay, v: P.cas(a), wire: a.trap?.wire, gear: a.gear }; }
    return down && (R.sea ? a.roll : a.tas / KT) < (R.liner ? 3 : 12) && (a.roll ?? 0) < 3 ? out() : null; };
}
const tilt = (p, R) => Math.atan(p.h * FT / Math.max(p.d, 20)) * 57.2958 - R.slope;
// what to say. Each row: [subject, 0 good / 1 so-so / 2 bad, sentence, advice]
export function judge(q, P) {
  const R = road(q.id, P, q.field), rows = [], D = q.down, add = (k, n, s, tip) => rows.push([NAME[k], n, s, tip, k]), low = q.path.filter(p => p.h < 520 && p.h > (R.sea ? 25 : 60) && p.d > 60);
  if (q.over) add('end', 2, OVER[q.over] || OVER.HARD, TIP[q.over] || TIP.HARD);
  if (D && D.gear < 1) add('end', 2, OVER['GEAR UP'], TIP['GEAR UP']);
  if (low.length > 5) {
    const dv = low.reduce((s, p) => s + p.v - p.want, 0) / low.length, w = r0(low[low.length - 1].want), n = r0(abs(dv)), far = Math.max(...low.map(p => abs(p.v - p.want - dv)));
    if (dv < -4) add('speed', dv < -9 ? 2 : 1, [`${n} kt too slow. The aim was ${w} kt.`, `${n} nós a menos. O alvo era ${w} kt.`], TIP.slow); else if (dv > (R.liner ? 12 : 8)) add('speed', dv > 18 ? 2 : 1, [`${n} kt too fast. The aim was ${w} kt.`, `${n} nós a mais. O alvo era ${w} kt.`], TIP.fast);
    else if (far > 12) add('speed', 1, [`Close to ${w} kt, but it jumped up to ${r0(far)} kt around it.`, `Perto de ${w} kt, mas oscilou até ${r0(far)} nós.`], TIP.jumpy); else add('speed', 0, [`Steady, close to ${w} kt.`, `Firme, perto de ${w} kt.`]);
    const e = low.filter(p => p.h > 90 || R.sea).map(p => tilt(p, R)), m = e.reduce((s, v) => s + v, 0) / (e.length || 1), z = Math.max(0, ...e.map(v => abs(v - m)));
    if (m > .45) add('path', m > 1 ? 2 : 1, ['Above the path most of the time.', 'Acima da rampa quase o tempo todo.'], TIP.high); else if (m < -.45) add('path', m < -.9 ? 2 : 1, ['Below the path most of the time.', 'Abaixo da rampa quase o tempo todo.'], TIP.under); else if (z > .9) add('path', 1, ['Around the path, but crossing it up and down.', 'Em volta da rampa, mas cruzando para cima e para baixo.'], TIP.wave); else add('path', 0, ['On the path.', 'Na rampa.']);
  }
  if (D && !q.over) {
    const f = r0(D.fpm), S = [`${f} ft a minute.`, `${f} pés por minuto.`], say = (en, pt) => [S[0] + ' ' + en, S[1] + ' ' + pt];
    if (R.sea) { f > 950 ? add('touch', 2, say('Too hard, even for a ship.', 'Duro demais, mesmo para um navio.'), TIP.ship) : add('touch', 0, say('Firm, as it should be on a ship.', 'Firme, como deve ser num navio.')); if (D.wire) add('place', D.wire === 1 ? 1 : 0, [`Wire ${D.wire} of 4.` + (D.wire === 3 ? ' The best one.' : ''), `Cabo ${D.wire} de 4.` + (D.wire === 3 ? ' O melhor.' : '')], TIP.wire); }
    else {
      f < 300 ? add('touch', 0, say('Soft.', 'Suave.')) : f < 480 ? add('touch', 0, say('Normal.', 'Normal.')) : f < 700 ? add('touch', 1, say('Firm.', 'Firme.'), TIP.firm) : add('touch', 2, say('Hard.', 'Duro.'), TIP.firm);
      const x = r0(D.x / 10) * 10, off = abs(D.y) > R.half || D.x < 0 || D.x > R.len; if (off) add('place', 2, ['Outside the runway.', 'Fora da pista.'], abs(D.y) > R.half ? TIP.side : TIP.short); else if (D.x > R.len * .4) add('place', D.x > R.len * .55 ? 2 : 1, [`${x} m from the start of the runway: late.`, `A ${x} m do começo da pista: tarde.`], TIP.long); else add('place', 0, [`${x} m from the start of the runway.`, `A ${x} m do começo da pista.`]);
      if (!off) { const y = r0(abs(D.y)); add('line', y > 12 ? 2 : y > 6 ? 1 : 0, y < 2 ? ['On the centre line.', 'No eixo da pista.'] : [`${y} m ${D.y < 0 ? 'right' : 'left'} of the centre line.`, `${y} m à ${D.y < 0 ? 'direita' : 'esquerda'} do eixo.`], TIP.side); }
    }
  }
  const worst = rows.reduce((b, r) => r[1] > (b?.[1] ?? 0) ? r : b, null); return { rows, tip: worst ? worst[3] : TIP.good, good: !worst };
}
const NAME = { end: ['The end', 'O fim'], speed: ['Speed', 'Velocidade'], path: ['Path', 'Rampa'], touch: ['Touch', 'Toque'], place: ['Where', 'Onde'], line: ['Side', 'Lado'] };
const OUT = [['It came down outside the runway.', 'Desceu fora da pista.'], ['Look at where the small circle or the path points. If it is not the runway below 500 ft, go around: full power, nose up.', 'Veja para onde a trajetória aponta. Se abaixo de 500 pés não for a pista, arremeta: potência toda, nariz para cima.']];
const OVER = { TREES: OUT[0], FIELDS: OUT[0], HILL: ['It hit a hill.', 'Bateu num morro.'], CITY: ['It came down on the city.', 'Caiu sobre a cidade.'], WATER: ['It went into the sea.', 'Caiu no mar.'], RAMP: ['It hit the back of the ship, below the deck.', 'Bateu na traseira do navio, abaixo do convés.'], 'GEAR UP': ['The wheels were not down.', 'As rodas não estavam embaixo.'], HARD: ['It hit the ground too hard.', 'Bateu forte demais no chão.'] };
const TIP = {
  TREES: OUT[1], FIELDS: OUT[1], CITY: OUT[1], HILL: ['The highest hill here is 3,400 ft. Stay above that until you can see the runway, and turn away early when PULL UP sounds.', 'O morro mais alto daqui tem 3.400 pés. Fique acima disso até ver a pista, e saia cedo quando ouvir PULL UP.'], WATER: ['Low over the sea, watch the height before anything else. Power first, then the nose.', 'Baixo sobre o mar, olhe a altura antes de tudo. Primeiro a potência, depois o nariz.'], RAMP: ['Never let the ball go low close to the ship. Add power early, a little at a time.', 'Nunca deixe a bola baixar perto do navio. Some potência cedo, um pouco por vez.'], 'GEAR UP': ['Before 1,000 ft, say it aloud: wheels down, and look for the green lights.', 'Antes de 1.000 pés, diga em voz alta: rodas embaixo, e procure as luzes verdes.'], HARD: ['Start to raise the nose gently close to the ground, and arrive on the path instead of diving at the runway.', 'Perto do chão, comece a levantar o nariz de leve, e chegue pela rampa em vez de mergulhar na pista.'],
  slow: ['Add a little power as soon as the speed starts to drop. Do not wait for the number to go red.', 'Some um pouco de potência assim que a velocidade começar a cair. Não espere o número ficar vermelho.'], fast: ['Take the power back earlier. Speed goes away slowly, more so with the nose down.', 'Reduza a potência mais cedo. A velocidade demora a cair, ainda mais com o nariz para baixo.'], jumpy: ['Make smaller changes of power, and wait a few seconds after each one.', 'Mude a potência aos poucos e espere uns segundos depois de cada mudança.'],
  high: ['Start down earlier. Remember 300 ft for each mile that is left.', 'Comece a descer antes. Lembre: 300 pés para cada milha que falta.'], under: ['When you are low, stop going down for a moment and let the path come to you.', 'Se estiver baixo, pare de descer por um momento e deixe a rampa chegar até você.'], wave: ['You are chasing the path. Correct half of what you see, then wait.', 'Você está perseguindo a rampa. Corrija metade do que vê, e espere.'],
  firm: ['Raise the nose a little sooner, near 30 ft, and look at the far end of the runway.', 'Levante o nariz um pouco antes, perto de 30 pés, e olhe para o fim da pista.'], ship: ['Keep the same path until the deck. Do not push the nose down at the end.', 'Mantenha a mesma rampa até o convés. Não empurre o nariz no final.'], wire: ['The first wire is close to the edge. Keep the ball a little higher at the end.', 'O primeiro cabo fica perto da borda. Mantenha a bola um pouco mais alta no final.'], short: ['Add power earlier when you are low. The runway starts at the green lamps.', 'Some potência antes quando estiver baixo. A pista começa nas luzes verdes.'],
  long: ['If it floats, you were fast or high. Past the first third of the runway, going around is the right answer.', 'Se o avião flutua, você veio rápido ou alto. Passado o primeiro terço da pista, arremeter é a resposta certa.'], side: ['Point at the centre line early, with small turns. Wind from the side needs the nose a little into it.', 'Mire no eixo cedo, com curvas pequenas. Vento de lado pede o nariz um pouco contra ele.'], good: ['Nothing to correct. Try it again with other weather.', 'Nada a corrigir. Tente de novo com outro tempo.'],
};
// ---- the drawing: height, speed, and where it touched
export const DW = 320, DH = 196, SHADE = [C.green, C.amber, C.red];
const NIGHT = rgb(14, 20, 30), GRID = rgb(38, 48, 62), INK = rgb(150, 164, 176), LAND = rgb(44, 58, 40), SEA = rgb(26, 48, 70), TAR = rgb(58, 62, 68);
export function draw(q, P, L) {
  const R = road(q.id, P, q.field), b = new Uint32Array(W * DH).fill(NIGHT), o = new Uint32Array(DW * DH), far = Math.max(1, Math.min(3, Math.ceil((q.path[0]?.d || NM) / NM))), X = d => 292 - d / NM / far * 262, top = far * 330, Y = h => 100 - Math.min(1.05, h / top) * 80; onto(b); clip(0, 0, DW, DH);
  text(['HEIGHT', 'ALTURA'][L], 6, 5, INK); text('FT', 6, 17, INK); for (let m = 1; m <= far; m++) { box(X(m * NM), 14, 1, 86, GRID); text(m + ' NM', X(m * NM) + 3, 90, INK); } for (let h = 300; h < top; h += 300) { for (let x = 26; x < 314; x += 4) dot(x, Y(h), GRID); text(h, 296, Y(h) - 9, INK); }
  box(0, 101, DW, 9, R.sea ? SEA : LAND); box(R.sea ? X(R.aim) : X(R.aim), 101, 30, 3, C.white); const hOf = d => Math.tan(R.slope / 57.2958) * d / FT; for (let i = 0; i < 262; i += 6) { const d = i / 262 * far * NM; line(X(d), Y(hOf(d)), X(d) - 3, Y(hOf(d + far * NM / 87)), INK); }
  const bad = p => { const e = abs(tilt(p, R)); return p.d < 250 || p.h < 60 && p.d < 900 ? 0 : e > 1 ? 2 : e > .5 ? 1 : 0; }; q.path.forEach((p, i) => { const n = q.path[i + 1]; if (!n || p.d > far * NM) return; const c = SHADE[bad(p)]; line(X(p.d), Y(p.h), X(n.d), Y(n.h), c); line(X(p.d), Y(p.h) - 1, X(n.d), Y(n.h) - 1, c); });
  if (q.over) { const p = q.path[q.path.length - 1]; if (p) { const x = X(p.d), y = Math.min(98, Y(p.h)); for (const s of [-1, 1]) { line(x - 4, y - 4 * s, x + 4, y + 4 * s, C.red); line(x - 3, y - 4 * s, x + 5, y + 4 * s, C.red); } } }
  // the speed, around the one to hold
  text(['SPEED', 'VELOCIDADE'][L], 6, 114, INK); const V = v => 138 - Math.max(-1, Math.min(1, v / 30)) * 14; for (let y = r0(V(R.liner ? 12 : 8)); y <= V(-4); y++) for (let x = 30; x < 292; x++) if (bayer(x, y) < .4) dot(x, y, rgb(34, 84, 52)); for (let x = 30; x < 292; x += 5) dot(x, V(0), INK); const w = q.path[q.path.length - 1]; if (w) text(r0(w.want), 296, V(0) - 3, INK);
  q.path.forEach((p, i) => { const n = q.path[i + 1], e = p.v - p.want; if (n && p.d < far * NM) { const c = SHADE[p.h < 60 && p.d < 900 ? 0 : e < -9 || e > 18 ? 2 : e < -4 || e > (R.liner ? 12 : 8) ? 1 : 0]; line(X(p.d), V(e), X(n.d), V(n.v - n.want), c); line(X(p.d), V(e) + 1, X(n.d), V(n.v - n.want) + 1, c); } });
  // the runway from above
  box(0, 158, DW, 38, R.sea ? SEA : LAND); box(20, 164, 280, 26, TAR); for (let x = 30; x < 296; x += 14) box(x, 176, 7, 2, INK); if (R.sea) for (const k of P.WIRES) box(20 + k / R.len * 280, 165, 1, 24, C.white); else { for (let k = 0; k < 6; k++) box(23, 166 + k * 4, 5, 2, C.white); for (const y of [168, 184]) box(20 + R.aim / R.len * 280, y, 12, 3, C.white); }
  if (q.down) { const x = Math.max(4, Math.min(314, 20 + q.down.x / R.len * 280)), y = Math.max(161, Math.min(193, 177 - q.down.y / R.half * 13)); disc(x, y, 5, NIGHT); disc(x, y, 4, C.yel); disc(x, y, 1, NIGHT); }
  onto(); clip(); for (let y = 0; y < DH; y++) o.set(b.subarray(y * W, y * W + DW), y * DW); return { w: DW, h: DH, o };
}
