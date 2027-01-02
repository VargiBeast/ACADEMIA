const assets = [
  "./",
  "index.html",
  "app.webmanifest",
  "core/game.js",
  "core/land.js",
  "core/storage.js",
  "scene/models.js",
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
const cache = "academia-free-1";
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
self.onfetch = (e) => {
  if (
    e.request.method === "GET" &&
    e.request.url.startsWith(self.registration.scope)
  )
    e.respondWith(
      caches
        .open(cache)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
};
