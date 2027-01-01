// /simulation/index.js
// GROK 2 REQUIRED MODULE INTERFACE (Section 25)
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
export { evaluateTransfer, calculatePlayerValuation, evaluatePlayerExchange, executeBuybackClause } from "./economy.js";
export { generateCompetition, recordCompetitionResult, advanceKnockoutRound, simulatePenaltyCompetition, getPromotionRelegation } from "./competitions.js";
export { generateEvents, resolveEvent } from "./events.js";
export { getPlayerDevelopment, improveScoutingKnowledge, retrainPlayerPosition } from "./development.js";

// Helpful secondary exports for Codex & Grok 1 integration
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
} from "../data/football/presets.js";
export { DATA_PROVENANCE } from "../data/football/clubs.js";
