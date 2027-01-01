// /data/football/events.js
// Stateful, non-repetitive narrative event templates with prerequisites, cooldowns,
// branching decisions, delayed consequences, and multi-season story arcs.

export const EVENT_TEMPLATES = [
  {
    id: "evt_struggling_breakthrough",
    category: "player_arc",
    title: "Late-Night Extra Sessions",
    cooldownSeasons: 4,
    weight: 12,
    prerequisite: (s) => s.players.some((p) => p.age >= 15 && p.currentAbility < 85 && p.hidden.potentialAbility >= 120),
    build: (s, rng) => {
      const candidates = s.players.filter((p) => p.age >= 15 && p.currentAbility < 85 && p.hidden.potentialAbility >= 120);
      const target = candidates[rng.int(0, candidates.length - 1)];
      return {
        summary: `${target.name} has been staying after training practicing weak-foot control in the rain, but looks exhausted before school exams.`,
        targetPlayerId: target.id,
        arcId: `arc_breakthrough_${target.id}`,
        choices: [
          {
            id: "structured_mentor",
            label: "Pair with a senior coach and protect sleep",
            effects: { playerPotentialDelta: 10, playerMoraleDelta: 8, playerFatigueDelta: -10, cashDelta: -1500, flag: `mentored_${target.id}` },
          },
          {
            id: "push_harder",
            label: "Double down on individual drills",
            effects: { playerPotentialDelta: 14, playerAbilityDelta: 4, playerFatigueDelta: 18, injuryRisk: 0.25 },
          },
          {
            id: "rest_and_study",
            label: "Mandate rest and academic tutoring",
            effects: { playerEducationDelta: 10, playerFatigueDelta: -18, playerMoraleDelta: 4 },
          },
        ],
      };
    },
  },
  {
    id: "evt_unknown_scout_gem",
    category: "scouting",
    title: "Tip From a Grassroots Scout",
    cooldownSeasons: 5,
    weight: 10,
    prerequisite: (s) => s.season >= 2 && s.finances.balance >= 3000,
    build: (s) => ({
      summary: "An unheralded volunteer scout claims to have spotted an extraordinary teenager playing street football two regions away.",
      choices: [
        {
          id: "fund_trip",
          label: "Fund an immediate trial & travel (€3,000)",
          effects: { cashDelta: -3000, spawnWonderkidApplicant: true, reputationDelta: 1 },
        },
        {
          id: "video_review",
          label: "Request match footage first (€500)",
          effects: { cashDelta: -500, spawnProspectApplicant: true },
        },
        {
          id: "decline",
          label: "Stick to the standard scouting pipeline",
          effects: { reputationDelta: 0 },
        },
      ],
    }),
  },
  {
    id: "evt_golden_generation",
    category: "world_arc",
    title: "Regional Golden Generation",
    cooldownSeasons: 12,
    weight: 6,
    prerequisite: (s) => s.season >= 4 && s.academy.reputation >= 35,
    build: (s) => ({
      summary: `Youth participation across ${s.academy.region} has surged, producing an unusually gifted wave of 14- and 15-year-olds.`,
      choices: [
        {
          id: "expand_trials",
          label: "Host an open regional showcase (€6,000)",
          effects: { cashDelta: -6000, goldenGenerationSeasons: 2, reputationDelta: 3 },
        },
        {
          id: "selective_invite",
          label: "Run invitation-only assessments (€1,500)",
          effects: { cashDelta: -1500, goldenGenerationSeasons: 1, reputationDelta: 1 },
        },
      ],
    }),
  },
  {
    id: "evt_rival_poach_coach",
    category: "staff",
    title: "Rival Approaches Your Lead Coach",
    cooldownSeasons: 4,
    weight: 10,
    prerequisite: (s) => s.staff.some((st) => st.role === "coach") && s.clubs.length > 0,
    build: (s, rng) => {
      const coaches = s.staff.filter((st) => st.role === "coach");
      const coach = coaches[rng.int(0, coaches.length - 1)];
      const rival = s.clubs[rng.int(0, Math.min(8, s.clubs.length - 1))];
      return {
        summary: `${rival.name} has approached ${coach.name} with a lucrative first-team coaching offer.`,
        targetStaffId: coach.id,
        targetClubId: rival.id,
        choices: [
          {
            id: "match_offer",
            label: "Offer a raise and long-term development role",
            effects: { staffSalaryDelta: 1200, staffLoyaltyDelta: 15, cashDelta: -2500 },
          },
          {
            id: "wish_well",
            label: "Accept compensation and promote internally",
            effects: { cashDelta: 8000, replaceStaffId: coach.id, clubRelationDelta: 5 },
          },
        ],
      };
    },
  },
  {
    id: "evt_investor_control",
    category: "finance",
    title: "Private Investor Proposal",
    cooldownSeasons: 8,
    weight: 8,
    prerequisite: (s) => s.season >= 3 && s.academy.reputation >= 25,
    build: () => ({
      summary: "A wealthy consortium offers an immediate €75,000 capital injection in exchange for mandatory annual player-sale targets.",
      choices: [
        {
          id: "accept_investor",
          label: "Accept investment with commercial obligations",
          effects: { cashDelta: 75000, reputationDelta: -2, flag: "investor_backed" },
        },
        {
          id: "negotiate_minority",
          label: "Counter with a smaller sponsorship partnership (€20,000)",
          effects: { cashDelta: 20000, reputationDelta: 2 },
        },
        {
          id: "stay_independent",
          label: "Reject and protect academy independence",
          effects: { reputationDelta: 3, squadMoraleDelta: 5 },
        },
      ],
    }),
  },
  {
    id: "evt_strategic_club_partnership",
    category: "diplomacy",
    title: "Struggling Pro Club Seeks Alliance",
    cooldownSeasons: 6,
    weight: 9,
    prerequisite: (s) => s.season >= 3 && s.clubs.length > 0,
    build: (s, rng) => {
      const club = s.clubs[rng.int(0, s.clubs.length - 1)];
      return {
        summary: `${club.name} is facing financial pressure and proposes a youth-loan and first-refusal partnership.`,
        targetClubId: club.id,
        choices: [
          {
            id: "sign_alliance",
            label: "Form strategic partnership (€8,000 setup)",
            effects: { cashDelta: -8000, clubRelationDelta: 30, reputationDelta: 3, flag: `partner_${club.id}` },
          },
          {
            id: "friendly_exchange",
            label: "Arrange annual friendly fixtures instead",
            effects: { clubRelationDelta: 10, reputationDelta: 1 },
          },
        ],
      };
    },
  },
  {
    id: "evt_graduate_rival_academy",
    category: "legacy",
    title: "Former Graduate Opens Rival Academy",
    cooldownSeasons: 10,
    weight: 9,
    prerequisite: (s) => s.graduates.some((g) => g.retired && (g.academyRelationship ?? 50) < 45),
    build: (s) => {
      const grad = s.graduates.find((g) => g.retired && (g.academyRelationship ?? 50) < 45);
      return {
        summary: `Former graduate ${grad.name} has founded a competing youth academy in the region, citing unfinished business.`,
        targetGraduateId: grad.id,
        choices: [
          {
            id: "public_respect",
            label: "Congratulate them publicly and invite a friendly",
            effects: { reputationDelta: 2, graduateRelationDelta: 15 },
          },
          {
            id: "intensify_rivalry",
            label: "Double down on local scouting to protect territory",
            effects: { cashDelta: -4000, reputationDelta: 1, graduateRelationDelta: -10, addRivalry: true },
          },
        ],
      };
    },
  },
  {
    id: "evt_legend_returns_mentor",
    category: "legacy",
    title: "Returning Legend Offers Mentorship",
    cooldownSeasons: 6,
    weight: 11,
    prerequisite: (s) => s.graduates.some((g) => g.retired && (g.academyRelationship ?? 50) >= 65 && !g.returnedToAcademy),
    build: (s) => {
      const grad = s.graduates.find((g) => g.retired && (g.academyRelationship ?? 50) >= 65 && !g.returnedToAcademy);
      return {
        summary: `Beloved graduate ${grad.name} (${grad.career.appearances} senior apps, ${grad.career.trophies} trophies) wants to return and mentor the next generation.`,
        targetGraduateId: grad.id,
        choices: [
          {
            id: "hire_as_coach",
            label: "Appoint as Youth Development Coach",
            effects: { returnGraduateAsRole: "coach", squadMoraleDelta: 10, reputationDelta: 4 },
          },
          {
            id: "appoint_ambassador",
            label: "Name as Global Academy Ambassador",
            effects: { returnGraduateAsRole: "ambassador", reputationDelta: 6, cashDelta: 5000 },
          },
        ],
      };
    },
  },
  {
    id: "evt_graduate_wins_major_trophy",
    category: "legacy",
    title: "Academy Alumnus Lifts Championship",
    cooldownSeasons: 5,
    weight: 12,
    prerequisite: (s) => s.graduates.some((g) => !g.retired && g.career.trophies >= 1 && !s.events.flags[`celebrated_${g.id}`]),
    build: (s) => {
      const grad = s.graduates.find((g) => !g.retired && g.career.trophies >= 1 && !s.events.flags[`celebrated_${g.id}`]);
      return {
        summary: `Former academy graduate ${grad.name} just won major silverware and credited your youth program in post-match interviews!`,
        targetGraduateId: grad.id,
        choices: [
          {
            id: "hall_of_fame",
            label: "Unveil a tribute plaque at the academy (€2,000)",
            effects: { cashDelta: -2000, reputationDelta: 5, squadMoraleDelta: 8, flag: `celebrated_${grad.id}` },
          },
          {
            id: "scholarship_fund",
            label: "Launch a named youth scholarship in their honor (€4,000)",
            effects: { cashDelta: -4000, reputationDelta: 7, scholarshipDelta: 1, flag: `celebrated_${grad.id}` },
          },
        ],
      };
    },
  },
  {
    id: "evt_education_inspection",
    category: "safeguarding",
    title: "Youth Welfare & Education Audit",
    cooldownSeasons: 5,
    weight: 10,
    prerequisite: (s) => s.players.length >= 7,
    build: () => ({
      summary: "Regional youth authorities are reviewing academic progress, rest schedules, and safeguarding standards.",
      choices: [
        {
          id: "invest_tutors",
          label: "Upgrade tutoring & sports psychology (€3,500)",
          effects: { cashDelta: -3500, squadEducationDelta: 8, reputationDelta: 3, facilityEducationDelta: 3 },
        },
        {
          id: "standard_audit",
          label: "Present current records as-is",
          effects: { reputationDelta: 1 },
        },
      ],
    }),
  },
  {
    id: "evt_winter_weather_crisis",
    category: "operations",
    title: "Severe Pitch Freeze",
    cooldownSeasons: 6,
    weight: 8,
    prerequisite: (s) => s.season >= 2 && s.facilities.pitchQuality < 80,
    build: () => ({
      summary: "An unexpected cold snap has damaged the main training surface right before a key run of youth fixtures.",
      choices: [
        {
          id: "emergency_repair",
          label: "Bring in specialist groundskeepers (€4,500)",
          effects: { cashDelta: -4500, facilityPitchDelta: 4, squadFatigueDelta: -4 },
        },
        {
          id: "indoor_adaptation",
          label: "Switch to tight-space technical drills indoors",
          effects: { squadMoraleDelta: 3, squadFatigueDelta: 5 },
        },
      ],
    }),
  },
  {
    id: "evt_financial_downturn",
    category: "economy",
    title: "Regional Sponsor Belt-Tightening",
    cooldownSeasons: 9,
    weight: 7,
    prerequisite: (s) => s.season >= 5 && s.finances.balance > 25000,
    build: () => ({
      summary: "A broader economic dip has caused local commercial sponsors to renegotiate renewals.",
      choices: [
        {
          id: "community_drive",
          label: "Launch a grassroots community supporter program",
          effects: { reputationDelta: 3, cashDelta: -2000, inflationRelief: true },
        },
        {
          id: "cut_overhead",
          label: "Tighten operating costs for the season",
          effects: { cashDelta: 4000, squadMoraleDelta: -4 },
        },
      ],
    }),
  },
  {
    id: "evt_position_reinvention",
    category: "player_arc",
    title: "Tactical Position Reinvention",
    cooldownSeasons: 3,
    weight: 10,
    prerequisite: (s) => s.players.some((p) => p.position !== "GK" && p.age >= 15),
    build: (s, rng) => {
      const outfield = s.players.filter((p) => p.position !== "GK" && p.age >= 15);
      const target = outfield[rng.int(0, outfield.length - 1)];
      return {
        summary: `Coaches believe ${target.name}'s spatial awareness could unlock a new dimension if retrained in a secondary role.`,
        targetPlayerId: target.id,
        choices: [
          {
            id: "approve_retrain",
            label: "Begin structured secondary-position training",
            effects: { retrainPlayerPosition: true, playerPotentialDelta: 5, playerMoraleDelta: 4 },
          },
          {
            id: "keep_specialist",
            label: "Keep them focused on their primary position",
            effects: { playerAbilityDelta: 2, playerMoraleDelta: 2 },
          },
        ],
      };
    },
  },
  {
    id: "evt_medical_innovation",
    category: "facilities",
    title: "University Sports Science Grant",
    cooldownSeasons: 7,
    weight: 8,
    prerequisite: (s) => s.season >= 3 && s.academy.reputation >= 30,
    build: () => ({
      summary: "A local university offers to co-fund load-monitoring research to cut youth soft-tissue injuries.",
      choices: [
        {
          id: "co_fund",
          label: "Co-fund the biomechanics pilot (€5,000)",
          effects: { cashDelta: -5000, facilityMedicalDelta: 6, reputationDelta: 2 },
        },
        {
          id: "data_share_only",
          label: "Participate with anonymized training logs only",
          effects: { facilityMedicalDelta: 2, reputationDelta: 1 },
        },
      ],
    }),
  },
  {
    id: "evt_international_tournament_invite",
    category: "competition",
    title: "International Youth Showcase Invite",
    cooldownSeasons: 4,
    weight: 9,
    prerequisite: (s) => s.season >= 2 && s.academy.reputation >= 20 && s.players.length >= 7,
    build: () => ({
      summary: "An international youth festival has invited your squad to face top academies from abroad.",
      choices: [
        {
          id: "send_full_squad",
          label: "Travel with the full squad (€4,000)",
          effects: { cashDelta: -4000, reputationDelta: 4, squadAbilityDelta: 2, squadFatigueDelta: 12 },
        },
        {
          id: "host_local_cup",
          label: "Decline travel and host a local showcase (€1,000)",
          effects: { cashDelta: -1000, reputationDelta: 2, squadMoraleDelta: 5 },
        },
      ],
    }),
  },
  {
    id: "evt_family_legacy_applicant",
    category: "legacy",
    title: "Next-Generation Football Family",
    cooldownSeasons: 5,
    weight: 12,
    prerequisite: (s) => s.graduates.some((g) => g.age >= 32 && !(g.childrenIds && g.childrenIds.length >= 2)),
    build: (s) => {
      const parent = s.graduates.find((g) => g.age >= 32 && !(g.childrenIds && g.childrenIds.length >= 2));
      return {
        summary: `Former graduate ${parent.name} has brought their talented 14-year-old child to the academy reception for an evaluation!`,
        targetGraduateId: parent.id,
        choices: [
          {
            id: "welcome_legacy_child",
            label: "Offer an immediate academy trial spot",
            effects: { spawnLegacyChildOf: parent.id, graduateRelationDelta: 20, reputationDelta: 2 },
          },
          {
            id: "standard_trial",
            label: "Place in the open applicant pool on merit",
            effects: { spawnLegacyChildOf: parent.id, graduateRelationDelta: 8 },
          },
        ],
      };
    },
  },
];
