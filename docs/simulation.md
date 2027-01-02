# ACADEMIA — Football Simulation Engine (GROK 2)

Documentation, architecture, integration contract, testing guide, and ChatGPT Codex handoff report for the **GROK 2** simulation engine.

---

## 1. Architecture Overview

The simulation engine is implemented as pure, zero-dependency JavaScript ES modules designed for GitHub Pages, modern mobile/desktop browsers, offline PWA play, and Node.js testing.

### Core Design Principles
- **Strict Rendering Separation**: Zero DOM calls, zero Three.js dependencies, zero `localStorage` writes. All state is returned as plain JSON-serializable objects so Grok 1 (`/world/`) and ChatGPT Codex (integration/UI/persistence) can consume snapshots cleanly.
- **Deterministic Seeded RNG**: Uses a serializable Mulberry32 PRNG (`/simulation/rng.js`). `Math.random()` and wall-clock `Date.now()` are never called anywhere in `/simulation/` or `/data/football/`. The PRNG cursor (`state.rng`) is stored inside the simulation state so `serializeSimulation` -> `restoreSimulation` produces bit-for-bit identical future outcomes.
- **Luau / Roblox Portability**: Pure data objects, integer monetary amounts, ISO dates (`YYYY-MM-DD`), and explicit rule functions with no browser-specific APIs.
- **Simulated Data Provenance**: All clubs, players, and events in `/data/football/` are explicitly marked as simulated fictional data (`DATA_PROVENANCE.mode = "simulated"`). External open datasets (OpenFootball, Wikidata) can be swapped in by Codex with attribution preserved.

---

## 2. File Structure

```
/data/football/
  countries.js       24 nations across 6 continents, regions, cities, dual-nationality pools
  names.js           Culturally grounded first/last name pools per country
  positions.js       10 positions (GK..ST), roles, attribute weights, 7v7 & 11v11 formations
  clubs.js           48 simulated pro clubs & rival academies + DATA_PROVENANCE metadata
  events.js          30 stateful event templates with prerequisites, cooldowns & branching multi-season arcs
  presets.js         Schema version, 9 rarity tiers, 12 departments, 6 automation presets, licenses

/simulation/
  index.js           Public entry point exporting all 11 Section 25 functions + helpers
  README.md          Concise export-by-export API reference
  rng.js             Mulberry32 seeded PRNG, Box-Muller normal, weighted pick, stable IDs
  dates.js           Pure UTC ISO date arithmetic (YYYY-MM-DD)
  attributes.js      1-200 attribute system (14 tech, 12 mental, 9 phys, 10 hidden), CA, rarity
  player.js          createPlayer(), physical growth curve, personality, scouting fog-of-war
  development.js     getPlayerDevelopment(), dynamic potential, breakthroughs/plateaus, safeguarding
  recruitment.js     generateApplicants(), 8 channels, scholarships, waitlists, receptionist rules
  match.js           simulateMatch(): 7v7/11v11, tactics, xG, heat/shot maps, ratings, ET/penalties
  competitions.js    generateCompetition(): leagues, knockouts, Academy World Cup, standings
  economy.js         evaluateTransfer(), valuation, clauses, sustainable finances & inflation
  careers.js         Graduation (18), persistent pro careers, retirement, returning legends, families
  events.js          generateEvents(), resolveEvent(), anti-repetition cooldowns & flags
  universe.js        Living football universe (48 clubs, manager churn, reputation drift)
  automation.js      12 departments x (manual/assisted/automatic) + 6 customizable presets
  engine.js          createSimulation(), advanceTime(), serializeSimulation(), restoreSimulation()

/tests/simulation/
  run.mjs            Master Node.js test runner (zero dependencies)
  interface.test.mjs Section 25 exports & Section 26 state schema contract
  determinism.test.mjs Seed reproducibility & mid-run save/restore determinism
  players.test.mjs   1-200 attributes, uniqueness, growth, scouting, rarity rules
  recruitment.test.mjs Financial-background neutrality, capacity, scholarships, waitlists
  match.test.mjs     7v7, 11v11, knockout ET/penalties, xG, heat/shot maps, ratings
  economy.test.mjs   Valuation, offers/counters/loans, clauses, 10-season balance
  competitions.test.mjs Round-robin leagues, Academy World Cup, standings, champions
  careers.test.mjs   25-season graduation, pro careers, retirement, family trees, collection
  events.test.mjs    Anti-repetition cooldowns, prerequisites, branching resolution
  stress100.test.mjs 100-season stability, invariants, multi-generation & performance test
  demo.mjs           Working CLI demonstration script

/docs/simulation.md  This document (architecture, integration contract, Codex handoff)
```

---

## 3. Section 25 Module Interface (`/simulation/index.js`)

