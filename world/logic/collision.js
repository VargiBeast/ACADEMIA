import { GRID_SIZE } from "./constants.js";
import { footprint } from "./catalog.js";

export function snap(value, grid = GRID_SIZE) {
  return Math.round(value / grid) * grid;
}

export function aabbFromBuilding(building) {
  const fp = footprint(building.type, building.rotation || 0);
  const hw = fp.w / 2;
  const hd = fp.d / 2;
  return {
    minX: building.x - hw,
    maxX: building.x + hw,
    minZ: building.z - hd,
    maxZ: building.z + hd,
    h: fp.h,
  };
}

export function overlaps(a, b, padding = 0.6) {
  return !(
    a.maxX + padding <= b.minX ||
    a.minX - padding >= b.maxX ||
    a.maxZ + padding <= b.minZ ||
    a.minZ - padding >= b.maxZ
  );
}

export function validatePlacement(candidate, existing, options = {}) {
  const landRadius = options.landRadius ?? 120;
  const ignoreId = options.ignoreId ?? candidate.id;
  const snapped = {
    ...candidate,
    x: options.snap === false ? candidate.x : snap(candidate.x),
    z: options.snap === false ? candidate.z : snap(candidate.z),
    rotation: ((candidate.rotation || 0) % 360 + 360) % 360,
  };
  const box = aabbFromBuilding(snapped);
  const reasons = [];
  const corners = [
    [box.minX, box.minZ],
    [box.minX, box.maxZ],
    [box.maxX, box.minZ],
    [box.maxX, box.maxZ],
  ];
  if (corners.some(([x, z]) => Math.hypot(x, z) > landRadius)) {
    reasons.push("outside-land");
  }
  for (const other of existing) {
    if (!other || other.id === ignoreId) continue;
    if (other.type === "path" || other.family === "path") continue;
    if (overlaps(box, aabbFromBuilding(other))) {
      reasons.push(`collides:${other.id}`);
    }
  }
  return {
    ok: reasons.length === 0,
    reasons,
    building: snapped,
  };
}

export function findCollisions(buildings) {
  const hits = [];
  for (let i = 0; i < buildings.length; i++) {
    for (let j = i + 1; j < buildings.length; j++) {
      if (overlaps(aabbFromBuilding(buildings[i]), aabbFromBuilding(buildings[j]), 0)) {
        hits.push([buildings[i].id, buildings[j].id]);
      }
    }
  }
  return hits;
}
