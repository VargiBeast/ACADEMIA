// /tests/simulation/interface.test.mjs
import assert from "node:assert/strict";
import * as sim from "../../simulation/index.js";

export function run() {
  // 1. Section 25 required exports
  const requiredExports = [
    "createSimulation",
    "createPlayer",
    "generateApplicants",
    "advanceTime",
    "simulateMatch",
    "evaluateTransfer",
    "generateCompetition",
    "generateEvents",
    "getPlayerDevelopment",
    "serializeSimulation",
    "restoreSimulation",
  ];
  for (const name of requiredExports) {
    assert.equal(typeof sim[name], "function", `Missing required export: ${name}`);
  }

  // 2. Section 26 required state contract
  const state = sim.createSimulation({ seed: 1001 });
  const requiredFields = [
    "schemaVersion", "seed", "date", "season", "academy", "manager",
    "facilities", "buildings", "players", "applicants", "graduates",
    "staff", "clubs", "competitions", "fixtures", "finances",
    "transfers", "relationships", "history", "events", "settings",
  ];
  for (const key of requiredFields) {
    assert.ok(key in state, `Missing Section 26 state property: ${key}`);
  }
  assert.match(state.date, /^\d{4}-\d{2}-\d{2}$/, "Date must be ISO YYYY-MM-DD");
  assert.ok(Number.isInteger(state.finances.balance), "Monetary balance must be integer");

  // 3. Serialization & restore roundtrip + validation
  const raw = sim.serializeSimulation(state);
  assert.equal(typeof raw, "string");
  const restored = sim.restoreSimulation(raw);
  assert.deepEqual(restored, state);
  assert.throws(() => sim.restoreSimulation("{}"), /missing required field/i);
}
