// /simulation/staff.js
// Staff management (hire, fire, assign to site) with real simulation effects
// and deterministic NPC rendering metadata for Grok 1's 3D open world.

import { STAFF_ROLES } from "../data/football/presets.js";
import { getNamePool } from "../data/football/names.js";
import { createRng, clamp, nextStableId } from "./rng.js";

const SKIN_TONES = ["#f2d3b1", "#e5b887", "#c68642", "#8d5524", "#5c3824"];
const HAIR_COLORS = ["#1f1b18", "#4a3222", "#8c6239", "#c9a66b", "#7a7a7a"];
const ROLE_KIT_COLORS = {
  coach: { kitColor: "#1d4e89", accentColor: "#c1f870" },
  scout: { kitColor: "#2d3748", accentColor: "#f59e0b" },
  medical: { kitColor: "#f4f7f2", accentColor: "#ef4444" },
  analyst: { kitColor: "#312e81", accentColor: "#38bdf8" },
  receptionist: { kitColor: "#0f766e", accentColor: "#fde047" },
  groundskeeper: { kitColor: "#3f6212", accentColor: "#d97706" },
};

// Position hints in Grok 1's metre coordinate space (pitch ~56x36 centered at 0,0)
const ZONE_COORDS = {
  pitch_sideline: { x: -4, z: 21, spreadX: 16, spreadZ: 3 },
  pitch_edge: { x: 24, z: -19, spreadX: 8, spreadZ: 4 },
  reception: { x: -24, z: 24, spreadX: 6, spreadZ: 4 },
  medical_tent: { x: 18, z: 23, spreadX: 5, spreadZ: 3 },
  clubhouse: { x: 0, z: -23, spreadX: 10, spreadZ: 4 },
  scouting_away: { x: -32, z: 28, spreadX: 2, spreadZ: 2 },
};

export function buildPositionHint(zone, rng) {
  const z = ZONE_COORDS[zone] || ZONE_COORDS.pitch_sideline;
  const x = Number((z.x + rng.float(-z.spreadX * 0.5, z.spreadX * 0.5)).toFixed(2));
  const zz = Number((z.z + rng.float(-z.spreadZ * 0.5, z.spreadZ * 0.5)).toFixed(2));
  return { zone, x, z: zz };
}

export function createStaffAppearance(role, rng) {
  const kit = ROLE_KIT_COLORS[role] || ROLE_KIT_COLORS.coach;
  return {
    seed: Math.floor(rng.next() * 0xffffffff),
    skinTone: rng.pick(SKIN_TONES),
    hairColor: rng.pick(HAIR_COLORS),
    kitColor: kit.kitColor,
    accentColor: kit.accentColor,
    heightScale: Number(rng.float(0.93, 1.08).toFixed(3)),
  };
}

export function ensureStaffNpcData(member, defaultSiteId, rngOpt) {
  const rng = rngOpt || createRng(member.id || member.name || 701);
  const roleMeta = STAFF_ROLES[member.role] || STAFF_ROLES.coach;
  if (!member.appearance) {
    member.appearance = createStaffAppearance(roleMeta.id, rng);
  }
  if (!member.siteId) {
    member.siteId = defaultSiteId || "site_000001";
  }
  if (!member.activity) {
    member.activity = roleMeta.defaultActivity;
  }
  if (!member.positionHint) {
    member.positionHint = buildPositionHint(roleMeta.defaultZone, rng);
  }
  if (!member.specialization) {
    member.specialization = roleMeta.id === "scout" ? "regional" : "general";
  }
  return member;
}

