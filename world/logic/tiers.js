/** Visual building tiers and upgrade costs. The world never deducts money. */

export function buildingTier(stage = 1) {
  const value = Number(stage) || 1;
  if (value >= 22) return 5;
  if (value >= 18) return 4;
  if (value >= 14) return 3;
  if (value >= 8) return 2;
  return 1;
}

export function upgradeCost(stage = 1) {
  const current = Math.max(1, Number(stage) || 1);
  return Math.round(25000 * 1.28 ** (current - 1));
}

export function tierLabel(tier = 1) {
  return ["", "Humble", "Established", "Professional", "Elite", "Spectacular"][tier] || "Humble";
}

export function upgradeRequest(stage = 1) {
  const from = Math.max(1, Number(stage) || 1);
  const to = Math.min(25, from + 1);
  return {
    upgradeId: `stage-${to}`,
    fromStage: from,
    stage: to,
    cost: upgradeCost(from),
    tier: buildingTier(to),
    label: tierLabel(buildingTier(to)),
  };
}
