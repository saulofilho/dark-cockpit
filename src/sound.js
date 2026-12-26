// Engines, air, chimes and a voice. Every sound is made on the spot; the voice is the one of your system.
// each aircraft brings its own ears: what it announces, and how
let kit, ears; export const use = k => { kit = k; ears = k.newEars(); };
let on = true, ctx = null, bus, bed, nodes, voice = null, alarmAt = 0; const speech = globalThis.speechSynthesis;
export const isOn = () => on;
export const set = v => { on = v; if (bus) bus.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, .05); if (!v) speech?.cancel(); };
// browsers allow sound only after a click or a key
export function wake() { if (!on) return; if (!ctx) { ctx = new AudioContext(); build(ctx); } if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); }
export function rest(hidden) { if (!ctx) return; if (hidden) { speech?.cancel(); ctx.suspend(); } else if (on) ctx.resume(); }
export function build(c) {
  ctx = c; const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; bus = c.createGain(); bus.gain.value = on ? 1 : 0; bus.connect(lim).connect(c.destination); bed = c.createGain(); bed.gain.value = 0; bed.connect(bus);
  const buf = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const pan = v => { const p = c.createStereoPanner(); p.pan.value = v; p.connect(bed); return p; };
  const noise = (type, f, q, to) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(to); s.start(0, Math.random() * 4); return { g: g.gain, f: b.frequency }; };
  const tone = (type, f, to) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.value = 0; o.connect(g).connect(to); o.start(); return { g: g.gain, f: o.frequency }; };
  nodes = { buf, bed, eng: [-.55, .55].map((v, i) => { const p = pan(v); return { roar: noise('lowpass', 200, .5, p), buzz: tone('sawtooth', 60, lowpass(c, 420, p)), whine: tone('sine', 900 + i * 7, p) }; }), wind: noise('bandpass', 900, .4, bed), rumble: noise('lowpass', 120, .7, bed), rev: noise('bandpass', 420, .5, bed), apu: tone('triangle', 400, bed), air: noise('bandpass', 2400, .5, bed), fans: tone('sine', 398, bed) };
  return nodes;
}
const lowpass = (c, f, to) => { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.connect(to); return b; };
export function level(m, t = ctx.currentTime, lag = .12) {
  const put = (n, v, f) => { n.g.setTargetAtTime(v, t, lag); if (f) n.f.setTargetAtTime(f, t, lag); };
  m.eng.forEach((e, i) => { const n = nodes.eng[i], k = i ? 1.006 : 1; put(n.roar, .02 * e.core + .3 * e.fan ** 1.7, 120 + 520 * e.fan); put(n.buzz, .05 * e.fan ** 2, (28 + 92 * e.fan) * k); put(n.whine, .010 * e.core * (1 - .55 * e.fan), (300 + 2100 * e.core) * k); });
  put(nodes.wind, .16 * m.wind, 500 + 900 * m.wind); put(nodes.rumble, .5 * m.gear + .22 * m.brakes, 90 + 90 * m.brakes); put(nodes.rev, .35 * m.rev); put(nodes.apu, .006 * m.apu, 120 + 460 * m.apu); put(nodes.air, .012 * m.air); put(nodes.fans, .002 * m.fans);
}
// ---- short sounds
const bell = (f, at, len, v) => { for (const [k, w] of [[1, 1], [2.01, .35], [3.02, .12]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * w, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(bus); o.start(at); o.stop(at + len + .02); } };
const horn = (f, at, len, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .01); g.gain.setValueAtTime(v, at + len - .02); g.gain.linearRampToValueAtTime(0, at + len); o.connect(g).connect(lowpass(ctx, 2600, bus)); o.start(at); o.stop(at + len + .02); };
const burst = (at, len, f, v) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nodes.buf; b.type = 'lowpass'; b.frequency.value = f; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(b).connect(g).connect(bus); s.start(at, Math.random() * 3); s.stop(at + len + .02); };
export const FX = {
  chime: at => bell(880, at, 1.1, .3), red: at => bell(1050, at, .32, .3), ding: at => { bell(587, at, 1.2, .14); },
  charge: at => [784, 988, 1175, 988, 1175].forEach((f, i) => horn(f, at + i * .13, .12, .1)), chord: at => [523, 659, 784].forEach(f => horn(f, at, 1.4, .05)),
  // the 737: altitude tone, and one sound for each kind of trouble
  tone: at => horn(660, at, 1, .09), shaker: at => { burst(at, .05, 320, 2); burst(at, .025, 1500, .7); }, clacker: at => { burst(at, .025, 3000, .7); bell(1900, at, .06, .3); }, bell: at => bell(1240, at, .16, .22), horn: at => horn(330, at, .22, .09), steady: at => horn(300, at, .26, .08), wailer: at => { for (let i = 0; i < 6; i++) horn(520 + i * 70, at + i * .06, .07, .07); },
  thud: (at, v = 1) => { burst(at, .35, 220, 2.6 * v); burst(at + .02, .14, 900, .9 * v); }, click: at => burst(at, .025, 3800, .12),
};
export const click = () => { wake(); if (on && ctx?.state === 'running') FX.click(ctx.currentTime); };
// ---- the voice
const pickVoice = () => { const v = speech.getVoices().filter(x => /^en/i.test(x.lang)); return v.find(x => x.localService && /daniel|george|ryan|arthur/i.test(x.name)) || v.find(x => x.localService && /GB/i.test(x.lang)) || v.find(x => x.localService) || null; };
// some browsers accept the words and say nothing: then two short pips call the eye to the caption
const pips = () => { if (on && ctx.state === 'running') for (const k of [0, .11]) bell(1320, ctx.currentTime + .01 + k, .09, .16); };
function say(s) {
  voice ||= speech && pickVoice(); if (!voice) return pips(); if (speech.speaking || speech.pending) speech.cancel();
  const u = new SpeechSynthesisUtterance(kit.SPOKEN[s] || s.toLowerCase()); let began = false; u.voice = voice; u.lang = voice.lang; u.rate = 1.15; u.pitch = .85; ducked = ctx.currentTime + 2;
  u.onstart = () => { began = true; }; u.onend = u.onerror = e => { if (current !== u) return; ducked = 0; if (!began && !/interrupted|canceled/.test(e.error || '')) pips(); }; current = u; speech.speak(u);
}
let current = null;
let ducked = 0;
export const ALARM = { red: ['red', .34], shaker: ['shaker', .055], clacker: ['clacker', .1], bell: ['bell', .1], horn: ['horn', .4], steady: ['steady', .24], wailer: ['wailer', .42] };
// called with every picture; `live` is false when the aeroplane is stopped or a test is on
export function hear(a, live) {
  const now = performance.now() / 1000, { events, alarm } = kit.listen(ears, a, now); if (!ctx || ctx.state !== 'running' || !on) return; const t = ctx.currentTime;
  bed.gain.setTargetAtTime(!live ? 0 : t < ducked ? .45 : 1, t, .1); level(kit.mix(a)); if (!live) { alarmAt = 0; return; }
  for (const [k, v] of events) k === 'say' ? say(v) : FX[k](t + .01, v);
  if (!alarm) alarmAt = 0; else { if (alarmAt < t) alarmAt = t + .02; while (alarmAt < t + .12) { const [f, gap] = ALARM[alarm] || ALARM.red; FX[f](alarmAt); alarmAt += gap; } }
}