export function createStaffMember(options = {}) {
  const rng = options.rng || createRng(options.seed ?? 61001);
  const roleKey = STAFF_ROLES[options.role] ? options.role : "coach";
  const roleMeta = STAFF_ROLES[roleKey];
  const country = options.nationality || "NO";
  const pool = getNamePool(country);
  const name = options.name || `${rng.pick(pool.first)} ${rng.pick(pool.last)}`;
  const ability = clamp(
    options.ability !== undefined ? Math.round(options.ability) : rng.int(30, 75),
    15,
    99
  );
  const salaryWeekly =
    options.salaryWeekly !== undefined
      ? Math.round(options.salaryWeekly)
      : Math.round((roleMeta.baseSalary * (0.65 + (ability / 100) * 1.45)) / 10) * 10;
  const hiringFee =
    options.hiringFee !== undefined
      ? Math.round(options.hiringFee)
      : Math.round((salaryWeekly * roleMeta.hireFeeMult) / 50) * 50;

  return {
    id: options.id || `stf_${Math.floor(rng.next() * 0xffffffff).toString(16).padStart(8, "0")}`,
    name,
    role: roleKey,
    nationality: country,
    ability,
    salaryWeekly,
    hiringFee,
    loyalty: clamp(options.loyalty ?? rng.int(50, 88), 10, 100),
    specialization: options.specialization || (roleKey === "scout" ? country : "general"),
    isFormerGraduate: Boolean(options.isFormerGraduate),
    graduateId: options.graduateId || null,
    siteId: options.siteId || "site_000001",
    activity: options.activity || roleMeta.defaultActivity,
    appearance: options.appearance || createStaffAppearance(roleKey, rng),
    positionHint: options.positionHint || buildPositionHint(roleMeta.defaultZone, rng),
  };
}

export function generateStaffCandidates(state, options = {}) {
  const rng = options.rng || createRng(state.rng || state.seed || 62001);
  const count = clamp(options.count ?? 6, 1, 20);
  const rep = state.academy?.reputation ?? 20;
  const roles = options.role ? [options.role] : Object.keys(STAFF_ROLES);
  const siteId = options.siteId || state.activeSiteId || "site_000001";
  const country = options.nationality || state.academy?.country || "NO";

  const candidates = [];
  for (let i = 0; i < count; i++) {
    const role = roles[i % roles.length];
    const ability = clamp(Math.round(rng.normal(28 + rep * 0.62, 13)), 18, 96);
    const member = createStaffMember({
      rng,
      id: nextStableId(state, "cand"),
      role,
      nationality: country,
      ability,
      siteId,
    });
    candidates.push(member);
  }

  state.staffMarket = candidates;
  if (!options.rng) state.rng = rng.snapshot();
  return candidates;
}

export function hireStaff(state, candidateOrId, options = {}) {
  const rng = options.rng || createRng(state.rng || state.seed || 62002);
  let candidate = null;
  let marketIdx = -1;

  if (typeof candidateOrId === "string") {
    marketIdx = (state.staffMarket || []).findIndex((c) => c.id === candidateOrId);
    if (marketIdx !== -1) candidate = state.staffMarket[marketIdx];
  } else if (candidateOrId && typeof candidateOrId === "object") {
    candidate = candidateOrId;
    marketIdx = (state.staffMarket || []).findIndex((c) => c.id === candidate.id);
  }

  if (!candidate) {
    return { ok: false, reason: "candidate_not_found" };
  }

  const targetSiteId = options.siteId || state.activeSiteId || candidate.siteId || "site_000001";
  const site = (state.sites || []).find((s) => s.id === targetSiteId);
  const stage = site?.stage ?? state.academy?.stage ?? 1;
  const maxPerSite = Math.min(12, 4 + Math.floor(stage / 2));
  const siteStaffCount = state.staff.filter((s) => (s.siteId || state.activeSiteId) === targetSiteId).length;
  if (siteStaffCount >= maxPerSite && !options.ignoreCap) {
    return { ok: false, reason: "site_staff_cap_reached", maxPerSite };
  }

  const fee = Math.max(0, Math.round(candidate.hiringFee ?? (candidate.salaryWeekly || 200) * 5));
  if (!state.settings?.sandbox && state.finances.balance < fee) {
    return { ok: false, reason: "insufficient_funds", required: fee, balance: state.finances.balance };
  }

  if (!state.settings?.sandbox && fee > 0) {
    state.finances.balance -= fee;
    state.finances.seasonExpenses += fee;
    state.finances.ledger.push({
      date: state.date,
      type: "staff_hire",
      amount: -fee,
      note: `Hired ${candidate.name} (${candidate.role}, ability ${candidate.ability})`,
    });
  }

  const roleMeta = STAFF_ROLES[candidate.role] || STAFF_ROLES.coach;
  const hired = ensureStaffNpcData(
    {
      ...candidate,
      id: nextStableId(state, "stf"),
      siteId: targetSiteId,
      activity: roleMeta.defaultActivity,
      positionHint: buildPositionHint(roleMeta.defaultZone, rng),
    },
    targetSiteId,
    rng
  );

  state.staff.push(hired);
  if (marketIdx !== -1) state.staffMarket.splice(marketIdx, 1);
  if (!options.rng) state.rng = rng.snapshot();

  return { ok: true, staff: hired, cost: fee };
}

