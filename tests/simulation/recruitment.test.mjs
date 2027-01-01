// /tests/simulation/recruitment.test.mjs
import assert from "node:assert/strict";
import { createSimulation, generateApplicants, acceptApplicant, createRng } from "../../simulation/index.js";

export function run() {
  const state = createSimulation({ seed: 2027, reputation: 65, capacity: 13, scholarships: 2 });
  const rng = createRng(8888);

  // Statistical neutrality check: financial background must NOT determine football ability
  const sample = [];
  for (let i = 0; i < 12; i++) {
    sample.push(...generateApplicants(state, { count: 25, rng }));
  }
  const byBg = { low: [], affluent: [] };
  for (const app of sample) {
    if (app.financialBackground === "low") byBg.low.push(app.player.hidden.potentialAbility);
    if (app.financialBackground === "affluent") byBg.affluent.push(app.player.hidden.potentialAbility);
  }
  const mean = (arr) => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
  const diff = Math.abs(mean(byBg.affluent) - mean(byBg.low));
  assert.ok(diff < 12, `Financial background should not bias potential (diff=${diff.toFixed(2)})`);

  // Capacity & waitlisting
  state.applicants = generateApplicants(state, { count: 6 });
  let acceptedCount = 0;
  for (const app of state.applicants.slice()) {
    const res = acceptApplicant(state, app.id, { scholarship: false });
    if (res.ok) acceptedCount++;
  }
  assert.equal(state.players.length, 13, "Should stop admitting at academy capacity");
  assert.ok(acceptedCount >= 1);
  assert.ok(state.applicants.some((a) => a.status === "waitlisted"), "Overflow applicants should be waitlisted");
}
