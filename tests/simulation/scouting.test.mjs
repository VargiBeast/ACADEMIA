// /tests/simulation/scouting.test.mjs
import assert from "node:assert/strict";
import {
  createSimulation,
  advanceTime,
  startScoutMission,
  listScoutMissions,
  claimScoutMission,
  serializeSimulation,
} from "../../simulation/index.js";

export function run() {
  // Deterministic scout mission roundtrip
  let a = createSimulation({ seed: 8201, startingBalance: 25000 });
  let b = createSimulation({ seed: 8201, startingBalance: 25000 });

  const ma = startScoutMission(a, { country: "BR", durationWeeks: 3, focusPosition: "ST" });
  const mb = startScoutMission(b, { country: "BR", durationWeeks: 3, focusPosition: "ST" });
  assert.equal(ma.ok, true);
  assert.equal(mb.ok, true);
  assert.equal(ma.mission.status, "active");

  const scoutA = a.staff.find((s) => s.id === ma.mission.scoutId);
  assert.equal(scoutA.activity, "scouting_mission");

  // Advance 3 weeks -> mission completes deterministically
  a = advanceTime(a, { weeks: 3 });
  b = advanceTime(b, { weeks: 3 });
  assert.equal(serializeSimulation(a), serializeSimulation(b), "Scout missions must be deterministic");

  const completed = listScoutMissions(a, { status: "completed" });
  assert.equal(completed.length, 1);
  assert.ok(completed[0].prospects.length >= 1);
  assert.ok(completed[0].prospects.every((p) => p.nationality === "BR"));

  const scoutAfter = a.staff.find((s) => s.id === ma.mission.scoutId);
  assert.equal(scoutAfter.activity, "observing", "Scout should return to observing after mission");

  // Claim prospects into applicants
  const beforeApps = a.applicants.length;
  const claim = claimScoutMission(a, completed[0].id);
  assert.equal(claim.ok, true);
  assert.equal(a.applicants.length, beforeApps + claim.applicants.length);
  assert.equal(claimScoutMission(a, completed[0].id).ok, false, "Cannot double-claim mission");
}
