import { getStage } from "./stages.js";

const BASE = {
  "pitch-main": { type: "pitchNatural", x: 0, z: 0, rotation: 0 },
  "pitch-youth": { type: "pitchNatural", x: 0, z: 62, rotation: 0 },
  "pitch-third": { type: "pitchArtificial", x: -78, z: 8, rotation: 90 },
  "bench-north": { type: "equipment", x: 0, z: -28, rotation: 0 },
  "fence-main": { type: "fence", x: 0, z: 0, rotation: 0 },
  "equipment-shed": { type: "equipment", x: 38, z: -26, rotation: 0 },
  "changing-rooms": { type: "changingRooms", x: 42, z: 18, rotation: 0 },
  "flood-nw": { type: "floodlight", x: -36, z: -26, rotation: 0 },
  "flood-ne": { type: "floodlight", x: 36, z: -26, rotation: 0 },
  "flood-sw": { type: "floodlight", x: -36, z: 26, rotation: 0 },
  "flood-se": { type: "floodlight", x: 36, z: 26, rotation: 0 },
  clubhouse: { type: "clubhouse", x: 52, z: -8, rotation: -12 },
  "path-main": { type: "reception", x: 58, z: 28, rotation: 0 },
  scouting: { type: "scouting", x: 54, z: 36, rotation: 8 },
  parking: { type: "parking", x: 78, z: 18, rotation: 0 },
  "indoor-hall": { type: "indoorArena", x: -62, z: -18, rotation: 0 },
  offices: { type: "offices", x: 58, z: -32, rotation: 0 },
  gym: { type: "gym", x: -58, z: 28, rotation: 0 },
  medical: { type: "medical", x: -58, z: 46, rotation: 0 },
  accommodation: { type: "accommodation", x: 18, z: -58, rotation: 0 },
  restaurant: { type: "restaurant", x: 42, z: -56, rotation: 0 },
  "stand-west": { type: "grandstand", x: -42, z: 0, rotation: 90 },
  "stand-east": { type: "grandstand", x: 42, z: 0, rotation: -90 },
  "training-cage": { type: "trainingCage", x: -28, z: -48, rotation: 0 },
  classroom: { type: "classroom", x: 8, z: -78, rotation: 0 },
  laboratory: { type: "laboratory", x: -16, z: -78, rotation: 0 },
  recovery: { type: "recovery", x: -40, z: 62, rotation: 0 },
  hotel: { type: "hotel", x: 86, z: -28, rotation: 0 },
  "bus-station": { type: "busStation", x: 92, z: 42, rotation: 0 },
  "stadium-main": { type: "stadium", x: 0, z: 0, rotation: 0 },
  shop: { type: "shop", x: 62, z: 48, rotation: 0 },
  university: { type: "university", x: -8, z: -92, rotation: 0 },
  fountain: { type: "fountain", x: 28, z: -36, rotation: 0 },
  pool: { type: "pool", x: -78, z: 48, rotation: 0 },
  nutrition: { type: "nutrition", x: -78, z: 28, rotation: 0 },
  statue: { type: "statue", x: 24, z: 36, rotation: 0 },
  "stadium-annex": { type: "stadium", x: 0, z: 92, rotation: 0 },
  museum: { type: "museum", x: 70, z: -58, rotation: 0 },
  "accommodation-b": { type: "accommodation", x: -18, z: -58, rotation: 0 },
  headquarters: { type: "offices", x: 96, z: -8, rotation: 0 },
  "rooftop-pitch": { type: "rooftopPitch", x: 96, z: -8, rotation: 0 },
};

const ASSISTED_WEST = {
  clubhouse: { x: -52, z: -8, rotation: 12 },
  "changing-rooms": { x: -42, z: 18, rotation: 0 },
  "equipment-shed": { x: -38, z: -26, rotation: 0 },
  offices: { x: -58, z: -32, rotation: 0 },
  parking: { x: -78, z: 18, rotation: 0 },
};

function clonePlacement(id, extra = {}) {
  const base = BASE[id];
  if (!base) {
    return { id, type: "clubhouse", x: 0, z: 40, rotation: 0, level: 1, ...extra };
  }
  return { id, level: 1, ...base, ...extra };
}

export function layoutForStage(stage, layoutName = "automatic") {
  const info = getStage(stage);
  const west = layoutName === "assisted-west" || layoutName === "west";
  const buildings = info.buildings.map((id) => {
    const extra = west && ASSISTED_WEST[id] ? ASSISTED_WEST[id] : {};
    const placed = clonePlacement(id, extra);
    if (info.pitch === "dirt" || info.pitch === "dirt-lined") {
      if (placed.id === "pitch-main") placed.type = "pitchDirt";
    } else if (info.pitch === "pro" && placed.id === "pitch-main") {
      placed.type = "pitchNatural";
    }
    return placed;
  });
  if (info.id >= 6) {
    for (const id of ["flood-nw", "flood-ne", "flood-sw", "flood-se"]) {
      if (!buildings.some((b) => b.id === id) && info.id < 18) {
        buildings.push(clonePlacement(id));
      }
    }
  }
  return buildings;
}

export function assistedLayouts(stage) {
  return [
    { id: "automatic", name: "Academy terrace east", buildings: layoutForStage(stage, "automatic") },
    { id: "assisted-west", name: "Academy terrace west", buildings: layoutForStage(stage, "assisted-west") },
  ];
}

export function buildingById(buildings, id) {
  return buildings.find((b) => b.id === id) || null;
}
