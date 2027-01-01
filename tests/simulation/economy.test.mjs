// /tests/simulation/economy.test.mjs
import assert from "node:assert/strict";
import {
  createSimulation,
  advanceTime,
  evaluateTransfer,
  calculatePlayerValuation,
  evaluatePlayerExchange,
  executeBuybackClause,
  createPlayer,
} from "../../simulation/index.js";

export function run() {
  const state = createSimulation({ seed: 4040 });
  const target = state.players[0];
  const fair = calculatePlayerValuation(target, state);
  assert.ok(Number.isInteger(fair) && fair >= 500);

  // Strong offer accepted
  const strong = evaluateTransfer(state, {
    playerId: target.id,
    fee: Math.round(fair * 1.1),
    sellOnPct: 15,
    bonuses: { appearances: 1000, performance: 500 },
  });
  assert.equal(strong.accepted, true);
  assert.equal(strong.decision, "accept");

  // Borderline offer triggers negotiation with counterOffer
  const mid = evaluateTransfer(state, {
    playerId: target.id,
    fee: Math.round(fair * 0.8),
  });
  assert.equal(mid.decision, "negotiate");
  assert.ok(mid.counterOffer && mid.counterOffer.fee > Math.round(fair * 0.8));

  // Lowball offer rejected
  const low = evaluateTransfer(state, {
    playerId: target.id,
    fee: Math.round(fair * 0.2),
  });
  assert.equal(low.decision, "reject");

  // Loan evaluation works
  target.age = 17;
  const loan = evaluateTransfer(state, {
    playerId: target.id,
    type: "loan",
    loanFee: Math.round(fair * 0.1),
    wageSharePct: 100,
  });
  assert.equal(loan.accepted, true);

  // Financial balance over 10 ordinary seasons: sustainable, NOT instant billionaire
  let s = createSimulation({ seed: 4041 });
  for (let i = 0; i < 10; i++) s = advanceTime(s, "season");
  assert.ok(Number.isInteger(s.finances.balance), "Balance must stay integer");
  assert.ok(s.finances.balance < 1_000_000_000, `Balance should not explode to billionaire in 10 seasons: ${s.finances.balance}`);

  // Player exchange evaluation
  const incoming = createPlayer({ seed: 4042, currentAbility: target.currentAbility + 15, potentialAbility: 150 });
  const exch = evaluatePlayerExchange(state, { outgoingPlayerId: target.id, incomingPlayer: incoming, cashAdjustment: 5000 });
  assert.equal(exch.accepted, true);

  // Buyback clause execution
  const grad = createPlayer({ seed: 4043, age: 19, currentAbility: 95 });
  state.graduates.push(grad);
  state.transfers.buybackClauses.push({ playerId: grad.id, fee: 5000, active: true });
  const bb = executeBuybackClause(state, grad.id);
  assert.equal(bb.ok, true);
  assert.ok(state.players.some((p) => p.id === grad.id));
}
