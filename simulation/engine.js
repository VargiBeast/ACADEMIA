// /simulation/engine.js
// Core simulation lifecycle: createSimulation, advanceTime, serializeSimulation, restoreSimulation.
// Strictly deterministic, pure plain JSON objects, zero DOM / localStorage / wall-clock usage.
// Schema 2.1.0: bare dirt-pit start, multi-site worldwide academies, NPC staff, scout missions, idle hooks & quests,
// with automatic backward-compatible migration from v2.0.0 saves.

import { SCHEMA_VERSION } from "../data/football/presets.js";
import { getCountry } from "../data/football/countries.js";
import { getNamePool } from "../data/football/names.js";
import { createRng, normalizeSeed, clamp, nextStableId } from "./rng.js";
import { addDays } from "./dates.js";
import { createPlayer } from "./player.js";
import { applyPlayerDevelopment, applyPhysicalGrowth } from "./development.js";
import { generateApplicants, runAutoAdmissions } from "./recruitment.js";
import { simulateMatch } from "./match.js";
import { generateCompetition, recordCompetitionResult } from "./competitions.js";
import {
  applyWeeklyFinances,
  applySeasonEconomicUpdate,
  generateTransferOffers,
  evaluateTransfer,
} from "./economy.js";
import { graduatePlayer, simulateGraduateSeason } from "./careers.js";
import { generateEvents, resolveEvent } from "./events.js";
import { createInitialClubs, simulateWorldSeason } from "./universe.js";
import { createAutomationState } from "./automation.js";
import {
  createStaffMember,
  generateStaffCandidates,
  ensureStaffNpcData,
  getSiteStaffEffects,
} from "./staff.js";
import { processScoutMissions } from "./scouting.js";
import {
  createSiteObject,
  syncActiveSiteToLegacyFields,
} from "./sites.js";
import {
  createTrainingTimer,
  tickIdleTimers,
  spawnCollectibles,
  createInitialQuests,
  updateQuestProgress,
} from "./idle.js";

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function createSimulation(options = {}) {
  const seed = normalizeSeed(options.seed ?? 20260701);
  const rng = createRng(seed);
  const startDate = options.startDate || "2026-07-01";
  const country = getCountry(options.country || "NO");
  const pool = getNamePool(country.code);

  const initialSite = createSiteObject({
    id: options.academyId || "site_000001",
    name: options.academyName || "Trondheim Football Academy",
    country: country.code,
    city: options.city || country.cities[0] || "Trondheim",
    theme: options.theme,
    location: options.location,
    layout: options.layout || "automatic",
    constructionMode: options.constructionMode || "automatic",
    stage: options.stage ?? 1, // New games start from a bare dirt pit (stage 1)
    reputation: options.reputation ?? 14,
    capacity: options.capacity ?? 16,
    tuitionFee: options.tuitionFee ?? 950,
    scholarships: options.scholarships ?? 4,
    openedSeason: 1,
    pitchBuildingId: "bld_000001",
    budget: options.startingBalance ?? 8000,
  });

  const state = {
    schemaVersion: SCHEMA_VERSION,
    seed,
    rng: rng.snapshot(),
    _idCounters: { site: 1, bld: 1, stf: 2 },
    date: startDate,
    season: 1,
    seasonWeek: 0,
    activeSiteId: initialSite.id,
    sites: [initialSite],
    academy: {},
    manager: {
      id: "mgr_000001",
      name: options.managerName || `${rng.pick(pool.first)} ${rng.pick(pool.last)}`,
      nationality: country.code,
      licenseLevel: 0,
      licenseName: "Grassroots",
      reputation: 12,
      coachingAbility: 40,
    },
    facilities: initialSite.facilities,
    buildings: initialSite.buildings,
    players: [],
    applicants: [],
    graduates: [],
    staff: [
      createStaffMember({
        rng,
        id: "stf_000001",
        role: "coach",
        nationality: country.code,
        ability: 38,
        salaryWeekly: 170,
        siteId: initialSite.id,
      }),
      createStaffMember({
        rng,
        id: "stf_000002",
        role: "scout",
        nationality: country.code,
        ability: 36,
        salaryWeekly: 150,
        siteId: initialSite.id,
      }),
    ],
    staffMarket: [],
    scoutMissions: [],
    idle: {
      trainingTimers: {
        [initialSite.id]: createTrainingTimer(initialSite.id),
      },
      collectibles: [],
      totalBoostsUsed: 0,
      totalTrainingClaims: 0,
      totalCollected: 0,
    },
    quests: createInitialQuests(),
    clubs: [],
    competitions: [],
    fixtures: [],
    finances: {
      balance: options.startingBalance ?? 8000,
      currency: "EUR",
      sponsorshipAnnual: 11000,
      seasonIncome: 0,
      seasonExpenses: 0,
      inflationRate: 0.02,
      inflationIndex: 1.0,
      ledger: [],
    },
    transfers: {
      offers: [],
      activeLoans: [],
      sellOnClauses: [],
      buybackClauses: [],
      history: [],
    },
    relationships: {
      clubRelations: {},
      graduateRelations: {},
      rivalries: [],
      familyTrees: {},
    },
    history: {
      seasons: [],
      matches: [],
      trophies: [],
      awards: [],
      academyRecords: {
        mostCareerGoals: null,
        mostCareerAppearances: null,
        mostTrophies: null,
        highestAbility: null,
      },
      collection: {
        countries: [],
        regions: [],
        continents: [],
        positions: [],
        rarities: [],
        internationalPlayers: [],
        championshipWinners: [],
        legendaryGraduates: [],
        footballFamilies: [],
        claimedRewards: [],
      },
    },
    events: {
      active: [],
      history: [],
      cooldowns: {},
      activeArcs: [],
      flags: {},
    },
    settings: {
      preset: options.preset || "Academy Director",
      automation: createAutomationState(options.preset || "Academy Director"),
      recruitmentPolicy: {
        minCurrentAbility: 38,
        minPerceivedPotential: 80,
        priorityPosition: null,
      },
      trainingFocus: "balanced",
      tactics: {
        mentality: "balanced",
        pressing: "medium",
        defensiveLine: "normal",
        style: "balanced",
      },
      difficulty: options.difficulty || "standard",
      sandbox: Boolean(options.sandbox || options.preset === "Sandbox"),
    },
  };

  syncActiveSiteToLegacyFields(state);

  // Populate living universe clubs
  state.clubs = createInitialClubs(rng);
  for (const c of state.clubs) {
    state.relationships.clubRelations[c.id] = 50;
  }
  const localClubs = state.clubs.filter((c) => c.country === country.code);
  if (localClubs.length > 0) {
    const rival = rng.pick(localClubs);
    state.relationships.rivalries.push(rival.id);
    state.relationships.clubRelations[rival.id] = 25;
  }

  // Generate balanced initial youth squad (11 players tagged to initial site)
  const starterPositions = ["GK", "CB", "CB", "LB", "RB", "DM", "CM", "AM", "LW", "RW", "ST"];
  for (const pos of starterPositions) {
    const id = nextStableId(state, "plr");
    const p = createPlayer({
      rng,
      id,
      nationality: country.code,
      age: rng.int(14, 16),
      position: pos,
      qualityBias: 2,
      scoutingLevel: 30,
      season: 1,
      tuitionPaid: state.academy.tuitionFee,
    });
    p.siteId = initialSite.id;
    state.players.push(p);
  }

  // Initial applicants, hireable staff market, and campus collectibles
  state.applicants = generateApplicants(state, { rng, count: 5 });
  generateStaffCandidates(state, { rng, count: 6 });
  spawnCollectibles(state, { rng, siteId: initialSite.id, count: 2 });

  // Generate Season 1 Youth League
  const league = generateCompetition({
    rng,
    type: "youth_league",
    season: 1,
    academyId: state.academy.id,
    academyName: state.academy.name,
    country: state.academy.country,
    academyReputation: state.academy.reputation,
    clubs: state.clubs,
    participantCount: 8,
    doubleRound: true,
  });
  state.competitions.push(league);
  state.fixtures = league.fixtures.filter((f) => f.homeId === state.academy.id || f.awayId === state.academy.id);

  updateQuestProgress(state);
  state.rng = rng.snapshot();
  return state;
}

