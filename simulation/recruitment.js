// /simulation/recruitment.js
// Admissions, reception, applicant channels, scholarships, waiting lists,
// and automatic receptionist rules (Section 17).
// Financial background NEVER determines football ability.

import { APPLICANT_CHANNELS } from "../data/football/presets.js";
import { COUNTRIES } from "../data/football/countries.js";
import { createRng, clamp, nextStableId } from "./rng.js";
import { createPlayer } from "./player.js";

const FINANCIAL_BACKGROUNDS = ["low", "modest", "middle", "affluent"];

export function generateApplicants(state, options = {}) {
  const rng = options.rng || createRng(state.rng || state.seed || 101);
  const count = clamp(
    options.count ?? Math.max(3, Math.min(12, Math.round(3 + (state.academy?.reputation ?? 20) / 14))),
    1,
    30
  );

  const rep = state.academy?.reputation ?? 20;
  const scoutingLevel = state.facilities?.scoutingNetwork ?? 30;
  const goldenBonus = (state.events?.flags?.goldenGenerationSeasons || 0) > 0 ? 16 : 0;
  const eligibleChannels = APPLICANT_CHANNELS.filter((ch) => rep >= ch.minReputation);
  const requestedPosition = options.position || state.settings?.recruitmentPolicy?.priorityPosition || null;

  const applicants = [];
  for (let i = 0; i < count; i++) {
    const channel = options.channel
      ? APPLICANT_CHANNELS.find((c) => c.id === options.channel) || eligibleChannels[0]
      : rng.pick(eligibleChannels);

    // Nationality: local by default, international for international partnerships / high rep
    let nationality = state.academy?.country || "NO";
    if (channel.id === "international_partnership" || (rep >= 45 && rng.chance(0.28))) {
      nationality = rng.pick(COUNTRIES).code;
    } else if (rng.chance(0.14)) {
      nationality = rng.pick(COUNTRIES).code;
    }

    // Legacy child chance if older graduates exist
    let parentGrad = null;
    if (
      channel.id === "former_graduate" &&
      state.graduates?.length > 0 &&
      rng.chance(0.22)
    ) {
      const eligibleParents = state.graduates.filter((g) => g.age >= 31);
      if (eligibleParents.length > 0) parentGrad = rng.pick(eligibleParents);
    }

    const position =
      requestedPosition && rng.chance(0.55) ? requestedPosition : undefined;

    // Quality bias comes ONLY from channel, reputation, scouting, golden generation — NEVER wealth
    const qualityBias =
      (channel.qualityBonus || 0) +
      (rep - 20) * 0.25 +
      (scoutingLevel - 30) * 0.15 +
      goldenBonus +
      (parentGrad ? 12 : 0) +
      Number(options.qualityBonus || 0);

    // Financial background is completely independent of football attributes
    const financialBackground = rng.pick(FINANCIAL_BACKGROUNDS);
    const tuitionBase = state.academy?.tuitionFee ?? 1200;
    const canPayTuition =
      financialBackground === "affluent"
        ? tuitionBase
        : financialBackground === "middle"
        ? Math.round(tuitionBase * 0.75)
        : financialBackground === "modest"
        ? Math.round(tuitionBase * 0.3)
        : 0;
    const needsScholarship = canPayTuition < tuitionBase;

    const initialScoutKnowledge =
      channel.id === "scout"
        ? clamp(28 + Math.round(scoutingLevel * 0.45), 15, 80)
        : channel.id === "open_trial"
        ? clamp(18 + Math.round(scoutingLevel * 0.25), 10, 60)
        : clamp(8 + Math.round(scoutingLevel * 0.18), 5, 45);

    const playerId = nextStableId(state, "plr");
    const player = createPlayer({
      rng,
      id: playerId,
      age: rng.int(13, 15),
      nationality: parentGrad ? parentGrad.nationality : nationality,
      lastName: parentGrad ? parentGrad.lastName : undefined,
      familyId: parentGrad ? parentGrad.family?.familyId : undefined,
      parentId: parentGrad ? parentGrad.id : null,
      generation: parentGrad ? (parentGrad.family?.generation || 1) + 1 : 1,
      position,
      qualityBias,
      scoutingLevel: initialScoutKnowledge,
      season: state.season ?? 1,
    });

    if (parentGrad) {
      if (!parentGrad.family.childrenIds.includes(player.id)) {
        parentGrad.family.childrenIds.push(player.id);
      }
    }

    const applicant = {
      id: nextStableId(state, "app"),
      appliedDate: state.date || "2026-07-01",
      channel: channel.id,
      channelLabel: channel.label,
      financialBackground,
      offeredTuition: canPayTuition,
      needsScholarship,
      recommendedByGraduateId: parentGrad ? parentGrad.id : null,
      status: "pending", // pending | waitlisted | accepted | rejected
      player,
    };

    applicants.push(applicant);
  }

  // Persist RNG advancement back to state if called with state
  if (state && typeof state === "object" && !options.rng) {
    state.rng = rng.snapshot();
  }

  return applicants;
}

