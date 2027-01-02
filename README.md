# ACADEMIA

[Play Football Tycoon](https://vargibeast.github.io/ACADEMIA/) · [Phone](screenshots/mobile.png) · [Pentagon](screenshots/pentagon.png) · [Penthouse](screenshots/penthouse.png) · [Atrium](screenshots/atrium.png)

![Pentagon entrance](screenshots/desktop.png)

## The Pentagon

Walk through the main doors, cross reception and follow the tunnel to a 105 × 68 metre pitch. All five wings have a through entrance and a contextual action. The Campus menu provides quick travel, an aerial camera and access to your separate construction plot. Both locations share a career, finances and squad. The flagship complex has a fixed layout.

- **Penthouse** offers a free tour. Buy it for €250,000 in game currency to receive €2,000 weekly hospitality income and host one event each week. The main atrium also has a penthouse lift shortcut.
- **Penalty practice** lets you aim five shots by tapping the goal. Every goal adds €110 and one training action. The keeper adapts to repeated shots.
- **League → Watch 3D highlights** plays a reconstruction of your latest match. The timeline and scorers come from the simulation, with staged passes and runs. Replays do not change the result.
- **Campus → Your training grounds** takes you back to the original plot. Constructed rooms have open ground-floor doors. Use the prompt inside to manage that department.

## Your academy

Start with a dirt pitch in Trondheim, seven players and €8,000. Move with WASD, arrows or the thumbstick. Drag the world to turn and pinch or scroll to zoom. Approach the pitch to save 30 seconds per ten seconds of coaching. The whistle has a separate cooldown. Coins and gifts respawn after collection.

- **Build** opens the estate tools. Local grounds includes a stadium for a new career. Automatic plans replace buildings at half resale value. Drag to orbit in Drone, then choose Grid to edit. In Custom, choose an item and tap a location. Green means valid. Tap an existing structure to move, rotate, upgrade or sell. The last construction edit can be undone before advancing the week.
- **Inbox → Squad** lets you designate a player for training, renew a contract, promote, loan or sell. The strongest available seven play. A renewal protects against poaching for twelve weeks. Staff listings and trials refresh every four weeks.
- **Next week** plays a fixture and charges wages and maintenance. Four teams play 12 rounds. First goes up and last goes down where possible. A separate knockout cup needs three consecutive wins. Offers and decisions are optional.
- **World** opens satellite sites with separate finances. Pick a map pin or type any city and country, then choose a regional style. Only the active site advances. **More** includes New game, low power, records and optional cheats. Starting over replaces the local career.
- Open the game online once before playing offline. On iPhone use Safari → Share → Add to Home Screen. Saves stay in the current browser or installed app. Clearing site data erases progress. Earlier game editions have separate, incompatible saves.

## Technical notes

No runtime package installation or backend. Serve the root with `python3 -m http.server 8199`. Simulation and placement use portable data and seeded rules in core. The scene and interface consume those rules. The service worker precaches the playable files. GitHub Pages publishes main from the repository root. CI checks the code on every push. A separate manual Actions deployment is available for recovery. Both use the same offline files.

Run `npm test` with Node 22+ for logic, save migration, replay and long-run tests. With the server running, Chromium at /usr/bin/chromium and the Python playwright package installed, run `python3 tests/browser.py` for mobile fallback and offline checks and `python3 tests/webgl.py` for the 3D smoke test. Run `python3 tests/playmatch.py` for the replay, penalty series and residence purchase. Browser tests accept an optional HTTP URL and use disposable browser profiles. Screenshots show the development build. Some controls have since moved.

Matches use an aggregate simulation. Players on the grounds illustrate training. The map is stylized, with regional name pools and simulated clubs. The history retains 400 seasonal summaries, 600 alumni and 45 recent messages per site. Browser storage limits apply. The 2D fallback supports management and basic placement. Hardware performance varies.

## Credits

Original procedural scenery, character models and crest. Bundled third-party libraries and data are Three.js r169 ([MIT](public/three.txt)), Lucide 0.468 icons ([license](public/lucide.txt)), Nunito variable via Fontsource ([OFL](public/nunito.txt)) and [Natural Earth](https://www.naturalearthdata.com/) public-domain 1:110m land outlines converted to SVG. The environment sky and plaza paving are resized CC0 images from Poly Haven, [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) and [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02). All runtime files are served locally.
