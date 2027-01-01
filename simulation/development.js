// /simulation/development.js
// Dynamic potential and player development system (Section 15).
// Pure, deterministic, safeguarding-aware youth progression.

import { TRAINING_FOCUSES } from "../data/football/presets.js";
import { POSITIONS } from "../data/football/positions.js";
import { TECHNICAL_KEYS, MENTAL_KEYS, PHYSICAL_KEYS, calculateCurrentAbility, classifyRarity } from "./attributes.js";
import { clamp, createRng } from "./rng.js";

export function getPlayerDevelopment(player, context = {}) {
  const age = player.age ?? 15;
  const ca = player.currentAbility ?? 50;
  const pa = player.hidden?.potentialAbility ?? Math.max(ca, 90);
  const gap = Math.max(0, pa - ca);

  const trainingQuality = clamp(context.trainingQuality ?? 50, 0, 100);
  const coachingAbility = clamp(context.coachingAbility ?? 50, 0, 100);
  const facilityQuality = clamp(context.facilityQuality ?? 50, 0, 100);
  const playingTime = clamp(context.playingTime ?? (player.status?.minutesPlayedSeason ?? 360) / 900, 0, 1.5);
  const mentorship = clamp(context.mentorship ?? 0, 0, 100);
  const tacticalSuitability = clamp(context.tacticalSuitability ?? 0.85, 0.4, 1.2);
  const focusKey = context.trainingFocus || "balanced";
  const focus = TRAINING_FOCUSES[focusKey] || TRAINING_FOCUSES.balanced;

  const health = clamp(player.status?.health ?? 100, 0, 100);
  const fatigue = clamp(player.status?.fatigue ?? 15, 0, 100);
  const morale = clamp(player.status?.morale ?? 70, 0, 100);
  const education = clamp(player.status?.education ?? 70, 0, 100);
  const motivation = clamp(player.status?.motivation ?? 70, 0, 100);
  const injured = (player.status?.injuredDays ?? 0) > 0;

  // Personality & hidden development curve
  const prof = (player.hidden?.professionalism ?? 100) / 100; // 0.01 - 2.0
  const devSpeed = (player.hidden?.developmentSpeed ?? 100) / 100;
  const timing = player.hidden?.growthTiming ?? 100; // <=70 early, >=135 late

  // Age curve modulated by bloom profile
  let ageFactor = 1.0;
  if (age <= 16) ageFactor = timing <= 70 ? 1.3 : timing >= 135 ? 0.85 : 1.1;
  else if (age <= 19) ageFactor = timing <= 70 ? 1.05 : timing >= 135 ? 1.2 : 1.15;
  else if (age <= 23) ageFactor = timing >= 135 ? 1.1 : 0.8;
  else if (age <= 27) ageFactor = 0.35;
  else if (age <= 31) ageFactor = 0.05;
  else ageFactor = -0.35; // veteran physical decline

  // Safeguarding & rest penalty if overworked or education neglected
  const safeguardingFactor =
    (fatigue > 75 ? 0.55 : fatigue > 55 ? 0.8 : 1.0) *
    (age < 18 && education < 45 ? 0.72 : 1.0) *
    (health < 60 ? 0.6 : 1.0);

  const environmentScore =
    trainingQuality * 0.32 +
    coachingAbility * 0.32 +
    facilityQuality * 0.24 +
    mentorship * 0.12;

  const psychologicalFactor =
    0.55 +
    (morale / 100) * 0.2 +
    (motivation / 100) * 0.2 +
    Math.min(1.5, prof) * 0.15;

  const playingTimeFactor = 0.65 + Math.min(1.2, playingTime) * 0.4;

  // Weekly growth delta in ability points (1-200 scale)
  let weeklyDelta = 0;
  if (injured) {
    weeklyDelta = -0.04;
  } else if (ageFactor < 0) {
    weeklyDelta = ageFactor * (1.2 - (player.attributes?.physical?.naturalFitness ?? 100) / 250);
  } else {
    const headroomFactor = clamp(gap / 45, 0.08, 1.35);
    weeklyDelta =
      0.16 *
      (0.45 + environmentScore / 95) *
      ageFactor *
      devSpeed *
      psychologicalFactor *
      playingTimeFactor *
      tacticalSuitability *
      safeguardingFactor *
      headroomFactor *
      (focus.multiplier ?? 1.0);
  }

  // Dynamic potential drift likelihood
  const breakthroughChance = clamp(
    0.008 +
      (environmentScore > 65 ? 0.01 : 0) +
      (morale > 80 && motivation > 75 ? 0.008 : 0) +
      (mentorship > 50 ? 0.007 : 0) +
      (timing >= 135 && age >= 17 && age <= 21 ? 0.012 : 0),
    0,
    0.08
  );

  const plateauRisk = clamp(
    0.01 +
      (fatigue > 70 ? 0.04 : 0) +
      (morale < 40 ? 0.03 : 0) +
      (playingTime < 0.15 && age >= 16 ? 0.03 : 0) +
      (prof < 0.6 ? 0.02 : 0),
    0,
    0.25
  );

  const injuryRisk = clamp(
    0.005 +
      Math.max(0, fatigue - 50) * 0.0012 -
      ((player.attributes?.physical?.injuryResistance ?? 100) / 200) * 0.004 -
      (facilityQuality / 100) * 0.002,
    0.001,
    0.12
  );

  return {
    playerId: player.id,
    age,
    currentAbility: ca,
    headroom: gap,
    bloomProfile: player.growthProgression?.bloomProfile || "standard",
    focus: focusKey,
    weeklyDelta: Number(weeklyDelta.toFixed(4)),
    projectedSeasonGain: Number((weeklyDelta * 36).toFixed(2)),
    breakthroughChance: Number(breakthroughChance.toFixed(4)),
    plateauRisk: Number(plateauRisk.toFixed(4)),
    injuryRisk: Number(injuryRisk.toFixed(4)),
    factors: {
      environmentScore: Number(environmentScore.toFixed(2)),
      ageFactor: Number(ageFactor.toFixed(2)),
      safeguardingFactor: Number(safeguardingFactor.toFixed(2)),
      psychologicalFactor: Number(psychologicalFactor.toFixed(2)),
      playingTimeFactor: Number(playingTimeFactor.toFixed(2)),
      tacticalSuitability: Number(tacticalSuitability.toFixed(2)),
    },
  };
}