function parseDurationDays(duration) {
  if (typeof duration === "number" && Number.isFinite(duration)) {
    return Math.max(0, Math.round(duration));
  }
  if (typeof duration === "string") {
    const d = duration.toLowerCase().trim();
    if (d === "day" || d === "1d") return 1;
    if (d === "week" || d === "1w") return 7;
    if (d === "month" || d === "1m") return 28;
    if (d === "season" || d === "year" || d === "1y") return 364;
  }
  if (duration && typeof duration === "object") {
    return (
      Math.max(0, Math.round(Number(duration.days || 0))) +
      Math.max(0, Math.round(Number(duration.weeks || 0))) * 7 +
      Math.max(0, Math.round(Number(duration.months || 0))) * 28 +
      Math.max(0, Math.round(Number(duration.seasons || duration.years || 0))) * 364
    );
  }
  return 7;
}

function processWeek(state, rng, report) {
  state.seasonWeek = (state.seasonWeek || 0) + 1;

  // 1. Weekly training & player development (per-site staff + facility effects)
  const mentors = state.staff.filter((s) => s.isFormerGraduate).length;
  const siteCache = new Map();
  for (const site of state.sites || []) {
    siteCache.set(site.id, {
      site,
      fx: getSiteStaffEffects(state, site.id),
    });
  }

  for (const player of state.players) {
    const pSiteId = player.siteId || state.activeSiteId || state.sites?.[0]?.id;
    const entry = siteCache.get(pSiteId);
    const fac = entry?.site?.facilities || state.facilities;
    const fx = entry?.fx || getSiteStaffEffects(state, pSiteId);

    const effPitch = clamp((fac.pitchQuality || 10) + fx.pitchBonus, 1, 100);
    const effMedical = clamp((fac.medicalQuality || 10) + fx.medicalBonus, 1, 100);
    const devContext = {
      trainingQuality: fac.trainingQuality || 12,
      coachingAbility: fx.coachingAbility,
      facilityQuality: Math.round((effPitch + (fac.trainingQuality || 12) + effMedical) / 3),
      medicalQuality: effMedical,
      educationQuality: fac.educationQuality || 20,
      mentorship: clamp(mentors * 35, 0, 100),
      tacticalSuitability: clamp(0.85 + fx.tacticalBonus, 0.4, 1.2),
      trainingFocus: state.settings.trainingFocus || "balanced",
    };

    const devRes = applyPlayerDevelopment(player, devContext, rng);
    if (devRes.breakthrough) report.breakthroughs += 1;
    if (devRes.injured) report.injuries += 1;
  }

  // 2. Process active scout missions
  const completedMissions = processScoutMissions(state, rng);
  report.scoutMissionsCompleted += completedMissions.length;

  // 3. Advance idle training timers & periodically spawn campus collectibles
  tickIdleTimers(state, 60);
  if (state.seasonWeek % 4 === 0) {
    spawnCollectibles(state, { rng, siteId: state.activeSiteId, count: 1 });
  }

  // 4. Play scheduled competition round (rounds 1..14 spread across weeks 4..44)
  const activeComp = state.competitions.find((c) => c.status === "active" && c.season === state.season);
  if (activeComp && state.seasonWeek >= 4 && state.seasonWeek % 3 === 1) {
    const nextRoundFixtures = activeComp.fixtures.filter((f) => !f.played);
    if (nextRoundFixtures.length > 0) {
      const roundNum = nextRoundFixtures[0].round;
      const roundGames = nextRoundFixtures.filter((f) => f.round === roundNum);

      for (const fx of roundGames) {
        const involvesAcademy = fx.homeId === state.academy.id || fx.awayId === state.academy.id;
        if (involvesAcademy) {
          const oppId = fx.homeId === state.academy.id ? fx.awayId : fx.homeId;
          const oppClub = state.clubs.find((c) => c.id === oppId) || { id: oppId, name: fx.awayName, reputation: 48, country: state.academy.country };
          const matchResult = simulateMatch(state, {
            rng,
            awayClub: oppClub,
            teamSize: activeComp.teamSize || 7,
            date: state.date,
            detailed: false,
          });
          const homeGoals = fx.homeId === state.academy.id ? matchResult.score.home : matchResult.score.away;
          const awayGoals = fx.homeId === state.academy.id ? matchResult.score.away : matchResult.score.home;
          recordCompetitionResult(activeComp, fx.id, homeGoals, awayGoals);

          for (const ps of matchResult.ratings) {
            if (ps.team !== "home") continue;
            const p = state.players.find((x) => x.id === ps.playerId);
            if (!p) continue;
            p.status.minutesPlayedSeason = (p.status.minutesPlayedSeason || 0) + (activeComp.teamSize <= 7 ? 60 : 90);
            p.status.fatigue = clamp(p.status.fatigue + rng.int(6, 13), 0, 100);
            p.status.morale = clamp(p.status.morale + (matchResult.winner === "home" ? 3 : matchResult.winner === "away" ? -2 : 0), 10, 100);
          }

          state.history.matches.push({
            id: matchResult.id,
            season: state.season,
            date: state.date,
            competitionId: activeComp.id,
            opponentId: oppClub.id,
            opponentName: oppClub.name,
            homeGoals: matchResult.score.home,
            awayGoals: matchResult.score.away,
            winner: matchResult.winner,
          });
          if (state.history.matches.length > 300) {
            state.history.matches = state.history.matches.slice(-300);
          }
          report.matchesPlayed += 1;
        } else {
          const hClub = state.clubs.find((c) => c.id === fx.homeId);
          const aClub = state.clubs.find((c) => c.id === fx.awayId);
          const hRep = hClub?.reputation ?? 50;
          const aRep = aClub?.reputation ?? 50;
          const hg = Math.max(0, Math.round(rng.normal(1.35 + (hRep - aRep) * 0.02, 1.05)));
          const ag = Math.max(0, Math.round(rng.normal(1.15 + (aRep - hRep) * 0.02, 1.05)));
          recordCompetitionResult(activeComp, fx.id, hg, ag);
        }
      }
    }
  }

  // 5. Weekly finances
  applyWeeklyFinances(state);

  // 6. Periodic recruitment & admissions (receptionist bonus adds extra applicants)
  if (state.seasonWeek % 13 === 0) {
    const activeFx = getSiteStaffEffects(state, state.activeSiteId);
    const newApps = generateApplicants(state, { rng, count: rng.int(2, 5) + activeFx.extraApplicants });
    state.applicants.push(...newApps);
    if (state.applicants.length > 24) {
      state.applicants = state.applicants.slice(-24);
    }
    if (state.settings.automation.admissions !== "manual") {
      const admitted = runAutoAdmissions(state, rng);
      for (const p of admitted) if (!p.siteId) p.siteId = state.activeSiteId;
      report.admissions += admitted.length;
    }
  }

  // 7. Periodic transfer offers (weeks 8 & 30)
  if (state.seasonWeek === 8 || state.seasonWeek === 30) {
    const offers = generateTransferOffers(state, rng);
    state.transfers.offers.push(...offers);
    if (state.settings.automation.transfers === "automatic") {
      for (const offer of offers) {
        if (state.players.length <= 9) continue;
        const evalRes = evaluateTransfer(state, offer);
        if (evalRes.accepted && offer.type === "permanent") {
          const idx = state.players.findIndex((p) => p.id === offer.playerId);
          if (idx !== -1) {
            const sold = state.players.splice(idx, 1)[0];
            state.finances.balance += offer.fee;
            state.finances.seasonIncome += offer.fee;
            state.finances.ledger.push({ date: state.date, type: "transfer_sale", amount: offer.fee, note: `Sold ${sold.name} to ${offer.buyingClubName}` });
            state.transfers.history.push({ ...offer, status: "completed", date: state.date });
            graduatePlayer(state, sold, rng);
            report.transfersCompleted += 1;
          }
        }
      }
      state.transfers.offers = state.transfers.offers.filter((o) => o.status === "pending").slice(-10);
    }
  }

  // 8. Periodic stateful narrative events (weeks 12 & 36)
  if (state.seasonWeek === 12 || state.seasonWeek === 36) {
    const evts = generateEvents(state, { rng, maxEvents: 1 });
    state.events.active.push(...evts);
    report.eventsGenerated += evts.length;
    while (state.events.active.length > 3) {
      const oldest = state.events.active[0];
      resolveEvent(state, oldest.id, oldest.choices[0]?.id, rng);
    }
  }

  updateQuestProgress(state);

  // 9. Season Rollover (after 52 weeks)
  if (state.seasonWeek >= 52) {
    processSeasonRollover(state, rng, report);
  }
}

