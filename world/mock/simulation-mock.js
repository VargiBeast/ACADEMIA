/**
 * Local stand-in for Grok 2 simulation data.
 * The world never writes game state; this mock only feeds demo snapshots.
 */

const FIRST = ["Emil", "Noah", "Lars", "Ada", "Felix", "Jonas", "Isak", "Theo", "Liv", "Ingrid", "Soren", "Maja"];
const LAST = ["Nilsen", "Haugen", "Berg", "Dahl", "Sunde", "Olsen", "Lunde", "Eriksen", "Solberg", "Moen"];
const ROLES = ["GK", "DF", "DF", "MF", "MF", "FW", "FW", "MF", "DF", "FW", "GK", "MF"];

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function createMockPlayers(count = 12, seed = 34) {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => {
    const first = FIRST[Math.floor(rand() * FIRST.length)];
    const last = LAST[Math.floor(rand() * LAST.length)];
    return {
      id: `mock-player-${String(i + 1).padStart(2, "0")}`,
      name: `${first} ${last}`,
      role: ROLES[i % ROLES.length],
      age: 13 + Math.floor(rand() * 4),
      kit: {
        shirt: ROLES[i % ROLES.length] === "GK" ? "#f0c14a" : "#c1f870",
        shorts: "#102419",
        socks: "#f4f7f2",
      },
    };
  });
}

export function createMockStaff(seed = 11) {
  const rand = mulberry32(seed);
  const roles = ["coach", "scout", "receptionist", "groundskeeper", "medic"];
  return roles.map((role, i) => ({
    id: `mock-staff-${role}`,
    name: `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`,
    role,
  }));
}

export function createMockSnapshot(overrides = {}) {
  const stage = overrides.stage ?? overrides.academy?.stage ?? 1;
  return {
    schemaVersion: 1,
    seed: overrides.seed ?? 34,
    date: overrides.date ?? "2027-03-21",
    season: overrides.season ?? 1,
    academy: {
      name: "Trondheim",
      stage,
      theme: "scandinavian",
      location: "rural-trondheim",
      layout: "automatic",
      constructionMode: "automatic",
      ...(overrides.academy || {}),
    },
    buildings: overrides.buildings || [],
    players: overrides.players || createMockPlayers(stage >= 14 ? 16 : 12, overrides.seed ?? 34),
    staff: overrides.staff || createMockStaff(),
    settings: {
      quality: "auto",
      timeOfDay: 16.5,
      weather: "clear",
      ...(overrides.settings || {}),
    },
  };
}

export function createLegacyMock(level = 0) {
  return {
    name: "Trondheim",
    season: 1,
    cash: 500,
    week: 0,
    level,
    layout: 0,
    mode: "Automatic",
    squad: createMockPlayers(7).map((p, i) => ({
      name: p.name,
      role: p.role,
      ovr: 40 + i,
      pot: 70,
      age: 14,
      xp: 0,
    })),
  };
}