export function applyPhysicalGrowth(player) {
  const gp = player.growthProgression;
  if (!gp) return;
  const age = player.age;
  const maturityRatio = age >= 19 ? 1 : clamp(0.84 + (age - 12) * 0.023, 0.84, 1);
  gp.maturityRatio = Number(maturityRatio.toFixed(3));
  player.heightCm = Math.round(gp.adultHeightCm * maturityRatio);
  player.weightKg = Math.round(gp.adultWeightKg * (0.72 + (maturityRatio - 0.84) * 1.75));
}

export function improveScoutingKnowledge(player, delta, rng) {
  if (!player.scouting) return;
  const prev = player.scouting.knowledge || 0;
  const next = clamp(prev + delta, 0, 100);
  player.scouting.knowledge = next;
  const pa = player.hidden?.potentialAbility ?? player.currentAbility;
  const uncertainty = Math.round(Math.max(3, 34 - next * 0.31));
  const r = rng || createRng(player.id);
  player.scouting.perceivedPotentialMin = clamp(
    pa - r.int(Math.floor(uncertainty * 0.3), uncertainty),
    1,
    200
  );
  player.scouting.perceivedPotentialMax = clamp(
    pa + r.int(Math.floor(uncertainty * 0.3), uncertainty),
    player.scouting.perceivedPotentialMin,
    200
  );
}

