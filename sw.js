const cache = "academia-v2";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll([
          "./",
          "index.html",
          "game.css",
          "campus.js",
          "game.js",
          "season.js",
          "icon.png",
          "manrope.woff2",
          "game.webmanifest",
        ]),
      ),
  );
self.onfetch = (e) => {
  if (!e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    fetch(e.request)
      .then(async (r) => {
        if (r.ok) {
          let c = await caches.open(cache);
          await c.put(e.request, r.clone());
        }
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
};
