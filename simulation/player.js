// /simulation/player.js
// Deterministic advanced player generation (Section 14) with scouting uncertainty,
// physical growth progression, family links, and personality/playing style.

import { COUNTRIES, getCountry } from "../data/football/countries.js";
import { getNamePool } from "../data/football/names.js";
import {
  POSITIONS,
  POSITION_DISTRIBUTION,
  PERSONALITIES,
  PLAYING_STYLES,
} from "../data/football/positions.js";
import { createRng, clamp } from "./rng.js";
import {
  generateAttributes,
  calculateCurrentAbility,
  classifyRarity,
} from "./attributes.js";

const SECONDARY_MAP = {
  GK: [],
  CB: ["DM", "LB", "RB"],
  LB: ["CB", "LW", "DM"],
  RB: ["CB", "RW", "DM"],
  DM: ["CM", "CB"],
  CM: ["DM", "AM", "LW", "RW"],
  AM: ["CM", "LW", "RW", "ST"],
  LW: ["RW", "AM", "ST", "LB"],
  RW: ["LW", "AM", "ST", "RB"],
  ST: ["AM", "LW", "RW"],
};

function derivePersonality(hidden, rng) {
  if (hidden.professionalism >= 155 && hidden.ambition >= 135) return "Model Professional";
  if (hidden.determination >= 150 || hidden.ambition >= 165) return "Driven";
  if (hidden.loyalty >= 160) return "Fairly Loyal";
  if (hidden.professionalism <= 55 && hidden.pressureHandling <= 70) return "Temperamental";
  if (hidden.professionalism >= 145) return "Resolute";
  return rng.pick(PERSONALITIES);
}