export function applyPlayerDevelopment(player, context, rng) {
  const report = getPlayerDevelopment(player, context);
  const focus = TRAINING_FOCUSES[report.focus] || TRAINING_FOCUSES.balanced;
  const pos = POSITIONS[player.position] || POSITIONS.CM;

  // Injury recovery tick
  if (player.status.injuredDays > 0) {
    const recoveryDays = 7 + Math.floor((context.medicalQuality ?? 50) / 30);
    player.status.injuredDays = Math.max(0, player.status.injuredDays - recoveryDays);
    if (player.status.injuredDays === 0) {
      player.status.health = clamp(player.status.health + 15, 70, 100);
    }
    return { report, breakthrough: false, injured: false, plateaued: false };
  }

  // Training injury check
  let injured = false;
  if (rng.chance(report.injuryRisk)) {
    const days = rng.int(7, 42);
    player.status.injuredDays = days;
    player.status.health = clamp(player.status.health - rng.int(10, 28), 35, 95);
    player.career.injuries = (player.career.injuries || 0) + 1;
    // Severe injuries can trim potential slightly
    if (days >= 30 && rng.chance(0.35)) {
      player.hidden.potentialAbility = Math.max(player.currentAbility, player.hidden.potentialAbility - rng.int(2, 6));
    }
    injured = true;
  }

  // Dynamic potential: breakthroughs & plateaus
  let breakthrough = false;
  let plateaued = false;
  if (!injured && rng.chance(report.breakthroughChance)) {
    const boost = rng.int(4, 14);
    player.hidden.potentialAbility = clamp(player.hidden.potentialAbility + boost, player.currentAbility, 200);
    player.status.morale = clamp(player.status.morale + 6, 0, 100);
    breakthrough = true;
  } else if (!injured && rng.chance(report.plateauRisk) && player.age >= 16) {
    const drop = rng.int(1, 5);
    player.hidden.potentialAbility = Math.max(player.currentAbility, player.hidden.potentialAbility - drop);
    player.status.plateauSeasons = (player.status.plateauSeasons || 0) + 0.1;
    plateaued = true;
  }

  // Distribute attribute changes
  const delta = report.weeklyDelta;
  if (!injured && Math.abs(delta) > 0.001) {
    const targetGroups = focus.groups || ["technical", "mental", "physical"];
    const targetAttrs = focus.attrs || null;

    const buckets = [
      ["technical", TECHNICAL_KEYS],
      ["mental", MENTAL_KEYS],
      ["physical", PHYSICAL_KEYS],
    ];

    // Pick 3-5 attributes per week to nudge so progression is organic, not flat
    const picks = rng.int(3, 5);
    for (let i = 0; i < picks; i++) {
      const [gName, keys] = rng.pick(buckets);
      const key = targetAttrs && rng.chance(0.6) ? rng.pick(targetAttrs) : rng.pick(keys);
      const groupObj =
        player.attributes.technical[key] !== undefined
          ? player.attributes.technical
          : player.attributes.mental[key] !== undefined
          ? player.attributes.mental
          : player.attributes.physical;
      const inFocus = targetGroups.includes(gName) || (targetAttrs && targetAttrs.includes(key));
      const posW = pos.weights?.[gName]?.[key] || 0.9;
      const stepProb = Math.abs(delta) * (inFocus ? 1.35 : 0.75) * (0.7 + posW * 0.3);
      if (rng.chance(clamp(stepProb, 0, 0.95))) {
        const dir = delta >= 0 ? 1 : -1;
        if (dir > 0 && player.currentAbility >= player.hidden.potentialAbility) continue;
        groupObj[key] = clamp(groupObj[key] + dir, 1, 200);
      }
    }
  }

  // Fatigue, recovery, and education ticks
  if (focus.fatigueRecovery) {
    player.status.fatigue = clamp(player.status.fatigue - focus.fatigueRecovery, 0, 100);
  } else {
    const recovery = Math.round(6 + (context.medicalQuality ?? 30) * 0.08);
    player.status.fatigue = clamp(player.status.fatigue - recovery + rng.int(0, 4), 5, 100);
  }
  if (focus.educationBoost) {
    player.status.education = clamp(player.status.education + focus.educationBoost, 0, 100);
  } else if (player.age < 18) {
    const eduDrift = (context.educationQuality ?? 50) >= 50 ? 1 : -1;
    if (rng.chance(0.35)) player.status.education = clamp(player.status.education + eduDrift, 20, 100);
  }

  // Recalculate CA, peak, rarity, and slightly refine scouting knowledge
  player.currentAbility = calculateCurrentAbility(player.attributes, player.position);
  if (player.currentAbility > (player.career.peakAbility || 0)) {
    player.career.peakAbility = player.currentAbility;
  }
  player.rarity = classifyRarity(player);
  if ((player.scouting?.knowledge ?? 0) < 100 && rng.chance(0.25)) {
    improveScoutingKnowledge(player, rng.int(2, 6), rng);
  }

  return { report, breakthrough, injured, plateaued };
}

export function retrainPlayerPosition(player, newPosition) {
  if (!player || !POSITIONS[newPosition]) {
    return { ok: false, reason: "invalid_position" };
  }
  if (player.position === "GK" || newPosition === "GK") {
    return { ok: false, reason: "goalkeeper_retraining_unsupported" };
  }
  if (!player.positions) player.positions = [player.position];
  if (!player.positions.includes(newPosition)) {
    player.positions.push(newPosition);
  }
  player.retrainingTarget = newPosition;
  player.academyHistory = player.academyHistory || [];
  player.academyHistory.push({
    season: player.contract?.joinedSeason ?? 1,
    event: "position_retrain",
    detail: `Added secondary position ${newPosition}`,
  });
  return { ok: true, position: newPosition, positions: player.positions };
}
