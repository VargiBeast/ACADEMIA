/** Building catalogue: identifiers, footprints and upgrade families. */

export const BUILDING_TYPES = {
  pitchNatural: { family: "pitch", w: 70, d: 46, h: 0.2, selectable: true },
  pitchArtificial: { family: "pitch", w: 70, d: 46, h: 0.2, selectable: true },
  pitchDirt: { family: "pitch", w: 64, d: 42, h: 0.15, selectable: true },
  indoorArena: { family: "indoor", w: 48, d: 32, h: 14, selectable: true },
  rooftopPitch: { family: "pitch", w: 36, d: 24, h: 1, selectable: true },
  trainingCage: { family: "training", w: 18, d: 12, h: 6, selectable: true },
  stadium: { family: "stadium", w: 92, d: 68, h: 18, selectable: true },
  grandstand: { family: "stadium", w: 28, d: 8, h: 7, selectable: true },
  changingRooms: { family: "amenity", w: 14, d: 8, h: 4.2, selectable: true },
  clubhouse: { family: "amenity", w: 18, d: 12, h: 7, selectable: true },
  accommodation: { family: "residence", w: 22, d: 12, h: 9, selectable: true },
  medical: { family: "care", w: 16, d: 12, h: 6.5, selectable: true },
  pool: { family: "care", w: 20, d: 12, h: 1.2, selectable: true },
  recovery: { family: "care", w: 16, d: 10, h: 5.5, selectable: true },
  gym: { family: "training", w: 16, d: 12, h: 6, selectable: true },
  nutrition: { family: "care", w: 12, d: 10, h: 5, selectable: true },
  classroom: { family: "education", w: 18, d: 12, h: 7, selectable: true },
  university: { family: "education", w: 28, d: 18, h: 12, selectable: true },
  laboratory: { family: "education", w: 16, d: 12, h: 7, selectable: true },
  scouting: { family: "admin", w: 14, d: 10, h: 6, selectable: true },
  offices: { family: "admin", w: 18, d: 12, h: 10, selectable: true },
  museum: { family: "culture", w: 16, d: 12, h: 8, selectable: true },
  shop: { family: "commerce", w: 12, d: 8, h: 5, selectable: true },
  hotel: { family: "commerce", w: 20, d: 14, h: 16, selectable: true },
  restaurant: { family: "commerce", w: 14, d: 10, h: 5.5, selectable: true },
  parking: { family: "infra", w: 24, d: 16, h: 0.2, selectable: true },
  busStation: { family: "infra", w: 16, d: 8, h: 4, selectable: true },
  floodlight: { family: "light", w: 1.4, d: 1.4, h: 16, selectable: true },
  fence: { family: "infra", w: 2, d: 2, h: 2.2, selectable: false },
  fountain: { family: "landscape", w: 6, d: 6, h: 3, selectable: true },
  statue: { family: "landscape", w: 3, d: 3, h: 5, selectable: true },
  equipment: { family: "training", w: 8, d: 4, h: 1.5, selectable: true },
  reception: { family: "admin", w: 12, d: 8, h: 5, selectable: true },
  path: { family: "landscape", w: 8, d: 3, h: 0.12, selectable: true },
  lamp: { family: "light", w: 1.2, d: 1.2, h: 3.8, selectable: true },
};

export function footprint(type, rotation = 0) {
  const spec = BUILDING_TYPES[type];
  if (!spec) return { w: 8, d: 8, h: 4 };
  const swapped = Math.abs(Math.round(rotation / 90)) % 2 === 1;
  return {
    w: swapped ? spec.d : spec.w,
    d: swapped ? spec.w : spec.d,
    h: spec.h,
  };
}

export function isSelectable(type) {
  return BUILDING_TYPES[type]?.selectable !== false;
}
