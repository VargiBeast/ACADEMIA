// /tests/simulation/events.test.mjs
import assert from "node:assert/strict";
import { createSimulation, generateEvents, resolveEvent } from "../../simulation/index.js";
import { EVENT_TEMPLATES } from "../../data/football/events.js";

export function run() {
  const state = createSimulation({ seed: 7070 });
  state.season = 5;
  state.academy.reputation = 45;

  const firstBatch = generateEvents(state, { maxEvents: 2 });
  assert.ok(firstBatch.length >= 1, "Should generate eligible events");
  state.events.active.push(...firstBatch);

  // Cooldown enforcement: calling generateEvents again in same season must NOT repeat same templateId
  const secondBatch = generateEvents(state, { maxEvents: 2 });
  for (const e2 of secondBatch) {
    assert.ok(!firstBatch.some((e1) => e1.templateId === e2.templateId), `Cooldown violated for ${e2.templateId}`);
  }

  // Resolving an event moves it to history
  const evt = state.events.active[0];
  const res = resolveEvent(state, evt.id, evt.choices[0].id);
  assert.equal(res.ok, true);
  assert.ok(state.events.history.some((h) => h.id === evt.id));
  assert.ok(EVENT_TEMPLATES.length >= 30, `Expected >=30 event templates, got ${EVENT_TEMPLATES.length}`);
}
