// /tests/simulation/demo.mjs
// Working CLI demonstration of ACADEMIA GROK 2 simulation engine (v2.1.0).
import {
  createSimulation,
  advanceTime,
  simulateMatch,
  evaluateTransfer,
  getPlayerDevelopment,
  serializeSimulation,
  restoreSimulation,
  startScoutMission,
  listScoutMissions,
  claimScoutMission,
  openAcademySite,
  switchActiveSite,
  boostTrainingTimer,
  collectItem,
  getQuests,
  claimQuestReward,
} from "../../simulation/index.js";

let state = createSimulation({ seed: 20270101, academyName: "Trondheim Football Academy", country: "NO" });
console.log(`Initialized ${state.academy.name} [Stage ${state.academy.stage} Dirt Pit] (${state.date}, Balance: €${state.finances.balance})`);
console.log(`Squad: ${state.players.length} | Staff NPCs: ${state.staff.length} | Collectibles: ${state.idle.collectibles.length} | Quests: ${state.quests.length}`);

// Idle whistle boost & collectible pickup
const boost = boostTrainingTimer(state, { seconds: 30, source: "whistle" });
const drop = state.idle.collectibles.find((c) => !c.collected);
const picked = drop ? collectItem(state, drop.id) : null;
const qClaim = claimQuestReward(state, "qst_whistle_boost");
console.log(`Idle whistle boost: remaining=${boost.remainingSeconds}s | Picked up: ${picked?.item?.label} | Quest claimed: ${qClaim.ok}`);

// Launch scout mission to Brazil
const mission = startScoutMission(state, { country: "BR", durationWeeks: 3 });
state = advanceTime(state, { weeks: 4 });
const done = listScoutMissions(state, { status: "completed" });
if (done.length) {
  const claimed = claimScoutMission(state, done[0].id);
  console.log(`Scout mission (${done[0].countryName}) returned ${claimed.applicants.length} prospects!`);
}

// Sample 7v7 match & transfer evaluation
const star = state.players.slice().sort((a, b) => b.currentAbility - a.currentAbility)[0];
const dev = getPlayerDevelopment(star, { trainingQuality: 45, coachingAbility: 45, facilityQuality: 40 });
const match = simulateMatch(state, { teamSize: 7, detailed: true });
const offerEval = evaluateTransfer(state, { playerId: star.id, fee: 25000, sellOnPct: 15 });
console.log(`Top prospect: ${star.name} (${star.position}, CA ${star.currentAbility}, +${dev.projectedSeasonGain}/season) | Transfer eval: ${offerEval.decision}`);
console.log(`Sample 7v7 match: ${match.homeTeam.name} ${match.score.home} - ${match.score.away} ${match.awayTeam.name} (xG ${match.stats.home.xg} - ${match.stats.away.xg})`);

// Advance 5 seasons & open a second worldwide academy in Barcelona
for (let i = 0; i < 5; i++) state = advanceTime(state, "season");
const barca = openAcademySite(state, { country: "ES", city: "Barcelona", activate: true });
if (barca.ok) {
  console.log(`Opened 2nd site: ${barca.site.name} (${barca.site.theme} / ${barca.site.location}, Stage ${barca.site.stage})`);
  switchActiveSite(state, state.sites[0].id);
}

const saved = serializeSimulation(state);
const restored = restoreSimulation(saved);
console.log(`After 5 seasons -> Date: ${restored.date} | Sites: ${restored.sites.length} | Graduates: ${restored.graduates.length} | Balance: €${restored.finances.balance} | Quests done: ${getQuests(restored).filter((q) => q.completed).length}/${restored.quests.length} | Save: ${saved.length} bytes`);
