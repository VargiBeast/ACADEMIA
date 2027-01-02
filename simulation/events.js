// /simulation/events.js
// Stateful anti-repetition event director (Section 23).
// Evaluates prerequisites, enforces cooldowns, resolves branching decisions,
// and triggers long-term consequences and multi-season arcs.

import { EVENT_TEMPLATES } from "../data/football/events.js";
import { createRng, clamp, nextStableId } from "./rng.js";
import { createPlayer } from "./player.js";
import { ensureStaffNpcData } from "./staff.js";

export function generateEvents(state, options = {}) {
  const rng = options.rng || createRng(state.rng || state.seed || 777);
  const maxEvents = clamp(options.maxEvents ?? 2, 1, 5);
  const season = state.season ?? 1;
  const cooldowns = state.events?.cooldowns || {};

  const eligible = EVENT_TEMPLATES.filter((tpl) => {
    const blockedUntil = cooldowns[tpl.id] || 0;
    if (season < blockedUntil) return false;
    // Never duplicate an already active event of the same template
    if (state.events?.active?.some((e) => e.templateId === tpl.id)) return false;
    try {
      return tpl.prerequisite(state);
    } catch {
      return false;
    }
  });

  const generated = [];
  const pool = eligible.slice();

  for (let i = 0; i < maxEvents && pool.length > 0; i++) {
    const tpl = rng.weightedPick(pool, (t) => t.weight || 10);
    const idx = pool.indexOf(tpl);
    if (idx !== -1) pool.splice(idx, 1);

    const payload = tpl.build(state, rng);
    const evt = {
      id: nextStableId(state, "evt"),
      templateId: tpl.id,
      category: tpl.category,
      title: tpl.title,
      season,
      date: state.date || "2026-07-01",
      resolved: false,
      chosenOptionId: null,
      ...payload,
    };

    generated.push(evt);
    if (state.events) {
      state.events.cooldowns[tpl.id] = season + (tpl.cooldownSeasons || 4);
    }
  }

  if (state && typeof state === "object" && !options.rng) {
    state.rng = rng.snapshot();
  }

  return generated;
}

