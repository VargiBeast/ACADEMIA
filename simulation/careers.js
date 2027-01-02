// /simulation/careers.js
// Graduation, persistent professional careers, retirement, post-retirement roles,
// returning legends, multi-generational family trees, and permanent graduate collection (Sections 16 & 22).

import { getCountry } from "../data/football/countries.js";
import { RARITY_TIERS } from "../data/football/presets.js";
import { classifyRarity } from "./attributes.js";
import { calculatePlayerValuation } from "./economy.js";
import { clamp, createRng, nextStableId } from "./rng.js";
import { ensureStaffNpcData } from "./staff.js";

const POST_CAREER_ROLES = [
  "coach",
  "scout",
  "manager",
  "sporting_director",
  "investor",
  "academy_owner",
  "ambassador",
  "mentor",
];

export function updateCollection(state, graduate) {
  const col = state.history.collection;
  const country = getCountry(graduate.nationality);

  const addUnique = (arr, val) => {
    if (val && !arr.includes(val)) arr.push(val);
  };

  addUnique(col.countries, country.code);
  addUnique(col.regions, country.region);
  addUnique(col.continents, country.continent);
  addUnique(col.positions, graduate.position);
  addUnique(col.rarities, graduate.rarity);

  if ((graduate.career?.internationalCaps || 0) > 0) addUnique(col.internationalPlayers, graduate.id);
  if ((graduate.career?.trophies || 0) > 0) addUnique(col.championshipWinners, graduate.id);
  if (["generational", "icon", "immortal"].includes(graduate.rarity)) addUnique(col.legendaryGraduates, graduate.id);
  if ((graduate.family?.generation || 1) >= 2) addUnique(col.footballFamilies, graduate.family.familyId);

  // Update academy records
  const rec = state.history.academyRecords;
  if ((graduate.career?.goals || 0) > (rec.mostCareerGoals?.value || 0)) {
    rec.mostCareerGoals = { playerId: graduate.id, name: graduate.name, value: graduate.career.goals };
  }
  if ((graduate.career?.appearances || 0) > (rec.mostCareerAppearances?.value || 0)) {
    rec.mostCareerAppearances = { playerId: graduate.id, name: graduate.name, value: graduate.career.appearances };
  }
  if ((graduate.career?.trophies || 0) > (rec.mostTrophies?.value || 0)) {
    rec.mostTrophies = { playerId: graduate.id, name: graduate.name, value: graduate.career.trophies };
  }
  if ((graduate.career?.peakAbility || 0) > (rec.highestAbility?.value || 0)) {
    rec.highestAbility = { playerId: graduate.id, name: graduate.name, value: graduate.career.peakAbility };
  }

  // Grant one-time in-game collection milestone rewards (zero real-money mechanics)
  const rarityObj = RARITY_TIERS.find((r) => r.id === graduate.rarity);
  const milestoneKey = `rarity_${graduate.rarity}`;
  if (rarityObj && !col.claimedRewards.includes(milestoneKey)) {
    col.claimedRewards.push(milestoneKey);
    state.finances.balance += rarityObj.rewardCash;
    state.finances.seasonIncome += rarityObj.rewardCash;
    state.finances.ledger.push({
      date: state.date,
      type: "collection_reward",
      amount: rarityObj.rewardCash,
      note: `First ${rarityObj.label} graduate milestone: ${graduate.name}`,
    });
  }
}

export function graduatePlayer(state, player, rng) {
  // Find a suitable signing club based on CA/PA
  const sortedClubs = state.clubs.slice().sort((a, b) => Math.abs(a.reputation - player.currentAbility * 0.7) - Math.abs(b.reputation - player.currentAbility * 0.7));
  const signingClub = sortedClubs[rng.int(0, Math.min(4, Math.max(0, sortedClubs.length - 1)))] || state.clubs[0];

  // Development compensation paid to academy when a player signs pro terms
  const fairValue = calculatePlayerValuation(player, state);
  const devComp = Math.max(1000, Math.round((fairValue * 0.35) / 100) * 100);
  const sellOnPct = player.hidden.potentialAbility >= 130 ? 20 : 10;

  state.finances.balance += devComp;
  state.finances.seasonIncome += devComp;
  state.finances.ledger.push({
    date: state.date,
    type: "development_compensation",
    amount: devComp,
    note: `Graduation compensation for ${player.name} to ${signingClub?.name || "Pro Club"}`,
  });

  const relScore = clamp(
    Math.round(50 + ((player.status.morale - 50) * 0.4) + ((player.status.loyalty - 50) * 0.4) + (player.contract.scholarship ? 12 : 0)),
    10,
    100
  );

  player.graduatedSeason = state.season;
  player.academyRelationship = relScore;
  player.returnedToAcademy = false;
  player.retired = false;
  player.career.clubId = signingClub?.id || null;
  if (signingClub) {
    player.career.clubs.push({
      clubId: signingClub.id,
      clubName: signingClub.name,
      fromSeason: state.season,
      toSeason: null,
      fee: devComp,
    });
  }
  player.academyHistory.push({
    season: state.season,
    event: "graduated",
    detail: `Graduated at age ${player.age} to ${signingClub?.name || "Professional Football"} (€${devComp})`,
  });

  // Register sell-on clause
  state.transfers.sellOnClauses.push({
    playerId: player.id,
    playerName: player.name,
    sellOnPct,
    active: true,
  });

  // Register family tree node
  const famId = player.family.familyId;
  if (!state.relationships.familyTrees[famId]) {
    state.relationships.familyTrees[famId] = {
      familyId: famId,
      surname: player.lastName,
      members: [],
    };
  }
  if (!state.relationships.familyTrees[famId].members.includes(player.id)) {
    state.relationships.familyTrees[famId].members.push(player.id);
  }
  state.relationships.graduateRelations[player.id] = relScore;

  state.graduates.push(player);
  updateCollection(state, player);
  return { graduate: player, signingClub, devComp };
}

