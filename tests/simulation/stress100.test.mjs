// /tests/simulation/stress100.test.mjs
import assert from "node:assert/strict";
import {
  createSimulation,
  advanceTime,
  serializeSimulation,
  restoreSimulation,
  hireStaff,
  startScoutMission,
  listScoutMissions,
  claimScoutMission,
  openAcademySite,
  switchActiveSite,
  boostTrainingTimer,
  tickIdleTimers,
  claimTrainingTimer,
  collectItem,
  getQuests,
  claimQuestReward,
} from "../../simulation/index.js";

export function run() {
  const t0 = performance.now();
  let state = createSimulation({ seed: 2026100, preset: "Casual" });
  let totalMatches = 0;
  let missionsClaimed = 0;
  let itemsCollected = 0;
  let questsClaimed = 0;

  for (let s = 1; s <= 100; s++) {
    // Exercise new features periodically across the 100-season dynasty
    if (s === 2 && state.staffMarket.length > 0) {
      hireStaff(state, state.staffMarket[0].id);
    }
    if (s % 5 === 1) {
      startScoutMission(state, { country: s % 10 === 1 ? "BR" : "ES", durationWeeks: 3 });
    }
    if (s === 6 && state.finances.balance >= 25000) {
      const opened = openAcademySite(state, { country: "ES", city: "Barcelona" });
      if (opened.ok) {
        switchActiveSite(state, opened.site.id);
        switchActiveSite(state, state.sites[0].id);
      }
    }

    // Exercise idle boost, claim, collectible pickup, and quest rewards
    boostTrainingTimer(state, { seconds: 30, source: "whistle" });
    tickIdleTimers(state, 300);
    claimTrainingTimer(state);
    const drop = state.idle.collectibles.find((c) => !c.collected);
    if (drop && collectItem(state, drop.id).ok) itemsCollected += 1;

    state = advanceTime(state, "season");
    totalMatches += state.lastTickReport.matchesPlayed;

    for (const m of listScoutMissions(state, { status: "completed" })) {
      if (claimScoutMission(state, m.id).ok) missionsClaimed += 1;
    }
    for (const q of getQuests(state)) {
      if (q.completed && !q.claimed && claimQuestReward(state, q.id).ok) questsClaimed += 1;
    }

    // Hard invariants every single season
    assert.equal(state.season, s + 1, `Season counter mismatch at season ${s}`);
    assert.match(state.date, /^\d{4}-\d{2}-\d{2}$/, "Valid ISO date");
    assert.ok(state.players.length >= 7, `Squad fell below 7 at season ${s}: ${state.players.length}`);
    assert.ok(Number.isFinite(state.finances.balance) && Number.isInteger(state.finances.balance), `Non-integer balance at season ${s}`);
    assert.ok(state.academy.reputation >= 1 && state.academy.reputation <= 100);
    for (const p of state.players) {
      assert.ok(p.currentAbility >= 1 && p.currentAbility <= 200, "Player CA out of 1-200 bounds");
      assert.ok(p.age >= 12 && p.age <= 18, `Academy player age out of bounds: ${p.age}`);
    }
  }

  const elapsedMs = Math.round(performance.now() - t0);
  const serialized = serializeSimulation(state);
  const restored = restoreSimulation(serialized);
  assert.equal(restored.season, 101);
  assert.equal(state.history.seasons.length, 100);

  const retiredCount = state.graduates.filter((g) => g.retired).length;
  const multiGenCount = [...state.players, ...state.graduates].filter((p) => (p.family?.generation || 1) >= 2).length;
  const returningStaff = state.staff.filter((st) => st.isFormerGraduate).length;

  assert.ok(state.graduates.length >= 100, `Expected >=100 graduates over 100 seasons, got ${state.graduates.length}`);
  assert.ok(retiredCount >= 50, `Expected >=50 retired graduates over 100 seasons, got ${retiredCount}`);
  assert.ok(totalMatches >= 1000, `Expected >=1000 youth matches over 100 seasons, got ${totalMatches}`);
  assert.ok(state.staff.length <= 20, `Staff payroll should stay bounded, got ${state.staff.length}`);
  assert.ok(state.finances.balance > -50000, `Finances spiraled into bankruptcy: ${state.finances.balance}`);
  assert.ok(state.finances.balance < 500_000_000, `Finances inflated unrealistically: ${state.finances.balance}`);
  assert.ok(state.history.trophies.length >= 1, `Academy should win at least 1 trophy over 100 seasons`);
  assert.ok(missionsClaimed >= 10, `Expected >=10 scout missions claimed, got ${missionsClaimed}`);
  assert.ok(state.sites.length >= 2, "Expected worldwide expansion to >=2 academy sites");
  assert.ok(itemsCollected >= 10, `Expected >=10 collectibles picked up, got ${itemsCollected}`);
  assert.ok(questsClaimed >= 5, `Expected >=5 quests claimed, got ${questsClaimed}`);

  return {
    seasons: 100,
    elapsedMs,
    totalMatches,
    graduates: state.graduates.length,
    retired: retiredCount,
    multiGenPlayers: multiGenCount,
    returningLegendStaff: returningStaff,
    sites: state.sites.length,
    missionsClaimed,
    itemsCollected,
    questsClaimed,
    trophies: state.history.trophies.length,
    finalBalance: state.finances.balance,
    saveBytes: serialized.length,
  };
}
