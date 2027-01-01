// /tests/simulation/determinism.test.mjs
import assert from "node:assert/strict";
import {
  createSimulation,
  advanceTime,
  simulateMatch,
  generateApplicants,
  serializeSimulation,
  restoreSimulation,
} from "../../simulation/index.js";

export function run() {
  // Same seed produces bit-for-bit identical simulation over 3 seasons
  let a = createSimulation({ seed: 77742, academyName: "Nordic FC" });
  let b = createSimulation({ seed: 77742, academyName: "Nordic FC" });
  assert.equal(serializeSimulation(a), serializeSimulation(b));

  for (let i = 0; i < 3; i++) {
    a = advanceTime(a, "season");
    b = advanceTime(b, "season");
  }
  assert.equal(serializeSimulation(a), serializeSimulation(b), "3-season runs with identical seed must match exactly");

  // Different seeds diverge
  const c = createSimulation({ seed: 99999, academyName: "Nordic FC" });
  assert.notEqual(serializeSimulation(a), serializeSimulation(c));

  // Save/restore mid-run produces identical future state to uninterrupted run
  const base = createSimulation({ seed: 54321 });
  const midA = advanceTime(base, { weeks: 20 });
  const saved = serializeSimulation(midA);
  const midB = restoreSimulation(saved);

  const endA = advanceTime(midA, { weeks: 40 });
  const endB = advanceTime(midB, { weeks: 40 });
  assert.equal(serializeSimulation(endA), serializeSimulation(endB), "Restored state must evolve identically");

  // Match & applicant determinism
  const m1 = simulateMatch(restoreSimulation(saved), { teamSize: 7, knockout: true });
  const m2 = simulateMatch(restoreSimulation(saved), { teamSize: 7, knockout: true });
  assert.deepEqual(m1, m2);

  const app1 = generateApplicants(restoreSimulation(saved), { count: 6 });
  const app2 = generateApplicants(restoreSimulation(saved), { count: 6 });
  assert.deepEqual(app1, app2);
}
