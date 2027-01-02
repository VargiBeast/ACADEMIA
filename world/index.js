import { createFallbackWorld, webglAvailable } from "./fallback.js";

const THREE_URL = new URL("../assets/world/vendor/three/three.module.js", import.meta.url);

/**
 * Create an interactive academy world inside `container`.
 * Never mutates central game state and never charges money.
 */
export async function createWorld(container, options = {}) {
  if (!container) {
    const error = new Error("createWorld requires a container element");
    options.onError?.(error);
    throw error;
  }
  try {
    if (options.forceFallback || !webglAvailable()) {
      return createFallbackWorld(container, options);
    }
    const THREE = await import(THREE_URL.href);
    const { createRuntime } = await import("./runtime.js");
    return await createRuntime(THREE, container, options);
  } catch (error) {
    options.onError?.(error);
    try {
      return createFallbackWorld(container, options);
    } catch (fallbackError) {
      options.onError?.(fallbackError);
      throw error;
    }
  }
}

export { listStages, getStage } from "./logic/stages.js";
export { normalizeSnapshot, mapLegacyGameState } from "./logic/snapshot.js";
export { CAMERA_MODES, CONSTRUCTION_MODES, QUALITY_LEVELS } from "./logic/constants.js";
export { createMockSnapshot, createLegacyMock } from "./mock/simulation-mock.js";
export { createLiveAcademy, simulateAcademyMatch, advanceLiveAcademy, applyLiveAction, refreshLiveAcademy } from "./logic/sim-bridge.js";
export { buildReplay } from "./logic/replay.js";
export { placeableCatalog } from "./logic/placement.js";
export { mountTycoonHud, panelHtml } from "./hud.js";
export { createCoachState, stepCoach, spawnCollectibles } from "./logic/coach.js";
export { ACADEMY_SITES, getSite, neighbouringPlots, dirtStartSnapshot } from "./logic/sites.js";
export { staffNpcPlan, hireCandidates } from "./logic/staff-view.js";
