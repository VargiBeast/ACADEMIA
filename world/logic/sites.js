/** Academy sites and open-world plot helpers. Travel never writes saves. */

export const WORLD_RADIUS = 260;

export const ACADEMY_SITES = [
  { id: "trondheim", name: "Trondheim", location: "rural-trondheim", theme: "scandinavian", climate: "cool" },
  { id: "barcelona", name: "Barcelona", location: "coastal-barcelona", theme: "mediterranean", climate: "coastal" },
  { id: "manhattan", name: "Manhattan", location: "central-manhattan", theme: "manhattan", climate: "city" },
  { id: "dubai", name: "Dubai", location: "dubai", theme: "middleEasternLuxury", climate: "arid" },
  { id: "rio", name: "Rio de Janeiro", location: "rio", theme: "brazilian", climate: "tropical" },
  { id: "tokyo", name: "Tokyo", location: "tokyo", theme: "japanese", climate: "city" },
  { id: "london", name: "London", location: "london", theme: "historic", climate: "wet" },
  { id: "alps", name: "Swiss Alps", location: "swiss-alps", theme: "europeanElite", climate: "alpine" },
];

export function getSite(id) {
  return ACADEMY_SITES.find((site) => site.id === id) || ACADEMY_SITES[0];
}

export function neighbouringPlots(siteId = "trondheim") {
  const site = getSite(siteId);
  return [
    { id: `${site.id}-north`, name: "North meadow", x: 0, z: -150, w: 46, d: 36 },
    { id: `${site.id}-east`, name: "East paddock", x: 150, z: 10, w: 40, d: 42 },
    { id: `${site.id}-west`, name: "West orchard", x: -150, z: 16, w: 42, d: 38 },
    { id: `${site.id}-south`, name: "Town-edge lot", x: 18, z: 158, w: 50, d: 34 },
  ];
}

export function chunkVisible(chunk, coach, radius = 120) {
  return Math.hypot(chunk.x - coach.x, chunk.z - coach.z) <= radius;
}

export function lodRadius(quality = "medium") {
  if (quality === "low") return 90;
  if (quality === "high") return 170;
  return 130;
}

export function dirtStartSnapshot(siteId = "trondheim") {
  const site = getSite(siteId);
  return {
    academy: {
      name: `${site.name} Academy`,
      stage: 1,
      theme: site.theme,
      location: site.location,
      layout: "automatic",
      constructionMode: "automatic",
    },
    buildings: [],
    players: [],
    staff: [],
  };
}