export function resolveEvent(state, eventId, choiceId, rngOpt) {
  const idx = state.events.active.findIndex((e) => e.id === eventId);
  if (idx === -1) return { ok: false, reason: "event_not_found" };

  const evt = state.events.active[idx];
  const choice = evt.choices.find((c) => c.id === choiceId) || evt.choices[0];
  if (!choice) return { ok: false, reason: "choice_not_found" };

  const rng = rngOpt || createRng(state.rng || state.seed || 778);
  const fx = choice.effects || {};

  if (fx.cashDelta) {
    state.finances.balance += fx.cashDelta;
    if (fx.cashDelta > 0) state.finances.seasonIncome += fx.cashDelta;
    else state.finances.seasonExpenses += Math.abs(fx.cashDelta);
    state.finances.ledger.push({ date: state.date, type: "event", amount: fx.cashDelta, note: `${evt.title}: ${choice.label}` });
  }
  if (fx.reputationDelta) {
    state.academy.reputation = clamp((state.academy.reputation || 20) + fx.reputationDelta, 1, 100);
  }
  if (fx.scholarshipDelta) {
    state.academy.scholarships = clamp((state.academy.scholarships || 4) + fx.scholarshipDelta, 1, 30);
  }
  if (fx.flag) {
    state.events.flags[fx.flag] = state.season;
  }
  if (fx.goldenGenerationSeasons) {
    state.events.flags.goldenGenerationSeasons = (state.events.flags.goldenGenerationSeasons || 0) + fx.goldenGenerationSeasons;
  }
  if (fx.facilityEducationDelta) {
    state.facilities.educationQuality = clamp(state.facilities.educationQuality + fx.facilityEducationDelta, 1, 100);
  }
  if (fx.facilityPitchDelta) {
    state.facilities.pitchQuality = clamp(state.facilities.pitchQuality + fx.facilityPitchDelta, 1, 100);
  }
  if (fx.facilityMedicalDelta) {
    state.facilities.medicalQuality = clamp(state.facilities.medicalQuality + fx.facilityMedicalDelta, 1, 100);
  }
  if (fx.squadMoraleDelta) {
    for (const p of state.players) p.status.morale = clamp(p.status.morale + fx.squadMoraleDelta, 0, 100);
  }
  if (fx.squadFatigueDelta) {
    for (const p of state.players) p.status.fatigue = clamp(p.status.fatigue + fx.squadFatigueDelta, 0, 100);
  }
  if (fx.squadEducationDelta) {
    for (const p of state.players) p.status.education = clamp(p.status.education + fx.squadEducationDelta, 0, 100);
  }
  if (fx.targetPlayerId || evt.targetPlayerId) {
    const pid = fx.targetPlayerId || evt.targetPlayerId;
    const p = state.players.find((x) => x.id === pid);
    if (p) {
      if (fx.playerPotentialDelta) p.hidden.potentialAbility = clamp(p.hidden.potentialAbility + fx.playerPotentialDelta, p.currentAbility, 200);
      if (fx.playerMoraleDelta) p.status.morale = clamp(p.status.morale + fx.playerMoraleDelta, 0, 100);
      if (fx.playerFatigueDelta) p.status.fatigue = clamp(p.status.fatigue + fx.playerFatigueDelta, 0, 100);
      if (fx.playerEducationDelta) p.status.education = clamp(p.status.education + fx.playerEducationDelta, 0, 100);
      if (fx.injuryRisk && rng.chance(fx.injuryRisk)) p.status.injuredDays = Math.max(p.status.injuredDays, rng.int(7, 21));
    }
  }
  if (fx.spawnWonderkidApplicant || fx.spawnProspectApplicant) {
    const p = createPlayer({
      rng,
      id: nextStableId(state, "plr"),
      age: rng.int(13, 15),
      nationality: state.academy.country,
      qualityBias: fx.spawnWonderkidApplicant ? 38 : 16,
      scoutingLevel: 45,
      season: state.season,
    });
    state.applicants.push({
      id: nextStableId(state, "app"),
      appliedDate: state.date,
      channel: "scout",
      channelLabel: "Grassroots Scout Tip",
      financialBackground: "modest",
      offeredTuition: 0,
      needsScholarship: true,
      recommendedByGraduateId: null,
      status: "pending",
      player: p,
    });
  }
  if (fx.spawnLegacyChildOf) {
    const parent = state.graduates.find((g) => g.id === fx.spawnLegacyChildOf);
    if (parent) {
      const child = createPlayer({
        rng,
        id: nextStableId(state, "plr"),
        age: 14,
        nationality: parent.nationality,
        lastName: parent.lastName,
        familyId: parent.family.familyId,
        parentId: parent.id,
        generation: (parent.family.generation || 1) + 1,
        qualityBias: 18,
        scoutingLevel: 40,
        season: state.season,
      });
      parent.family.childrenIds.push(child.id);
      state.applicants.push({
        id: nextStableId(state, "app"),
        appliedDate: state.date,
        channel: "former_graduate",
        channelLabel: "Former graduate family",
        financialBackground: "middle",
        offeredTuition: state.academy.tuitionFee,
        needsScholarship: false,
        recommendedByGraduateId: parent.id,
        status: "pending",
        player: child,
      });
    }
  }
  if (evt.targetClubId && fx.clubRelationDelta) {
    const cur = state.relationships.clubRelations[evt.targetClubId] ?? 50;
    state.relationships.clubRelations[evt.targetClubId] = clamp(cur + fx.clubRelationDelta, 0, 100);
  }
  if (evt.targetGraduateId && fx.graduateRelationDelta) {
    const grad = state.graduates.find((g) => g.id === evt.targetGraduateId);
    if (grad) {
      grad.academyRelationship = clamp((grad.academyRelationship ?? 50) + fx.graduateRelationDelta, 0, 100);
      state.relationships.graduateRelations[grad.id] = grad.academyRelationship;
    }
  }
  if (evt.targetGraduateId && fx.returnGraduateAsRole) {
    const grad = state.graduates.find((g) => g.id === evt.targetGraduateId);
    if (grad && !grad.returnedToAcademy) {
      grad.returnedToAcademy = true;
      const maxStaff = Math.min(12, 4 + Math.floor((state.academy.stage || 1) / 2));
      const legendStaff = ensureStaffNpcData({
        id: nextStableId(state, "stf"),
        name: grad.name,
        role: ["coach", "scout", "medical", "analyst", "receptionist", "groundskeeper"].includes(fx.returnGraduateAsRole) ? fx.returnGraduateAsRole : "coach",
        nationality: grad.nationality || state.academy?.country || "NO",
        ability: clamp(Math.round(grad.career.peakAbility * 0.6), 45, 99),
        salaryWeekly: 320,
        loyalty: 90,
        isFormerGraduate: true,
        graduateId: grad.id,
        siteId: state.activeSiteId || "site_000001",
      }, state.activeSiteId || "site_000001", rng);
      if (state.staff.length < maxStaff) {
        state.staff.push(legendStaff);
      } else {
        let weakestIdx = 0;
        for (let i = 1; i < state.staff.length; i++) {
          if (state.staff[i].ability < state.staff[weakestIdx].ability) weakestIdx = i;
        }
        state.staff[weakestIdx] = legendStaff;
      }
    }
  }

  evt.resolved = true;
  evt.chosenOptionId = choice.id;
  evt.resolvedDate = state.date;
  state.events.active.splice(idx, 1);
  state.events.history.push({
    id: evt.id,
    templateId: evt.templateId,
    title: evt.title,
    season: evt.season,
    choiceId: choice.id,
    choiceLabel: choice.label,
  });
  if (state.events.history.length > 200) {
    state.events.history = state.events.history.slice(-200);
  }

  if (!rngOpt) state.rng = rng.snapshot();
  return { ok: true, event: evt, choice };
}