function processSeasonRollover(state, rng, report) {
  const comp = state.competitions.find((c) => c.season === state.season);
  let finishPos = null;
  let wonTitle = false;
  if (comp) {
    const rowIdx = comp.standings.findIndex((r) => r.teamId === state.academy.id);
    finishPos = rowIdx >= 0 ? rowIdx + 1 : null;
    wonTitle = finishPos === 1;
    const prize = wonTitle
      ? Math.round(comp.prizePool * 0.5)
      : finishPos && finishPos <= 3
      ? Math.round(comp.prizePool * 0.25)
      : Math.round(comp.prizePool * 0.08);
    state.finances.balance += prize;
    state.finances.seasonIncome += prize;
    state.finances.ledger.push({ date: state.date, type: "prize_money", amount: prize, note: `${comp.name} finish #${finishPos || "-"}` });

    if (wonTitle) {
      state.academy.reputation = clamp(state.academy.reputation + 3, 1, 100);
      state.history.trophies.push({ season: state.season, competitionId: comp.id, name: comp.name });
    } else if (finishPos && finishPos <= 3) {
      state.academy.reputation = clamp(state.academy.reputation + 1, 1, 100);
    }
  }

  // Age all active academy players and graduate those aged >= 18
  const remaining = [];
  for (const player of state.players) {
    player.age += 1;
    player.status.minutesPlayedSeason = 0;
    applyPhysicalGrowth(player);
    if (player.age >= 18) {
      graduatePlayer(state, player, rng);
      report.graduations += 1;
    } else {
      remaining.push(player);
    }
  }
  state.players = remaining;

  // Simulate persistent professional careers for all graduates
  const careerSummaries = simulateGraduateSeason(state, rng);
  report.retirements += careerSummaries.filter((x) => x.event === "retired").length;

  // Ensure healthy minimum youth squad size via annual youth intake
  if (state.players.length < 11) {
    const needed = 11 - state.players.length;
    const intake = generateApplicants(state, { rng, count: Math.max(needed + 2, 5) });
    state.applicants.push(...intake);
    const admitted = runAutoAdmissions(state, rng);
    for (const p of admitted) if (!p.siteId) p.siteId = state.activeSiteId;
    report.admissions += admitted.length;
    while (state.players.length < 7) {
      const id = nextStableId(state, "plr");
      const p = createPlayer({
        rng,
        id,
        age: rng.int(13, 15),
        nationality: state.academy.country,
        season: state.season + 1,
        tuitionPaid: state.academy.tuitionFee,
      });
      p.siteId = state.activeSiteId;
      state.players.push(p);
    }
  }

  // Simulate living football universe season
  simulateWorldSeason(state, rng);

  // Organic academy stage & facility progression when construction is automated
  const activeSite = (state.sites || []).find((s) => s.id === state.activeSiteId) || state.sites?.[0];
  if (state.settings.automation.construction !== "manual" && state.academy.stage < 25) {
    const nextStageCost = Math.round(20000 * Math.pow(1.28, state.academy.stage - 1) * (state.finances.inflationIndex || 1));
    if (state.finances.balance >= nextStageCost + 12000) {
      state.finances.balance -= nextStageCost;
      state.finances.seasonExpenses += nextStageCost;
      state.academy.stage += 1;
      state.academy.capacity = Math.min(36, state.academy.capacity + 1);
      state.academy.reputation = clamp(state.academy.reputation + 2, 1, 100);
      state.facilities.pitchQuality = clamp(state.facilities.pitchQuality + 3, 1, 100);
      state.facilities.trainingQuality = clamp(state.facilities.trainingQuality + 3, 1, 100);
      state.facilities.medicalQuality = clamp(state.facilities.medicalQuality + 3, 1, 100);
      state.facilities.scoutingNetwork = clamp(state.facilities.scoutingNetwork + 3, 1, 100);
      state.facilities.educationQuality = clamp(state.facilities.educationQuality + 2, 1, 100);
      state.finances.ledger.push({
        date: state.date,
        type: "construction",
        amount: -nextStageCost,
        note: `Upgraded academy to Evolution Stage ${state.academy.stage}`,
      });
    }
  }

  // Keep active site mirror in sync
  if (activeSite) {
    activeSite.stage = state.academy.stage;
    activeSite.reputation = state.academy.reputation;
    activeSite.capacity = state.academy.capacity;
    activeSite.facilities = state.facilities;
    activeSite.buildings = state.buildings;
  }

  // Refresh hireable staff market annually
  generateStaffCandidates(state, { rng, count: 6 });

  // Economic rollover
  const finSummary = applySeasonEconomicUpdate(state, rng);

  // Record season history
  state.history.seasons.push({
    season: state.season,
    finishPos,
    wonTitle,
    academyReputation: state.academy.reputation,
    squadSize: state.players.length,
    totalGraduates: state.graduates.length,
    sitesCount: (state.sites || []).length,
    finances: finSummary,
  });

  if (state.events.flags.goldenGenerationSeasons > 0) {
    state.events.flags.goldenGenerationSeasons -= 1;
  }

  state.season += 1;
  state.seasonWeek = 0;
  report.seasonsCompleted += 1;

  if (state.competitions.length > 10) {
    state.competitions = state.competitions.slice(-10);
  }
  if ((state.scoutMissions || []).length > 40) {
    state.scoutMissions = state.scoutMissions.filter((m) => m.status === "active").concat(
      state.scoutMissions.filter((m) => m.status !== "active").slice(-20)
    );
  }

  const nextComp = generateCompetition({
    rng,
    type: state.academy.reputation >= 55 ? "national_league" : "youth_league",
    season: state.season,
    academyId: state.academy.id,
    academyName: state.academy.name,
    country: state.academy.country,
    academyReputation: state.academy.reputation,
    clubs: state.clubs,
    participantCount: 8,
    doubleRound: true,
  });
  state.competitions.push(nextComp);
  state.fixtures = nextComp.fixtures.filter((f) => f.homeId === state.academy.id || f.awayId === state.academy.id);
  updateQuestProgress(state);
}

