// /tests/simulation/competitions.test.mjs
import assert from "node:assert/strict";
import { generateCompetition, recordCompetitionResult, advanceKnockoutRound, simulatePenaltyCompetition, getPromotionRelegation } from "../../simulation/index.js";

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

  // Promotion & relegation
  const pr = getPromotionRelegation(league);
  assert.equal(pr.promoted.length, 2);
  assert.equal(pr.relegated.length, 2);

  // Knockout multi-round bracket progression
  const ko = generateCompetition({ seed: 5052, type: "knockout", participantCount: 4 });
  assert.equal(ko.fixtures.length, 2);
  for (const fx of ko.fixtures) recordCompetitionResult(ko, fx.id, 3, 1);
  advanceKnockoutRound(ko);
  assert.equal(ko.fixtures.length, 3, "Semifinals should advance to Final");
  const finalFx = ko.fixtures[2];
  recordCompetitionResult(ko, finalFx.id, 2, 0);
  advanceKnockoutRound(ko);
  assert.equal(ko.status, "completed");
  assert.equal(ko.championId, finalFx.homeId);

  // Penalty competition
  const pen = simulatePenaltyCompetition({ id: "a", name: "Academy", reputation: 60 }, { id: "b", name: "Rival", reputation: 55 });
  assert.ok(pen.winner === "home" || pen.winner === "away");
  assert.ok(pen.kicks.length >= 3);
}
