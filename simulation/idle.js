// /simulation/idle.js
// Idle-style gameplay hooks for Grok 1's walkable 3D open world:
// - Training timers with coach proximity / whistle "-30s" boost (with cooldown & per-session cap)
// - Collectible cash/gifts spawning with siteId + 3D positionHint
// - Progressive quest objectives with progress tracking and rewards

import { createRng, clamp, nextStableId } from "./rng.js";
import { calculateCurrentAbility } from "./attributes.js";

const DEFAULT_TIMER_SECONDS = 300; // 5-minute session
const BOOST_COOLDOWN_SECONDS = 5;
const MAX_BOOSTS_PER_SESSION = 6;

const COLLECTIBLE_TYPES = [
  { type: "cash", label: "Dropped Sponsor Envelope", minAmt: 250, maxAmt: 900, weight: 45 },
  { type: "gift", label: "Community Equipment Gift", minAmt: 400, maxAmt: 1400, weight: 25 },
  { type: "training_pack", label: "Extra Training Cones & Balls", minAmt: 1, maxAmt: 3, weight: 18 },
  { type: "scout_tip", label: "Local Scout Notebook", minAmt: 1, maxAmt: 2, weight: 12 },
];

const COLLECTIBLE_ZONES = [
  { zone: "pitch_sideline", x: 0, z: 20, spreadX: 38, spreadZ: 5 },
  { zone: "reception_path", x: -20, z: 22, spreadX: 12, spreadZ: 6 },
  { zone: "north_edge", x: 8, z: -20, spreadX: 32, spreadZ: 5 },
  { zone: "corner_flag", x: 26, z: 16, spreadX: 6, spreadZ: 6 },
];

export function createTrainingTimer(siteId = "site_000001") {
  return {
    siteId,
    totalSeconds: DEFAULT_TIMER_SECONDS,
    remainingSeconds: DEFAULT_TIMER_SECONDS,
    ready: false,
    xpReward: 2,
    boostsUsed: 0,
    maxBoostsPerSession: MAX_BOOSTS_PER_SESSION,
    cooldownSecondsRemaining: 0,
    sessionsCompleted: 0,
  };
}

export function tickIdleTimers(state, elapsedSeconds = 1) {
  const dt = Math.max(0, Number(elapsedSeconds) || 0);
  if (!state.idle) state.idle = { trainingTimers: {}, collectibles: [] };
  if (!state.idle.trainingTimers) state.idle.trainingTimers = {};

  for (const timer of Object.values(state.idle.trainingTimers)) {
    if (timer.cooldownSecondsRemaining > 0) {
      timer.cooldownSecondsRemaining = Math.max(0, Number((timer.cooldownSecondsRemaining - dt).toFixed(2)));
    }
    if (!timer.ready && timer.remainingSeconds > 0) {
      timer.remainingSeconds = Math.max(0, Number((timer.remainingSeconds - dt).toFixed(2)));
      if (timer.remainingSeconds <= 0) {
        timer.remainingSeconds = 0;
        timer.ready = true;
      }
    }
  }
  return state.idle.trainingTimers;
}

export function boostTrainingTimer(state, options = {}) {
  const siteId = options.siteId || state.activeSiteId || "site_000001";
  if (!state.idle) state.idle = { trainingTimers: {}, collectibles: [] };
  if (!state.idle.trainingTimers[siteId]) {
    state.idle.trainingTimers[siteId] = createTrainingTimer(siteId);
  }
  const timer = state.idle.trainingTimers[siteId];

  if (timer.ready || timer.remainingSeconds <= 0) {
    return { ok: false, reason: "timer_already_ready", timer };
  }
  if (timer.cooldownSecondsRemaining > 0 && !options.ignoreCooldown) {
    return {
      ok: false,
      reason: "boost_on_cooldown",
      cooldownSecondsRemaining: timer.cooldownSecondsRemaining,
      timer,
    };
  }
  if (timer.boostsUsed >= timer.maxBoostsPerSession) {
    return { ok: false, reason: "session_boost_cap_reached", timer };
  }

  const boostSeconds = clamp(Number(options.seconds ?? 30), 5, 120);
  timer.remainingSeconds = Math.max(0, Number((timer.remainingSeconds - boostSeconds).toFixed(2)));
  timer.boostsUsed += 1;
  timer.cooldownSecondsRemaining = BOOST_COOLDOWN_SECONDS;
  if (timer.remainingSeconds <= 0) {
    timer.remainingSeconds = 0;
    timer.ready = true;
  }

  state.idle.totalBoostsUsed = (state.idle.totalBoostsUsed || 0) + 1;
  updateQuestProgress(state);

  return {
    ok: true,
    siteId,
    source: options.source || "whistle",
    shortenedBy: boostSeconds,
    remainingSeconds: timer.remainingSeconds,
    ready: timer.ready,
    boostsRemaining: timer.maxBoostsPerSession - timer.boostsUsed,
    timer,
  };
}

