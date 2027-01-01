// /simulation/match.js
// Original deterministic football match simulation engine (Section 18).
// Supports 7v7, 11v11, configurable team sizes, formations, roles, substitutions,
// pressing, defensive line, possession, counterattacks, set pieces, penalties,
// extra time, penalty shootouts, heat maps, shot maps, xG, ratings, and instant/detailed modes.

import { FORMATIONS, POSITIONS } from "../data/football/positions.js";
import { createRng, clamp } from "./rng.js";
import { createPlayer } from "./player.js";

function selectLineup(squad, teamSize, formationKey) {
  const formation = FORMATIONS[formationKey] || (teamSize <= 7 ? FORMATIONS["7v7-2-3-1"] : FORMATIONS["11v11-4-3-3"]);
  const slots = formation.slots.slice(0, teamSize);
  const available = squad.filter((p) => (p.status?.injuredDays ?? 0) === 0);
  const pool = available.length >= teamSize ? available.slice() : squad.slice();

  const starters = [];
  const used = new Set();

  for (const slot of slots) {
    let best = null;
    let bestScore = -1;
    for (const p of pool) {
      if (used.has(p.id)) continue;
      const exact = p.position === slot ? 1.0 : p.positions?.includes(slot) ? 0.92 : POSITIONS[p.position]?.line === POSITIONS[slot]?.line ? 0.8 : 0.55;
      const fatigueMult = 1 - (p.status?.fatigue ?? 10) * 0.004;
      const score = (p.currentAbility || 50) * exact * fatigueMult;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    if (best) {
      used.add(best.id);
      starters.push({ player: best, slot });
    }
  }

  const bench = pool.filter((p) => !used.has(p.id)).slice(0, 5);
  return { starters, bench, formation: formation.name };
}

function generateOpponentSquad(club, teamSize, rng) {
  const rep = club?.reputation ?? 50;
  const baseCa = clamp(Math.round(28 + rep * 0.52), 28, 120);
  const slots = teamSize <= 7 ? FORMATIONS["7v7-2-3-1"].slots : FORMATIONS["11v11-4-3-3"].slots;
  const squad = [];
  for (let i = 0; i < teamSize + 3; i++) {
    const pos = slots[i % slots.length];
    squad.push(
      createPlayer({
        rng,
        id: `opp_${club?.id || "club"}_${i}`,
        nationality: club?.country || "NO",
        age: rng.int(15, 18),
        position: pos,
        currentAbility: clamp(baseCa + rng.int(-12, 12), 25, 185),
        potentialAbility: clamp(baseCa + rng.int(5, 25), 35, 195),
      })
    );
  }
  return squad;
}

function computeTeamStrength(starters, tactics = {}) {
  if (!starters.length) return { attack: 40, midfield: 40, defense: 40, goalkeeper: 40, overall: 40 };
  let atk = 0, atkN = 0;
  let mid = 0, midN = 0;
  let def = 0, defN = 0;
  let gk = 50;

  for (const { player, slot } of starters) {
    const ca = player.currentAbility || 50;
    const moraleMult = 0.92 + ((player.status?.morale ?? 70) / 100) * 0.16;
    const fatigueMult = 1 - ((player.status?.fatigue ?? 15) / 100) * 0.25;
    const eff = ca * moraleMult * fatigueMult;
    const line = POSITIONS[slot]?.line || "MF";
    if (line === "GK") gk = eff;
    else if (line === "DF") { def += eff; defN++; }
    else if (line === "MF") { mid += eff; midN++; }
    else { atk += eff; atkN++; }
  }

  let attack = atkN ? atk / atkN : 50;
  let midfield = midN ? mid / midN : 50;
  let defense = defN ? def / defN : 50;

  // Tactical modifiers
  const mentality = tactics.mentality || "balanced"; // defend | balanced | attack
  const pressing = tactics.pressing || "medium";     // low | medium | high
  const lineHeight = tactics.defensiveLine || "normal"; // deep | normal | high
  const style = tactics.style || "balanced";         // possession | counterattack | high_press | low_block | balanced

  if (mentality === "attack") { attack *= 1.09; defense *= 0.93; }
  else if (mentality === "defend") { defense *= 1.09; attack *= 0.92; }

  if (pressing === "high") { midfield *= 1.06; attack *= 1.03; }
  else if (pressing === "low") { defense *= 1.05; midfield *= 0.96; }

  if (lineHeight === "high") { midfield *= 1.04; defense *= 0.96; }
  else if (lineHeight === "deep") { defense *= 1.05; attack *= 0.96; }

  if (style === "possession") { midfield *= 1.08; }
  else if (style === "counterattack") { attack *= 1.07; midfield *= 0.94; }
  else if (style === "low_block") { defense *= 1.08; midfield *= 0.93; }
  else if (style === "high_press") { midfield *= 1.06; attack *= 1.04; defense *= 0.96; }

  const overall = (attack + midfield + defense + gk * 0.6) / 3.6;
  return { attack, midfield, defense, goalkeeper: gk, overall };
}

export function simulateMatch(state, matchOptions = {}) {
  const rng = matchOptions.rng || createRng(matchOptions.seed ?? state?.rng ?? state?.seed ?? 9001);
  const teamSize = clamp(Number(matchOptions.teamSize ?? 7), 5, 11);
  const durationMinutes = Number(matchOptions.durationMinutes ?? (teamSize <= 7 ? 60 : 90));
  const knockout = Boolean(matchOptions.knockout);
  const detailed = matchOptions.detailed !== false;

  const homeSquad =
    matchOptions.homeSquad ||
    (state?.players && state.players.length >= teamSize
      ? state.players
      : generateOpponentSquad({ id: "home", reputation: 50, country: "NO" }, teamSize, rng));

  const awayClub =
    matchOptions.awayClub ||
    (state?.clubs && state.clubs.length > 0 ? state.clubs[0] : { id: "away_sim", name: "Simulated XI", reputation: 50, country: "NO" });

  const awaySquad =
    matchOptions.awaySquad || generateOpponentSquad(awayClub, teamSize, rng);

  const homeTactics = matchOptions.homeTactics || state?.settings?.tactics || { mentality: "balanced", pressing: "medium", defensiveLine: "normal", style: "balanced" };
  const awayTactics = matchOptions.awayTactics || {
    mentality: "balanced",
    pressing: awayClub.style === "High press" ? "high" : "medium",
    defensiveLine: awayClub.style === "Low block" ? "deep" : "normal",
    style: (awayClub.style || "balanced").toLowerCase().replace(" ", "_"),
  };

  const homeLineup = selectLineup(homeSquad, teamSize, matchOptions.homeFormation);
  const awayLineup = selectLineup(awaySquad, teamSize, matchOptions.awayFormation);

  const homeStr = computeTeamStrength(homeLineup.starters, homeTactics);
  const awayStr = computeTeamStrength(awayLineup.starters, awayTactics);

  // Possession share from midfield & style
  const rawPoss = homeStr.midfield / Math.max(1, homeStr.midfield + awayStr.midfield);
  const homePossession = clamp(Math.round((rawPoss + rng.float(-0.06, 0.06)) * 100), 28, 72);
  const awayPossession = 100 - homePossession;

  const events = [];
  const shotMap = [];
  const heatMap = {
    home: Array.from({ length: 6 }, () => [0, 0, 0]),
    away: Array.from({ length: 6 }, () => [0, 0, 0]),
  };

  const stats = {
    home: { goals: 0, xg: 0, shots: 0, shotsOnTarget: 0, passes: 0, passesCompleted: 0, tackles: 0, saves: 0, fouls: 0, yellowCards: 0, redCards: 0, corners: 0 },
    away: { goals: 0, xg: 0, shots: 0, shotsOnTarget: 0, passes: 0, passesCompleted: 0, tackles: 0, saves: 0, fouls: 0, yellowCards: 0, redCards: 0, corners: 0 },
  };

  const playerStats = new Map();
  for (const side of [
    ["home", homeLineup.starters],
    ["away", awayLineup.starters],
  ]) {
    for (const { player } of side[1]) {
      playerStats.set(player.id, {
        playerId: player.id,
        name: player.name,
        team: side[0],
        position: player.position,
        goals: 0,
        assists: 0,
        shots: 0,
        passes: 0,
        tackles: 0,
        saves: 0,
        yellowCard: false,
        redCard: false,
        rating: 6.4,
      });
    }
  }

  const pickAttacker = (starters) => {
    const outfield = starters.filter((s) => s.slot !== "GK");
    return rng.weightedPick(outfield, (s) => {
      const line = POSITIONS[s.slot]?.line;
      return line === "FW" ? 5 : line === "MF" ? 2.5 : 0.8;
    })?.player || starters[0].player;
  };

  const pickAssister = (starters, excludeId) => {
    const candidates = starters.filter((s) => s.slot !== "GK" && s.player.id !== excludeId);
    if (!candidates.length) return null;
    return rng.weightedPick(candidates, (s) => {
      const line = POSITIONS[s.slot]?.line;
      return line === "MF" ? 4 : line === "FW" ? 3 : 1.2;
    })?.player || null;
  };

  const getKeeper = (starters) => starters.find((s) => s.slot === "GK")?.player || starters[0].player;

  function runPeriod(startMin, endMin, periodLabel) {
    const step = detailed ? 2 : 3;
    for (let minute = startMin; minute <= endMin; minute += step) {
      const homeHasBall = rng.chance(homePossession / 100);
      const atkSide = homeHasBall ? "home" : "away";
      const defSide = homeHasBall ? "away" : "home";
      const atkLineup = homeHasBall ? homeLineup : awayLineup;
      const defLineup = homeHasBall ? awayLineup : homeLineup;
      const atkStr = homeHasBall ? homeStr : awayStr;
      const defStr = homeHasBall ? awayStr : homeStr;

      // Update heat map & passing volume
      const zoneX = clamp(Math.floor(rng.float(0, 6)), 0, 5);
      const zoneY = clamp(Math.floor(rng.float(0, 3)), 0, 2);
      heatMap[atkSide][zoneX][zoneY] += 1;

      const passBurst = rng.int(4, 11);
      const passAcc = clamp(0.68 + (atkStr.midfield - 60) * 0.0025, 0.58, 0.92);
      stats[atkSide].passes += passBurst;
      stats[atkSide].passesCompleted += Math.round(passBurst * passAcc);

      // Chance creation check
      const chanceProb = clamp(
        (detailed ? 0.46 : 0.69) * (0.65 + (atkStr.attack / Math.max(40, defStr.defense)) * 0.42),
        0.12,
        0.92
      );

      if (rng.chance(chanceProb)) {
        const shooter = pickAttacker(atkLineup.starters);
        const assister = rng.chance(0.72) ? pickAssister(atkLineup.starters, shooter.id) : null;
        const keeper = getKeeper(defLineup.starters);
        const isSetPiece = rng.chance(0.18);
        const isPenalty = isSetPiece && rng.chance(0.16);

        const finishSkill = shooter.attributes?.technical?.finishing ?? shooter.currentAbility;
        const gkSkill = keeper.currentAbility ?? 60;

        let xg = isPenalty
          ? 0.78
          : clamp(0.05 + rng.float(0, 0.28) + (finishSkill - defStr.defense) * 0.0014, 0.03, 0.62);
        xg = Number(xg.toFixed(3));

        const shotX = isPenalty ? 88 : Number(rng.float(68, 97).toFixed(1));
        const shotY = isPenalty ? 50 : Number(rng.float(22, 78).toFixed(1));

        stats[atkSide].shots += 1;
        stats[atkSide].xg = Number((stats[atkSide].xg + xg).toFixed(3));
        if (isSetPiece && !isPenalty) stats[atkSide].corners += 1;

        const onTargetProb = isPenalty ? 0.88 : clamp(0.42 + (finishSkill / 200) * 0.36, 0.28, 0.8);
        const onTarget = rng.chance(onTargetProb);

        let outcome = "missed";
        if (onTarget) {
          stats[atkSide].shotsOnTarget += 1;
          const goalProb = clamp(xg * (1.55 - (gkSkill - 65) * 0.0035), 0.09, 0.88);
          if (rng.chance(goalProb)) {
            outcome = "goal";
            stats[atkSide].goals += 1;
            const ps = playerStats.get(shooter.id);
            if (ps) { ps.goals += 1; ps.shots += 1; ps.rating = clamp(ps.rating + 1.1, 1, 10); }
            if (assister) {
              const ap = playerStats.get(assister.id);
              if (ap) { ap.assists += 1; ap.rating = clamp(ap.rating + 0.6, 1, 10); }
            }
            events.push({
              minute,
              period: periodLabel,
              type: isPenalty ? "penalty_goal" : "goal",
              team: atkSide,
              playerId: shooter.id,
              playerName: shooter.name,
              assistPlayerId: assister?.id || null,
              assistPlayerName: assister?.name || null,
              xg,
              x: shotX,
              y: shotY,
            });
          } else {
            outcome = "saved";
            stats[defSide].saves += 1;
            const kp = playerStats.get(keeper.id);
            if (kp) { kp.saves += 1; kp.rating = clamp(kp.rating + 0.35, 1, 10); }
            if (detailed) {
              events.push({
                minute,
                period: periodLabel,
                type: "save",
                team: defSide,
                playerId: keeper.id,
                playerName: keeper.name,
                shooterId: shooter.id,
                xg,
                x: shotX,
                y: shotY,
              });
            }
          }
        }
        shotMap.push({ minute, team: atkSide, playerId: shooter.id, x: shotX, y: shotY, xg, outcome, isSetPiece, isPenalty });
      } else if (rng.chance(0.11)) {
        // Foul / tackle / card
        const tackler = rng.pick(defLineup.starters).player;
        stats[defSide].tackles += 1;
        const tp = playerStats.get(tackler.id);
        if (tp) tp.tackles += 1;
        if (rng.chance(0.32)) {
          stats[defSide].fouls += 1;
          if (rng.chance(0.22) && tp && !tp.redCard) {
            if (tp.yellowCard) {
              tp.redCard = true;
              stats[defSide].redCards += 1;
              tp.rating = clamp(tp.rating - 1.5, 1, 10);
              events.push({ minute, period: periodLabel, type: "red_card", team: defSide, playerId: tackler.id, playerName: tackler.name });
            } else {
              tp.yellowCard = true;
              stats[defSide].yellowCards += 1;
              tp.rating = clamp(tp.rating - 0.3, 1, 10);
              events.push({ minute, period: periodLabel, type: "yellow_card", team: defSide, playerId: tackler.id, playerName: tackler.name });
            }
          }
        }
      }

      // Substitutions around 65% mark
      if (minute === Math.round(durationMinutes * 0.65) && detailed) {
        for (const [sideName, lineup] of [["home", homeLineup], ["away", awayLineup]]) {
          if (lineup.bench.length > 0 && lineup.starters.length > 1) {
            const subIn = lineup.bench[0];
            const subOut = lineup.starters[lineup.starters.length - 1].player;
            events.push({
              minute,
              period: periodLabel,
              type: "substitution",
              team: sideName,
              playerInId: subIn.id,
              playerInName: subIn.name,
              playerOutId: subOut.id,
              playerOutName: subOut.name,
            });
          }
        }
      }
    }
  }

  runPeriod(1, durationMinutes, "regular");

  // Extra time & penalty shootout for knockout draws
  let extraTimePlayed = false;
  let penalties = null;
  if (knockout && stats.home.goals === stats.away.goals) {
    extraTimePlayed = true;
    const etLen = teamSize <= 7 ? 10 : 30;
    runPeriod(durationMinutes + 1, durationMinutes + etLen, "extra_time");
    if (stats.home.goals === stats.away.goals) {
      let hp = 0, ap = 0;
      const kicks = [];
      for (let round = 1; round <= 5 || hp === ap; round++) {
        const hScored = rng.chance(0.76);
        const aScored = rng.chance(0.76);
        if (hScored) hp++;
        if (aScored) ap++;
        kicks.push({ round, homeScored: hScored, awayScored: aScored });
        if (round >= 5 && hp !== ap) break;
        if (round < 5 && Math.abs(hp - ap) > 5 - round) break;
        if (round >= 15) { hp++; break; }
      }
      penalties = { home: hp, away: ap, kicks };
      events.push({ minute: durationMinutes + etLen, period: "penalties", type: "penalty_shootout", home: hp, away: ap });
    }
  }

  const winner =
    stats.home.goals > stats.away.goals
      ? "home"
      : stats.away.goals > stats.home.goals
      ? "away"
      : penalties
      ? penalties.home > penalties.away
        ? "home"
        : "away"
      : "draw";

  // Finalize player ratings
  const ratings = Array.from(playerStats.values()).map((ps) => {
    const winBonus = ps.team === winner ? 0.4 : winner === "draw" ? 0.1 : -0.3;
    return {
      ...ps,
      rating: Number(clamp(ps.rating + winBonus + rng.float(-0.25, 0.25), 3.0, 10.0).toFixed(1)),
    };
  });

  if (state && typeof state === "object" && !matchOptions.rng) {
    state.rng = rng.snapshot();
  }

  return {
    id: matchOptions.id || `mat_${Math.floor(rng.next() * 0xffffffff).toString(16).padStart(8, "0")}`,
    date: matchOptions.date || state?.date || "2026-07-01",
    teamSize,
    durationMinutes,
    extraTimePlayed,
    homeTeam: { id: state?.academy?.id || "academy_home", name: state?.academy?.name || "Academia", formation: homeLineup.formation },
    awayTeam: { id: awayClub.id || "away", name: awayClub.name || "Opponent", formation: awayLineup.formation, isSimulatedOpponent: true },
    score: { home: stats.home.goals, away: stats.away.goals },
    penalties,
    winner,
    possession: { home: homePossession, away: awayPossession },
    stats,
    goalscorers: events.filter((e) => e.type === "goal" || e.type === "penalty_goal"),
    events,
    shotMap,
    heatMap,
    ratings,
  };
}
