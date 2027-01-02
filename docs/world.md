# ACADEMIA world engine (GROK 1)

The 3D academy lives in `/world/`, `/assets/world/`, `/tests/world/` and this document. It renders snapshots. It never writes central game state and never charges money.

## Demo

Open `/world/demo.html` from a static server or GitHub Pages:

- Local: `python3 -m http.server` then visit `/world/demo.html`
- Production: `https://vargibeast.github.io/ACADEMIA/world/demo.html`
- The live game header includes a small `3D campus` link to this demo.

The demo loads GROK 2 v2.1 through `createSimulation`, `simulateMatch`, staff hire/fire, scout missions, site travel, idle timers, collectibles and quests when `/simulation/` is present, and falls back to the local mock only if that import fails. A new game starts at stage 1 on a dirt pitch with €8,000. The main demo is a walkable coach campus with a HUD overlay. The old stage browser stays behind the Debug toggle. Keep overlay UI outside the world container: `createWorld` clears that container when it mounts the canvas.

## Public API

```js
import { createWorld } from "./world/index.js";

const world = await createWorld(container, {
  snapshot,
  quality: "auto",
  reducedMotion: false,
  lowPower: false,
  onBuildingSelect(buildingId) {},
  onPlayerSelect(playerId) {},
  onPlacementRequest(buildingData) {},
  onUpgradeRequest(upgrade) {},
  onReady(info) {},
  onError(error) {},
  onReplayEnd(replay) {},
  onCollect(item) {},
  onTrainingBoost(boost) {},
  playable: true,
});
```

Returned methods:

| Method | Purpose |
| --- | --- |
| `setState(snapshot)` | Rebuild from a serializable snapshot |
| `setCameraMode(mode)` | `orbit`, `aerial`, `ground`, `firstPerson`, `thirdPerson`, `cinematic` |
| `focusBuilding(buildingId)` | Smoothly inspect a building |
| `previewUpgrade(upgradeData)` | Show the next visual stage without spending money |
| `setConstructionMode(mode)` | `automatic`, `assisted`, `custom` |
| `setTheme(theme)` | Architectural theme key |
| `setWeather(weather)` | `clear`, `cloudy`, `rain`, `snow`, `wind` |
| `setTimeOfDay(hour)` | 0–24 |
| `setQuality(quality)` | `auto`, `low`, `medium`, `high` |
| `pause()` / `resume()` | Stop or start the render loop |
| `resize()` | Match the container |
| `destroy()` | Dispose renderer, listeners and DOM |
| `beginPlacement(type)` / `beginMoveSelected()` | Start a custom place or move |
| `rotatePlacement(delta)` / `confirmPlacement()` / `cancelPlacement()` | Rotate, confirm or cancel the ghost |
| `removeSelected()` / `undoConstruction()` / `redoConstruction()` | Edit the custom layout |
| `playReplay(replay)` / `pauseReplay()` / `setReplaySpeed(n)` | Drive a GROK 2 match replay |
| `setReducedMotion(flag)` / `getCampusRoutine()` | Freeze motion, or read the current campus session |
| `getActorPositions()` | Live player x/z for a minimap or overlay |
| `setBuildMode(flag)` | Switch between follow-camera walk mode and aerial build mode |
| `setCoachInput({x,z})` / `blowWhistle()` | Drive the coach from a joystick or whistle button |
| `setStaffRoster(staff)` | Show hired coaches, scouts and staff as campus NPCs |

If WebGL is missing, `createWorld` returns a fallback object with the same methods.

## Snapshot contract

GROK 1 accepts either a v2 snapshot or the current ACADEMIA save (`level`, `layout`, `squad`, `name`).

```js
{
  schemaVersion: 1,
  seed: 34,
  date: "2027-03-21",
  season: 1,
  academy: {
    name: "Trondheim",
    stage: 1, // 1..25
    theme: "scandinavian",
    location: "rural-trondheim",
    layout: "automatic", // or assisted-west
    constructionMode: "automatic"
  },
  buildings: [{ id, type, x, z, rotation, level }],
  players: [{ id, name, role, kit: { shirt, shorts, socks } }],
  staff: [{ id, name, role }],
  settings: { quality, timeOfDay, weather }
}
```

