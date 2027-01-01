# ACADEMIA Football Simulation Engine (`/simulation/`)

Pure, deterministic, zero-dependency JavaScript ES module implementing the **GROK 2** football simulation engine for ACADEMIA.

- **No DOM manipulation**
- **No `localStorage` access**
- **No `Math.random()` or wall-clock `Date.now()` dependence**
- **100% JSON-serializable state** conforming to Section 26 of `ACADEMIA-SPEC.txt`

---

## Required Public API (`/simulation/index.js`)

### 1. `createSimulation(options)`
Creates a fresh, deterministic simulation state.
- **Arguments**: `options` (optional object):
  - `seed` (`number | string`, default `20260701`): deterministic PRNG seed
  - `startDate` (`string`, ISO `YYYY-MM-DD`, default `"2026-07-01"`)
  - `academyName` (`string`, default `"Trondheim Football Academy"`)
  - `country` (`string`, ISO-2 country code from `/data/football/countries.js`, default `"NO"`)
  - `reputation` (`number`, 1–100, default `22`)
  - `stage` (`number`, 1–25, default `1`)
  - `capacity` (`number`, default `18`)
  - `startingBalance` (`number`, integer EUR, default `18000`)
  - `preset` (`string`, one of the 6 automation presets, default `"Academy Director"`)
  - `sandbox` (`boolean`, default `false`)
- **Returns**: Plain serializable `state` object with all 21 Section 26 properties.

### 2. `createPlayer(options)`
Generates a unique player with 1–200 technical, mental, physical, and hidden attributes, growth curve, personality, playing style, family metadata, and scouting fog-of-war.
- **Arguments**: `options` (optional object):
  - `seed` or `rng`, `id`, `age` (12–45), `nationality`, `dualNationality`, `position`, `currentAbility`, `potentialAbility`, `qualityBias`, `scoutingLevel`, `lastName`, `familyId`, `parentId`, `generation`, `season`
- **Returns**: Serializable `player` object.

### 3. `generateApplicants(state, options)`
Generates prospective academy applicants across 8 recruitment channels (walk-in, scout, school partnership, former graduate, open trial, international partnership, regional reputation, club recommendation). Financial background never influences football ability.
- **Arguments**:
  - `state`: simulation state
  - `options` (optional): `{ count, channel, position, qualityBonus, rng }`
- **Returns**: Array of `applicant` objects (each containing `player`, `channel`, `financialBackground`, `needsScholarship`, `offeredTuition`, `status`).

### 4. `advanceTime(state, duration)`
Advances the simulation deterministically without mutating the input `state`.
- **Arguments**:
  - `state`: simulation state
  - `duration`: `number` (days), `string` (`"day" | "week" | "month" | "season"`), or `{ days, weeks, months, seasons }`
- **Returns**: New `state` object with `state.lastTickReport` summarizing weeks, seasons, matches, graduations, retirements, admissions, transfers, events, breakthroughs, and injuries.

### 5. `simulateMatch(state, matchOptions)`
Simulates a 7v7, 11v11, or configurable-size match with formations, tactics, pressing, defensive line, set pieces, penalties, extra time, penalty shootouts, structured event timeline, xG, player ratings, heat maps, and shot maps.
- **Arguments**:
  - `state`: simulation state (optional if `homeSquad` and `awaySquad` are passed)
  - `matchOptions` (optional): `{ teamSize, durationMinutes, knockout, detailed, homeSquad, awaySquad, awayClub, homeFormation, awayFormation, homeTactics, awayTactics, seed, rng, date }`
- **Returns**: Structured `matchResult` object.

### 6. `evaluateTransfer(state, offer)`
Evaluates a permanent or loan transfer offer including upfront fee, installments (present-value discounted), appearance/performance bonuses, sell-on clauses, buyback clauses, club relationships, and rivalries.
- **Arguments**:
  - `state`: simulation state
  - `offer`: `{ playerId, buyingClubId, type, fee, installments, bonuses, sellOnPct, buybackFee, loanFee, wageSharePct }`
- **Returns**: `{ accepted, decision, type, playerId, fairValue, targetValue, effectiveValue, ratio, reason, breakdown, counterOffer }`.

### 7. `generateCompetition(options)`
Creates a competition (youth league, regional/national league, international tournament, Academy World Cup, knockout, group stage, friendly, or penalty cup) with round-robin or knockout fixtures and standings.
- **Arguments**: `options`: `{ type, format, name, season, teamSize, participantCount, doubleRound, academyId, academyName, country, academyReputation, clubs, seed, rng }`
- **Returns**: Serializable `competition` object.

### 8. `generateEvents(state, options)`
Runs the stateful anti-repetition event director. Evaluates prerequisites, enforces per-template cooldowns, and produces branching narrative events.
- **Arguments**: `state`, `options` (`{ maxEvents, rng }`)
- **Returns**: Array of generated `event` objects.

### 9. `getPlayerDevelopment(player, context)`
Pure read-only calculation of a player's development rate, projected seasonal growth, breakthrough chance, plateau risk, injury risk, and safeguarding/environment factor breakdown.
- **Arguments**: `player`, `context` (`{ trainingQuality, coachingAbility, facilityQuality, playingTime, mentorship, tacticalSuitability, trainingFocus }`)
- **Returns**: Development report object.

### 10. `serializeSimulation(state)`
Serializes a simulation state into a stable JSON string including PRNG cursor and `schemaVersion`.
- **Arguments**: `state`
- **Returns**: JSON `string`.

### 11. `restoreSimulation(data)`
Restores and validates a simulation state from a JSON string or plain object, verifying all 21 Section 26 state fields.
- **Arguments**: `data` (`string | object`)
- **Returns**: Restored `state` object.

---

## Secondary Helpers
- `acceptApplicant(state, applicantId, options)`
- `resolveEvent(state, eventId, choiceId)`
- `recordCompetitionResult(competition, fixtureId, homeGoals, awayGoals)`
- `calculatePlayerValuation(player, state)`
- `improveScoutingKnowledge(player, delta, rng)`
- `applyAutomationPreset(state, presetName)`
- `setDepartmentAutomation(state, department, mode)`
- `advanceKnockoutRound(competition, rng)` — advances knockout tournaments round-by-round to a champion
- `simulatePenaltyCompetition(homeTeam, awayTeam, rng)` — standalone penalty shootout competition
- `getPromotionRelegation(competition)` — returns promoted & relegated team IDs from league standings
- `createTestimonialMatch(state, graduateId, rng)` — honors a former graduate with a testimonial match
- `retrainPlayerPosition(player, newPosition)` — adds a secondary position for outfield players
- `evaluatePlayerExchange(state, offer)` — evaluates player-plus-cash exchange offers
- `executeBuybackClause(state, playerId)` — executes an active buyback clause on a graduate
