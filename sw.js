const assets = [
  "./",
  "index.html",
  "app.webmanifest",
  "core/game.js",
  "core/venue.js",
  "scene/venue.js",
  "scene/coach.js",
  "public/day.jpg",
  "public/paving.jpg",
  "core/land.js",
  "core/storage.js",
  "scene/models.js",
  "scene/shoot.js",
  "scene/matchday.js",
  "scene/play.js",
  "ui/icons.js",
  "ui/main.js",
  "ui/style.css",
  "public/apple.png",
  "public/icon.png",
  "public/small.png",
  "public/three.js",
  "public/type.woff2",
  "public/map.svg",
];
const cache = "academia-free-3";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) => c.addAll(assets))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (let k of await caches.keys())
        if (k.startsWith("academia-") && k !== cache) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
// Check the published files on a new session even when branch publishing
// leaves the worker itself unchanged. Never cache GitHub error responses.
self.onfetch = (e) => {
  if (
    e.request.method !== "GET" ||
    !e.request.url.startsWith(self.registration.scope)
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(cache),
        local = await c.match(e.request, { ignoreSearch: true });
      if (!local) return fetch(e.request);
      try {
        const online = await fetch(e.request, { cache: "no-cache" });
        if (!online.ok) return local;
        await c.put(e.request, online.clone());
        return online;
      } catch {
        return local;
      }
    })(),
  );
};
