// /simulation/competitions.js
// Reusable competition generator & standings engine (Section 19):
// youth leagues, regional/national leagues, international tournaments,
// Academy World Cup, knockout brackets, group stages, promotion/relegation, friendlies.

import { SIMULATED_CLUBS } from "../data/football/clubs.js";
import { createRng, clamp } from "./rng.js";

export function generateCompetition(options = {}) {
  const rng = options.rng || createRng(options.seed ?? 55001);
  const type = options.type || "youth_league";
  const season = options.season ?? 1;
  const teamSize = options.teamSize ?? (type === "youth_league" || type === "regional_league" ? 7 : 11);
  const id = options.id || `comp_${type}_s${season}_${Math.floor(rng.next() * 0xffff).toString(16)}`;
  const name = options.name || {
    youth_league: "Nordic Youth League",
    regional_league: "Regional Academy Championship",
    national_league: "National Youth Division",
    international_tournament: "International Academy Cup",
    academy_world_cup: "Academy World Cup",
    knockout: "Youth Knockout Trophy",
    friendly: "Academy Friendly Series",
    penalty_cup: "Annual Penalty Shootout Cup",
  }[type] || "Youth Competition";

  const academyTeam = {
    id: options.academyId || "academy_player",
    name: options.academyName || "Academia",
    country: options.country || "NO",
    reputation: options.academyReputation ?? 30,
    isUserAcademy: true,
    isSimulatedOpponent: false,
  };

  const participantCount = clamp(
    options.participantCount ??
      (type === "academy_world_cup" ? 16 : type === "knockout" ? 8 : type === "friendly" ? 4 : 8),
    2,
    32
  );

  // Choose simulated opponents scaled to competition tier
  const pool = (options.clubs || SIMULATED_CLUBS).filter((c) => {
    if (type === "youth_league" || type === "regional_league") return c.country === academyTeam.country || c.tier >= 2;
    if (type === "academy_world_cup" || type === "international_tournament") return c.tier === 1 || c.reputation >= 72;
    return true;
  });

  const chosen = rng.shuffle(pool.length >= participantCount - 1 ? pool : SIMULATED_CLUBS)
    .slice(0, participantCount - 1)
    .map((c) => ({
      id: c.id,
      name: c.name,
      country: c.country,
      reputation: c.reputation,
      style: c.style,
      isUserAcademy: false,
      isSimulatedOpponent: true,
    }));

  const teams = [academyTeam, ...chosen];
  const format =
    options.format ||
    (type === "knockout" || type === "penalty_cup"
      ? "knockout"
      : type === "academy_world_cup"
      ? "group_and_knockout"
      : "league");

  const fixtures = [];
  if (format === "league") {
    // Round-robin schedule (single or double round)
    const rounds = options.doubleRound ? 2 : 1;
    const list = teams.slice();
    if (list.length % 2 === 1) list.push(null);
    const n = list.length;
    let roundIdx = 1;

    for (let leg = 0; leg < rounds; leg++) {
      const rot = list.slice();
      for (let r = 0; r < n - 1; r++) {
        for (let i = 0; i < n / 2; i++) {
          const t1 = rot[i];
          const t2 = rot[n - 1 - i];
          if (!t1 || !t2) continue;
          const home = leg % 2 === 0 ? t1 : t2;
          const away = leg % 2 === 0 ? t2 : t1;
          fixtures.push({
            id: `${id}_r${roundIdx}_m${i + 1}`,
            competitionId: id,
            round: roundIdx,
            homeId: home.id,
            awayId: away.id,
            homeName: home.name,
            awayName: away.name,
            played: false,
            result: null,
          });
        }
        rot.splice(1, 0, rot.pop());
        roundIdx++;
      }
    }
  } else {
    // Pair teams for round 1 (knockout or group stage opening)
    const shuffled = rng.shuffle(teams);
    for (let i = 0; i < shuffled.length - 1; i += 2) {
      fixtures.push({
        id: `${id}_r1_m${i / 2 + 1}`,
        competitionId: id,
        round: 1,
        knockout: format === "knockout",
        homeId: shuffled[i].id,
        awayId: shuffled[i + 1].id,
        homeName: shuffled[i].name,
        awayName: shuffled[i + 1].name,
        played: false,
        result: null,
      });
    }
  }

  const standings = teams.map((t) => ({
    teamId: t.id,
    teamName: t.name,
    isUserAcademy: t.isUserAcademy,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDiff: 0,
    points: 0,
  }));

  const prizePool = Math.round(
    (type === "academy_world_cup" ? 250000 : type === "international_tournament" ? 80000 : type === "national_league" ? 30000 : 12000) *
      (1 + Math.min(2, (season - 1) * 0.02))
  );

  return {
    id,
    name,
    type,
    format,
    season,
    teamSize,
    division: options.division ?? 3,
    promotionSlots: format === "league" ? 2 : 0,
    relegationSlots: format === "league" ? 2 : 0,
    prizePool,
    teams,
    standings,
    fixtures,
    status: "active", // active | completed
    championId: null,
  };
}