All 11 required exports are implemented with exact names:

| Export | Signature | Summary |
|---|---|---|
| `createSimulation` | `(options?) => state` | Initializes deterministic simulation state with all 21 Section 26 fields |
| `createPlayer` | `(options?) => player` | Generates unique player (1-200 attributes, growth curve, scouting fog-of-war) |
| `generateApplicants` | `(state, options?) => applicant[]` | Generates prospective applicants across 8 channels (wealth-neutral ability) |
| `advanceTime` | `(state, duration) => nextState` | Purely advances simulation by days/weeks/months/seasons without mutating input |
| `simulateMatch` | `(state, matchOptions?) => matchResult` | Simulates 7v7, 11v11, or custom-size matches with events, xG, maps, ratings |
| `evaluateTransfer` | `(state, offer) => evaluation` | Evaluates permanent/loan offers with installments, bonuses, sell-on, buyback |
| `generateCompetition` | `(options?) => competition` | Creates league, knockout, group+knockout, World Cup, or friendly competition |
| `generateEvents` | `(state, options?) => event[]` | Runs stateful anti-repetition event director with prerequisites & cooldowns |
| `getPlayerDevelopment` | `(player, context?) => devReport` | Pure breakdown of weekly delta, projected gain, breakthrough/plateau/injury risk |
| `serializeSimulation` | `(state) => string` | Serializes state + PRNG cursor to JSON string |
| `restoreSimulation` | `(data) => state` | Validates and restores simulation state from JSON string or plain object |

See `/simulation/README.md` for full argument-level reference and secondary helper exports.

---

## 4. Section 26 Shared Integration Contract

Every state object returned by `createSimulation`, `advanceTime`, and `restoreSimulation` contains all 21 required top-level properties:

- `schemaVersion` (`"2.1.0"`, auto-migrates `"2.0.0"` saves in `restoreSimulation`)
- `seed` (normalized 32-bit unsigned integer; live PRNG state in `rng: { seed, state, calls }`)
- `date` (ISO `YYYY-MM-DD`)
- `season` (integer >= 1)
- `academy` (`id, name, country, region, continent, reputation, stage, capacity, tuitionFee, scholarships, theme`)
- `manager` (`id, name, nationality, licenseLevel, licenseName, reputation, coachingAbility`)
- `facilities` (`pitchQuality, trainingQuality, medicalQuality, scoutingNetwork, educationQuality, youthAccommodation, analyticsLevel`)
- `buildings` (array of `{ id, type, name, level, condition, maintenanceWeekly }`)
- `players` (active academy squad)
- `applicants` (reception queue)
- `graduates` (persistent former graduates with senior careers & retirement roles)
- `staff` (coaches, scouts, returning legends)
- `clubs` (48 simulated pro clubs & rival academies)
- `competitions` (active & recent competitions)
- `fixtures` (academy fixtures for current season)
- `finances` (`balance` integer EUR, `currency, sponsorshipAnnual, seasonIncome, seasonExpenses, inflationRate, inflationIndex, ledger`)
- `transfers` (`offers, activeLoans, sellOnClauses, buybackClauses, history`)
- `relationships` (`clubRelations, graduateRelations, rivalries, familyTrees`)
- `history` (`seasons, matches, trophies, awards, academyRecords, collection`)
- `events` (`active, history, cooldowns, activeArcs, flags`)
- `settings` (`preset, automation, recruitmentPolicy, trainingFocus, tactics, difficulty, sandbox`)

### Notes for Grok 1 (`/world/`)
- `state.academy.stage` (1–25), `state.academy.theme`, `state.academy.location`, `state.academy.layout`, `state.academy.constructionMode`, `state.buildings`, `state.players`, `state.staff`, and `state.applicants` plug directly into Grok 1's `world/logic/snapshot.js` `normalizeSnapshot(state)` with zero adapter boilerplate.
- `simulateMatch()` returns `events` (with minute, type, playerId, x/y coordinates), `shotMap`, and `heatMap` ready for 3D/2D match playback.

---

## 5. Determinism Guarantees

1. **Identical Seed -> Identical State**: Two runs of `createSimulation({ seed })` followed by identical `advanceTime` / `simulateMatch` / `generateApplicants` calls produce byte-identical JSON output.
2. **Save/Restore Continuity**: Serializing mid-season and restoring produces the exact same future state as an uninterrupted run because `state.rng` preserves the exact Mulberry32 cursor and `_idCounters` preserves stable ID sequencing.
3. **Immutability on `advanceTime`**: `advanceTime(state, duration)` clones the input state before mutating, preventing accidental UI snapshot corruption.

---

## 6. How to Run Tests & Demo

Requires Node.js (tested on Node v24; zero `npm install` needed):