export function simulateGraduateSeason(state, rng) {
  const summaries = [];

  for (const grad of state.graduates) {
    grad.age += 1;

    if (grad.retired) {
      // Retired legends with strong relationship can occasionally return as staff
      const maxStaff = Math.min(12, 4 + Math.floor((state.academy.stage || 1) / 2));
      if (!grad.returnedToAcademy && grad.academyRelationship >= 70 && grad.age <= 55 && rng.chance(0.06)) {
        grad.returnedToAcademy = true;
        const role = grad.career.postCareerRole || rng.pick(["coach", "scout", "mentor"]);
        const newMember = ensureStaffNpcData({
          id: nextStableId(state, "stf"),
          name: grad.name,
          role: role === "mentor" || !["coach", "scout", "medical", "analyst", "receptionist", "groundskeeper"].includes(role) ? "coach" : role,
          nationality: grad.nationality || state.academy?.country || "NO",
          ability: clamp(Math.round(grad.career.peakAbility * 0.55), 40, 99),
          salaryWeekly: Math.round(180 + grad.career.peakAbility * 1.4),
          loyalty: grad.academyRelationship,
          isFormerGraduate: true,
          graduateId: grad.id,
          siteId: state.activeSiteId || "site_000001",
        }, state.activeSiteId || "site_000001", rng);
        if (state.staff.length < maxStaff) {
          state.staff.push(newMember);
        } else {
          // Replace the weakest non-legend (or weakest staff) so legends upgrade the coaching team without bloating payroll
          let weakestIdx = 0;
          for (let i = 1; i < state.staff.length; i++) {
            if (state.staff[i].ability < state.staff[weakestIdx].ability) weakestIdx = i;
          }
          if (newMember.ability > state.staff[weakestIdx].ability) {
            state.staff[weakestIdx] = newMember;
          }
        }
      }
      continue;
    }

    // Active senior career progression (ages 18-38)
    const pa = grad.hidden.potentialAbility;
    if (grad.age <= 24 && grad.currentAbility < pa) {
      const gain = Math.min(pa - grad.currentAbility, rng.int(2, 10));
      grad.currentAbility = clamp(grad.currentAbility + gain, 1, 200);
    } else if (grad.age >= 31) {
      const decline = rng.int(2, 7);
      grad.currentAbility = clamp(grad.currentAbility - decline, 25, 200);
    }
    if (grad.currentAbility > grad.career.peakAbility) {
      grad.career.peakAbility = grad.currentAbility;
    }

    // Senior appearances, goals, assists
    const apps = rng.int(16, 44);
    const pos = grad.position;
    const goalRate = pos === "ST" ? 0.45 : pos === "LW" || pos === "RW" || pos === "AM" ? 0.25 : pos === "CM" ? 0.11 : pos === "GK" ? 0 : 0.04;
    const assistRate = pos === "AM" || pos === "LW" || pos === "RW" ? 0.26 : pos === "CM" ? 0.18 : pos === "ST" ? 0.12 : pos === "GK" ? 0.01 : 0.06;
    const qualityMult = clamp(grad.currentAbility / 115, 0.4, 1.75);

    const goals = Math.max(0, Math.round(apps * goalRate * qualityMult * rng.float(0.6, 1.45)));
    const assists = Math.max(0, Math.round(apps * assistRate * qualityMult * rng.float(0.6, 1.45)));
    grad.career.appearances += apps;
    grad.career.goals += goals;
    grad.career.assists += assists;
    if (pos === "GK") grad.career.cleanSheets += Math.round(apps * rng.float(0.22, 0.48));

    // International caps for strong players
    if (grad.currentAbility >= 115 && rng.chance(clamp((grad.currentAbility - 105) / 80, 0.1, 0.9))) {
      const caps = rng.int(3, 12);
      grad.career.internationalCaps += caps;
      if (pos !== "GK") grad.career.internationalGoals += Math.round(caps * goalRate * rng.float(0.5, 1.3));
    }

    // Trophies & personal awards
    if (grad.currentAbility >= 120 && rng.chance(0.22)) {
      grad.career.trophies += 1;
    }
    if (grad.currentAbility >= 155 && goals >= 18 && rng.chance(0.25)) {
      grad.career.awards.push({ season: state.season, name: "Golden Boot / Player of the Year" });
    }

    // Career transfer & sell-on payout
    if (grad.age <= 30 && rng.chance(0.16) && state.clubs.length > 1) {
      const nextClub = rng.pick(state.clubs);
      if (nextClub && nextClub.id !== grad.career.clubId) {
        const fee = calculatePlayerValuation(grad, state);
        const prevClubEntry = grad.career.clubs[grad.career.clubs.length - 1];
        if (prevClubEntry) prevClubEntry.toSeason = state.season;
        grad.career.clubId = nextClub.id;
        grad.career.clubs.push({
          clubId: nextClub.id,
          clubName: nextClub.name,
          fromSeason: state.season,
          toSeason: null,
          fee,
        });
        grad.career.transfers.push({ season: state.season, toClubId: nextClub.id, toClubName: nextClub.name, fee });

        // Trigger active sell-on clause
        const clause = state.transfers.sellOnClauses.find((c) => c.playerId === grad.id && c.active);
        if (clause && fee > 0) {
          const payout = Math.round((fee * (clause.sellOnPct / 100)) / 100) * 100;
          clause.active = false;
          state.finances.balance += payout;
          state.finances.seasonIncome += payout;
          state.finances.ledger.push({
            date: state.date,
            type: "sell_on_clause",
            amount: payout,
            note: `${clause.sellOnPct}% sell-on payout for ${grad.name} transfer to ${nextClub.name}`,
          });
        }
      }
    }

    // Retirement check (ages 33-39)
    const retireProb = grad.age < 33 ? 0 : grad.age >= 39 ? 1 : (grad.age - 32) * 0.16;
    if (rng.chance(retireProb)) {
      grad.retired = true;
      grad.career.retired = true;
      grad.career.retiredAge = grad.age;
      grad.career.postCareerRole = rng.pick(POST_CAREER_ROLES);
      const lastEntry = grad.career.clubs[grad.career.clubs.length - 1];
      if (lastEntry) lastEntry.toSeason = state.season;
      summaries.push({ graduateId: grad.id, name: grad.name, event: "retired", role: grad.career.postCareerRole });
    }

    grad.rarity = classifyRarity(grad);
    updateCollection(state, grad);
  }

  return summaries;
}

