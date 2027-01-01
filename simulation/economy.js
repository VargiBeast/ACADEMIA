// /simulation/economy.js
// Dynamic player valuation, transfer evaluation (Section 20),
// and sustainable academy economy with integer monetary amounts.

import { clamp, createRng, nextStableId } from "./rng.js";

export function calculatePlayerValuation(player, state = {}) {
  const ca = player.currentAbility || 50;
  const pa = player.hidden?.potentialAbility ?? ca;
  const age = player.age ?? 16;
  const rep = state.academy?.reputation ?? 25;
  const inflation = state.finances?.inflationIndex ?? 1.0;

  // Exponential curve on 1-200 scale, moderated for youth players
  const abilityBase = Math.pow(Math.max(1, ca) / 20, 2.35) * 1800;
  const potentialUpside = age <= 21 ? Math.pow(Math.max(0, pa - ca) / 18, 1.85) * 1400 : 0;
  const ageMult = age <= 17 ? 0.85 : age <= 21 ? 1.15 : age <= 26 ? 1.05 : age <= 30 ? 0.72 : 0.3;
  const repMult = 0.65 + (rep / 100) * 0.75;

  const raw = (abilityBase + potentialUpside) * ageMult * repMult * inflation;
  return Math.max(500, Math.round(raw / 100) * 100);
}

export function evaluateTransfer(state, offer = {}) {
  const player =
    state.players?.find((p) => p.id === offer.playerId) ||
    state.graduates?.find((g) => g.id === offer.playerId) ||
    offer.player;

  if (!player) {
    return {
      accepted: false,
      decision: "reject",
      reason: "player_not_found",
      fairValue: 0,
      effectiveValue: 0,
      counterOffer: null,
    };
  }

  const fairValue = calculatePlayerValuation(player, state);
  const fee = Math.max(0, Math.round(Number(offer.fee || 0)));
  const installmentsTotal = Math.max(0, Math.round(Number(offer.installments?.total || 0)));
  const installmentMonths = Math.max(1, Math.round(Number(offer.installments?.months || 12)));
  const appearanceBonus = Math.max(0, Math.round(Number(offer.bonuses?.appearances || 0)));
  const performanceBonus = Math.max(0, Math.round(Number(offer.bonuses?.performance || 0)));
  const sellOnPct = clamp(Number(offer.sellOnPct || 0), 0, 50);
  const buybackFee = offer.buybackFee ? Math.round(Number(offer.buybackFee)) : null;
  const isLoan = offer.type === "loan";

  // Present value discounting for installments & probabilistic bonuses
  const installmentPV = Math.round(installmentsTotal * clamp(1 - installmentMonths * 0.005, 0.75, 0.98));
  const bonusEV = Math.round(appearanceBonus * 0.55 + performanceBonus * 0.35);
  const sellOnEV = Math.round(fairValue * (sellOnPct / 100) * 0.65);
  const buybackBonus = buybackFee && buybackFee <= fairValue * 2.2 ? Math.round(fairValue * 0.08) : 0;

  // Club relationship & rivalry modifier
  const buyingClubId = offer.buyingClubId || null;
  const rel = buyingClubId ? (state.relationships?.clubRelations?.[buyingClubId] ?? 50) : 50;
  const isRival = buyingClubId && state.relationships?.rivalries?.includes(buyingClubId);
  const requiredRatio = isRival ? 1.25 : rel >= 75 ? 0.92 : 1.0;

  if (isLoan) {
    const loanFee = Math.round(Number(offer.loanFee || 0));
    const wageShare = clamp(Number(offer.wageSharePct ?? 100), 0, 100);
    const minLoanFee = Math.round(fairValue * 0.06);
    const ok = loanFee >= minLoanFee || (wageShare >= 80 && player.age >= 17);
    return {
      accepted: ok,
      decision: ok ? "accept" : "negotiate",
      type: "loan",
      playerId: player.id,
      fairValue,
      effectiveValue: loanFee,
      reason: ok ? "beneficial_development_loan" : "loan_terms_too_low",
      counterOffer: ok
        ? null
        : { type: "loan", playerId: player.id, loanFee: minLoanFee, wageSharePct: 100 },
    };
  }

  const effectiveValue = fee + installmentPV + bonusEV + sellOnEV + buybackBonus;
  const targetValue = Math.round(fairValue * requiredRatio);
  const ratio = effectiveValue / Math.max(1, targetValue);

  let decision = "reject";
  let reason = "valuation_gap_too_wide";
  let counterOffer = null;

  if (ratio >= 1.0) {
    decision = "accept";
    reason = ratio >= 1.2 ? "outstanding_offer" : "meets_valuation";
  } else if (ratio >= 0.72) {
    decision = "negotiate";
    reason = "close_to_valuation";
    const gap = Math.max(500, targetValue - effectiveValue);
    counterOffer = {
      playerId: player.id,
      buyingClubId,
      fee: Math.round((fee + gap * 0.75) / 100) * 100,
      installments: offer.installments || { total: Math.round((gap * 0.25) / 100) * 100, months: 12 },
      sellOnPct: Math.max(sellOnPct, 15),
      bonuses: offer.bonuses || { appearances: Math.round(fairValue * 0.08), performance: Math.round(fairValue * 0.05) },
    };
  }

  return {
    accepted: decision === "accept",
    decision,
    type: "permanent",
    playerId: player.id,
    fairValue,
    targetValue,
    effectiveValue,
    ratio: Number(ratio.toFixed(3)),
    reason,
    breakdown: { fee, installmentPV, bonusEV, sellOnEV, buybackBonus },
    counterOffer,
  };
}

