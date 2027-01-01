// /tests/simulation/demo.mjs
// Working CLI demonstration of ACADEMIA GROK 2 simulation engine (Deliverable #4).
import {
  createSimulation,
  advanceTime,
  simulateMatch,
  evaluateTransfer,
  getPlayerDevelopment,
  serializeSimulation,
  restoreSimulation,
} from "../../simulation/index.js";

let state = createSimulation({ seed: 20270101, academyName: "Trondheim Football Academy", country: "NO" });
console.log(`Initialized ${state.academy.name} (${state.date}, Season ${state.season})`);
console.log(`Initial squad: ${state.players.length} players | Applicants: ${state.applicants.length} | Balance: €${state.finances.balance}`);

const star = state.players.slice().sort((a, b) => b.currentAbility - a.currentAbility)[0];
const dev = getPlayerDevelopment(star, { trainingQuality: 65, coachingAbility: 60, facilityQuality: 55 });
console.log(`Top prospect: ${star.name} (${star.position}, age ${star.age}, CA ${star.currentAbility}, rarity ${star.rarity}, projected +${dev.projectedSeasonGain}/season)`);

const match = simulateMatch(state, { teamSize: 7, detailed: true });
console.log(`Sample 7v7 match: ${match.homeTeam.name} ${match.score.home} - ${match.score.away} ${match.awayTeam.name} (xG ${match.stats.home.xg} - ${match.stats.away.xg}, Poss ${match.possession.home}%-${match.possession.away}%)`);

const offerEval = evaluateTransfer(state, { playerId: star.id, fee: 25000, sellOnPct: 15 });
console.log(`Transfer evaluation for €25,000 + 15% sell-on: decision=${offerEval.decision} (fairValue=€${offerEval.fairValue})`);

for (let i = 0; i < 5; i++) {
  state = advanceTime(state, "season");
}
const saved = serializeSimulation(state);
const restored = restoreSimulation(saved);
console.log(`After 5 seasons -> Date: ${restored.date} | Graduates: ${restored.graduates.length} | Trophies: ${restored.history.trophies.length} | Balance: €${restored.finances.balance} | Save size: ${saved.length} bytes`);
