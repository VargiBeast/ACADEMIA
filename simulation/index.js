// /simulation/index.js
// GROK 2 REQUIRED MODULE INTERFACE (Section 25) + Milestone 2 & 3 Additive Action API
// Pure ES module, zero DOM / localStorage / wall-clock dependencies, deterministic seeded RNG.

export {
  createSimulation,
  advanceTime,
  serializeSimulation,
  restoreSimulation,
} from "./engine.js";

export { createPlayer } from "./player.js";
export { createTestimonialMatch } from "./careers.js";
export { generateApplicants, acceptApplicant, runAutoAdmissions } from "./recruitment.js";
export { simulateMatch } from "./match.js";
export {
  evaluateTransfer,
  calculatePlayerValuation,
  evaluatePlayerExchange,
  executeBuybackClause,
} from "./economy.js";
export {
  generateCompetition,
  recordCompetitionResult,
  advanceKnockoutRound,
  simulatePenaltyCompetition,
  getPromotionRelegation,
} from "./competitions.js";
export { generateEvents, resolveEvent } from "./events.js";
export {
  getPlayerDevelopment,
  improveScoutingKnowledge,
  retrainPlayerPosition,
} from "./development.js";

// Staff management & NPC rendering metadata
export {
  createStaffMember,
  generateStaffCandidates,
  hireStaff,
  fireStaff,
  assignStaffToSite,
  getSiteStaffEffects,
} from "./staff.js";

// Deterministic regional/international scout missions
export {
  startScoutMission,
  listScoutMissions,
  claimScoutMission,
} from "./scouting.js";

// Worldwide multi-site academies
export {
  openAcademySite,
  switchActiveSite,
  listAcademySites,
  getActiveSite,
} from "./sites.js";

// Idle-style hooks: training timers, collectibles, quests
export {
  tickIdleTimers,
  boostTrainingTimer,
  claimTrainingTimer,
  spawnCollectibles,
  collectItem,
  getQuests,
  updateQuestProgress,
  claimQuestReward,
} from "./idle.js";

// Secondary utilities & constants
export { createRng, normalizeSeed } from "./rng.js";
export { calculateCurrentAbility, classifyRarity } from "./attributes.js";
export { applyAutomationPreset, setDepartmentAutomation } from "./automation.js";
export {
  SCHEMA_VERSION,
  RARITY_TIERS,
  DEPARTMENTS,
  AUTOMATION_MODES,
  AUTOMATION_PRESETS,
  COACHING_LICENSES,
  TRAINING_FOCUSES,
  STAFF_ROLES,
  COUNTRY_WORLD_DEFAULTS,
} from "../data/football/presets.js";
export { DATA_PROVENANCE } from "../data/football/clubs.js";