export function generateTransferOffers(state, rng) {
  if (!state.players?.length || !state.clubs?.length) return [];
  const eligible = state.players.filter((p) => p.age >= 16 && p.currentAbility >= 62);
  if (!eligible.length) return [];

  const offers = [];
  for (const player of eligible) {
    const interestChance = clamp(0.04 + (player.currentAbility - 60) * 0.005 + (state.academy.reputation / 1000), 0.02, 0.35);
    if (!rng.chance(interestChance)) continue;

    const club = rng.pick(state.clubs);
    const fairValue = calculatePlayerValuation(player, state);
    const offerFee = Math.max(500, Math.round((fairValue * rng.float(0.75, 1.3)) / 100) * 100);
    offers.push({
      id: nextStableId(state, "trf"),
      date: state.date,
      type: rng.chance(0.18) ? "loan" : "permanent",
      playerId: player.id,
      playerName: player.name,
      buyingClubId: club.id,
      buyingClubName: club.name,
      fee: offerFee,
      installments: rng.chance(0.35) ? { total: Math.round(offerFee * 0.2 / 100) * 100, months: 12 } : null,
      sellOnPct: rng.pick([0, 10, 15, 20]),
      bonuses: { appearances: Math.round(offerFee * 0.1 / 100) * 100, performance: 0 },
      status: "pending",
    });
  }
  return offers;
}

export function applyWeeklyFinances(state) {
  const f = state.finances;
  const inf = f.inflationIndex ?? 1.0;

  // Weekly income: tuition + sponsorships + matchday/merchandise
  const tuitionAnnual = state.players.reduce((sum, p) => sum + (p.contract?.scholarship ? 0 : p.contract?.tuitionPaid || 0), 0);
  const tuitionWeekly = Math.round(tuitionAnnual / 52);
  const sponsorWeekly = Math.round((f.sponsorshipAnnual || 0) / 52);
  const commercialWeekly = Math.round(((state.academy.reputation || 15) * 28 + (state.academy.stage || 1) * 90) * inf);
  const income = tuitionWeekly + sponsorWeekly + commercialWeekly;

  // Weekly expenses: staff salaries, building maintenance, scholarships, operations, medical
  const staffWages = state.staff.reduce((sum, st) => sum + Math.round((st.salaryWeekly || 180) * inf), 0);
  const maintenance = state.buildings.reduce((sum, b) => sum + Math.round((b.maintenanceWeekly || 120) * inf), 0);
  const scholarshipCount = state.players.filter((p) => p.contract?.scholarship).length;
  const scholarshipCost = Math.round(scholarshipCount * 45 * inf);
  const operating = Math.round((220 + state.players.length * 32 + (state.facilities.medicalQuality || 20) * 4) * inf);
  const expenses = staffWages + maintenance + scholarshipCost + operating;

  const net = state.settings?.sandbox ? Math.max(0, income - expenses) : income - expenses;
  f.balance = Math.round(f.balance + net);
  f.seasonIncome += income;
  f.seasonExpenses += expenses;

  // Prevent runaway bankruptcy spiral by emergency municipal youth grant if deep negative
  if (!state.settings?.sandbox && f.balance < -25000) {
    const grant = 15000;
    f.balance += grant;
    f.seasonIncome += grant;
    f.ledger.push({ date: state.date, type: "grant", amount: grant, note: "Municipal youth academy stabilization grant" });
  }

  return { income, expenses, net };
}

