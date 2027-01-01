// /tests/simulation/competitions.test.mjs
import assert from "node:assert/strict";
import { generateCompetition, recordCompetitionResult } from "../../simulation/index.js";

export function run() {
  const league = generateCompetition({
    seed: 5050,
    type: "youth_league",
    participantCount: 6,
    doubleRound: false,
    academyId: "acad_1",
    academyName: "Test Academy",
  });
  assert.equal(league.teams.length, 6);
  assert.equal(league.fixtures.length, 15, "6-team single round-robin has 15 matches");
  assert.ok(league.teams.filter((t) => !t.isUserAcademy).every((t) => t.isSimulatedOpponent));

  // Play all fixtures and verify champion & standings invariants
  for (const fx of league.fixtures) {
    recordCompetitionResult(league, fx.id, 2, 1);
  }
  assert.equal(league.status, "completed");
  assert.ok(league.championId);
  const totalPlayed = league.standings.reduce((s, r) => s + r.played, 0);
  assert.equal(totalPlayed, 30);

  // Academy World Cup generation
  const wc = generateCompetition({ seed: 5051, type: "academy_world_cup", participantCount: 16 });
  assert.equal(wc.teams.length, 16);
  assert.equal(wc.format, "group_and_knockout");
}
