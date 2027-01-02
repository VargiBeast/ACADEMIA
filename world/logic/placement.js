import { BUILDING_TYPES } from "./catalog.js";
import { snap } from "./collision.js";

export const PLACEABLE_TYPES = [
  "shop",
  "gym",
  "medical",
  "classroom",
  "restaurant",
  "fountain",
  "statue",
  "trainingCage",
  "changingRooms",
  "clubhouse",
  "accommodation",
  "parking",
  "pool",
  "recovery",
  "scouting",
  "offices",
  "hotel",
  "museum",
  "nutrition",
  "laboratory",
  "indoorArena",
  "university",
  "reception",
  "busStation",
  "path",
  "lamp",
  "floodlight",
];

export function createPlacementSession() {
  return {
    active: false,
    type: "shop",
    rotation: 0,
    x: 20,
    z: 40,
    selectedId: null,
    moving: false,
  };
}

export function beginPlace(session, type) {
  session.active = true;
  session.moving = false;
  session.type = PLACEABLE_TYPES.includes(type) ? type : "shop";
  session.selectedId = null;
  return session;
}

export function beginMove(session, building) {
  const id = typeof building === "string" ? building : building?.id;
  session.active = true;
  session.moving = true;
  session.selectedId = id;
  if (building && typeof building === "object") {
    session.type = building.type;
    session.rotation = building.rotation || 0;
    session.x = building.x;
    session.z = building.z;
  }
  return session;
}

export function updateGhost(session, x, z) {
  session.x = snap(x);
  session.z = snap(z);
  return session;
}

export function rotateGhost(session, delta = 90) {
  session.rotation = ((session.rotation + delta) % 360 + 360) % 360;
  return session;
}

export function cancelPlacement(session) {
  session.active = false;
  session.moving = false;
  session.selectedId = null;
  return session;
}

export function candidateFromSession(session, existingId) {
  return {
    id: existingId || `${session.type}-${session.x}-${session.z}`,
    type: session.type,
    x: session.x,
    z: session.z,
    rotation: session.rotation,
    level: 1,
  };
}

export function placeableCatalog() {
  return PLACEABLE_TYPES.map((type) => ({
    type,
    label: type
      .replace(/[A-Z]/g, (ch) => ` ${ch.toLowerCase()}`)
      .replace(/^./, (ch) => ch.toUpperCase()),
    footprint: BUILDING_TYPES[type],
  }));
}