export function createTestimonialMatch(state, graduateId, rngOpt) {
  const grad = state.graduates.find((g) => g.id === graduateId);
  if (!grad) return { ok: false, reason: "graduate_not_found" };
  if (grad.testimonialPlayed) return { ok: false, reason: "testimonial_already_played" };

  const rng = rngOpt || createRng(state.rng || state.seed || 999);
  const attendance = clamp(
    Math.round(800 + (state.academy.reputation || 20) * 65 + (grad.career.peakAbility || 70) * 35 + (grad.career.trophies || 0) * 900),
    500,
    45000
  );
  const ticketPrice = Math.round(14 * (state.finances.inflationIndex || 1));
  const revenue = Math.round(attendance * ticketPrice * 0.45);
  const homeGoals = rng.int(2, 5);
  const awayGoals = rng.int(1, 4);

  grad.testimonialPlayed = true;
  grad.academyRelationship = clamp((grad.academyRelationship ?? 50) + 18, 0, 100);
  state.relationships.graduateRelations[grad.id] = grad.academyRelationship;
  state.academy.reputation = clamp((state.academy.reputation || 20) + 2, 1, 100);

  state.finances.balance += revenue;
  state.finances.seasonIncome += revenue;
  state.finances.ledger.push({
    date: state.date,
    type: "testimonial",
    amount: revenue,
    note: `Testimonial match for ${grad.name} (${attendance} spectators)`,
  });
  grad.academyHistory.push({
    season: state.season,
    event: "testimonial",
    detail: `Honored with testimonial match (${homeGoals}-${awayGoals}, ${attendance} fans)`,
  });

  if (!rngOpt) state.rng = rng.snapshot();
  return {
    ok: true,
    graduateId: grad.id,
    graduateName: grad.name,
    attendance,
    revenue,
    score: { home: homeGoals, away: awayGoals },
  };
}
