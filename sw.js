// Made by pwa-kit/build.mjs: do not edit by hand. Run it again after adding, removing or renaming files.
// Online, the site always wins and the stored copy is refreshed. Offline, or when a page takes over 4 s, the stored copy opens.
const PREFIX = "learn-to-fly-offline-", CACHE = PREFIX + "2e21fc861ec1";
const FILES = [
 "favicon.svg",
 "fonts/marquee.woff",
 "fonts/precinct.woff",
 "icons/180.png",
 "icons/192.png",
 "icons/512.png",
 "icons/mask.png",
 "./",
 "manifest.webmanifest",
 "map.html",
 "media/chart.png",
 "pwa.js",
 "src/a29/ears.js",
 "src/a29/guide.js",
 "src/a29/hands.js",
 "src/a29/kit.js",
 "src/a29/missions.js",
 "src/a29/panel.js",
 "src/a29/plane.js",
 "src/a29/quiz.js",
 "src/a29/rio.js",
 "src/a29/riowin.js",
 "src/a29/school.js",
 "src/a29/school2.js",
 "src/a29/screens.js",
 "src/a29/side.js",
 "src/a29/solo.js",
 "src/a29/systems.js",
 "src/a29/words.js",
 "src/a320.js",
 "src/b738/ears.js",
 "src/b738/fmc.js",
 "src/b738/guide.js",
 "src/b738/hands.js",
 "src/b738/kit.js",
 "src/b738/overhead.js",
 "src/b738/panel.js",
 "src/b738/plane.js",
 "src/b738/quiz.js",
 "src/b738/screens.js",
 "src/b738/solo.js",
 "src/b738/systems.js",
 "src/b738/words.js",
 "src/book.js",
 "src/captain.js",
 "src/chart/chart.css",
 "src/chart/craft.js",
 "src/chart/draw.js",
 "src/chart/land.js",
 "src/chart/missions.js",
 "src/chart/page.js",
 "src/debrief.js",
 "src/e190/ears.js",
 "src/e190/fms.js",
 "src/e190/guide.js",
 "src/e190/hands.js",
 "src/e190/kit.js",
 "src/e190/overhead.js",
 "src/e190/panel.js",
 "src/e190/plane.js",
 "src/e190/quiz.js",
 "src/e190/screens.js",
 "src/e190/solo.js",
 "src/e190/systems.js",
 "src/e190/words.js",
 "src/ears.js",
 "src/entrance.js",
 "src/f14/ears.js",
 "src/f14/guide.js",
 "src/f14/hands.js",
 "src/f14/kit.js",
 "src/f14/panel.js",
 "src/f14/plane.js",
 "src/f14/quiz.js",
 "src/f14/screens.js",
 "src/f14/solo.js",
 "src/f14/systems.js",
 "src/f14/words.js",
 "src/f5/ears.js",
 "src/f5/guide.js",
 "src/f5/hands.js",
 "src/f5/kit.js",
 "src/f5/panel.js",
 "src/f5/plane.js",
 "src/f5/quiz.js",
 "src/f5/screens.js",
 "src/f5/solo.js",
 "src/f5/systems.js",
 "src/f5/words.js",
 "src/fleet.js",
 "src/fleet3d.js",
 "src/font.js",
 "src/gamepad.js",
 "src/gfx.js",
 "src/guide.js",
 "src/gusts.js",
 "src/hands.js",
 "src/home.js",
 "src/intro.js",
 "src/land.js",
 "src/m3/ears.js",
 "src/m3/guide.js",
 "src/m3/hands.js",
 "src/m3/kit.js",
 "src/m3/panel.js",
 "src/m3/plane.js",
 "src/m3/quiz.js",
 "src/m3/screens.js",
 "src/m3/solo.js",
 "src/m3/systems.js",
 "src/m3/words.js",
 "src/main.js",
 "src/mcdu.js",
 "src/notebook.js",
 "src/overhead.js",
 "src/panel.js",
 "src/photo.js",
 "src/plane.js",
 "src/portraits.js",
 "src/progress.js",
 "src/quiz.js",
 "src/replay.js",
 "src/rio/ears.js",
 "src/rio/guide.js",
 "src/rio/hands.js",
 "src/rio/kit.js",
 "src/rio/panel.js",
 "src/rio/plane.js",
 "src/rio/quiz.js",
 "src/rio/radar.js",
 "src/rio/screens.js",
 "src/rio/solo.js",
 "src/rio/systems.js",
 "src/rio/words.js",
 "src/screens.js",
 "src/solid.js",
 "src/solo.js",
 "src/sound.js",
 "src/stars.js",
 "src/style.css",
 "src/systems.js",
 "src/touch.js",
 "src/ufo/craft.js",
 "src/ufo/page.js",
 "src/ufo/ufo.css",
 "src/ufo/view.js",
 "src/words.js",
 "src/world.js",
 "ufo.html"
];
const ours = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));
const stored = new Set(); // pages opened from the stored copy keep using it, so two versions never mix

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE)
  .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
  .then(() => self.skipWaiting())));

// Other projects share this address: only delete old copies of this one.
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url), key = u.origin + u.pathname.replace(/index\.html$/, "");
  if (e.request.method === "GET" && ours.has(key)) e.respondWith(answer(e, key));
});

async function answer(e, key) {
  const cache = await caches.open(CACHE), copy = () => cache.match(key, { ignoreVary: true });
  if (stored.has(e.clientId)) { const r = await copy(); if (r) return r; }
  const net = fetch(e.request).then((r) => {
    if (r.status === 200) { const c = r.clone(); e.waitUntil(cache.put(key, c).catch(() => {})); }
    return r;
  });
  const page = e.request.mode === "navigate";
  try {
    return await (page ? Promise.race([net, new Promise((_, no) => setTimeout(no, 4000, new Error("slow")))]) : net);
  } catch (err) {
    const r = await copy();
    if (!r) return net;
    net.catch(() => {});
    if (page && e.resultingClientId) stored.add(e.resultingClientId);
    return r;
  }
}
