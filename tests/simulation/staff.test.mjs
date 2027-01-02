// /tests/simulation/staff.test.mjs
import assert from "node:assert/strict";
import {
  createSimulation,
  generateStaffCandidates,
  hireStaff,
  fireStaff,
  assignStaffToSite,
  getSiteStaffEffects,
  openAcademySite,
  startScoutMission,
} from "../../simulation/index.js";

export function run() {
  const state = createSimulation({ seed: 8101, startingBalance: 60000 });

  // Starter staff must have complete NPC rendering data
  assert.ok(state.staff.length >= 2);
  for (const st of state.staff) {
    assert.ok(st.id && st.name && st.role);
    assert.ok(st.appearance && typeof st.appearance.seed === "number" && st.appearance.kitColor);
    assert.ok(st.siteId === state.activeSiteId);
    assert.ok(typeof st.activity === "string");
    assert.ok(st.positionHint && typeof st.positionHint.x === "number" && typeof st.positionHint.z === "number" && st.positionHint.zone);
  }

  // Generate candidates & hire a medical + receptionist staff member
  const cands = generateStaffCandidates(state, { count: 6 });
  assert.equal(cands.length, 6);
  const medCand = cands.find((c) => c.role === "medical");
  assert.ok(medCand);
  const beforeMed = getSiteStaffEffects(state, state.activeSiteId).medicalBonus;
  const hired = hireStaff(state, medCand.id);
  assert.equal(hired.ok, true);
  assert.ok(hired.staff.appearance && hired.staff.positionHint);
  const afterMed = getSiteStaffEffects(state, state.activeSiteId).medicalBonus;
  assert.ok(afterMed > beforeMed, "Hiring medical staff should increase medicalBonus");

  // Scout on active mission cannot be fired
  const mRes = startScoutMission(state, { country: "BR", durationWeeks: 2 });
  assert.equal(mRes.ok, true);
  const busyScout = state.staff.find((s) => s.id === mRes.mission.scoutId);
  assert.equal(fireStaff(state, busyScout.id).ok, false);

  // Assign hired medical staff to a newly opened 2nd site
  const openRes = openAcademySite(state, { country: "ES", city: "Barcelona" });
  assert.equal(openRes.ok, true);
  const moveRes = assignStaffToSite(state, hired.staff.id, openRes.site.id);
  assert.equal(moveRes.ok, true);
  assert.equal(hired.staff.siteId, openRes.site.id);

  // Fire medical staff cleanly
  const fireRes = fireStaff(state, hired.staff.id);
  assert.equal(fireRes.ok, true);
  assert.ok(!state.staff.some((s) => s.id === hired.staff.id));
}