export function advanceTime(state, duration = "week") {
  const nextState = deepClone(state);
  const rng = createRng(nextState.rng || nextState.seed);
  const totalDays = parseDurationDays(duration);

  const report = {
    fromDate: nextState.date,
    toDate: nextState.date,
    daysAdvanced: totalDays,
    weeksProcessed: 0,
    seasonsCompleted: 0,
    matchesPlayed: 0,
    graduations: 0,
    retirements: 0,
    admissions: 0,
    transfersCompleted: 0,
    eventsGenerated: 0,
    scoutMissionsCompleted: 0,
    breakthroughs: 0,
    injuries: 0,
  };

  let remainingDays = totalDays;
  nextState._dayRemainder = nextState._dayRemainder || 0;

  while (remainingDays > 0) {
    const step = Math.min(remainingDays, 7 - nextState._dayRemainder);
    nextState.date = addDays(nextState.date, step);
    remainingDays -= step;
    nextState._dayRemainder += step;

    if (nextState._dayRemainder >= 7) {
      nextState._dayRemainder -= 7;
      processWeek(nextState, rng, report);
      report.weeksProcessed += 1;
    }
  }

  report.toDate = nextState.date;
  nextState.rng = rng.snapshot();
  nextState.lastTickReport = report;
  return nextState;
}

