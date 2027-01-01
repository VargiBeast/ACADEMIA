// /tests/simulation/players.test.mjs
import assert from "node:assert/strict";
import {
  createPlayer,
  getPlayerDevelopment,
  improveScoutingKnowledge,
  classifyRarity,
  retrainPlayerPosition,
  createRng,
} from "../../simulation/index.js";
import { TECHNICAL_KEYS, MENTAL_KEYS, PHYSICAL_KEYS, HIDDEN_KEYS } from "../../simulation/attributes.js";

export function run() {
  const rng = createRng(40404);
  const players = Array.from({ length: 60 }, (_, i) => createPlayer({ rng, id: `plr_t_${i}` }));

  // Attribute schema & 1-200 bounds
  for (const p of players) {
    assert.ok(p.currentAbility >= 1 && p.currentAbility <= 200);
    assert.ok(p.hidden.potentialAbility >= p.currentAbility && p.hidden.potentialAbility <= 200);
    for (const k of TECHNICAL_KEYS) assert.ok(p.attributes.technical[k] >= 1 && p.attributes.technical[k] <= 200);
    for (const k of MENTAL_KEYS) assert.ok(p.attributes.mental[k] >= 1 && p.attributes.mental[k] <= 200);
    for (const k of PHYSICAL_KEYS) assert.ok(p.attributes.physical[k] >= 1 && p.attributes.physical[k] <= 200);
    for (const k of HIDDEN_KEYS) assert.ok(p.hidden[k] >= 1 && p.hidden[k] <= 200);
    assert.ok(p.scouting.perceivedPotentialMin <= p.scouting.perceivedPotentialMax);
  }

  // Uniqueness: players are not clones with different names
  const signatures = new Set(players.map((p) => `${p.position}-${p.currentAbility}-${p.attributes.technical.passing}-${p.attributes.physical.pace}`));
  assert.ok(signatures.size >= 50, `Expected diverse players, got ${signatures.size}/60 unique signatures`);

  // Scouting fog-of-war narrows uncertainty
  const rookie = createPlayer({ seed: 123, scoutingLevel: 0 });
  const spreadBefore = rookie.scouting.perceivedPotentialMax - rookie.scouting.perceivedPotentialMin;
  improveScoutingKnowledge(rookie, 95, createRng(123));
  const spreadAfter = rookie.scouting.perceivedPotentialMax - rookie.scouting.perceivedPotentialMin;
  assert.ok(spreadAfter <= spreadBefore, "Higher scouting knowledge should narrow potential spread");

  // Development breakdown reacts to environment & safeguarding
  const devGood = getPlayerDevelopment(rookie, { trainingQuality: 90, coachingAbility: 90, facilityQuality: 90, playingTime: 1.0 });
  const devPoor = getPlayerDevelopment(rookie, { trainingQuality: 15, coachingAbility: 15, facilityQuality: 15, playingTime: 0.1 });
  assert.ok(devGood.weeklyDelta > devPoor.weeklyDelta, "Better coaching/facilities should speed development");

  // Rarity: Icon & Immortal require real career accomplishments
  const phenom = createPlayer({ seed: 7, currentAbility: 196, potentialAbility: 200 });
  assert.equal(classifyRarity(phenom), "generational", "Youth without career achievements must not be Icon/Immortal yet");
  phenom.career.peakAbility = 198;
  phenom.career.trophies = 7;
  phenom.career.internationalCaps = 85;
  phenom.career.awards = [{ season: 10, name: "World Player" }, { season: 11, name: "World Player" }];
  assert.equal(classifyRarity(phenom), "immortal", "Accomplished legend should earn Immortal rarity");

  // Position retraining
  const winger = createPlayer({ seed: 19, position: "LW" });
  const rOk = retrainPlayerPosition(winger, "AM");
  assert.equal(rOk.ok, true);
  assert.ok(winger.positions.includes("AM"));
  assert.equal(retrainPlayerPosition(winger, "GK").ok, false);
}
