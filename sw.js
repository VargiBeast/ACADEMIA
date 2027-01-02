const cache = "academia-v124";
const PRECACHE = [
  "./",
  "index.html",
  "game.css",
  "campus.js",
  "game.js",
  "season.js",
  "icon.png",
  "manrope.woff2",
  "game.webmanifest",
  "world/demo.html",
  "world/studio.html",
  "world/dynasty.js",
  "world/dynasty.css",
  "world/career.js",
  "world/park.js",
  "world/demo.css",
  "world/demo.js",
  "world/hud.css",
  "world/hud.js",
  "world/index.js",
  "world/runtime.js",
  "world/fallback.js",
  "world/logic/camera-math.js",
  "world/logic/coach.js",
  "world/logic/sites.js",
  "world/logic/staff-view.js",
  "world/logic/tiers.js",
  "world/logic/catalog.js",
  "world/logic/collision.js",
  "world/logic/constants.js",
  "world/logic/construction.js",
  "world/logic/layouts.js",
  "world/logic/placement.js",
  "world/logic/quality.js",
  "world/logic/replay.js",
  "world/logic/sim-bridge.js",
  "world/logic/snapshot.js",
  "world/logic/stages.js",
  "world/logic/themes.js",
  "world/mock/simulation-mock.js",
  "world/render/birds.js",
  "world/render/coach.js",
  "world/render/openworld.js",
  "world/render/tycoon.js",
  "world/render/buildings.js",
  "world/render/camera-controller.js",
  "world/render/characters.js",
  "world/render/crowd.js",
  "world/render/lighting.js",
  "world/render/props.js",
  "world/render/sky.js",
  "world/render/terrain.js",
  "world/render/textures.js",
  "world/render/vegetation.js",
  "world/render/vehicles.js",
  "world/render/visitors.js",
  "world/render/weather.js",
  "assets/world/vendor/three/three.module.js",
  "simulation/index.js",
  "simulation/engine.js",
  "simulation/player.js",
  "simulation/careers.js",
  "simulation/recruitment.js",
  "simulation/match.js",
  "simulation/economy.js",
  "simulation/competitions.js",
  "simulation/events.js",
  "simulation/development.js",
  "simulation/rng.js",
  "simulation/attributes.js",
  "simulation/automation.js",
  "simulation/universe.js",
  "simulation/dates.js",
  "simulation/staff.js",
  "simulation/scouting.js",
  "simulation/sites.js",
  "simulation/idle.js",
  "data/football/presets.js",
  "data/football/clubs.js",
  "data/football/countries.js",
  "data/football/names.js",
  "data/football/positions.js",
  "data/football/events.js",
];
self.oninstall = (e) =>
  e.waitUntil(caches.open(cache).then((c) => c.addAll(PRECACHE)));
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
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
};
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (/^academia-v\d+$/.test(k) && k !== cache) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
