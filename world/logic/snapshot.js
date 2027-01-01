import {
  DEFAULT_LOCATION,
  DEFAULT_THEME,
  LEGACY_LEVEL_TO_STAGE,
  SCHEMA_VERSION,
} from "./constants.js";
import { clampStage, getStage } from "./stages.js";
import { layoutForStage } from "./layouts.js";

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function kitFromIndex(i) {
  const shirts = ["#c1f870", "#f4f7f2", "#1d4e89", "#c44536", "#f0c14a"];
  return {
    shirt: shirts[i % shirts.length],
    shorts: i % 2 ? "#102419" : "#1b2c24",
    socks: "#f4f7f2",
  };
}

export function mapLegacyGameState(raw = {}) {
  const level = Number.isFinite(raw.level) ? raw.level : 0;
  const stage = LEGACY_LEVEL_TO_STAGE[level] ?? clampStage(level + 1);
  const squad = asArray(raw.squad);
  return {
    schemaVersion: SCHEMA_VERSION,
    academy: {
      name: raw.name || "Trondheim",
      stage,
      theme: DEFAULT_THEME,
      location: DEFAULT_LOCATION,
      layout: raw.layout === 1 ? "assisted-west" : "automatic",
      constructionMode: raw.mode === "Assisted" ? "assisted" : "automatic",
    },
    buildings: [],
    players: squad.map((p, i) => ({
      id: p.id || `legacy-player-${i + 1}`,
      name: p.name || `Player ${i + 1}`,
      role: p.role || "MF",
      kit: kitFromIndex(i),
    })),
    staff: [],
    settings: {},
    source: "legacy-academia-v1",
  };
}

export function normalizeSnapshot(input = {}) {
  const raw = input && typeof input === "object" ? input : {};
  const looksLegacy =
    raw.schemaVersion == null &&
    (raw.level != null || raw.squad != null || raw.cash != null);
  const base = looksLegacy ? mapLegacyGameState(raw) : raw;
  const academy = { ...(base.academy || {}) };
  const stage = clampStage(academy.stage ?? base.stage ?? 1);
  const layoutName = academy.layout || "automatic";
  const incomingBuildings = asArray(base.buildings);
  const buildingsHaveLayout = incomingBuildings.some((b) => Number.isFinite(Number(b.x)) && Number.isFinite(Number(b.z)));
  const buildings = buildingsHaveLayout
    ? incomingBuildings.map((b, i) => normalizeBuilding(b, i))
    : layoutForStage(stage, layoutName);
  const players = asArray(base.players).map((p, i) => {
    const role = p.role || p.position || p.positions?.[0] || "MF";
    return {
      id: String(p.id || `player-${i + 1}`),
      name: p.name || `Player ${i + 1}`,
      role,
      kit: p.kit || {
        shirt: role === "GK" ? "#f0c14a" : "#c1f870",
        shorts: "#102419",
        socks: "#f4f7f2",
      },
    };
  });
  return {
    schemaVersion: base.schemaVersion || SCHEMA_VERSION,
    seed: base.seed ?? 34,
    date: base.date || "2027-01-01",
    season: base.season ?? 1,
    academy: {
      name: academy.name || "Trondheim",
      stage,
      theme: normalizeTheme(academy.theme) || DEFAULT_THEME,
      location: academy.location || DEFAULT_LOCATION,
      layout: layoutName,
      constructionMode: academy.constructionMode || "automatic",
    },
    stageInfo: getStage(stage),
    buildings,
    players,
    staff: asArray(base.staff),
    settings: { ...(base.settings || {}) },
    source: base.source || "snapshot",
  };
}

const SIM_BUILDING_TYPES = {
  dirt_pitch: "pitchDirt",
  grass_pitch: "pitchNatural",
  artificial_pitch: "pitchArtificial",
  changing_room: "changingRooms",
  changing_rooms: "changingRooms",
  club_house: "clubhouse",
  indoor_hall: "indoorArena",
  indoor_arena: "indoorArena",
  training_cage: "trainingCage",
  youth_pitch: "pitchNatural",
};

export function mapBuildingType(type) {
  if (!type) return "clubhouse";
  return SIM_BUILDING_TYPES[type] || type;
}

export function normalizeBuilding(building, index = 0) {
  return {
    id: String(building.id || `building-${index + 1}`),
    type: mapBuildingType(building.type),
    x: Number(building.x) || 0,
    z: Number(building.z) || 0,
    rotation: Number(building.rotation) || 0,
    level: Number(building.level) || 1,
  };
}

export function normalizeTheme(theme) {
  if (!theme) return DEFAULT_THEME;
  const raw = String(theme).replace(/\s+/g, "");
  return raw.charAt(0).toLowerCase() + raw.slice(1);
}

export function inspectBuilding(snapshot, buildingId) {
  const building = snapshot.buildings.find((b) => b.id === buildingId);
  if (!building) return null;
  return {
    ...building,
    stage: snapshot.academy.stage,
    academy: snapshot.academy.name,
  };
}
