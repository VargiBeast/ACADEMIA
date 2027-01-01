// /tests/simulation/match.test.mjs
import assert from "node:assert/strict";
import { createSimulation, simulateMatch } from "../../simulation/index.js";

export function run() {
  const state = createSimulation({ seed: 3030 });

  // 7v7 detailed match
  const m7 = simulateMatch(state, { teamSize: 7, detailed: true, seed: 3031 });
  assert.equal(m7.teamSize, 7);
  assert.equal(m7.possession.home + m7.possession.away, 100);
  assert.ok(m7.stats.home.xg >= 0 && m7.stats.away.xg >= 0);
  assert.equal(m7.heatMap.home.length, 6);
  assert.ok(m7.ratings.length >= 14);
  for (const r of m7.ratings) {
    assert.ok(r.rating >= 3.0 && r.rating <= 10.0, `Invalid rating: ${r.rating}`);
  }

  // 11v11 knockout match must produce a winner (regular, ET, or penalties)
  const m11 = simulateMatch(state, { teamSize: 11, knockout: true, detailed: true, seed: 3032 });
  assert.equal(m11.teamSize, 11);
  assert.ok(m11.winner === "home" || m11.winner === "away", "Knockout match cannot end in draw");

  // Instant mode (detailed: false) works and returns valid score/stats
  const mFast = simulateMatch(state, { teamSize: 7, detailed: false, seed: 3033 });
  assert.ok(Number.isInteger(mFast.score.home) && Number.isInteger(mFast.score.away));
}
