// The saucer: how it moves, the farm below it, and the eleven-step lesson. No picture here, so a script can fly it. All of it is made up.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = d => ((d + 540) % 360 + 360) % 360 - 180;
const RAD = Math.PI / 180;
export const BARN = { x: 260, z: 900 }, HERD = [[420, 760], [470, 800], [380, 830], [-520, 1500], [-560, 1450], [900, -300]], TOP = 9000, SPEEDS = [0, 60, 150, 400];
// six fingers, so they count in sixes: four signs are enough for every height
export const sixes = (v, n = 4) => { let q = Math.round(clamp(v, 0, 6 ** n - 1)); const out = []; for (let i = 0; i < n; i++) { out.unshift(q % 6); q = Math.floor(q / 6); } return out; };
export const reads = d => d.reduce((s, v) => s * 6 + v, 0), signs = a => sixes(a.h / 10);
export const make = () => ({ t: 0, x: 0, z: 0, h: 0, hdg: 0, gear: 0, lift: 0, turn: 0, core: false, warm: 0, beam: false, blur: false, hide: false, cows: HERD.map(([x, z], i) => ({ i, x, z, y: 0, spin: 0 })), aboard: null, circles: [], seen: 0, photos: 0, watched: false, gone: 0, square: 0, tilt: 0, log: [] });
export const near = a => a.cows.filter(c => c.y === 0 || c.lifting).map(c => ({ c, d: Math.hypot(c.x - a.x, c.z - a.z) })).sort((p, q) => p.d - q.d)[0];
export const speed = a => a.core && a.warm >= 1 ? SPEEDS[a.gear] : 0;
export function act(a, what, how) {
  if (a.gone) return; const live = a.core && a.warm >= 1;
  if (what === 'core') { if (!a.core) { a.core = true; a.log.push('core'); } else if (a.h < 1) { a.core = false; a.warm = 0; } return; } if (!live) return;
  if (what === 'gear') a.gear = a.h > 3 ? clamp(how, 0, 3) : 0;
  else if (what === 'square') { if (a.h > 3) { a.hdg = (a.hdg + how * 90 + 360) % 360; a.square = .5; a.squared = a.gear; a.log.push('square'); } }
  else if (what === 'beam') { if (a.beam) { a.beam = false; return; } a.beam = true; const q = near(a); if (a.aboard === null && q && q.d < 45 && a.h < 220 && a.h > 20) q.c.lifting = true; else if (a.aboard !== null && a.h < 220 && a.h > 20) { const c = a.cows[a.aboard]; Object.assign(c, { x: a.x, z: a.z, y: a.h - 6, sinking: true, lifting: false }); a.aboard = null; } }
  else if (what === 'crop') { if (a.h > 20 && a.h < 700) { a.circles.push({ x: a.x, z: a.z, t: a.t }); if (a.circles.length > 8) a.circles.shift(); } }
  else if (what === 'blur') a.blur = !a.blur; else if (what === 'hide') a.hide = !a.hide;
  else if (what === 'home') { if (a.h > TOP * .66) a.gone = .01; }
}
export function step(a, dt) {
  a.t += dt; if (a.gone) { a.gone += dt; return; } if (a.core) a.warm = Math.min(1, a.warm + dt / 2.5);
  const live = a.core && a.warm >= 1; if (live) { a.h = clamp(a.h + a.lift * dt * (30 + a.h * .55), 0, TOP); if (a.lift < 0 && a.h < 1) a.h = 0; if (a.h < 3) a.gear = 0; if (a.h > 1) a.hdg = (a.hdg + a.turn * 70 * dt + 360) % 360; }
  const v = speed(a); a.x += Math.sin(a.hdg * RAD) * v * dt; a.z += Math.cos(a.hdg * RAD) * v * dt; const d = Math.hypot(a.x, a.z); if (d > 6000) { a.x *= 6000 / d; a.z *= 6000 / d; }
  a.square = Math.max(0, a.square - dt); a.tilt += ((live ? a.turn * 9 : 0) - a.tilt) * Math.min(1, dt * 8);
  for (const c of a.cows) {
    if (c.lifting) { if (!a.beam || a.gear > 1) { c.lifting = false; c.sinking = true; } else { c.y += 16 * dt; c.x += (a.x - c.x) * dt * 2; c.z += (a.z - c.z) * dt * 2; c.spin += dt * 2; if (c.y >= a.h - 5) { c.lifting = false; c.aboard = true; a.aboard = c.i; a.beam = false; } } }
    else if (c.sinking) { c.y = Math.max(0, c.y - (a.beam ? 16 : 24) * dt); c.spin += dt; if (c.y === 0) { c.sinking = false; c.back = !!c.aboard; c.aboard = false; c.spin = 0; a.beam = false; } }
  }
  // the farmer has a camera, and the worst timing in the county
  const see = !a.hide && a.h > 2 && a.h < 500 && Math.hypot(a.x - BARN.x, a.z - BARN.z) < 700; a.watched = see && a.film; if (a.watched) { a.seen += dt; if (a.seen > 4) { a.seen = 0; a.photos++; a.snap = a.t; a.last = a.blur ? 'blurry' : 'sharp'; } }
}
const S = (id, say, why, ok, fly, o = {}) => ({ id, say, why, ok, fly, ...o });
const go = (a, x, z, near) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) / RAD - a.hdg); a.turn = Math.abs(e) > 1 ? clamp(e / 14, -1, 1) : 0; act(a, 'gear', d < near ? 0 : Math.abs(e) > 12 ? 0 : d > 500 ? 2 : 1); return d < near; };
const rise = (a, h) => { a.lift = Math.abs(a.h - h) < 4 ? 0 : clamp((h - a.h) / 25, -1, 1); return Math.abs(a.h - h) < 10; };
export const STEPS = [
  S('core', ['Touch the big orb in the middle. Three fingers, any three.', 'Toque no orbe grande do meio. Três dedos, quaisquer três.'], ['There is no key and no checklist. It wakes up because it likes you.', 'Não tem chave nem lista de verificação. Ele acorda porque gosta de você.'], a => a.warm >= 1, a => { if (!a.core) act(a, 'core'); }),
  S('lift', ['Hold the up arrow on the left, and rise to about 150 metres.', 'Segure a seta de cima, à esquerda, e suba até uns 150 metros.'], ['No runway, no V1, no noise. The cows look up, and go back to eating.', 'Sem pista, sem V1, sem barulho. As vacas olham para cima e voltam a comer.'], a => a.h > 110 && a.h < 215 && !a.lift, a => rise(a, 150)),
  S('signs', ['Read the height. How many metres do the four signs show?', 'Leia a altura. Quantos metros os quatro sinais mostram?'], ['Count the dots. Six fingers, so they count in sixes: each place is worth six of the next. The last one is worth 10 metres.', 'Conte os pontos. Seis dedos, então eles contam de seis em seis: cada casa vale seis da seguinte. A última vale 10 metros.'], null, null, { quiz: a => { const r = reads(signs(a)) * 10, wrong = Number(signs(a).join('')) * 10; return [r, wrong === r ? r + 60 : wrong, r + 360]; } }),
  S('gear', ['Go forward: touch the light with two bars, on the right.', 'Vá para a frente: toque na luz de dois traços, à direita.'], ['From nothing to 540 km/h at once. Your coffee did not move.', 'De zero a 540 km/h na mesma hora. O seu café nem se mexeu.'], a => a.gear === 2, a => act(a, 'gear', 2)),
  S('square', ['Now touch the corner sign: a turn of 90°, without slowing down.', 'Agora toque no sinal do canto: uma curva de 90°, sem perder velocidade.'], ['This is the one that every pilot reports, and nobody believes.', 'É esta que todo piloto conta, e ninguém acredita.'], (a, s) => a.log.length > s.log, (a, s) => { if (a.log.length === s.log) act(a, 'square', 1); }),
  S('map', ['Find a cow. They are the pink dots on the round map. Stop right above one.', 'Ache uma vaca. São os pontos rosa no mapa redondo. Pare bem em cima de uma.'], ['Turn with the arrows or the curved signs. Slow down before you arrive: the bottom light means stop.', 'Vire com as setas ou os sinais curvos. Reduza antes de chegar: a luz de baixo é parar.'], a => { const q = near(a); return q.d < 40 && a.gear === 0 && a.h > 20 && a.h < 220; }, a => { rise(a, 120); const q = near(a); go(a, q.c.x, q.c.z, 24); }, { hold: .5 }),
  S('beam', ['Touch the cone: the beam. Wait for the cow to arrive.', 'Toque no cone: o raio. Espere a vaca chegar.'], ['It does not hurt. She will tell the others, and they will not believe her.', 'Não dói. Ela vai contar para as outras, e ninguém vai acreditar.'], a => a.aboard !== null, a => { a.turn = a.lift = 0; if (!a.beam && a.aboard === null) act(a, 'beam'); }),
  S('crop', ['While she looks around, leave a drawing: touch the rings.', 'Enquanto ela dá uma olhada, deixe um desenho: toque nos anéis.'], ['Nobody at home knows what it means either. It is just polite.', 'Em casa também ninguém sabe o que significa. É só educação.'], (a, s) => a.circles.length && a.circles.at(-1).t >= s.t, (a, s) => { if (!a.circles.length || a.circles.at(-1).t < s.t) act(a, 'crop'); }, { hold: .6 }),
  S('blur', ['The farmer has a camera! Touch the misty eye before the flash.', 'O fazendeiro está com uma câmera! Toque no olho embaçado antes do flash.'], ['Now you know why every photo of you is out of focus.', 'Agora você sabe por que toda foto sua sai fora de foco.'], (a, s) => a.photos > s.photos && a.last === 'blurry', a => { if (!a.blur) act(a, 'blur'); rise(a, 120); if (Math.hypot(a.x - BARN.x, a.z - BARN.z) > 640) go(a, BARN.x, BARN.z, 500); }, { film: true }),
  S('beam', ['Put the cow back: stop, and touch the cone again.', 'Devolva a vaca: pare e toque no cone de novo.'], ['We are explorers, not thieves.', 'Somos exploradores, não ladrões.'], a => a.cows.some(c => c.back), a => { a.turn = 0; act(a, 'gear', 0); if (rise(a, 80) && a.aboard !== null && !a.beam) act(a, 'beam'); }),
  S('home', ['Climb above 6,000 metres and touch the star.', 'Suba acima de 6.000 metros e toque na estrela.'], ['Forty light years. You will be there before the kettle boils.', 'Quarenta anos-luz. Você chega antes de a água ferver.'], a => a.gone > 2.5, a => { if (a.h < 6200) a.lift = 1; else { a.lift = 0; act(a, 'home'); } }),
];
export const mark = a => ({ t: a.t, log: a.log.length, photos: a.photos });
