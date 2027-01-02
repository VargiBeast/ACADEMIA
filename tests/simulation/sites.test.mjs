// /tests/simulation/sites.test.mjs
import assert from "node:assert/strict";
import {
  createSimulation,
  advanceTime,
  openAcademySite,
  switchActiveSite,
  listAcademySites,
  getActiveSite,
  serializeSimulation,
  restoreSimulation,
} from "../../simulation/index.js";

export function run() {
  // 1. New game starts from a bare dirt pit with minimal facilities
  const state = createSimulation({ seed: 8301, startingBalance: 60000 });
  assert.equal(state.academy.stage, 1);
  assert.equal(state.buildings.length, 1);
  assert.equal(state.buildings[0].type, "dirt_pitch");
  assert.ok(state.facilities.pitchQuality <= 15 && state.facilities.trainingQuality <= 15);
  assert.equal(listAcademySites(state).length, 1);

  // 2. Open worldwide sites in Spain & Japan, each starting from bare dirt pitch
  const esRes = openAcademySite(state, { country: "ES", city: "Barcelona" });
  assert.equal(esRes.ok, true);
  assert.equal(esRes.site.stage, 1);
  assert.equal(esRes.site.theme, "mediterranean");
  assert.equal(esRes.site.location, "coastal-barcelona");
  assert.equal(esRes.site.buildings[0].type, "dirt_pitch");
  assert.equal(esRes.starterPlayers.length, 5);

  const jpRes = openAcademySite(state, { country: "JP", city: "Tokyo", activate: true });
  assert.equal(jpRes.ok, true);
  assert.equal(state.activeSiteId, jpRes.site.id);
  assert.equal(state.academy.country, "JP");
  assert.equal(state.academy.theme, "japanese");
  assert.equal(state.academy.location, "tokyo");
  assert.equal(listAcademySites(state).length, 3);

  // 3. Switch active site back to Barcelona
  const sw = switchActiveSite(state, esRes.site.id);
  assert.equal(sw.ok, true);
  assert.equal(getActiveSite(state).id, esRes.site.id);
  assert.equal(state.academy.country, "ES");

  // 4. Backward-compatible migration of a v2.0.0 save (without sites, scoutMissions, idle, quests, NPC appearance)
  const legacySave = JSON.parse(serializeSimulation(createSimulation({ seed: 8302 })));
  legacySave.schemaVersion = "2.0.0";
  delete legacySave.sites;
  delete legacySave.activeSiteId;
  delete legacySave.scoutMissions;
  delete legacySave.staffMarket;
  delete legacySave.idle;
  delete legacySave.quests;
  for (const st of legacySave.staff) {
    delete st.appearance;
    delete st.positionHint;
    delete st.siteId;
    delete st.activity;
  }

  const migrated = restoreSimulation(JSON.stringify(legacySave));
  assert.equal(migrated.schemaVersion, "2.1.0");
  assert.equal(migrated.sites.length, 1);
  assert.ok(migrated.activeSiteId);
  assert.ok(Array.isArray(migrated.scoutMissions));
  assert.ok(migrated.idle && migrated.idle.trainingTimers[migrated.activeSiteId]);
  assert.ok(Array.isArray(migrated.quests) && migrated.quests.length >= 5);
  assert.ok(migrated.staff.every((st) => st.appearance && st.positionHint && st.siteId));

  // Migrated save advances cleanly
  const next = advanceTime(migrated, { weeks: 4 });
  assert.equal(next.lastTickReport.weeksProcessed, 4);
}
