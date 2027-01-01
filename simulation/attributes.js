// /simulation/attributes.js
// Internal 1-200 attribute system (Technical, Mental, Physical, Hidden),
// CA computation, and 9-tier rarity classification.

import { POSITIONS } from "../data/football/positions.js";
import { RARITY_TIERS } from "../data/football/presets.js";
import { clamp } from "./rng.js";

export const TECHNICAL_KEYS = [
  "finishing",
  "passing",
  "dribbling",
  "crossing",
  "firstTouch",
  "heading",
  "tackling",
  "technique",
  "longShots",
  "marking",
  "freeKicks",
  "penalties",
  "corners",
  "weakFoot",
];

export const MENTAL_KEYS = [
  "decisions",
  "vision",
  "composure",
  "leadership",
  "determination",
  "teamwork",
  "aggression",
  "anticipation",
  "concentration",
  "creativity",
  "workRate",
  "positioning",
];

export const PHYSICAL_KEYS = [
  "acceleration",
  "pace",
  "strength",
  "stamina",
  "agility",
  "balance",
  "jumping",
  "naturalFitness",
  "injuryResistance",
];

export const HIDDEN_KEYS = [
  "potentialAbility",
  "professionalism",
  "ambition",
  "loyalty",
  "adaptability",
  "consistency",
  "pressureHandling",
  "bigMatchTemperament",
  "growthTiming",
  "developmentSpeed",
];

function genGroup(keys, baseAbility, posWeights, rng, spread = 18) {
  const out = {};
  for (const key of keys) {
    const w = (posWeights && posWeights[key]) || 0.9;
    const target = baseAbility * (0.72 + w * 0.25);
    const val = Math.round(clamp(rng.normal(target, spread), 1, 200));
    out[key] = val;
  }
  return out;
}

export function generateAttributes(position, baseAbility, potentialAbility, rng) {
  const pos = POSITIONS[position] || POSITIONS.CM;
  const technical = genGroup(TECHNICAL_KEYS, baseAbility, pos.weights.technical, rng, 16);
  const mental = genGroup(MENTAL_KEYS, baseAbility, pos.weights.mental, rng, 15);
  const physical = genGroup(PHYSICAL_KEYS, baseAbility, pos.weights.physical, rng, 15);

  // Hidden attributes (1-200 scale; growthTiming: 1=very early, 100=normal, 200=very late)
  const hidden = {
    potentialAbility: Math.round(clamp(potentialAbility, Math.max(baseAbility, 20), 200)),
    professionalism: Math.round(clamp(rng.normal(105, 35), 1, 200)),
    ambition: Math.round(clamp(rng.normal(105, 35), 1, 200)),
    loyalty: Math.round(clamp(rng.normal(105, 35), 1, 200)),
    adaptability: Math.round(clamp(rng.normal(105, 32), 1, 200)),
    consistency: Math.round(clamp(rng.normal(105, 30), 1, 200)),
    pressureHandling: Math.round(clamp(rng.normal(105, 32), 1, 200)),
    bigMatchTemperament: Math.round(clamp(rng.normal(105, 34), 1, 200)),
    growthTiming: Math.round(clamp(rng.normal(100, 40), 1, 200)),
    developmentSpeed: Math.round(clamp(rng.normal(105, 32), 1, 200)),
  };

  return { technical, mental, physical, hidden };
}

export function calculateCurrentAbility(attributes, position) {
  const pos = POSITIONS[position] || POSITIONS.CM;
  let weightedSum = 0;
  let totalWeight = 0;

  for (const [groupName, keys] of [
    ["technical", TECHNICAL_KEYS],
    ["mental", MENTAL_KEYS],
    ["physical", PHYSICAL_KEYS],
  ]) {
    const group = attributes[groupName] || {};
    const weights = (pos.weights && pos.weights[groupName]) || {};
    for (const k of keys) {
      const w = weights[k] || 0.7;
      weightedSum += (group[k] || 50) * w;
      totalWeight += w;
    }
  }
  return Math.round(clamp(weightedSum / Math.max(1, totalWeight), 1, 200));
}

export function classifyRarity(player) {
  const ca = player.currentAbility || 50;
  const pa = player.hidden?.potentialAbility || ca;
  const career = player.career || {};
  const trophies = career.trophies || 0;
  const caps = career.internationalCaps || 0;
  const awards = (career.awards && career.awards.length) || 0;
  const peakCa = Math.max(ca, career.peakAbility || ca);

  // Career accomplishments boost for Icon / Immortal status
  const legacyPoints = trophies * 3.5 + caps * 0.25 + awards * 9 + (career.goals || 0) * 0.05;
  const effectiveScore = Math.max(peakCa * 0.7 + pa * 0.3, peakCa + Math.min(35, legacyPoints));

  let tier = RARITY_TIERS[0];
  for (const candidate of RARITY_TIERS) {
    if (candidate.careerRequired) {
      const earnedIcon = candidate.id === "icon" && effectiveScore >= candidate.minScore && (trophies >= 3 || awards >= 1 || caps >= 40);
      const earnedImmortal = candidate.id === "immortal" && effectiveScore >= candidate.minScore && (trophies >= 6 || awards >= 2 || caps >= 75);
      if (earnedIcon || earnedImmortal) tier = candidate;
    } else if (effectiveScore >= candidate.minScore) {
      tier = candidate;
    }
  }
  return tier.id;
}
