// /simulation/sites.js
// Worldwide multi-site academies: open academies across countries/cities,
// each with independent facilities, buildings, finances, local squad, and bare dirt-pit start.

import { getCountry } from "../data/football/countries.js";
import { COUNTRY_WORLD_DEFAULTS } from "../data/football/presets.js";
import { createRng, clamp, nextStableId } from "./rng.js";
import { createPlayer } from "./player.js";
import { createStaffMember } from "./staff.js";
import { createTrainingTimer } from "./idle.js";

export function createDirtPitFacilities() {
  return {
    pitchQuality: 10,
    trainingQuality: 12,
    medicalQuality: 10,
    scoutingNetwork: 10,
    educationQuality: 20,
    youthAccommodation: 10,
    analyticsLevel: 5,
  };
}

export function createDirtPitBuildings(id = "bld_000001") {
  return [
    {
      id,
      type: "dirt_pitch",
      name: "Bare Dirt Pitch",
      level: 1,
      condition: 85,
      maintenanceWeekly: 60,
    },
  ];
}

export function resolveWorldDefaults(countryCode, overrides = {}) {
  const defaults = COUNTRY_WORLD_DEFAULTS[countryCode] || { theme: "scandinavian", location: "rural-trondheim" };
  return {
    theme: overrides.theme || defaults.theme,
    location: overrides.location || defaults.location,
  };
}

export function createSiteObject(options = {}) {
  const country = getCountry(options.country || "NO");
  const city = options.city || country.cities[0] || "Trondheim";
  const worldDef = resolveWorldDefaults(country.code, options);
  const id = options.id || "site_000001";

  return {
    id,
    name: options.name || `${city} Football Academy`,
    country: country.code,
    city,
    region: country.region,
    continent: country.continent,
    theme: worldDef.theme,
    location: worldDef.location,
    layout: options.layout || "automatic",
    constructionMode: options.constructionMode || "automatic",
    stage: clamp(options.stage ?? 1, 1, 25),
    reputation: clamp(options.reputation ?? 12, 1, 100),
    capacity: options.capacity ?? 14,
    tuitionFee: options.tuitionFee ?? Math.round(900 * (country.costIndex || 1)),
    scholarships: options.scholarships ?? 4,
    facilities: options.facilities ? { ...options.facilities } : createDirtPitFacilities(),
    buildings: options.buildings ? options.buildings.map((b) => ({ ...b })) : createDirtPitBuildings(options.pitchBuildingId || `bld_${id}_1`),
    finances: {
      budget: options.budget ?? 5000,
      localIncome: 0,
      localExpenses: 0,
    },
    openedSeason: options.openedSeason ?? 1,
  };
}

export function syncActiveSiteToLegacyFields(state) {
  if (!state.sites || !state.sites.length) return state;
  const active = state.sites.find((s) => s.id === state.activeSiteId) || state.sites[0];
  state.activeSiteId = active.id;

  // Keep Section 26 top-level fields synchronized with the currently active site
  state.academy = {
    id: active.id,
    name: active.name,
    country: active.country,
    city: active.city,
    region: active.region,
    continent: active.continent,
    reputation: active.reputation,
    stage: active.stage,
    capacity: active.capacity,
    tuitionFee: active.tuitionFee,
    scholarships: active.scholarships,
    theme: active.theme,
    location: active.location,
    layout: active.layout,
    constructionMode: active.constructionMode,
  };
  state.facilities = active.facilities;
  state.buildings = active.buildings;
  return state;
}

export function listAcademySites(state) {
  return (state.sites || []).map((site) => ({
    id: site.id,
    name: site.name,
    country: site.country,
    city: site.city,
    region: site.region,
    continent: site.continent,
    theme: site.theme,
    location: site.location,
    stage: site.stage,
    reputation: site.reputation,
    isActive: site.id === state.activeSiteId,
    playerCount: (state.players || []).filter((p) => (p.siteId || state.sites[0]?.id) === site.id).length,
    staffCount: (state.staff || []).filter((st) => (st.siteId || state.sites[0]?.id) === site.id).length,
    budget: site.finances?.budget ?? 0,
  }));
}

export function getActiveSite(state) {
  return (state.sites || []).find((s) => s.id === state.activeSiteId) || state.sites?.[0] || null;
}

export function switchActiveSite(state, siteId) {
  const target = (state.sites || []).find((s) => s.id === siteId);
  if (!target) return { ok: false, reason: "site_not_found" };
  state.activeSiteId = target.id;
  syncActiveSiteToLegacyFields(state);
  return { ok: true, activeSiteId: target.id, site: target };
}

export function openAcademySite(state, options = {}) {
  const rng = options.rng || createRng(state.rng || state.seed || 81001);
  if (!state.sites) state.sites = [];

  const country = getCountry(options.country || "ES");
  const city = options.city || rng.pick(country.cities);
  const existingCount = state.sites.length;
  const openCost = Math.round(
    (options.cost ?? (15000 * Math.pow(1.45, Math.max(0, existingCount - 1)) * (country.costIndex || 1))) / 100
  ) * 100;

  if (!state.settings?.sandbox && state.finances.balance < openCost) {
    return { ok: false, reason: "insufficient_funds", required: openCost, balance: state.finances.balance };
  }

  if (!state.settings?.sandbox && openCost > 0) {
    state.finances.balance -= openCost;
    state.finances.seasonExpenses += openCost;
    state.finances.ledger.push({
      date: state.date,
      type: "open_site",
      amount: -openCost,
      note: `Opened new academy site in ${city}, ${country.name}`,
    });
  }

  const siteId = nextStableId(state, "site");
  const site = createSiteObject({
    id: siteId,
    name: options.name || `${city} Football Academy`,
    country: country.code,
    city,
    theme: options.theme,
    location: options.location,
    stage: 1, // Always starts from a bare dirt pitch!
    reputation: clamp(Math.round(10 + (state.academy?.reputation ?? 15) * 0.25), 8, 45),
    openedSeason: state.season,
    pitchBuildingId: nextStableId(state, "bld"),
    budget: 4000,
  });

  state.sites.push(site);

  // Seed initial local youth squad (5 local players from that country's talent pool)
  const starterPositions = ["GK", "CB", "CM", "LW", "ST"];
  const localPlayers = [];
  for (const pos of starterPositions) {
    const p = createPlayer({
      rng,
      id: nextStableId(state, "plr"),
      nationality: country.code,
      birthplace: city,
      age: rng.int(13, 15),
      position: pos,
      qualityBias: Math.round((country.youthRating - 80) * 0.35),
      scoutingLevel: 25,
      season: state.season,
      tuitionPaid: site.tuitionFee,
    });
    p.siteId = siteId;
    state.players.push(p);
    localPlayers.push(p);
  }

  // Seed 1 local grassroots coach for the new site
  const localCoach = createStaffMember({
    rng,
    id: nextStableId(state, "stf"),
    role: "coach",
    nationality: country.code,
    ability: rng.int(28, 45),
    siteId,
  });
  state.staff.push(localCoach);

  // Create idle training timer for the new site
  if (!state.idle) state.idle = { trainingTimers: {}, collectibles: [] };
  if (!state.idle.trainingTimers) state.idle.trainingTimers = {};
  state.idle.trainingTimers[siteId] = createTrainingTimer(siteId);

  if (options.activate) {
    state.activeSiteId = siteId;
    syncActiveSiteToLegacyFields(state);
  }

  if (!options.rng) state.rng = rng.snapshot();
  return { ok: true, site, cost: openCost, starterPlayers: localPlayers, starterCoach: localCoach };
}
