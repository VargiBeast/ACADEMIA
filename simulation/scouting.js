// /simulation/scouting.js
// Deterministic regional & international scout missions.
// Sends scouts on timed missions; returns prospects shaped by scout ability, region youthRating, and duration.

import { COUNTRIES, getCountry } from "../data/football/countries.js";
import { createRng, clamp, nextStableId } from "./rng.js";
import { addDays } from "./dates.js";
import { createPlayer } from "./player.js";
import { buildPositionHint } from "./staff.js";

export function startScoutMission(state, options = {}) {
  const rng = options.rng || createRng(state.rng || state.seed || 71001);
  if (!state.scoutMissions) state.scoutMissions = [];

  const scout = options.scoutId
    ? state.staff.find((s) => s.id === options.scoutId && s.role === "scout")
    : state.staff.find((s) => s.role === "scout" && s.activity !== "scouting_mission");

  if (!scout) {
    return { ok: false, reason: "no_available_scout" };
  }
  if (scout.activity === "scouting_mission") {
    return { ok: false, reason: "scout_already_on_mission" };
  }

  // Target country or region
  let targetCountry = null;
  let targetRegion = options.region || null;
  if (options.country) {
    targetCountry = getCountry(options.country);
    targetRegion = targetCountry.region;
  } else if (targetRegion) {
    const inRegion = COUNTRIES.filter((c) => c.region.toLowerCase() === targetRegion.toLowerCase());
    targetCountry = inRegion.length ? rng.pick(inRegion) : getCountry(state.academy?.country || "NO");
    targetRegion = targetCountry.region;
  } else {
    targetCountry = getCountry(state.academy?.country || "NO");
    targetRegion = targetCountry.region;
  }

  const durationWeeks = clamp(Math.round(options.durationWeeks ?? 4), 1, 16);
  const durationDays = durationWeeks * 7;
  const isInternational = targetCountry.code !== (state.academy?.country || "NO");
  const cost = Math.round((isInternational ? 1200 : 450) + durationWeeks * (isInternational ? 350 : 120));

  if (!state.settings?.sandbox && state.finances.balance < cost) {
    return { ok: false, reason: "insufficient_funds", required: cost, balance: state.finances.balance };
  }

  if (!state.settings?.sandbox && cost > 0) {
    state.finances.balance -= cost;
    state.finances.seasonExpenses += cost;
    state.finances.ledger.push({
      date: state.date,
      type: "scout_mission",
      amount: -cost,
      note: `Scout mission: ${scout.name} -> ${targetCountry.name} (${durationWeeks}w)`,
    });
  }

  const siteId = options.siteId || scout.siteId || state.activeSiteId || "site_000001";
  const mission = {
    id: nextStableId(state, "msn"),
    scoutId: scout.id,
    scoutName: scout.name,
    scoutAbility: scout.ability,
    siteId,
    country: targetCountry.code,
    countryName: targetCountry.name,
    region: targetRegion,
    focusPosition: options.focusPosition || null,
    startedDate: state.date,
    endsAtDate: addDays(state.date, durationDays),
    durationWeeks,
    cost,
    status: "active", // active | completed | claimed
    prospects: [],
  };

  scout.activity = "scouting_mission";
  scout.positionHint = buildPositionHint("scouting_away", rng);
  state.scoutMissions.push(mission);

  if (!options.rng) state.rng = rng.snapshot();
  return { ok: true, mission, cost };
}

export function listScoutMissions(state, options = {}) {
  const list = state.scoutMissions || [];
  if (options.status) {
    return list.filter((m) => m.status === options.status);
  }
  return list.slice();
}

export function processScoutMissions(state, rng) {
  if (!state.scoutMissions || !state.scoutMissions.length) return [];
  const completedNow = [];

  for (const mission of state.scoutMissions) {
    if (mission.status !== "active") continue;
    if (state.date < mission.endsAtDate) continue;

    const country = getCountry(mission.country);
    const scout = state.staff.find((s) => s.id === mission.scoutId);
    const ability = scout?.ability ?? mission.scoutAbility ?? 45;
    const regionBonus = (country.youthRating - 80) * 0.45;
    const durationBonus = Math.min(14, mission.durationWeeks * 1.8);
    const qualityBias = Math.round((ability - 40) * 0.55 + regionBonus + durationBonus);
    const prospectCount = clamp(Math.round(1 + mission.durationWeeks / 3 + (ability >= 70 ? 1 : 0)), 1, 5);

    const prospects = [];
    for (let i = 0; i < prospectCount; i++) {
      const playerId = nextStableId(state, "plr");
      const pos = mission.focusPosition && rng.chance(0.65) ? mission.focusPosition : undefined;
      const player = createPlayer({
        rng,
        id: playerId,
        age: rng.int(13, 16),
        nationality: country.code,
        position: pos,
        qualityBias,
        scoutingLevel: clamp(Math.round(35 + ability * 0.55), 35, 92),
        season: state.season,
      });
      player.siteId = mission.siteId;
      prospects.push(player);
    }

    mission.prospects = prospects;
    mission.status = "completed";
    mission.completedDate = state.date;

    if (scout) {
      scout.activity = "observing";
      scout.positionHint = buildPositionHint("reception", rng);
    }
    completedNow.push(mission);
  }

  return completedNow;
}

export function claimScoutMission(state, missionId) {
  const mission = (state.scoutMissions || []).find((m) => m.id === missionId);
  if (!mission) return { ok: false, reason: "mission_not_found" };
  if (mission.status !== "completed") return { ok: false, reason: `mission_not_completed:${mission.status}` };

  const addedApplicants = [];
  for (const player of mission.prospects) {
    const app = {
      id: nextStableId(state, "app"),
      appliedDate: state.date,
      siteId: mission.siteId,
      channel: "scout_mission",
      channelLabel: `Scout Mission (${mission.countryName})`,
      scoutId: mission.scoutId,
      missionId: mission.id,
      financialBackground: "modest",
      offeredTuition: Math.round((state.academy?.tuitionFee ?? 800) * 0.5),
      needsScholarship: true,
      recommendedByGraduateId: null,
      status: "pending",
      player,
    };
    state.applicants.push(app);
    addedApplicants.push(app);
  }

  mission.status = "claimed";
  mission.claimedDate = state.date;
  return { ok: true, missionId: mission.id, applicants: addedApplicants };
}