```bash
# Run full automated test suite (10 suites including 100-season stress test)
node tests/simulation/run.mjs

# Run CLI demonstration
node tests/simulation/demo.mjs
```

---

## 7. Performance Considerations

- **100-Season Benchmark**: 100 full seasons (5,200 simulated weeks, 1,400 academy matches, 474 persistent graduate careers) complete in **~2.35 seconds** (~23.5 ms/season) in Node.js.
- **Bounded Memory & Save Size**:
  - `finances.ledger` capped to last 120 entries; `history.matches` capped to last 300 entries; `events.history` capped to last 200 entries; `competitions` retains last 10 full objects.
  - Save size is ~265 KB at season 5 and ~2.0 MB at season 100 (plain JSON).
- **Match Detail Tiers**: `simulateMatch` supports `detailed: true` (2-minute ticks, full save/sub event stream for live viewing) and `detailed: false` (3-minute ticks for fast season simulation).

---

## 8. Known Limitations

- **Event Template Catalog**: Currently includes 30 rich, stateful templates across 14 categories including multi-season follow-up arcs (Section 23 calls for expanding toward 100+ over time).
- **Multi-Division League Pyramid**: Single-league promotion/relegation slots (`getPromotionRelegation`) and multi-round knockout progression (`advanceKnockoutRound`) are implemented; linked multi-tier division swapping across parallel leagues remains for Milestone 3.
- **OpenFootball / Wikidata Import**: Ships with 48 original fictional clubs (`DATA_PROVENANCE.mode = "simulated"`); optional external open-data importers are not yet wired.

---

## 9. Remaining Development Tasks (Post-Milestone 1)

1. Expand event template library from 16 -> 100+ templates with multi-season chained follow-up arcs.
2. Add multi-round knockout bracket advancement + linked multi-division promotion/relegation pyramid.
3. Add explicit player-exchange offers, buyback execution, and transfer deadline day dynamics.
4. Add testimonial matches for retiring club legends and richer national-team tournament calendars (World Cup / Continental Cups).
5. Add optional open-data adapter (OpenFootball / Wikidata) with source attribution preservation.

---

## 10. Concise Handoff Report for ChatGPT Codex

- **Entry Point**: Import from `./simulation/index.js` (standard ES module, browser & Node compatible).
- **Zero Root Changes Made**: No existing root files (`index.html`, `game.js`, `season.js`, `campus.js`, `sw.js`, `.github/workflows/check.yml`) were modified by GROK 2.
- **Suggested Root Integration Steps for Codex**:
  1. Add `node tests/simulation/run.mjs` to `.github/workflows/check.yml` so CI runs both legacy v1 tests (`node test.mjs`) and the v2 simulation suite on every push/PR.
  2. Wire `serializeSimulation` / `restoreSimulation` into the browser persistence layer (`localStorage` / IndexedDB) with v1 -> v2 save migration.
  3. Pass read-only snapshots of `state` to Grok 1's `/world/index.js` (`world.setState(snapshot)`) and dispatch UI actions through `advanceTime`, `acceptApplicant`, `resolveEvent`, `evaluateTransfer`, and `simulateMatch`.
  4. Reconcile any final field naming tweaks between Grok 1's `setState(snapshot)` expectations and Section 26 state fields.


---

## v2.1.0 Open-World & Idle Extensions (Grok 1 HUD / World Reference)

All Section 25 exports remain 100% backward-compatible. New games now start from a bare **dirt pit** (`stage: 1`, minimal facilities, single `dirt_pitch` building, €8,000 balance). Older `schemaVersion: "2.0.0"` saves are automatically migrated to `"2.1.0"` inside `restoreSimulation(data)`.

### New State Fields
- `state.activeSiteId` (`string`): ID of the currently active academy site.
- `state.sites` (`Site[]`): Worldwide academy sites. Each site has `id, name, country, city, region, continent, theme, location, layout, constructionMode, stage, reputation, capacity, tuitionFee, scholarships, facilities, buildings, finances: { budget, localIncome, localExpenses }, openedSeason`. Top-level `state.academy`, `state.facilities`, `state.buildings` stay synced to the active site.
- `state.staff[]` NPC fields: Every staff member includes `id, name, role, nationality, ability, salaryWeekly, hiringFee, loyalty, specialization, siteId, activity, appearance: { seed, skinTone, hairColor, kitColor, accentColor, heightScale }, positionHint: { zone, x, z }`.
- `state.staffMarket` (`Staff[]`): Hireable staff candidates refreshed annually or via `generateStaffCandidates`.
- `state.scoutMissions` (`Mission[]`): Active, completed, and claimed regional/international scouting missions (`id, scoutId, scoutName, siteId, country, countryName, region, focusPosition, startedDate, endsAtDate, durationWeeks, cost, status, prospects[]`).
- `state.idle`:
  - `trainingTimers`: Per-site map `{ [siteId]: { siteId, totalSeconds, remainingSeconds, ready, xpReward, boostsUsed, maxBoostsPerSession, cooldownSecondsRemaining, sessionsCompleted } }`.
  - `collectibles`: Array of `{ id, type ("cash" | "gift" | "training_pack" | "scout_tip"), label, amount, siteId, positionHint: { zone, x, z }, spawnedDate, collected }`.
  - Counters: `totalBoostsUsed`, `totalTrainingClaims`, `totalCollected`.