export function serializeSimulation(state) {
  const payload = deepClone(state);
  payload.schemaVersion = payload.schemaVersion || SCHEMA_VERSION;
  return JSON.stringify(payload);
}

function migrateLegacySave(parsed) {
  const rng = createRng(parsed.seed || 20260701);
  const primaryId = parsed.activeSiteId || parsed.academy?.id || "site_000001";

  // 1. Migrate multi-site array from legacy top-level academy/facilities/buildings
  if (!Array.isArray(parsed.sites) || parsed.sites.length === 0) {
    const migratedSite = createSiteObject({
      id: primaryId,
      name: parsed.academy?.name || "Academia",
      country: parsed.academy?.country || "NO",
      city: parsed.academy?.city,
      theme: parsed.academy?.theme,
      location: parsed.academy?.location,
      layout: parsed.academy?.layout || "automatic",
      constructionMode: parsed.academy?.constructionMode || "automatic",
      stage: parsed.academy?.stage ?? 1,
      reputation: parsed.academy?.reputation ?? 20,
      capacity: parsed.academy?.capacity ?? 18,
      tuitionFee: parsed.academy?.tuitionFee ?? 1000,
      scholarships: parsed.academy?.scholarships ?? 4,
      facilities: parsed.facilities,
      buildings: parsed.buildings,
      budget: parsed.finances?.balance ?? 5000,
      openedSeason: 1,
    });
    parsed.sites = [migratedSite];
  }
  parsed.activeSiteId = parsed.activeSiteId || parsed.sites[0].id;
  syncActiveSiteToLegacyFields(parsed);

  // 2. Ensure players have siteId
  for (const p of parsed.players || []) {
    if (!p.siteId) p.siteId = parsed.activeSiteId;
  }

  // 3. Ensure every staff member has NPC appearance/positionHint/activity/siteId
  for (const st of parsed.staff || []) {
    ensureStaffNpcData(st, parsed.activeSiteId, rng);
  }
  if (!Array.isArray(parsed.staffMarket)) parsed.staffMarket = [];

  // 4. Scout missions
  if (!Array.isArray(parsed.scoutMissions)) parsed.scoutMissions = [];

  // 5. Idle hooks & timers
  if (!parsed.idle || typeof parsed.idle !== "object") {
    parsed.idle = {
      trainingTimers: { [parsed.activeSiteId]: createTrainingTimer(parsed.activeSiteId) },
      collectibles: [],
      totalBoostsUsed: 0,
      totalTrainingClaims: 0,
      totalCollected: 0,
    };
  }
  if (!parsed.idle.trainingTimers) parsed.idle.trainingTimers = {};
  for (const site of parsed.sites) {
    if (!parsed.idle.trainingTimers[site.id]) {
      parsed.idle.trainingTimers[site.id] = createTrainingTimer(site.id);
    }
  }
  if (!Array.isArray(parsed.idle.collectibles)) parsed.idle.collectibles = [];

  // 6. Quests
  if (!Array.isArray(parsed.quests) || parsed.quests.length === 0) {
    parsed.quests = createInitialQuests();
    updateQuestProgress(parsed);
  }

  parsed.schemaVersion = SCHEMA_VERSION;
  return parsed;
}

export function restoreSimulation(data) {
  const parsed = typeof data === "string" ? JSON.parse(data) : deepClone(data);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid simulation save data: expected object or JSON string");
  }
  const required = [
    "schemaVersion", "seed", "date", "season", "academy", "manager",
    "facilities", "buildings", "players", "applicants", "graduates",
    "staff", "clubs", "competitions", "fixtures", "finances",
    "transfers", "relationships", "history", "events", "settings",
  ];
  for (const key of required) {
    if (!(key in parsed)) {
      throw new Error(`Invalid simulation save data: missing required field "${key}"`);
    }
  }

  // Only migrate older schema versions (e.g. 2.0.0) so current 2.1.0 saves round-trip byte-identically
  if (parsed.schemaVersion !== SCHEMA_VERSION || !Array.isArray(parsed.sites)) {
    return migrateLegacySave(parsed);
  }
  return parsed;
}