export function fireStaff(state, staffId) {
  const idx = state.staff.findIndex((s) => s.id === staffId);
  if (idx === -1) return { ok: false, reason: "staff_not_found" };

  const member = state.staff[idx];
  // Block firing a scout currently away on an active mission
  if (member.activity === "scouting_mission") {
    return { ok: false, reason: "staff_on_active_mission" };
  }

  const severance = Math.round((member.salaryWeekly || 180) * 2);
  if (!state.settings?.sandbox) {
    state.finances.balance -= severance;
    state.finances.seasonExpenses += severance;
    state.finances.ledger.push({
      date: state.date,
      type: "staff_severance",
      amount: -severance,
      note: `Released ${member.name} (${member.role})`,
    });
  }

  state.staff.splice(idx, 1);
  return { ok: true, staffId, name: member.name, severance };
}

export function assignStaffToSite(state, staffId, siteId, rngOpt) {
  const member = state.staff.find((s) => s.id === staffId);
  if (!member) return { ok: false, reason: "staff_not_found" };
  const site = (state.sites || []).find((s) => s.id === siteId);
  if (!site) return { ok: false, reason: "site_not_found" };

  const rng = rngOpt || createRng(state.rng || state.seed || 62003);
  const roleMeta = STAFF_ROLES[member.role] || STAFF_ROLES.coach;
  member.siteId = siteId;
  if (member.activity !== "scouting_mission") {
    member.positionHint = buildPositionHint(roleMeta.defaultZone, rng);
  }
  if (!rngOpt) state.rng = rng.snapshot();
  return { ok: true, staff: member, siteId };
}

export function getSiteStaffEffects(state, siteId) {
  const targetSite = siteId || state.activeSiteId || "site_000001";
  const staff = (state.staff || []).filter((s) => (s.siteId || targetSite) === targetSite);
  const byRole = (role) => staff.filter((s) => s.role === role);

  const coaches = byRole("coach");
  const medicals = byRole("medical");
  const scouts = byRole("scout");
  const analysts = byRole("analyst");
  const receptionists = byRole("receptionist");
  const groundskeepers = byRole("groundskeeper");

  const avg = (list, fallback) =>
    list.length ? Math.round(list.reduce((a, b) => a + (b.ability || 40), 0) / list.length) : fallback;

  return {
    staffCount: staff.length,
    coachingAbility: avg(coaches, state.manager?.coachingAbility ?? 35),
    medicalBonus: medicals.length ? Math.round(avg(medicals, 0) * 0.25) : 0,
    scoutingBonus: scouts.length ? Math.round(avg(scouts, 0) * 0.22) : 0,
    tacticalBonus: analysts.length ? Number((avg(analysts, 0) * 0.002).toFixed(3)) : 0,
    extraApplicants: receptionists.length ? Math.min(3, Math.ceil(avg(receptionists, 30) / 35)) : 0,
    pitchBonus: groundskeepers.length ? Math.round(avg(groundskeepers, 0) * 0.2) : 0,
  };
}