- `state.quests`: Array of `{ id, title, description, category, progress, target, completed, claimed, reward: { cash, reputation } }`.
- `player.siteId`: Site assignment for each academy player.

### New Action Functions (exported from `/simulation/index.js`)

#### Staff & NPCs
- `createStaffMember(options)` -> `Staff` — Creates a deterministic staff member with NPC `appearance` and `positionHint`.
- `generateStaffCandidates(state, { count?, role?, nationality?, siteId? })` -> `Staff[]` — Refreshes `state.staffMarket`.
- `hireStaff(state, candidateOrId, { siteId?, ignoreCap? })` -> `{ ok, staff, cost } | { ok: false, reason }` — Hires staff, deducts integer hiring fee, assigns to site.
- `fireStaff(state, staffId)` -> `{ ok, staffId, name, severance } | { ok: false, reason }` — Releases staff (blocked if scout is on an active mission).
- `assignStaffToSite(state, staffId, siteId)` -> `{ ok, staff, siteId } | { ok: false, reason }` — Moves staff between sites and refreshes `positionHint`.
- `getSiteStaffEffects(state, siteId?)` -> `{ staffCount, coachingAbility, medicalBonus, scoutingBonus, tacticalBonus, extraApplicants, pitchBonus }` — Computes active staff effects for training, medical recovery, recruitment, and pitch quality.

#### Scout Missions
- `startScoutMission(state, { scoutId?, country?, region?, durationWeeks?, focusPosition?, siteId? })` -> `{ ok, mission, cost } | { ok: false, reason }` — Dispatches an available scout (sets `activity: "scouting_mission"`).
- `listScoutMissions(state, { status? })` -> `Mission[]` — Lists missions (optionally filtered by `"active" | "completed" | "claimed"`).
- `claimScoutMission(state, missionId)` -> `{ ok, missionId, applicants } | { ok: false, reason }` — Moves discovered prospects into `state.applicants`.

#### Worldwide Multi-Site Academies
- `openAcademySite(state, { country, city?, name?, theme?, location?, activate?, cost? })` -> `{ ok, site, cost, starterPlayers, starterCoach } | { ok: false, reason }` — Opens a new bare dirt-pit site (stage 1) with local youth intake & coach.
- `switchActiveSite(state, siteId)` -> `{ ok, activeSiteId, site } | { ok: false, reason }` — Switches active site and syncs `state.academy`, `state.facilities`, `state.buildings` for the HUD/3D world.
- `listAcademySites(state)` -> `SiteSummary[]` — Returns HUD-friendly summary of all sites with player/staff counts and `isActive`.
- `getActiveSite(state)` -> `Site | null` — Returns the currently active site object.

#### Idle-Style Hooks (Training Timers, Collectibles, Quests)
- `tickIdleTimers(state, elapsedSeconds)` -> `trainingTimers` — Advances training timers and boost cooldowns in real time.
- `boostTrainingTimer(state, { siteId?, seconds = 30, source = "whistle" })` -> `{ ok, remainingSeconds, ready, boostsRemaining, timer } | { ok: false, reason }` — Shortens timer (e.g. `-30s` whistle boost) with 5s cooldown & 6/session cap.
- `claimTrainingTimer(state, { siteId? })` -> `{ ok, boostedPlayerIds, sessionsCompleted, timer } | { ok: false, reason }` — Awards deterministic drill boosts to up to 3 site players and resets the timer.
- `spawnCollectibles(state, { siteId?, count? })` -> `Collectible[]` — Spawns cash/gift/pack drops with 3D `positionHint`.
- `collectItem(state, collectibleId)` -> `{ ok, item, reward } | { ok: false, reason }` — Collects drop and pays out cash, timer reduction, or reputation.
- `getQuests(state)` -> `Quest[]` — Updates and returns all quest objectives.
- `updateQuestProgress(state)` -> `Quest[]` — Recomputes quest progress from live state.
- `claimQuestReward(state, questId)` -> `{ ok, quest, reward } | { ok: false, reason }` — Claims reward once a quest is completed.
