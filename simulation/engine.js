// /simulation/engine.js
// Core simulation lifecycle: createSimulation, advanceTime, serializeSimulation, restoreSimulation.
// Strictly deterministic, pure plain JSON objects, zero DOM / localStorage / wall-clock usage.

import { SCHEMA_VERSION } from "../data/football/presets.js";
import { getCountry } from "../data/football/countries.js";
import { getNamePool } from "../data/football/names.js";
import { createRng, normalizeSeed, clamp, nextStableId } from "./rng.js";
import { addDays, diffDays } from "./dates.js";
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

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function createSimulation(options = {}) {
  const seed = normalizeSeed(options.seed ?? 20260701);
  const rng = createRng(seed);
  const startDate = options.startDate || "2026-07-01";
  const country = getCountry(options.country || "NO");
  const pool = getNamePool(country.code);

  const state = {
    schemaVersion: SCHEMA_VERSION,
    seed,
    rng: rng.snapshot(),
    _idCounters: {},
    date: startDate,
    season: 1,
    seasonWeek: 0,
    academy: {
      id: options.academyId || "acad_000001",
      name: options.academyName || "Trondheim Football Academy",
      country: country.code,
      region: country.region,
      continent: country.continent,
      reputation: clamp(options.reputation ?? 22, 1, 100),
      stage: clamp(options.stage ?? 1, 1, 25),
      capacity: options.capacity ?? 18,
      tuitionFee: options.tuitionFee ?? 1200,
      scholarships: options.scholarships ?? 5,
      theme: options.theme || "Scandinavian",
      location: options.location || "rural-trondheim",
      layout: options.layout || "automatic",
      constructionMode: options.constructionMode || "automatic",
    },
    manager: {
      id: "mgr_000001",
      name: options.managerName || `${rng.pick(pool.first)} ${rng.pick(pool.last)}`,
      nationality: country.code,
      licenseLevel: 0,
      licenseName: "Grassroots",
      reputation: 15,
      coachingAbility: 48,
    },
    facilities: {
      pitchQuality: 32,
      trainingQuality: 34,
      medicalQuality: 30,
      scoutingNetwork: 28,
      educationQuality: 45,
      youthAccommodation: 25,
      analyticsLevel: 18,
    },
    buildings: [
      { id: "bld_000001", type: "dirt_pitch", name: "Main Training Pitch", level: 1, condition: 92, maintenanceWeekly: 90 },
      { id: "bld_000002", type: "changing_room", name: "Basic Changing Hut", level: 1, condition: 90, maintenanceWeekly: 60 },
    ],
    players: [],
    applicants: [],
    graduates: [],
    staff: [
      {
        id: "stf_000001",
        name: `${rng.pick(pool.first)} ${rng.pick(pool.last)}`,
        role: "coach",
        ability: 48,
        salaryWeekly: 220,
        loyalty: 72,
        isFormerGraduate: false,
      },
      {
        id: "stf_000002",
        name: `${rng.pick(pool.first)} ${rng.pick(pool.last)}`,
        role: "scout",
        ability: 44,
        salaryWeekly: 180,
        loyalty: 68,
        isFormerGraduate: false,
      },
    ],
    clubs: [],
    competitions: [],
    fixtures: [],
    finances: {
      balance: options.startingBalance ?? 18000,
      currency: "EUR",
      sponsorshipAnnual: 14000,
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
        minCurrentAbility: 40,
        minPerceivedPotential: 82,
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

  // Populate living universe clubs
  state.clubs = createInitialClubs(rng);
  for (const c of state.clubs) {
    state.relationships.clubRelations[c.id] = 50;
  }
  // Pick a regional derby rival
  const localClubs = state.clubs.filter((c) => c.country === country.code);
  if (localClubs.length > 0) {
    const rival = rng.pick(localClubs);
    state.relationships.rivalries.push(rival.id);
    state.relationships.clubRelations[rival.id] = 25;
  }

  // Generate balanced initial youth squad (11 players spanning GK, DF, MF, FW)
  const starterPositions = ["GK", "CB", "CB", "LB", "RB", "DM", "CM", "AM", "LW", "RW", "ST"];
  for (const pos of starterPositions) {
    const id = nextStableId(state, "plr");
    const p = createPlayer({
      rng,
      id,
      nationality: country.code,
      age: rng.int(14, 16),
      position: pos,
      qualityBias: 4,
      scoutingLevel: 35,
      season: 1,
      tuitionPaid: state.academy.tuitionFee,
    });
    state.players.push(p);
  }

  // Generate initial applicant pool
  state.applicants = generateApplicants(state, { rng, count: 5 });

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

  // 1. Weekly training & player development
  const coaches = state.staff.filter((s) => s.role === "coach");
  const avgCoaching = coaches.length
    ? Math.round(coaches.reduce((a, b) => a + b.ability, 0) / coaches.length)
    : state.manager.coachingAbility;
  const mentors = state.staff.filter((s) => s.isFormerGraduate).length;

  const devContext = {
    trainingQuality: state.facilities.trainingQuality,
    coachingAbility: avgCoaching,
    facilityQuality: Math.round((state.facilities.pitchQuality + state.facilities.trainingQuality + state.facilities.medicalQuality) / 3),
    medicalQuality: state.facilities.medicalQuality,
    educationQuality: state.facilities.educationQuality,
    mentorship: clamp(mentors * 35, 0, 100),
    trainingFocus: state.settings.trainingFocus || "balanced",
  };

  for (const player of state.players) {
    const devRes = applyPlayerDevelopment(player, devContext, rng);
    if (devRes.breakthrough) report.breakthroughs += 1;
    if (devRes.injured) report.injuries += 1;
  }

  // 2. Play scheduled competition round (rounds 1..14 spread across weeks 4..44)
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

          // Update player match minutes, fatigue, morale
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
          // Fast background match for AI clubs in the same competition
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

  // 3. Weekly finances
  applyWeeklyFinances(state);

  // 4. Periodic recruitment & admissions (every 13 weeks)
  if (state.seasonWeek % 13 === 0) {
    const newApps = generateApplicants(state, { rng, count: rng.int(2, 5) });
    state.applicants.push(...newApps);
    if (state.applicants.length > 24) {
      state.applicants = state.applicants.slice(-24);
    }
    if (state.settings.automation.admissions !== "manual") {
      const admitted = runAutoAdmissions(state, rng);
      report.admissions += admitted.length;
    }
  }

  // 5. Periodic transfer offers (weeks 8 & 30)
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

  // 6. Periodic stateful narrative events (weeks 12 & 36)
  if (state.seasonWeek === 12 || state.seasonWeek === 36) {
    const evts = generateEvents(state, { rng, maxEvents: 1 });
    state.events.active.push(...evts);
    report.eventsGenerated += evts.length;
    // Keep active queue bounded during automated multi-season runs
    while (state.events.active.length > 3) {
      const oldest = state.events.active[0];
      resolveEvent(state, oldest.id, oldest.choices[0]?.id, rng);
    }
  }

  // 7. Season Rollover (after 52 weeks)
  if (state.seasonWeek >= 52) {
    processSeasonRollover(state, rng, report);
  }
}

function processSeasonRollover(state, rng, report) {
  // Finalize competition & prize money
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
    report.admissions += admitted.length;
    // Guarantee at least 7 players even if scholarships/filters were tight
    while (state.players.length < 7) {
      const id = nextStableId(state, "plr");
      state.players.push(
        createPlayer({
          rng,
          id,
          age: rng.int(13, 15),
          nationality: state.academy.country,
          season: state.season + 1,
          tuitionPaid: state.academy.tuitionFee,
        })
      );
    }
  }

  // Simulate living football universe season
  simulateWorldSeason(state, rng);

  // Organic academy facility & stage progression when construction is automated
  if (state.settings.automation.construction !== "manual" && state.academy.stage < 25) {
    const nextStageCost = Math.round(25000 * Math.pow(1.28, state.academy.stage - 1) * (state.finances.inflationIndex || 1));
    if (state.finances.balance >= nextStageCost + 15000) {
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
    finances: finSummary,
  });

  // Decrement temporary world flags
  if (state.events.flags.goldenGenerationSeasons > 0) {
    state.events.flags.goldenGenerationSeasons -= 1;
  }

  // Advance to next season
  state.season += 1;
  state.seasonWeek = 0;
  report.seasonsCompleted += 1;

  // Archive old completed competitions (keep last 10 full objects to keep save compact)
  if (state.competitions.length > 10) {
    state.competitions = state.competitions.slice(-10);
  }

  // Generate new season competition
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
  return parsed;
}