If `buildings` is empty, the world generates the default layout for `academy.stage`.

Legacy mapping used until Codex migrates saves:

| Current `level` | World stage |
| --- | --- |
| 0 Dirt pitch | 1 |
| 1 Grass pitch | 3 |
| 2 Training center | 7 |
| 3 Elite campus | 15 |
| 4 Football city | 23 |

## GROK 2 snapshots

If a simulation snapshot includes `academy.stage`, `academy.location`, `academy.layout`, `academy.constructionMode`, `players` and `staff`, the world can render it directly through `setState(state)`. GROK 2 buildings currently omit `x/z`, so the world generates the default layout for that stage and honours `assisted-west` when `academy.layout` asks for it. Player `positions[0]` is accepted when `role` is absent. The demo also calls `advanceTime` so the season date can move without leaving the campus.

## GROK 2 mock

`/world/mock/simulation-mock.js` remains the offline fallback. The demo prefers `/simulation/` through `createSimulation`, `advanceTime` and `simulateMatch`. The world reads `players[].id/name/role/kit` and maps GROK 2 building names such as `dirt_pitch` when coordinates are present.

## Integration notes for Codex

1. Keep `index.html` working if WebGL fails; the current SVG campus can remain as a fallback.
2. Mount a full-size container and call `createWorld`.
3. Forward `onBuildingSelect` to the existing management screens.
4. Pass `setState` after every save change.
5. Do not let the world call `pay()` or write `localStorage`.
7. Listen for `onCollect`, `onTrainingBoost`, `onUpgradeRequest({ cost, stage })`, hire/fire requests from the HUD, and deduct money in the simulation.
8. A new game should start from `dirtStartSnapshot()` on a bare dirt pitch. Auto construction uses the stage layouts; custom construction places buildings, paths and lamps.
6. `sw.js` now precaches `/world/`, Three.js and the simulation modules used by the demo. Codex can extend that list during full integration.

## Tests

```bash
node tests/world/run.mjs
node tests/world/browser.mjs
node test.mjs
```

Browser checks should load `/world/demo.html`, switch stages, and exercise camera buttons.

## Performance

- Adaptive pixel ratio and shadow maps
- Instanced trees
- Low-detail characters on the low preset
- Reduced-motion disables camera cinema, vegetation sway and weather drift
- `pause()` when the campus tab is hidden

## Known limits of the first milestone

- Theme architecture changes walls, roofs, trim and a few signature details such as Japanese eaves or Gulf domes
- Match replay follows GROK 2 event and shot-map coordinates with both squads on the pitch; later stages use 11-a-side matches
- Custom placement in the demo supports place, move, rotate, confirm, cancel, remove, undo, redo, export and import; R rotates the ghost or the selected building; Codex still owns the in-game construction screens
- Later stages split training across the main and youth pitches; replay interpolates between GROK 2 events and shot-map misses, with kick-off, half time and full time markers rather than a full tracking feed
- Night-city stages open under evening floodlights in the demo, and large campuses pull the orbit camera back
- Stadium stages show a pitch-side scoreboard during replay; the demo HUD remains the accessible score readout
- Snow covers the campus ground and roofs, alpine locations keep snowy peaks, city locations add a skyline, morning hours pull a light mist over the campus, and night matches show a star field
- Demo layouts persist after undo, redo, remove and import; Ctrl/Cmd+Z undoes a custom edit, Delete removes, and Space pauses replay
- Daytime fair weather adds circling birds; stadium stages add dugouts and a named scoreboard
- Goalkeepers shelter with the squad in rain, snow and evening recovery
- Home outfielders wear the campus theme accent as a shared academy kit, with gold reserved for goalkeepers
- Morning fitness runs sprint lanes, afternoon tactics add heading jumps, and later stadiums show the academy name on the fascia
- Root campus tab integration remains for Codex
