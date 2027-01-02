/** Convert GROK 2 match events into a timed 3D replay. Pitch is 68 x 44 metres. */

const PITCH_LENGTH = 68;
const PITCH_WIDTH = 44;

export function pitchFromShot(x = 50, y = 50, team = "home") {
  const along = ((Number(x) || 50) / 100) * PITCH_LENGTH - PITCH_LENGTH / 2;
  const across = ((Number(y) || 50) / 100) * PITCH_WIDTH - PITCH_WIDTH / 2;
  return {
    x: team === "away" ? -along : along,
    z: across,
  };
}

export function buildReplay(matchResult = {}) {
  const events = Array.isArray(matchResult.events) ? [...matchResult.events] : [];
  for (const shot of Array.isArray(matchResult.shotMap) ? matchResult.shotMap : []) {
    if (shot?.outcome === "missed") {
      events.push({
        minute: shot.minute,
        type: "miss",
        team: shot.team,
        playerId: shot.playerId,
        x: shot.x,
        y: shot.y,
      });
    } else if (shot?.outcome === "saved") {
      const already = events.some(
        (event) => event.type === "save" && Number(event.minute) === Number(shot.minute) && event.shooterId === shot.playerId,
      );
      if (!already) {
        events.push({
          minute: shot.minute,
          type: "save",
          team: shot.team === "away" ? "home" : "away",
          playerId: shot.playerId,
          shooterId: shot.playerId,
          x: shot.x,
          y: shot.y,
        });
      }
    }
  }
  const duration = Math.max(1, Number(matchResult.durationMinutes) || 70);
  if (!events.some((event) => event.type === "kickoff")) {
    events.push({ minute: 0, type: "kickoff", team: "home", x: 50, y: 50 });
  }
  if (duration >= 40 && !events.some((event) => event.type === "halftime")) {
    events.push({ minute: duration / 2, type: "halftime", team: "home", x: 50, y: 50 });
  }
  if (!events.some((event) => event.type === "fulltime")) {
    events.push({ minute: duration, type: "fulltime", team: "home", x: 50, y: 50 });
  }
  events.sort((a, b) => (Number(a.minute) || 0) - (Number(b.minute) || 0));
  const running = { home: 0, away: 0 };
  const frames = events
    .filter((event) => event && event.type)
    .map((event, index) => {
      if (event.type === "goal" || event.type === "penalty_goal") {
        if (event.team === "away") running.away += 1;
        else running.home += 1;
      }
      const point =
        event.x != null || event.y != null
          ? pitchFromShot(event.x, event.y, event.team)
          : fallbackPoint(event);
      return {
        index,
        minute: Number(event.minute) || 0,
        t: (Number(event.minute) || 0) / duration,
        type: event.type,
        team: event.team || "home",
        playerId: event.playerId || event.shooterId || event.playerOutId || null,
        playerName: event.playerName || event.playerOutName || "",
        playerInId: event.playerInId || null,
        playerOutId: event.playerOutId || null,
        x: point.x,
        z: point.z,
        score: { home: running.home, away: running.away },
        label: describeEvent(event),
      };
    });
  return {
    id: matchResult.id || "replay",
    score: matchResult.score || { home: 0, away: 0 },
    homeName: matchResult.homeTeam?.name || "Academia",
    awayName: matchResult.awayTeam?.name || "Opponent",
    durationMinutes: duration,
    teamSize: Number(matchResult.teamSize) || 7,
    awayPlayers: (Array.isArray(matchResult.ratings) ? matchResult.ratings : [])
      .filter((row) => row.team === "away")
      .map((row) => ({ id: row.playerId, name: row.name, role: row.position || "MF" })),
    frames,
    goalCount: frames.filter((f) => f.type === "goal" || f.type === "penalty_goal").length,
  };
}

function fallbackPoint(event) {
  const team = event.team === "away" ? -1 : 1;
  if (event.type === "substitution") return { x: team * 6, z: 22 };
  if (event.type === "yellow_card" || event.type === "red_card") return { x: team * 8, z: -4 };
  if (event.type === "penalty_shootout") return { x: 28, z: 0 };
  if (event.type === "kickoff" || event.type === "halftime" || event.type === "fulltime") return { x: 0, z: 0 };
  return { x: 0, z: 0 };
}

export function describeEvent(event) {
  if (!event) return "";
  if (event.type === "goal" || event.type === "penalty_goal") {
    return `${event.minute}' GOAL ${event.playerName || ""}`.trim();
  }
  if (event.type === "save") return `${event.minute}' Save ${event.playerName || ""}`.trim();
  if (event.type === "miss") return `${event.minute}' Miss ${event.playerName || ""}`.trim();
  if (event.type === "yellow_card") return `${event.minute}' Yellow card ${event.playerName || ""}`.trim();
  if (event.type === "red_card") return `${event.minute}' Red card ${event.playerName || ""}`.trim();
  if (event.type === "substitution") {
    return `${event.minute}' Sub ${event.playerInName || ""} for ${event.playerOutName || ""}`.trim();
  }
  if (event.type === "penalty_shootout") return `Penalties ${event.home}-${event.away}`;
  if (event.type === "kickoff") return "Kick-off";
  if (event.type === "halftime") return "Half time";
  if (event.type === "fulltime") return "Full time";
  return `${event.minute || 0}' ${event.type}`;
}

export function replayPose(frame, player = {}, team = "home") {
  const type = frame?.type;
  const scoring = type === "goal" || type === "penalty_goal";
  if (scoring && frame.team === team) return "celebrate";
  const focused = Boolean(frame?.playerId && player.id === frame.playerId);
  if (focused && (scoring || type === "miss")) return "shoot";
  if (focused && type === "save") return "keeper";
  if (focused && (type === "yellow_card" || type === "red_card")) return "keeper";
  if (player.role === "GK") return "keeper";
  return "pass";
}

export function sampleReplay(replay, progress) {
  if (!replay?.frames?.length) return null;
  const t = Math.min(1, Math.max(0, progress));
  let current = replay.frames[0];
  let next = null;
  for (const frame of replay.frames) {
    if (frame.t <= t) current = frame;
    else {
      next = frame;
      break;
    }
  }
  if (!next || next.t <= current.t) return current;
  const span = next.t - current.t;
  const u = Math.min(1, Math.max(0, (t - current.t) / span));
  return {
    ...current,
    x: current.x + (next.x - current.x) * u,
    z: current.z + (next.z - current.z) * u,
  };
}