export function claimTrainingTimer(state, options = {}) {
  const siteId = options.siteId || state.activeSiteId || "site_000001";
  const timer = state.idle?.trainingTimers?.[siteId];
  if (!timer) return { ok: false, reason: "timer_not_found" };
  if (!timer.ready && timer.remainingSeconds > 0) {
    return { ok: false, reason: "timer_not_ready", remainingSeconds: timer.remainingSeconds };
  }

  const rng = options.rng || createRng(state.rng || state.seed || 91001);
  const sitePlayers = state.players.filter((p) => (p.siteId || state.activeSiteId) === siteId);
  const boostedIds = [];

  // Deterministic small training boost to up to 3 site players
  const picks = rng.shuffle(sitePlayers).slice(0, 3);
  for (const p of picks) {
    const attrKey = rng.pick(["passing", "firstTouch", "dribbling", "technique", "finishing"]);
    p.attributes.technical[attrKey] = clamp(p.attributes.technical[attrKey] + 1, 1, 200);
    p.currentAbility = calculateCurrentAbility(p.attributes, p.position);
    p.status.morale = clamp(p.status.morale + 2, 0, 100);
    boostedIds.push(p.id);
  }

  timer.sessionsCompleted = (timer.sessionsCompleted || 0) + 1;
  timer.remainingSeconds = timer.totalSeconds;
  timer.ready = false;
  timer.boostsUsed = 0;
  timer.cooldownSecondsRemaining = 0;

  state.idle.totalTrainingClaims = (state.idle.totalTrainingClaims || 0) + 1;
  if (!options.rng) state.rng = rng.snapshot();
  updateQuestProgress(state);

  return { ok: true, siteId, boostedPlayerIds: boostedIds, sessionsCompleted: timer.sessionsCompleted, timer };
}

export function spawnCollectibles(state, options = {}) {
  const rng = options.rng || createRng(state.rng || state.seed || 92001);
  if (!state.idle) state.idle = { trainingTimers: {}, collectibles: [] };
  if (!state.idle.collectibles) state.idle.collectibles = [];

  const siteId = options.siteId || state.activeSiteId || "site_000001";
  const maxActivePerSite = 6;
  const activeOnSite = state.idle.collectibles.filter((c) => !c.collected && c.siteId === siteId).length;
  const count = clamp(options.count ?? 2, 0, Math.max(0, maxActivePerSite - activeOnSite));

  const spawned = [];
  for (let i = 0; i < count; i++) {
    const tpl = rng.weightedPick(COLLECTIBLE_TYPES, (t) => t.weight);
    const zone = rng.pick(COLLECTIBLE_ZONES);
    const repMult = 1 + (state.academy?.reputation ?? 15) / 50;
    const amount =
      tpl.type === "cash" || tpl.type === "gift"
        ? Math.round((rng.int(tpl.minAmt, tpl.maxAmt) * repMult) / 50) * 50
        : rng.int(tpl.minAmt, tpl.maxAmt);

    const item = {
      id: nextStableId(state, "col"),
      type: tpl.type,
      label: tpl.label,
      amount,
      siteId,
      positionHint: {
        zone: zone.zone,
        x: Number((zone.x + rng.float(-zone.spreadX * 0.5, zone.spreadX * 0.5)).toFixed(2)),
        z: Number((zone.z + rng.float(-zone.spreadZ * 0.5, zone.spreadZ * 0.5)).toFixed(2)),
      },
      spawnedDate: state.date,
      collected: false,
    };
    state.idle.collectibles.push(item);
    spawned.push(item);
  }

  // Prune old collected items to keep save compact
  if (state.idle.collectibles.length > 40) {
    state.idle.collectibles = state.idle.collectibles.filter((c) => !c.collected).slice(-24);
  }

  if (!options.rng) state.rng = rng.snapshot();
  return spawned;
}

export function collectItem(state, collectibleId) {
  const item = (state.idle?.collectibles || []).find((c) => c.id === collectibleId);
  if (!item) return { ok: false, reason: "collectible_not_found" };
  if (item.collected) return { ok: false, reason: "already_collected" };

  item.collected = true;
  item.collectedDate = state.date;
  let rewardSummary = {};

  if (item.type === "cash" || item.type === "gift") {
    state.finances.balance += item.amount;
    state.finances.seasonIncome += item.amount;
    state.finances.ledger.push({
      date: state.date,
      type: "collectible",
      amount: item.amount,
      note: `Collected ${item.label}`,
    });
    rewardSummary = { cash: item.amount };
  } else if (item.type === "training_pack") {
    const timer = state.idle.trainingTimers?.[item.siteId];
    if (timer && !timer.ready) {
      timer.remainingSeconds = Math.max(0, timer.remainingSeconds - 45 * item.amount);
      if (timer.remainingSeconds === 0) timer.ready = true;
    }
    rewardSummary = { timerReducedSeconds: 45 * item.amount };
  } else if (item.type === "scout_tip") {
    state.academy.reputation = clamp((state.academy.reputation || 12) + 1, 1, 100);
    rewardSummary = { reputation: 1 };
  }

  state.idle.totalCollected = (state.idle.totalCollected || 0) + 1;
  updateQuestProgress(state);

  return { ok: true, item, reward: rewardSummary };
}

