// /tests/simulation/careers.test.mjs
import assert from "node:assert/strict";
import { createSimulation, advanceTime, createTestimonialMatch } from "../../simulation/index.js";

export function run() {
  let state = createSimulation({ seed: 6060, preset: "Casual" });
  // Run 25 seasons so graduates progress through full pro careers, retire, and have children
  for (let i = 0; i < 25; i++) {
    state = advanceTime(state, "season");
  }

  assert.ok(state.graduates.length >= 25, `Expected >=25 graduates over 25 seasons, got ${state.graduates.length}`);
  assert.ok(state.graduates.some((g) => g.career.appearances > 0), "Graduates must accumulate senior appearances");
  assert.ok(state.graduates.some((g) => g.retired && g.career.postCareerRole), "Older graduates must retire with post-career roles");
  assert.ok(state.history.collection.countries.length >= 1, "Collection should track graduate countries");
  assert.ok(state.history.collection.positions.length >= 3, "Collection should track graduate positions");
  assert.ok(Object.keys(state.relationships.familyTrees).length >= 10, "Family trees must be tracked");

  // Testimonial match for a retired graduate
  const legend = state.graduates.find((g) => g.retired);
  assert.ok(legend, "Need a retired graduate for testimonial test");
  const testRes = createTestimonialMatch(state, legend.id);
  assert.equal(testRes.ok, true);
  assert.ok(testRes.revenue > 0 && testRes.attendance >= 500);
  assert.equal(createTestimonialMatch(state, legend.id).ok, false, "Testimonial cannot be repeated");
}
