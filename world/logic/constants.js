/** Shared world constants. Metres, Y-up, pitch length along +X. */

export const SCHEMA_VERSION = 1;

export const CAMERA_MODES = [
  "orbit",
  "aerial",
  "ground",
  "firstPerson",
  "thirdPerson",
  "cinematic",
];

export const CONSTRUCTION_MODES = ["automatic", "assisted", "custom"];

export const QUALITY_LEVELS = ["auto", "low", "medium", "high"];

export const WEATHER_TYPES = ["clear", "cloudy", "rain", "snow", "wind"];

export const THEMES = [
  "scandinavian",
  "europeanElite",
  "manhattan",
  "middleEasternLuxury",
  "mediterranean",
  "brazilian",
  "japanese",
  "historic",
  "futuristic",
  "billionaire",
];

export const LOCATIONS = [
  "rural-trondheim",
  "norwegian-mountain",
  "coastal-barcelona",
  "central-manhattan",
  "dubai",
  "rio",
  "tokyo",
  "swiss-alps",
  "london",
  "private-island",
];

export const GRID_SIZE = 2;

export const PITCH = {
  length: 68,
  width: 44,
  youthLength: 56,
  youthWidth: 36,
};

export const LEGACY_LEVEL_TO_STAGE = {
  0: 1,
  1: 3,
  2: 7,
  3: 15,
  4: 23,
};

export const DEFAULT_THEME = "scandinavian";
export const DEFAULT_LOCATION = "rural-trondheim";
export const MAX_STAGE = 25;
export const MIN_STAGE = 1;
