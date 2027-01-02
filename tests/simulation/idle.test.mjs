// /tests/simulation/idle.test.mjs
import assert from "node:assert/strict";
import {
  createSimulation,
  tickIdleTimers,
  boostTrainingTimer,
  claimTrainingTimer,
  spawnCollectibles,
  collectItem,
  getQuests,
  claimQuestReward,
  serializeSimulation,
  restoreSimulation,
} from "../../simulation/index.js";

export function run() {
  const state = createSimulation({ seed: 8401 });
  const siteId = state.activeSiteId;
  const timer = state.idle.trainingTimers[siteId];
  assert.equal(timer.remainingSeconds, 300);

  // 1. Whistle -30s boost + cooldown + cap
  const b1 = boostTrainingTimer(state, { siteId, seconds: 30, source: "whistle" });
  assert.equal(b1.ok, true);
  assert.equal(b1.remainingSeconds, 270);

  // Immediate second boost hits cooldown
  const bCooldown = boostTrainingTimer(state, { siteId, seconds: 30 });
  assert.equal(bCooldown.ok, false);
  assert.equal(bCooldown.reason, "boost_on_cooldown");

  // Tick past cooldown and hit per-session boost cap (6 total)
  for (let i = 0; i < 5; i++) {
    tickIdleTimers(state, 6);
    const res = boostTrainingTimer(state, { siteId, seconds: 30 });
    assert.equal(res.ok, true);
  }
  tickIdleTimers(state, 10);
  const bCap = boostTrainingTimer(state, { siteId, seconds: 30 });
  assert.equal(bCap.ok, false);
  assert.equal(bCap.reason, "session_boost_cap_reached");

  // Finish timer & claim training session
  tickIdleTimers(state, 300);
  assert.equal(state.idle.trainingTimers[siteId].ready, true);
  const claimRes = claimTrainingTimer(state, { siteId });
  assert.equal(claimRes.ok, true);
  assert.ok(claimRes.boostedPlayerIds.length >= 1);
  assert.equal(state.idle.trainingTimers[siteId].ready, false);

  // 2. Collectibles spawn with siteId + positionHint and collect cleanly
  const spawned = spawnCollectibles(state, { siteId, count: 3 });
  assert.ok(spawned.length >= 1);
  const firstUncollected = state.idle.collectibles.find((c) => !c.collected);
  assert.ok(firstUncollected.siteId === siteId);
  assert.ok(firstUncollected.positionHint && typeof firstUncollected.positionHint.x === "number");
  const colRes = collectItem(state, firstUncollected.id);
  assert.equal(colRes.ok, true);
  assert.equal(collectItem(state, firstUncollected.id).ok, false, "Cannot double-collect item");

  // 3. Quests track whistle boost & pay out reward once
  const quests = getQuests(state);
  const whistleQ = quests.find((q) => q.id === "qst_whistle_boost");
  assert.equal(whistleQ.completed, true);
  const balBefore = state.finances.balance;
  const qClaim = claimQuestReward(state, "qst_whistle_boost");
  assert.equal(qClaim.ok, true);
  assert.equal(state.finances.balance, balBefore + whistleQ.reward.cash);
  assert.equal(claimQuestReward(state, "qst_whistle_boost").ok, false);

  // 4. Serialize / restore round-trip preserves all idle & quest state
  const raw = serializeSimulation(state);
  const restored = restoreSimulation(raw);
  assert.deepEqual(restored, state);
}
