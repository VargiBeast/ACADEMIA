// /simulation/universe.js
// Living football universe (Section 21): pro clubs, rival academies,
// managers, reputation shifts, league outcomes, and tactical evolution.

import { SIMULATED_CLUBS } from "../data/football/clubs.js";
import { getNamePool } from "../data/football/names.js";
import { clamp } from "./rng.js";

const STYLES = ["High press", "Possession", "Counterattack", "Low block", "Balanced"];

export function createInitialClubs(rng) {
  return SIMULATED_CLUBS.map((club) => {
    const pool = getNamePool(club.country);
    return {
      ...club,
      isSimulated: true,
      manager: {
        name: `${rng.pick(pool.first)} ${rng.pick(pool.last)}`,
        rating: clamp(Math.round(club.reputation * 0.85 + rng.int(-10, 12)), 30, 99),
        tenureSeasons: rng.int(1, 5),
      },
      lastSeasonPosition: rng.int(1, 16),
      trophiesWon: 0,
    };
  });
}

export function simulateWorldSeason(state, rng) {
  let managerChanges = 0;
  for (const club of state.clubs) {
    // Reputation & budget drift
    const perfRoll = rng.normal(0, 3.2);
    club.reputation = clamp(Math.round(club.reputation + perfRoll), 25, 99);
    club.budget = Math.max(250000, Math.round(club.budget * rng.float(0.94, 1.09)));
    club.lastSeasonPosition = clamp(Math.round(18 - (club.reputation / 6) + rng.int(-4, 4)), 1, 20);
    if (club.lastSeasonPosition === 1) club.trophiesWon += 1;

    // Manager tenure, dismissals & tactical evolution
    club.manager.tenureSeasons += 1;
    const sackChance = club.lastSeasonPosition >= 14 ? 0.35 : club.manager.tenureSeasons >= 6 ? 0.2 : 0.06;
    if (rng.chance(sackChance)) {
      const pool = getNamePool(club.country);
      club.manager = {
        name: `${rng.pick(pool.first)} ${rng.pick(pool.last)}`,
        rating: clamp(Math.round(club.reputation * 0.85 + rng.int(-12, 12)), 30, 99),
        tenureSeasons: 1,
      };
      if (rng.chance(0.45)) club.style = rng.pick(STYLES);
      managerChanges += 1;
    }
  }
  return { clubsUpdated: state.clubs.length, managerChanges };
}