export function acceptApplicant(state, applicantId, options = {}) {
  const idx = state.applicants.findIndex((a) => a.id === applicantId);
  if (idx === -1) return { ok: false, reason: "applicant_not_found" };

  const capacity = state.academy?.capacity ?? 18;
  if (state.players.length >= capacity) {
    state.applicants[idx].status = "waitlisted";
    return { ok: false, reason: "academy_at_capacity" };
  }

  const applicant = state.applicants[idx];
  const useScholarship = Boolean(options.scholarship ?? applicant.needsScholarship);
  const maxScholarships = state.academy?.scholarships ?? 4;
  const activeScholarships = state.players.filter((p) => p.contract?.scholarship).length;

  if (useScholarship && activeScholarships >= maxScholarships && !options.forceScholarship) {
    applicant.status = "waitlisted";
    return { ok: false, reason: "no_scholarships_available" };
  }

  const player = applicant.player;
  player.contract.scholarship = useScholarship;
  player.contract.tuitionPaid = useScholarship ? 0 : applicant.offeredTuition;
  player.contract.joinedSeason = state.season;
  player.academyHistory.push({
    season: state.season,
    event: "admitted",
    detail: `Admitted via ${applicant.channelLabel}${useScholarship ? " on scholarship" : ""}`,
  });

  state.players.push(player);
  state.applicants.splice(idx, 1);

  return { ok: true, player };
}

export function runAutoAdmissions(state, rng) {
  const policy = state.settings?.recruitmentPolicy || {};
  const minAbility = policy.minCurrentAbility ?? 42;
  const minPerceivedPotential = policy.minPerceivedPotential ?? 85;
  const capacity = state.academy?.capacity ?? 18;
  const accepted = [];

  // Sort applicants by estimated talent (perceived max + current ability), ignoring financial background
  const sorted = state.applicants
    .filter((a) => a.status === "pending" || a.status === "waitlisted")
    .sort((a, b) => {
      const scoreA = a.player.currentAbility + (a.player.scouting?.perceivedPotentialMax ?? 90);
      const scoreB = b.player.currentAbility + (b.player.scouting?.perceivedPotentialMax ?? 90);
      return scoreB - scoreA;
    });

  for (const app of sorted) {
    if (state.players.length >= capacity) {
      app.status = "waitlisted";
      continue;
    }
    const p = app.player;
    const perceivedMid =
      ((p.scouting?.perceivedPotentialMin ?? p.currentAbility) +
        (p.scouting?.perceivedPotentialMax ?? p.currentAbility)) /
      2;

    const needPlayers = state.players.length < 11;
    if (needPlayers || (p.currentAbility >= minAbility && perceivedMid >= minPerceivedPotential)) {
      const res = acceptApplicant(state, app.id, { scholarship: app.needsScholarship, forceScholarship: needPlayers });
      if (res.ok) accepted.push(res.player);
    } else if (rng.chance(0.5)) {
      app.status = "rejected";
    }
  }

  // Prune rejected applicants
  state.applicants = state.applicants.filter((a) => a.status !== "rejected");
  return accepted;
}
