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

  if (competition.fixtures.every((f) => f.played)) {
    competition.status = "completed";
    competition.championId = competition.standings[0]?.teamId || null;
  }

  return competition;
}
