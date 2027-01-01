import { QUALITY_LEVELS } from "./constants.js";

export const QUALITY_PRESETS = {
  low: {
    pixelRatio: 1,
    shadows: false,
    shadowMapSize: 512,
    treeCount: 48,
    grassTufts: 0,
    characterLodDistance: 28,
    antialias: false,
    weatherParticles: 80,
    maxLights: 2,
  },
  medium: {
    pixelRatio: 1.25,
    shadows: true,
    shadowMapSize: 1024,
    treeCount: 110,
    grassTufts: 180,
    characterLodDistance: 42,
    antialias: true,
    weatherParticles: 360,
    maxLights: 4,
  },
  high: {
    pixelRatio: 1.75,
    shadows: true,
    shadowMapSize: 2048,
    treeCount: 180,
    grassTufts: 420,
    characterLodDistance: 64,
    antialias: true,
    weatherParticles: 480,
    maxLights: 6,
  },
};

export function detectQuality(hints = {}) {
  if (hints.lowPower) return "low";
  const mobile = Boolean(hints.mobile);
  const memory = hints.deviceMemory ?? 4;
  const cores = hints.hardwareConcurrency ?? 4;
  if (mobile || memory <= 3 || cores <= 4) return "medium";
  return "high";
}

export function resolveQuality(quality, hints = {}) {
  const key = QUALITY_LEVELS.includes(quality) ? quality : "auto";
  const resolved = key === "auto" ? detectQuality(hints) : key;
  return { requested: key, resolved, preset: QUALITY_PRESETS[resolved] };
}
