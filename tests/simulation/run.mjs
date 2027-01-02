// /tests/simulation/run.mjs
// Automated Node.js test runner for ACADEMIA GROK 2 simulation engine.
import * as interfaceSuite from "./interface.test.mjs";
import * as determinismSuite from "./determinism.test.mjs";
import * as playersSuite from "./players.test.mjs";
import * as recruitmentSuite from "./recruitment.test.mjs";
import * as matchSuite from "./match.test.mjs";
import * as economySuite from "./economy.test.mjs";
import * as competitionsSuite from "./competitions.test.mjs";
import * as careersSuite from "./careers.test.mjs";
import * as eventsSuite from "./events.test.mjs";
import * as staffSuite from "./staff.test.mjs";
import * as scoutingSuite from "./scouting.test.mjs";
import * as sitesSuite from "./sites.test.mjs";
import * as idleSuite from "./idle.test.mjs";
import * as stress100Suite from "./stress100.test.mjs";

const suites = [
  ["interface (Section 25 & 26 contract)", interfaceSuite],
  ["determinism (same seed & save/restore)", determinismSuite],
  ["players (1-200 attributes, growth, rarity)", playersSuite],
  ["recruitment (channels, neutrality, capacity)", recruitmentSuite],
  ["match (7v7, 11v11, knockout, xG, maps)", matchSuite],
  ["economy (transfers, clauses, sustainability)", economySuite],
  ["competitions (leagues, World Cup, standings)", competitionsSuite],
  ["careers (graduation, retirement, families)", careersSuite],
  ["events (anti-repetition, cooldowns, choices)", eventsSuite],
  ["staff (hire/fire/assign, NPC data, effects)", staffSuite],
  ["scouting (regional missions & prospects)", scoutingSuite],
  ["sites (dirt-pit start, worldwide sites, migration)", sitesSuite],
  ["idle (timers, whistle boost, collectibles, quests)", idleSuite],
  ["stress100 (100-season stability & perf)", stress100Suite],
];

let passed = 0;
let failed = 0;
const totalStart = performance.now();

console.log("=== ACADEMIA GROK 2 Simulation Test Suite ===");
for (const [name, suite] of suites) {
  const t0 = performance.now();
  try {
    const details = await suite.run();
    const ms = Math.round(performance.now() - t0);
    passed += 1;
    console.log(`[PASS] ${name} (${ms}ms)`);
    if (details && typeof details === "object") {
      console.log("       ", JSON.stringify(details));
    }
  } catch (err) {
    const ms = Math.round(performance.now() - t0);
    failed += 1;
    console.error(`[FAIL] ${name} (${ms}ms):`, err?.stack || err);
  }
}

const totalMs = Math.round(performance.now() - totalStart);
console.log(`=== Result: ${passed}/${suites.length} passed, ${failed} failed in ${totalMs}ms ===`);
if (failed > 0) process.exit(1);
