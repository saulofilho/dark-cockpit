// Goes through every step of the guide on the screen it is opened on: is the marked control there, is it big enough for a finger, are the words in view?
// In the page's console: (await import('/tools/fits.js')).report()
export async function report(finger = 26) {
  while (!window.cockpit) await new Promise(r => setTimeout(r, 50));
  const C = window.cockpit, { ONE } = (await import(C.PLANE === 'a320' ? '../src/a320.js' : `../src/${C.PLANE}/kit.js`)).default.H, stage = document.querySelector('#stage'), out = { plane: C.PLANE, steps: 0, small: [], hidden: [], words: [], low: 0 };
  for (const c of C.chapters) { C.open(c.id); for (let i = 0; i < c.steps.length; i++) {
    C.jump(i); const s = c.steps[i], r = stage.getBoundingClientRect(), top = document.querySelector('#areas').offsetHeight + 8, cam = C.cam, at = `${c.id} ${i + 1}`; out.steps++;
    const text = document.querySelector('#side .say, #side .q')?.getBoundingClientRect(); if (!text || text.bottom > innerHeight || text.top < (innerWidth < 861 ? r.bottom : 0) - 1) out.words.push(at); out.low = Math.max(out.low, text ? text.bottom - innerHeight : 0);
    for (const [k, b] of C.ui.marks.map((b, j) => [(s.spots || [s.spot])[j], b])) { const x = cam.tx + b[0] * cam.tk, y = cam.ty + b[1] * cam.tk, w = b[2] * cam.tk, h = b[3] * cam.tk; if (x < -2 || y < top - 10 || x + w > r.width + 2 || y + h > r.height + 2) out.hidden.push(`${at} ${k} ${[x, y, x + w - r.width, y + h - r.height].map(Math.round)}`); if (s.ok && ONE[k] && Math.max(w, h) < finger && !document.querySelector('#side .hands')) out.small.push([k, Math.round(w), Math.round(h)].join(' ')); } } }
  out.small = [...new Set(out.small)]; return out;
}