export function createInitialQuests() {
  return [
    {
      id: "qst_whistle_boost",
      title: "Blow the Whistle",
      description: "Boost a training timer on the pitch to speed up player drills.",
      category: "idle",
      progress: 0,
      target: 1,
      completed: false,
      claimed: false,
      reward: { cash: 1000, reputation: 1 },
    },
    {
      id: "qst_collect_drops",
      title: "Campus Scavenger",
      description: "Collect 3 cash or gift drops around your academy grounds.",
      category: "idle",
      progress: 0,
      target: 3,
      completed: false,
      claimed: false,
      reward: { cash: 2000, reputation: 1 },
    },
    {
      id: "qst_hire_staff",
      title: "Build Your Backroom Team",
      description: "Employ at least 3 staff members across your academy.",
      category: "staff",
      progress: 0,
      target: 3,
      completed: false,
      claimed: false,
      reward: { cash: 2500, reputation: 2 },
    },
    {
      id: "qst_scout_mission",
      title: "First Scouting Expedition",
      description: "Complete and claim a regional or international scout mission.",
      category: "scouting",
      progress: 0,
      target: 1,
      completed: false,
      claimed: false,
      reward: { cash: 3000, reputation: 2 },
    },
    {
      id: "qst_global_site",
      title: "Global Footprint",
      description: "Open a second academy site in another country or city.",
      category: "expansion",
      progress: 1,
      target: 2,
      completed: false,
      claimed: false,
      reward: { cash: 8000, reputation: 4 },
    },
    {
      id: "qst_graduates_5",
      title: "First Graduating Class",
      description: "Graduate 5 players into professional football.",
      category: "career",
      progress: 0,
      target: 5,
      completed: false,
      claimed: false,
      reward: { cash: 5000, reputation: 3 },
    },
    {
      id: "qst_stage_5",
      title: "From Dirt Pit to Changing Rooms",
      description: "Evolve your main academy to Evolution Stage 5.",
      category: "campus",
      progress: 1,
      target: 5,
      completed: false,
      claimed: false,
      reward: { cash: 10000, reputation: 4 },
    },
  ];
}

export function updateQuestProgress(state) {
  if (!state.quests || !state.quests.length) return [];

  const values = {
    qst_whistle_boost: state.idle?.totalBoostsUsed || 0,
    qst_collect_drops: state.idle?.totalCollected || 0,
    qst_hire_staff: (state.staff || []).length,
    qst_scout_mission: (state.scoutMissions || []).filter((m) => m.status === "completed" || m.status === "claimed").length,
    qst_global_site: (state.sites || []).length || 1,
    qst_graduates_5: (state.graduates || []).length,
    qst_stage_5: Math.max(...(state.sites || [{ stage: state.academy?.stage || 1 }]).map((s) => s.stage || 1)),
  };

  for (const q of state.quests) {
    if (q.id in values) {
      q.progress = Math.min(q.target, values[q.id]);
      if (q.progress >= q.target) q.completed = true;
    }
  }
  return state.quests;
}

export function getQuests(state) {
  updateQuestProgress(state);
  return (state.quests || []).slice();
}

export function claimQuestReward(state, questId) {
  updateQuestProgress(state);
  const quest = (state.quests || []).find((q) => q.id === questId);
  if (!quest) return { ok: false, reason: "quest_not_found" };
  if (!quest.completed) return { ok: false, reason: "quest_not_completed", progress: quest.progress, target: quest.target };
  if (quest.claimed) return { ok: false, reason: "quest_already_claimed" };

  quest.claimed = true;
  quest.claimedDate = state.date;

  if (quest.reward?.cash) {
    state.finances.balance += quest.reward.cash;
    state.finances.seasonIncome += quest.reward.cash;
    state.finances.ledger.push({
      date: state.date,
      type: "quest_reward",
      amount: quest.reward.cash,
      note: `Quest completed: ${quest.title}`,
    });
  }
  if (quest.reward?.reputation) {
    state.academy.reputation = clamp((state.academy.reputation || 12) + quest.reward.reputation, 1, 100);
    const activeSite = (state.sites || []).find((s) => s.id === state.activeSiteId);
    if (activeSite) activeSite.reputation = state.academy.reputation;
  }

  return { ok: true, quest, reward: quest.reward };
}
