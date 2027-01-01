import { GRID_SIZE } from "./constants.js";
import { validatePlacement, snap } from "./collision.js";
import { getStage } from "./stages.js";

export function createConstructionState(buildings = []) {
  return {
    mode: "automatic",
    buildings: buildings.map((b) => ({ ...b })),
    preview: null,
    undo: [],
    redo: [],
    selectedId: null,
  };
}

function pushUndo(state) {
  state.undo.push(state.buildings.map((b) => ({ ...b })));
  state.redo = [];
}

export function setMode(state, mode) {
  state.mode = mode;
  state.preview = null;
  return state;
}

export function previewPlacement(state, candidate, stage) {
  const landRadius = getStage(stage).landRadius;
  const result = validatePlacement(candidate, state.buildings, { landRadius });
  state.preview = result;
  return result;
}

export function commitPlacement(state, candidate, stage) {
  const preview = previewPlacement(state, candidate, stage);
  if (!preview.ok) return preview;
  pushUndo(state);
  const existing = state.buildings.findIndex((b) => b.id === preview.building.id);
  if (existing >= 0) state.buildings[existing] = preview.building;
  else state.buildings.push(preview.building);
  state.preview = null;
  return preview;
}

export function moveBuilding(state, id, x, z, stage) {
  const current = state.buildings.find((b) => b.id === id);
  if (!current) return { ok: false, reasons: ["missing"] };
  return commitPlacement(state, { ...current, x, z }, stage);
}

export function rotateBuilding(state, id, delta = 90, stage) {
  const current = state.buildings.find((b) => b.id === id);
  if (!current) return { ok: false, reasons: ["missing"] };
  return commitPlacement(
    state,
    { ...current, rotation: (current.rotation || 0) + delta },
    stage,
  );
}

const PROTECTED_IDS = new Set(["pitch-main", "stadium-main", "fence-main"]);

export function isProtectedBuilding(building) {
  if (!building) return false;
  return (
    PROTECTED_IDS.has(building.id) ||
    building.type === "fence" ||
    building.type === "stadium" ||
    String(building.type || "").startsWith("pitch")
  );
}

export function removeBuilding(state, id) {
  const index = state.buildings.findIndex((b) => b.id === id);
  if (index < 0) return { ok: false, reasons: ["missing"] };
  if (isProtectedBuilding(state.buildings[index])) return { ok: false, reasons: ["protected"] };
  pushUndo(state);
  const [removed] = state.buildings.splice(index, 1);
  return { ok: true, removed };
}

export function undo(state) {
  if (!state.undo.length) return false;
  state.redo.push(state.buildings.map((b) => ({ ...b })));
  state.buildings = state.undo.pop();
  return true;
}

export function redo(state) {
  if (!state.redo.length) return false;
  state.undo.push(state.buildings.map((b) => ({ ...b })));
  state.buildings = state.redo.pop();
  return true;
}

function nearestRingPoint(point) {
  const x = Math.max(-40, Math.min(40, point.x));
  const z = Math.max(-30, Math.min(30, point.z));
  const dx = 40 - Math.abs(x);
  const dz = 30 - Math.abs(z);
  if (dx < dz) return { x: Math.sign(point.x || 1) * 40, z };
  return { x, z: Math.sign(point.z || 1) * 30 };
}

export function autoPaths(buildings) {
  const ring = [
    { x: -40, z: -30 },
    { x: 40, z: -30 },
    { x: 40, z: 30 },
    { x: -40, z: 30 },
    { x: -40, z: -30 },
  ];
  const paths = [{ id: "path-ring", from: "pitch-main", to: "pitch-main", points: ring }];
  for (const building of buildings) {
    if (String(building.type).startsWith("pitch") || building.type === "fence" || building.type === "floodlight") {
      continue;
    }
    const end = { x: snap(building.x, GRID_SIZE), z: snap(building.z, GRID_SIZE) };
    const join = nearestRingPoint(end);
    paths.push({
      id: `path-spur-${building.id}`,
      from: "path-ring",
      to: building.id,
      points: [join, end],
    });
  }
  return paths;
}

export function autoLights(buildings, stage) {
  if (stage < 6) return [];
  return buildings.filter((b) => b.type === "floodlight" || b.type === "stadium");
}