export function applySeasonEconomicUpdate(state, rng) {
  const f = state.finances;
  // Gentle realistic inflation (1.2% - 3.2% per season, capped to avoid numeric overflow over 100+ seasons)
  const rate = rng.float(0.012, 0.032);
  f.inflationRate = Number(rate.toFixed(4));
  f.inflationIndex = Number(clamp((f.inflationIndex || 1.0) * (1 + rate), 1.0, 4.5).toFixed(4));

  // Refresh sponsorship proportional to reputation & stage (balanced: prevents instant billionaire growth)
  const rep = state.academy.reputation || 20;
  const stage = state.academy.stage || 1;
  f.sponsorshipAnnual = Math.round((6000 + rep * rep * 22 + stage * 4500) * f.inflationIndex);

  // Trim ledger to last 120 entries for compact serialization
  if (f.ledger.length > 120) {
    f.ledger = f.ledger.slice(-120);
  }

  // Record season financial summary and reset season accumulators
  const summary = {
    season: state.season,
    income: f.seasonIncome,
    expenses: f.seasonExpenses,
    net: f.seasonIncome - f.seasonExpenses,
    closingBalance: f.balance,
    inflationIndex: f.inflationIndex,
  };
  f.seasonIncome = 0;
  f.seasonExpenses = 0;
  return summary;
}

export function evaluatePlayerExchange(state, offer = {}) {
  const outgoing = state.players?.find((p) => p.id === offer.outgoingPlayerId);
  const incoming = offer.incomingPlayer;
  if (!outgoing || !incoming) {
    return { accepted: false, decision: "reject", reason: "missing_exchange_player" };
  }
  const outVal = calculatePlayerValuation(outgoing, state);
  const inVal = calculatePlayerValuation(incoming, state);
  const cashAdjust = Math.round(Number(offer.cashAdjustment || 0)); // positive = paid TO our academy
  const totalReceived = inVal + cashAdjust;
  const ratio = totalReceived / Math.max(1, outVal);
  const decision = ratio >= 1.0 ? "accept" : ratio >= 0.8 ? "negotiate" : "reject";
  return {
    accepted: decision === "accept",
    decision,
    outgoingValue: outVal,
    incomingValue: inVal,
    cashAdjustment: cashAdjust,
    ratio: Number(ratio.toFixed(3)),
    recommendedCashAdjustment: decision === "accept" ? cashAdjust : Math.max(0, Math.round((outVal - inVal) / 100) * 100),
  };
}

export function executeBuybackClause(state, playerId) {
  const clause = state.transfers?.buybackClauses?.find((c) => c.playerId === playerId && c.active);
  if (!clause) return { ok: false, reason: "no_active_buyback_clause" };
  if (state.finances.balance < clause.fee) return { ok: false, reason: "insufficient_funds", required: clause.fee };
  const gradIdx = state.graduates.findIndex((g) => g.id === playerId && !g.retired);
  if (gradIdx === -1) return { ok: false, reason: "player_not_eligible" };

  clause.active = false;
  state.finances.balance -= clause.fee;
  state.finances.seasonExpenses += clause.fee;
  state.finances.ledger.push({
    date: state.date,
    type: "buyback_clause",
    amount: -clause.fee,
    note: `Executed buyback clause for ${state.graduates[gradIdx].name}`,
  });
  const returning = state.graduates.splice(gradIdx, 1)[0];
  returning.academyHistory.push({
    season: state.season,
    event: "buyback",
    detail: `Returned via €${clause.fee} buyback clause`,
  });
  state.players.push(returning);
  return { ok: true, player: returning, fee: clause.fee };
}