export function createPlayer(options = {}) {
  const rng = options.rng || createRng(options.seed ?? 42001);
  const age = clamp(
    options.age !== undefined ? Number(options.age) : rng.int(13, 16),
    12,
    45
  );

  // Country & dual nationality
  const country = options.nationality
    ? getCountry(options.nationality)
    : rng.weightedPick(COUNTRIES, (c) => c.youthRating);
  let dualNationality = options.dualNationality ?? null;
  if (!dualNationality && country.dualNationalityPool?.length && rng.chance(0.18)) {
    dualNationality = rng.pick(country.dualNationalityPool);
  }
  const birthplace = options.birthplace || rng.pick(country.cities);

  // Culturally appropriate name (respect family surname if child of graduate)
  const namePool = getNamePool(country.code);
  const firstName = options.firstName || rng.pick(namePool.first);
  const lastName = options.lastName || rng.pick(namePool.last);
  const name = options.name || `${firstName} ${lastName}`;

  // Position & secondary positions
  const position =
    options.position && POSITIONS[options.position]
      ? options.position
      : rng.weightedPick(POSITION_DISTRIBUTION, (p) => p.weight).code;
  const posMeta = POSITIONS[position];
  const secondaryCandidates = SECONDARY_MAP[position] || [];
  const secondaryPositions =
    secondaryCandidates.length > 0 && rng.chance(0.55)
      ? [rng.pick(secondaryCandidates)]
      : [];
  const positions = [position, ...secondaryPositions];

  // Ability & Potential (1-200 scale)
  // Financial background NEVER affects ability or potential.
  const qualityBias = Number(options.qualityBias || 0);
  const youthBoost = (country.youthRating - 80) * 0.25;
  const ageCurve = Math.max(0, (age - 13) * 5.5);

  let baseAbility;
  if (options.currentAbility !== undefined) {
    baseAbility = clamp(Number(options.currentAbility), 1, 200);
  } else {
    baseAbility = clamp(
      Math.round(rng.normal(52 + ageCurve + qualityBias * 0.35 + youthBoost * 0.3, 12)),
      18,
      165
    );
  }

  let potentialAbility;
  if (options.potentialAbility !== undefined) {
    potentialAbility = clamp(Number(options.potentialAbility), baseAbility, 200);
  } else {
    // Long-tail potential so true generational talents are genuinely rare
    let potRoll = rng.normal(96 + qualityBias * 0.65 + youthBoost * 0.45, 26);
    if (rng.chance(0.035)) potRoll += rng.int(18, 35); // Rare wonderkid spike
    if (rng.chance(0.006)) potRoll += rng.int(20, 40); // Generational spike
    potentialAbility = clamp(Math.round(potRoll), Math.min(200, baseAbility + 5), 200);
  }

  const { technical, mental, physical, hidden } = generateAttributes(
    position,
    baseAbility,
    potentialAbility,
    rng
  );
  const currentAbility = calculateCurrentAbility({ technical, mental, physical }, position);
  if (hidden.potentialAbility < currentAbility) {
    hidden.potentialAbility = currentAbility;
  }

  // Physical size & youth growth curve
  const adultHeightCm = Math.round(clamp(rng.normal(posMeta.heightMean, posMeta.heightStd), 160, 206));
  const adultWeightKg = Math.round(clamp(rng.normal(posMeta.weightMean, posMeta.weightStd), 56, 102));
  const maturityRatio = age >= 19 ? 1 : clamp(0.84 + (age - 12) * 0.023, 0.84, 1);
  const heightCm = Math.round(adultHeightCm * maturityRatio);
  const weightKg = Math.round(adultWeightKg * (0.72 + (maturityRatio - 0.84) * 1.75));

  const preferredFoot =
    options.preferredFoot ||
    (position === "LB"
      ? rng.chance(0.75) ? "left" : "right"
      : position === "RB"
      ? rng.chance(0.85) ? "right" : "left"
      : rng.chance(0.24) ? "left" : rng.chance(0.08) ? "both" : "right");

  const personality = options.personality || derivePersonality(hidden, rng);
  const playingStyle = options.playingStyle || rng.pick(PLAYING_STYLES[posMeta.line] || PLAYING_STYLES.MF);
  const role = options.role || rng.pick(posMeta.roles);

  // Scouting fog-of-war: perceived potential starts wide & narrows as scouted
  const scoutingLevel = clamp(Number(options.scoutingLevel ?? 0), 0, 100);
  const uncertainty = Math.round(Math.max(4, 34 - scoutingLevel * 0.3));
  const perceivedMin = clamp(hidden.potentialAbility - rng.int(Math.floor(uncertainty * 0.4), uncertainty), 1, 200);
  const perceivedMax = clamp(hidden.potentialAbility + rng.int(Math.floor(uncertainty * 0.4), uncertainty), perceivedMin, 200);

  const id =
    options.id ||
    `plr_${Math.floor(rng.next() * 0xffffffff).toString(16).padStart(8, "0")}`;

  const player = {
    id,
    name,
    firstName,
    lastName,
    nationality: country.code,
    dualNationality,
    birthplace,
    age,
    birthSeason: options.birthSeason ?? (1 - age),
    heightCm,
    weightKg,
    growthProgression: {
      adultHeightCm,
      adultWeightKg,
      maturityRatio: Number(maturityRatio.toFixed(3)),
      bloomProfile:
        hidden.growthTiming <= 70
          ? "early_bloomer"
          : hidden.growthTiming >= 135
          ? "late_bloomer"
          : "standard",
    },
    preferredFoot,
    position,
    positions,
    role,
    personality,
    playingStyle,
    currentAbility,
    attributes: { technical, mental, physical },
    hidden,
    scouting: {
      knowledge: scoutingLevel,
      perceivedPotentialMin: perceivedMin,
      perceivedPotentialMax: perceivedMax,
    },
    status: {
      morale: clamp(Math.round(rng.normal(72, 10)), 25, 100),
      fatigue: clamp(Math.round(rng.normal(12, 6)), 0, 100),
      health: 100,
      injuredDays: 0,
      education: clamp(Math.round(rng.normal(70, 12)), 30, 100),
      motivation: clamp(Math.round((hidden.ambition + hidden.professionalism) / 4 + rng.int(-8, 12)), 15, 100),
      loyalty: Math.round(hidden.loyalty / 2),
      ambition: Math.round(hidden.ambition / 2),
      professionalism: Math.round(hidden.professionalism / 2),
      minutesPlayedSeason: 0,
      plateauSeasons: 0,
    },
    contract: {
      type: options.contractType || "youth",
      scholarship: Boolean(options.scholarship),
      tuitionPaid: options.tuitionPaid ?? 0,
      wageWeekly: options.wageWeekly ?? 0,
      joinedSeason: options.season ?? 1,
    },
    family: {
      familyId: options.familyId || `fam_${id.slice(4)}`,
      parentId: options.parentId || null,
      generation: options.generation || 1,
      childrenIds: [],
    },
    academyHistory: [
      {
        season: options.season ?? 1,
        event: "created",
        detail: `Joined as ${age}-year-old ${position}`,
      },
    ],
    career: {
      clubId: options.clubId || null,
      clubs: [],
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      internationalCaps: 0,
      internationalGoals: 0,
      trophies: 0,
      awards: [],
      injuries: 0,
      transfers: [],
      peakAbility: currentAbility,
      retired: false,
      retiredAge: null,
      postCareerRole: null,
    },
    rarity: "common",
  };

  player.rarity = classifyRarity(player);
  return player;
}