export function recordCompetitionResult(competition, fixtureId, homeGoals, awayGoals) {
  const fixture = competition.fixtures.find((f) => f.id === fixtureId);
  if (!fixture || fixture.played) return competition;

  fixture.played = true;
  fixture.result = { home: homeGoals, away: awayGoals };

  const homeRow = competition.standings.find((r) => r.teamId === fixture.homeId);
  const awayRow = competition.standings.find((r) => r.teamId === fixture.awayId);

  if (homeRow && awayRow) {
    homeRow.played += 1;
    awayRow.played += 1;
    homeRow.goalsFor += homeGoals;
    homeRow.goalsAgainst += awayGoals;
    awayRow.goalsFor += awayGoals;
    awayRow.goalsAgainst += homeGoals;
    homeRow.goalDiff = homeRow.goalsFor - homeRow.goalsAgainst;
    awayRow.goalDiff = awayRow.goalsFor - awayRow.goalsAgainst;

    if (homeGoals > awayGoals) {
      homeRow.won += 1; homeRow.points += 3;
      awayRow.lost += 1;
    } else if (awayGoals > homeGoals) {
      awayRow.won += 1; awayRow.points += 3;
      homeRow.lost += 1;
    } else {
      homeRow.drawn += 1; homeRow.points += 1;
      awayRow.drawn += 1; awayRow.points += 1;
    }
  }

  competition.standings.sort((a, b) =>
    b.points - a.points || b.goalDiff - a.goalDiff || b.goalsFor - a.goalsFor || a.teamName.localeCompare(b.teamName)
  );

  if (competition.format !== "knockout" && competition.fixtures.every((f) => f.played)) {
    competition.status = "completed";
    competition.championId = competition.standings[0]?.teamId || null;
  }

  return competition;
}

export function advanceKnockoutRound(competition, rngOpt) {
  if (!competition || competition.status === "completed") return competition;
  const rng = rngOpt || createRng(competition.id || 8801);
  const maxRound = Math.max(0, ...competition.fixtures.map((f) => f.round || 1));
  const roundFixtures = competition.fixtures.filter((f) => f.round === maxRound);
  if (roundFixtures.length === 0 || !roundFixtures.every((f) => f.played)) {
    return competition;
  }

  const winners = roundFixtures.map((fx) => {
    const hg = fx.result?.home ?? 0;
    const ag = fx.result?.away ?? 0;
    if (hg > ag) return { id: fx.homeId, name: fx.homeName };
    if (ag > hg) return { id: fx.awayId, name: fx.awayName };
    // Tie-breaker via deterministic shootout if draw recorded in knockout
    return rng.chance(0.5)
      ? { id: fx.homeId, name: fx.homeName }
      : { id: fx.awayId, name: fx.awayName };
  });

  if (winners.length <= 1) {
    competition.status = "completed";
    competition.championId = winners[0]?.id || null;
    return competition;
  }

  const nextRound = maxRound + 1;
  for (let i = 0; i < winners.length - 1; i += 2) {
    competition.fixtures.push({
      id: `${competition.id}_r${nextRound}_m${i / 2 + 1}`,
      competitionId: competition.id,
      round: nextRound,
      knockout: true,
      homeId: winners[i].id,
      awayId: winners[i + 1].id,
      homeName: winners[i].name,
      awayName: winners[i + 1].name,
      played: false,
      result: null,
    });
  }
  return competition;
}

export function simulatePenaltyCompetition(homeTeam, awayTeam, rngOpt) {
  const rng = rngOpt || createRng(`${homeTeam?.id || "h"}_${awayTeam?.id || "a"}`);
  let home = 0;
  let away = 0;
  const kicks = [];
  for (let round = 1; round <= 5 || home === away; round++) {
    const hRate = clamp(0.72 + ((homeTeam?.reputation ?? 50) - 50) * 0.002, 0.6, 0.88);
    const aRate = clamp(0.72 + ((awayTeam?.reputation ?? 50) - 50) * 0.002, 0.6, 0.88);
    const hScored = rng.chance(hRate);
    const aScored = rng.chance(aRate);
    if (hScored) home++;
    if (aScored) away++;
    kicks.push({ round, homeScored: hScored, awayScored: aScored });
    if (round >= 5 && home !== away) break;
    if (round < 5 && Math.abs(home - away) > 5 - round) break;
    if (round >= 20) { home++; break; }
  }
  return {
    type: "penalty_competition",
    homeTeam: homeTeam?.name || "Home",
    awayTeam: awayTeam?.name || "Away",
    score: { home, away },
    winner: home > away ? "home" : "away",
    winnerId: home > away ? (homeTeam?.id || "home") : (awayTeam?.id || "away"),
    kicks,
  };
}

export function getPromotionRelegation(competition) {
  if (!competition || competition.format !== "league") {
    return { promoted: [], relegated: [] };
  }
  const rows = competition.standings || [];
  const promoN = Math.min(competition.promotionSlots || 0, Math.floor(rows.length / 2));
  const relegN = Math.min(competition.relegationSlots || 0, Math.floor(rows.length / 2));
  return {
    promoted: rows.slice(0, promoN).map((r) => r.teamId),
    relegated: relegN > 0 ? rows.slice(-relegN).map((r) => r.teamId) : [],
  };
}
