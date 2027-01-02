/**
 * Bridge to GROK 2's real module interface.
 * Falls back to the local mock only if /simulation/ cannot be imported.
 */

import { createMockSnapshot } from "../mock/simulation-mock.js";
import { normalizeSnapshot } from "./snapshot.js";
import { buildReplay } from "./replay.js";

const SIM_URL = new URL("../../simulation/index.js", import.meta.url);

export async function loadSimulationModule() {
  try {
    return await import(SIM_URL.href);
  } catch {
    return null;
  }
}

export async function createLiveAcademy(options = {}) {
  const sim = await loadSimulationModule();
  if (!sim?.createSimulation) {
    return {
      source: "mock",
      state: null,
      snapshot: normalizeSnapshot(createMockSnapshot({ academy: { stage: options.stage ?? 1 } })),
    };
  }
  const state = sim.createSimulation({
    seed: options.seed ?? 20260701,
    academyName: options.academyName || "Trondheim Football Academy",
    stage: options.stage ?? 1,
    theme: options.theme || "scandinavian",
    location: options.location || "rural-trondheim",
    layout: options.layout || "automatic",
    constructionMode: options.constructionMode || "automatic",
    startingBalance: options.startingBalance,
  });
  if (!state.players.length && sim.createPlayer) {
    for (let i = 0; i < 12; i++) {
      state.players.push(
        sim.createPlayer({
          seed: (options.seed ?? 20260701) + i * 17,
          id: `demo_player_${i + 1}`,
          age: 14 + (i % 3),
        }),
      );
    }
  }
  if (sim.generateStaffCandidates && !(state.staffMarket || []).length) {
    sim.generateStaffCandidates(state, { count: 6 });
  }
  if (sim.spawnCollectibles && !(state.idle?.collectibles || []).some((item) => !item.collected)) {
    sim.spawnCollectibles(state, { count: 4 });
  }
  return wrapLive(sim, state);
}

function wrapLive(sim, state) {
  return {
    source: "simulation",
    state,
    snapshot: normalizeSnapshot(state),
    api: sim,
  };
}

export function refreshLiveAcademy(live) {
  if (!live?.state) return live;
  return wrapLive(live.api, live.state);
}

export function applyLiveAction(live, action, ...args) {
  if (!live?.api?.[action] || !live.state) return { ok: false, reason: "simulation_unavailable" };
  const result = live.api[action](live.state, ...args);
  return { live: refreshLiveAcademy(live), result };
}

export async function advanceLiveAcademy(live, duration = "week") {
  if (live?.api?.advanceTime && live.state) {
    const state = live.api.advanceTime(live.state, duration);
    return {
      ...live,
      source: "simulation",
      state,
      snapshot: normalizeSnapshot(state),
    };
  }
  return live;
}

export async function simulateAcademyMatch(live, matchOptions = {}) {
  if (live?.api?.simulateMatch && live.state) {
    const stage = Number(live.state?.academy?.stage || live.snapshot?.academy?.stage || 7);
    const result = live.api.simulateMatch(live.state, {
      teamSize: matchOptions.teamSize ?? (stage >= 12 ? 11 : 7),
      detailed: true,
      seed: matchOptions.seed ?? live.state.seed,
      ...matchOptions,
    });
    return { result, replay: buildReplay(result), source: "simulation" };
  }
  const fallback = {
    id: "mock-match",
    durationMinutes: 70,
    homeTeam: { name: "Trondheim" },
    awayTeam: { name: "Fjord FK" },
    score: { home: 2, away: 1 },
    events: [
      { minute: 12, type: "goal", team: "home", playerName: "Mock striker", x: 82, y: 48 },
      { minute: 41, type: "save", team: "away", playerName: "Mock keeper", x: 18, y: 52 },
      { minute: 67, type: "goal", team: "away", playerName: "Mock winger", x: 22, y: 40 },
    ],
  };
  return { result: fallback, replay: buildReplay(fallback), source: "mock" };
}
