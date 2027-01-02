import { createWorld, listStages } from "./index.js";
import { getStage } from "./logic/stages.js";
import { createMockSnapshot } from "./mock/simulation-mock.js";
import { placeableCatalog } from "./logic/placement.js";
import { createLiveAcademy, simulateAcademyMatch, advanceLiveAcademy, applyLiveAction, refreshLiveAcademy } from "./logic/sim-bridge.js";
import { mountTycoonHud, panelHtml } from "./hud.js";
import { ACADEMY_SITES, getSite, dirtStartSnapshot } from "./logic/sites.js";
import { hireCandidates, applyHireView, applyFireView } from "./logic/staff-view.js";

const viewport = document.querySelector("#viewport");
const stageInput = document.querySelector("#stage");
const stageName = document.querySelector("#stageName");
const status = document.querySelector("#status");
const events = document.querySelector("#events");
const cameras = document.querySelector("#cameras");
const stages = listStages();
const placeType = document.querySelector("#placeType");
let liveAcademy = null;
let replaySpeed = 1;
let drills = 0;

function persistLayout() {
  const snap = world.getSnapshot?.();
  if (!snap?.buildings?.length) return;
  try {
    localStorage.setItem(
      "academia-world-demo-layout",
      JSON.stringify({
        stage: snap.academy?.stage,
        theme: snap.academy?.theme,
        location: snap.academy?.location,
        buildings: snap.buildings,
      }),
    );
  } catch {}
}

function log(message) {
  const item = document.createElement("li");
  item.textContent = message;
  events.prepend(item);
}

function liveWorldState(live) {
  if (!live?.state) return live?.snapshot;
  return {
    ...live.state,
    settings: {
      timeOfDay: Number(document.querySelector("#hour").value),
      weather: document.querySelector("#weather").value,
      quality: document.querySelector("#quality").value,
    },
  };
}

function liveAcademyOptions() {
  const construction = document.querySelector("#construction").value;
  const west = document.querySelector("#construction").dataset.assisted === "west";
  return {
    stage: Number(stageInput.value),
    theme: document.querySelector("#theme").value,
    location: document.querySelector("#location").value,
    layout: construction === "assisted" && west ? "assisted-west" : "automatic",
    constructionMode: construction,
  };
}

function snapshotFor(stage) {
  return createMockSnapshot({
    academy: {
      stage: Number(stage),
      name: "Trondheim",
      theme: document.querySelector("#theme").value,
      location: document.querySelector("#location").value,
    },
    settings: {
      timeOfDay: Number(document.querySelector("#hour").value),
      weather: document.querySelector("#weather").value,
      quality: document.querySelector("#quality").value,
    },
  });
}

placeableCatalog().forEach((item) => {
  const option = document.createElement("option");
  option.value = item.type;
  option.textContent = item.label;
  placeType.appendChild(option);
  document.querySelector("#buildPlaceType")?.appendChild(option.cloneNode(true));
});
document.body.classList.add("play-mode");

const savedLayout = (() => {
  try {
    return JSON.parse(localStorage.getItem("academia-world-demo-layout") || "null");
  } catch {
    return null;
  }
})();
if (savedLayout?.stage) {
  stageInput.value = String(savedLayout.stage);
  const info = stages[Number(savedLayout.stage) - 1];
  if (info) stageName.textContent = `${info.id}. ${info.name}`;
}
if (savedLayout?.theme) document.querySelector("#theme").value = savedLayout.theme;
if (savedLayout?.location) document.querySelector("#location").value = savedLayout.location;
const world = await createWorld(viewport, {
  playable: new URLSearchParams(location.search).get("fallback") !== "1",
  siteId: "trondheim",
  forceFallback: new URLSearchParams(location.search).get("fallback") === "1",
  snapshot: savedLayout?.buildings?.length
    ? { ...snapshotFor(savedLayout.stage || 1), buildings: savedLayout.buildings, academy: { ...snapshotFor(savedLayout.stage || 1).academy, stage: savedLayout.stage || 1, theme: savedLayout.theme || "scandinavian", location: savedLayout.location || "rural-trondheim" } }
    : snapshotFor(1),
  onReady(info) {
    status.textContent = info.fallback
      ? "Fallback renderer active"
      : `World ready · quality ${info.quality}`;
  },
  onError(error) {
    status.textContent = error.message;
    log(`Error: ${error.message}`);
  },
  onBuildingSelect(id, building) {
    const inspect = document.querySelector("#inspect");
    if (inspect && building) {
      inspect.textContent = `${building.type} · ${building.id} · ${Math.round(building.x)}, ${Math.round(building.z)} · rot ${building.rotation || 0}°`;
    }
    log(`Building selected: ${id}`);
  },
  onPlayerSelect(id) {
    const snap = world.getSnapshot?.();
    const player = snap?.players?.find((p) => p.id === id);
    const inspect = document.querySelector("#inspect");
    if (inspect) inspect.textContent = player ? `${player.name} · ${player.role}` : `Player ${id}`;
    log(`Player selected: ${id}`);
  },
  onUpgradeRequest(request) {
    const cost = request?.cost != null ? ` · €${Number(request.cost).toLocaleString("en-GB")}` : "";
    log(`Upgrade request: ${request?.upgradeId || request}${cost}`);
  },
  onCollect(item) {
    if (!liveAcademy?.api?.collectItem) {
      log(`Collected ${item.kind}`);
      return;
    }
    const applied = applyLiveAction(liveAcademy, "collectItem", item.id);
    liveAcademy = applied.live;
    syncLiveWorld();
    log(applied.result?.ok ? `Collected ${item.kind}` : `Collect failed: ${applied.result?.reason}`);
  },
  onTrainingBoost(boost) {
    if (!liveAcademy?.api?.boostTrainingTimer) {
      drills += 1;
      refreshHud();
      log(`Training boost ${boost.seconds}s`);
      return;
    }
    const applied = applyLiveAction(liveAcademy, "boostTrainingTimer", { seconds: 30, source: boost.source || "whistle" });
    liveAcademy = applied.live;
    refreshHud();
    log(applied.result?.ok ? `Training boost ${boost.seconds}s` : `Boost failed: ${applied.result?.reason}`);
  },
  onIdleTick(dt) {
    if (!liveAcademy?.api?.tickIdleTimers || !liveAcademy.state) return;
    liveAcademy.api.tickIdleTimers(liveAcademy.state, dt);
  },
  onPlacementRequest(building) {
    const snap = world.getSnapshot?.();
    persistLayout();
    log(`Placement request: ${building.id}`);
  },
  onPlacementPreview(preview) {
    const status = document.querySelector("#placeStatus");
    if (!status) return;
    if (!preview) {
      status.textContent = "Custom mode: select a building, then Move, Rotate or Remove. R rotates, Esc cancels.";
      return;
    }
    status.textContent = preview.ok
      ? "Plot is free. Click to confirm, R to rotate, Esc to cancel."
      : `Blocked: ${preview.reasons.join(", ")}`;
  },
  onReplayEnd(replay) {
    const hud = document.querySelector("#hud");
    if (!hud || !replay) return;
    hud.hidden = false;
    hud.textContent = `${replay.homeName} ${replay.score.home}–${replay.score.away} ${replay.awayName} · Full time`;
    log("Replay finished");
  },
  onReplayFrame(frame, replay) {
    const hud = document.querySelector("#hud");
    if (!hud) return;
    hud.hidden = false;
    const score = frame.score || replay.score;
    hud.textContent = `${replay.homeName} ${score.home}–${score.away} ${replay.awayName} · ${Math.round(frame.minute)}' · ${frame.label}`;
  },
});

["orbit", "aerial", "ground", "firstPerson", "thirdPerson", "cinematic"].forEach((mode) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = mode;
  button.addEventListener("click", () => world.setCameraMode(mode));
  cameras.appendChild(button);
});

stageInput.addEventListener("input", () => {
  const stage = Number(stageInput.value);
  const info = stages[stage - 1];
  stageName.textContent = `${info.id}. ${info.name}`;
  world.setState(snapshotFor(stage));
  showSeason();
  const hourInput = document.querySelector("#hour");
  if (getStage(stage).lighting === "night-city" && document.body.classList.contains("debug-open")) {
    hourInput.value = "21";
    world.setTimeOfDay(21);
    showRoutine();
  } else if (hourInput.value === "21") {
    hourInput.value = "16.5";
    world.setTimeOfDay(16.5);
    showRoutine();
  }
  log(`Stage ${info.id}: ${info.summary}`);
});
document.querySelector("#night").addEventListener("click", () => {
  document.querySelector("#hour").value = "21";
  world.setTimeOfDay(21);
  world.setCameraMode("cinematic");
  showRoutine();
  log("Night match lighting");
});

function showSeason() {
  const snap = world.getSnapshot?.();
  const el = document.querySelector("#seasonLine");
  if (!el || !snap) return;
  el.textContent = `Season ${snap.season || 1} · ${snap.date || "2027-01-01"} · ${snap.players?.length || 0} players`;
}
showSeason();

function showRoutine() {
  const weather = document.querySelector("#weather").value;
  const routine = world.getCampusRoutine?.() || "match";
  const labels = {
    fitness: "Morning fitness on the cones",
    tactics: "Afternoon tactics boards and rondos",
    match: "Match practice on the main pitch",
    evening: "Evening recovery around the clubhouse",
  };
  const el = document.querySelector("#routine");
  if (!el) return;
  el.textContent =
    weather === "rain" || weather === "snow"
      ? "Wet-weather session moved indoors"
      : labels[routine] || routine;
}
showRoutine();
document.querySelector("#hour").addEventListener("input", (e) => {
  world.setTimeOfDay(e.target.value);
  showRoutine();
});
document.querySelector("#weather").addEventListener("change", (e) => {
  world.setWeather(e.target.value);
  showRoutine();
});
document.querySelector("#quality").addEventListener("change", (e) => world.setQuality(e.target.value));
document.querySelector("#lowPower").addEventListener("change", (e) => {
  world.setQuality(e.target.checked ? "low" : document.querySelector("#quality").value);
  log(e.target.checked ? "Low-power rendering" : "Quality restored");
});
document.querySelector("#reducedMotion").addEventListener("change", (e) => {
  world.setReducedMotion?.(e.target.checked);
  log(e.target.checked ? "Reduced motion on" : "Reduced motion off");
});

function drawMinimap() {
  const canvas = document.querySelector("#minimap");
  const snap = world.getSnapshot?.();
  if (!canvas || !snap) return;
  const ctx = canvas.getContext("2d");
  const radius = snap.stageInfo?.landRadius || 120;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#18382c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#2f8a34";
  ctx.fillRect(48, 52, 44, 28);
  for (const building of snap.buildings || []) {
    const x = 70 + (building.x / radius) * 60;
    const y = 70 + (building.z / radius) * 60;
    ctx.fillStyle = String(building.type).startsWith("pitch") || building.type === "stadium" ? "#c1f870" : "#d9dde0";
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  const live = world.getActorPositions?.() || [];
  const dots = live.length ? live : (snap.players || []).slice(0, 11).map((player, i) => ({
    role: player.role,
    x: -12 + (i % 4) * 8,
    z: -8 + Math.floor(i / 4) * 7,
  }));
  dots.slice(0, 22).forEach((player) => {
    const x = 70 + (player.x / radius) * 60;
    const y = 70 + (player.z / radius) * 60;
    ctx.fillStyle = player.role === "GK" ? "#f0c14a" : player.team === "away" ? "#c44536" : "#f4f7f2";
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  });
}
setInterval(drawMinimap, 500);
drawMinimap();
document.querySelector("#theme").addEventListener("change", (e) => world.setTheme(e.target.value));
document.querySelector("#location").addEventListener("change", async () => {
  const { resolveLook } = await import("./logic/themes.js");
  const look = resolveLook(document.querySelector("#theme").value, document.querySelector("#location").value);
  document.querySelector("#weather").value = look.weatherBias || "clear";
  world.setState(snapshotFor(stageInput.value));
  world.setWeather(look.weatherBias || "clear");
  log(`Location weather: ${look.weatherBias}`);
});
document.querySelector("#construction").addEventListener("change", (e) => {
  world.setConstructionMode(e.target.value);
  if (e.target.value === "assisted") {
    const west = document.querySelector("#construction").dataset.assisted !== "west";
    document.querySelector("#construction").dataset.assisted = west ? "west" : "east";
    world.setState(createMockSnapshot({ academy: { stage: Number(stageInput.value), layout: west ? "assisted-west" : "automatic", theme: document.querySelector("#theme").value, location: document.querySelector("#location").value } }));
    log(west ? "Assisted layout: clubhouse moved to the west terrace" : "Assisted layout: clubhouse restored to the east terrace");
  } else if (e.target.value === "automatic") {
    world.setState(snapshotFor(stageInput.value));
    log("Automatic layout restored");
  }
});
document.querySelector("#startPlace").addEventListener("click", () => {
  world.setConstructionMode("custom");
  document.querySelector("#construction").value = "custom";
  world.beginPlacement?.(placeType.value);
  const status = document.querySelector("#placeStatus");
  if (status) status.textContent = `Placing ${placeType.value}. Click a free plot, R to rotate, Esc to cancel.`;
  log(`Placing ${placeType.value}. Click the campus to confirm.`);
});
document.querySelector("#moveBuild").addEventListener("click", () => {
  const started = world.beginMoveSelected?.();
  const status = document.querySelector("#placeStatus");
  if (status) status.textContent = started ? "Moving the selected building. Click the campus to confirm." : "Select a building first.";
  log(started ? "Move started" : "Select a building first");
});
document.querySelector("#rotatePlace").addEventListener("click", () => {
  const result = world.rotatePlacement?.(90);
  const status = document.querySelector("#placeStatus");
  if (result && typeof result === "object") {
    if (result.ok) {
      persistLayout();
      if (status) status.textContent = "Rotated the selected building.";
      log("Rotated selected building");
    } else if (status) {
      status.textContent = result.reasons?.includes("protected")
        ? "The pitch and stadium stay in place"
        : "Select a building first.";
    }
  } else if (status && result == null) {
    status.textContent = "Select a building first.";
    log("Select a building first");
  }
});
document.querySelector("#confirmPlace").addEventListener("click", () => {
  const result = world.confirmPlacement?.();
  const status = document.querySelector("#placeStatus");
  if (result?.ok) {
    persistLayout();
    if (status) status.textContent = "Custom mode: select a building, then Move, Rotate or Remove. R rotates, Esc cancels.";
    log(`Confirmed ${result.building?.type || "building"}`);
  } else if (status) {
    status.textContent = result?.reasons?.includes("inactive")
      ? "Start Place or Move before confirming."
      : `Blocked: ${(result?.reasons || ["unknown"]).join(", ")}`;
  }
});
document.querySelector("#cancelPlace").addEventListener("click", () => world.cancelPlacement?.());
document.querySelector("#removeBuild").addEventListener("click", () => {
  const result = world.removeSelected?.();
  if (result?.ok) persistLayout();
  log(result?.ok ? "Building removed" : result?.reasons?.includes("protected") ? "The pitch and stadium stay in place" : "Select a building first");
});
document.querySelector("#undoBuild").addEventListener("click", () => {
  world.undoConstruction?.();
  persistLayout();
  log("Undo");
});
document.querySelector("#redoBuild").addEventListener("click", () => {
  world.redoConstruction?.();
  persistLayout();
  log("Redo");
});
document.querySelector("#loadSim").addEventListener("click", async () => {
  liveAcademy = await createLiveAcademy(liveAcademyOptions());
  world.setState(liveWorldState(liveAcademy));
  world.setConstructionMode(liveAcademy.snapshot.academy.constructionMode || "automatic");
  showSeason();
  log(`Loaded ${liveAcademy.source} academy with ${liveAcademy.snapshot.players.length} players`);
});
document.querySelector("#advanceWeek")?.addEventListener("click", async () => {
  if (!liveAcademy) liveAcademy = await createLiveAcademy(liveAcademyOptions());
  liveAcademy = await advanceLiveAcademy(liveAcademy, "week");
  world.setState(liveWorldState(liveAcademy));
  showSeason();
  log(`Advanced to ${liveAcademy.snapshot.date} · season ${liveAcademy.snapshot.season}`);
});
document.querySelector("#playMatch").addEventListener("click", async () => {
  if (!liveAcademy) {
    liveAcademy = await createLiveAcademy(liveAcademyOptions());
    world.setState(liveWorldState(liveAcademy));
  }
  const played = await simulateAcademyMatch(liveAcademy);
  const hourNow = Number(document.querySelector("#hour").value);
  if (hourNow < 19 && hourNow >= 7) {
    document.querySelector("#hour").value = "16.5";
    world.setTimeOfDay(16.5);
  } else {
    world.setTimeOfDay(hourNow);
  }
  world.setCameraMode("cinematic");
  showRoutine();
  world.playReplay?.(played.replay);
  const placeStatus = document.querySelector("#placeStatus");
  if (placeStatus) placeStatus.textContent = "Custom mode: select a building, then Move, Rotate or Remove. R rotates, Esc cancels.";
  document.querySelector("#scoreline").textContent =
    `${played.replay.homeName} ${played.replay.score.home}–${played.replay.score.away} ${played.replay.awayName} · ${played.source}`;
  played.replay.frames.slice(0, 8).forEach((frame) => log(frame.label));
});
document.querySelector("#pauseReplay").addEventListener("click", () => {
  world.pauseReplay?.();
  const hud = document.querySelector("#hud");
  if (hud && !hud.hidden && !/paused/.test(hud.textContent)) hud.textContent = `${hud.textContent} · paused`;
  log("Replay paused");
});
document.querySelector("#resumeReplay").addEventListener("click", () => {
  world.resumeReplay?.();
  log("Replay resumed");
});
document.querySelector("#fastReplay").addEventListener("click", () => {
  replaySpeed = replaySpeed === 2 ? 1 : 2;
  const speed = world.setReplaySpeed?.(replaySpeed) || replaySpeed;
  document.querySelector("#fastReplay").textContent = speed === 2 ? "1x speed" : "2x speed";
  log(`Replay speed ${speed}x`);
});
document.querySelector("#exportLayout").addEventListener("click", () => {
  const snap = world.getSnapshot?.();
  const payload = {
    stage: snap?.academy?.stage,
    theme: snap?.academy?.theme,
    location: snap?.academy?.location,
    buildings: snap?.buildings || [],
  };
  document.querySelector("#layoutJson").value = JSON.stringify(payload, null, 2);
  log("Layout exported");
});
document.querySelector("#clearLayout").addEventListener("click", () => {
  try {
    localStorage.removeItem("academia-world-demo-layout");
  } catch {}
  document.querySelector("#layoutJson").value = "";
  world.setState(snapshotFor(stageInput.value));
  log("Saved layout cleared");
});
document.querySelector("#importLayout").addEventListener("click", () => {
  try {
    const payload = JSON.parse(document.querySelector("#layoutJson").value || "{}");
    if (!Array.isArray(payload.buildings) || !payload.buildings.length) throw new Error("Layout needs buildings");
    const snap = world.getSnapshot?.() || snapshotFor(stageInput.value);
    world.setState({
      ...snap,
      academy: { ...snap.academy, stage: payload.stage || snap.academy.stage, theme: payload.theme || snap.academy.theme, location: payload.location || snap.academy.location },
      buildings: payload.buildings,
    });
    if (payload.stage) {
      stageInput.value = String(payload.stage);
      const info = stages[Number(payload.stage) - 1];
      if (info) stageName.textContent = `${info.id}. ${info.name}`;
    }
    if (payload.theme) document.querySelector("#theme").value = payload.theme;
    if (payload.location) document.querySelector("#location").value = payload.location;
    persistLayout();
    showSeason();
    log(`Imported ${payload.buildings.length} buildings`);
  } catch (error) {
    log(`Import failed: ${error.message}`);
  }
});
window.addEventListener("keydown", (event) => {
  if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
    event.preventDefault();
    world.undoConstruction?.();
    persistLayout();
    log("Undo");
  }
  if ((event.ctrlKey || event.metaKey) && (event.key.toLowerCase() === "y" || (event.shiftKey && event.key.toLowerCase() === "z"))) {
    event.preventDefault();
    world.redoConstruction?.();
    persistLayout();
    log("Redo");
  }
  if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    document.querySelector("#removeBuild")?.click();
  }
  if (event.key === " " || event.key === "Spacebar") {
    event.preventDefault();
    const hud = document.querySelector("#hud");
    if (hud && /paused/.test(hud.textContent)) document.querySelector("#resumeReplay")?.click();
    else document.querySelector("#pauseReplay")?.click();
  }
});
document.querySelector("#resetCam").addEventListener("click", () => world.resetCamera?.());
document.querySelector("#cinematic").addEventListener("click", () => world.setCameraMode("cinematic"));
let staffView = [];
let candidates = hireCandidates(20260701);
const hud = mountTycoonHud(viewport, {
  onStick(stick) {
    world.setCoachInput?.(stick);
  },
  onWhistle() {
    const boost = world.blowWhistle?.();
    log(boost ? "Whistle training boost" : "Walk onto the training pitch to whistle");
  },
  onBuildToggle() {
    const building = !world.getBuildMode?.();
    world.setBuildMode?.(building);
    hud.setBuildLabel(building);
    document.querySelector("#buildBar").hidden = !building;
    log(building ? "Build mode: aerial camera" : "Walk mode: follow camera");
  },
  onPanel(kind, body) {
    const state = liveAcademy?.state;
    body.innerHTML = panelHtml(kind, liveAcademy, {
      staff: state?.staff || staffView,
      candidates: state?.staffMarket || candidates,
      sites: liveAcademy?.api?.listAcademySites ? liveAcademy.api.listAcademySites(state) : ACADEMY_SITES,
      missions: state?.scoutMissions || [],
      quests: liveAcademy?.api?.getQuests ? liveAcademy.api.getQuests(state) : state?.quests || [],
      openCountries: ["ES", "BR", "JP", "GB", "US"],
      stage: state?.academy?.stage || Number(stageInput.value),
      cost: Math.round(25000 * 1.28 ** ((state?.academy?.stage || Number(stageInput.value)) - 1)),
    });
    body.querySelectorAll("[data-hire]").forEach((button) => {
      button.addEventListener("click", () => {
        const applied = applyLiveAction(liveAcademy, "hireStaff", button.dataset.hire);
        liveAcademy = applied.live || liveAcademy;
        syncLiveWorld();
        log(applied.result?.ok ? `Hired ${applied.result.staff?.name}` : `Hire failed: ${applied.result?.reason}`);
        hud.root.querySelector("[data-panel='staff']")?.click();
      });
    });
    body.querySelectorAll("[data-fire]").forEach((button) => {
      button.addEventListener("click", () => {
        const applied = applyLiveAction(liveAcademy, "fireStaff", button.dataset.fire);
        liveAcademy = applied.live || liveAcademy;
        syncLiveWorld();
        log(applied.result?.ok ? `Fired ${applied.result.name}` : `Fire failed: ${applied.result?.reason}`);
        hud.root.querySelector("[data-panel='staff']")?.click();
      });
    });
    body.querySelector("[data-scout-start]")?.addEventListener("click", () => {
      const applied = applyLiveAction(liveAcademy, "startScoutMission", { durationWeeks: 2 });
      liveAcademy = applied.live || liveAcademy;
      syncLiveWorld();
      log(applied.result?.ok ? "Scout mission started" : `Scout failed: ${applied.result?.reason}`);
      hud.root.querySelector("[data-panel='scout']")?.click();
    });
    body.querySelectorAll("[data-claim-mission]").forEach((button) => {
      button.addEventListener("click", () => {
        const applied = applyLiveAction(liveAcademy, "claimScoutMission", button.dataset.claimMission);
        liveAcademy = applied.live || liveAcademy;
        syncLiveWorld();
        log(applied.result?.ok ? "Scout mission claimed" : `Claim failed: ${applied.result?.reason}`);
        hud.root.querySelector("[data-panel='scout']")?.click();
      });
    });
    body.querySelectorAll("[data-claim-quest]").forEach((button) => {
      button.addEventListener("click", () => {
        const applied = applyLiveAction(liveAcademy, "claimQuestReward", button.dataset.claimQuest);
        liveAcademy = applied.live || liveAcademy;
        refreshHud();
        log(applied.result?.ok ? "Quest reward claimed" : `Quest failed: ${applied.result?.reason}`);
        hud.root.querySelector("[data-panel='quests']")?.click();
      });
    });
    body.querySelectorAll("[data-open]").forEach((button) => {
      button.addEventListener("click", () => {
        const applied = applyLiveAction(liveAcademy, "openAcademySite", { country: button.dataset.open, activate: true });
        liveAcademy = applied.live || liveAcademy;
        syncLiveWorld();
        log(applied.result?.ok ? `Opened ${applied.result.site?.name}` : `Open site failed: ${applied.result?.reason}`);
        hud.root.querySelector("[data-panel='travel']")?.click();
      });
    });
    body.querySelector("[data-upgrade]")?.addEventListener("click", () => {
      const next = Math.min(25, Number(stageInput.value) + 1);
      stageInput.value = String(next);
      stageInput.dispatchEvent(new Event("input"));
      world.previewUpgrade({ stage: next, fromStage: next - 1, upgradeId: `stage-${next}` });
    });
    body.querySelectorAll("[data-site]").forEach((button) => {
      button.addEventListener("click", () => {
        if (liveAcademy?.api?.switchActiveSite) {
          const applied = applyLiveAction(liveAcademy, "switchActiveSite", button.dataset.site);
          liveAcademy = applied.live || liveAcademy;
          syncLiveWorld();
          log(applied.result?.ok ? `Travelled to ${applied.result.site?.name}` : `Travel failed: ${applied.result?.reason}`);
          return;
        }
        const site = getSite(button.dataset.site);
        world.setState({ ...dirtStartSnapshot(site.id), staff: staffView, players: liveAcademy?.snapshot?.players || [] });
        log(`Travelled to ${site.name}`);
      });
    });
  },
});

function refreshHud() {
  const state = liveAcademy?.state;
  const snap = world.getSnapshot?.();
  const quests = liveAcademy?.api?.getQuests && state ? liveAcademy.api.getQuests(state) : state?.quests || [];
  const quest = quests.find((item) => !item.claimed) || quests[0];
  const timer = state?.idle?.trainingTimers?.[state.activeSiteId];
  hud.setStats({
    reputation: state?.academy?.reputation ?? 22,
    players: snap?.players?.length || 0,
    capacity: state?.academy?.capacity ?? 18,
    efficiency: Math.round(40 + (state?.facilities?.trainingQuality || 34) * 0.5),
    moneyLabel: `€${Number(state?.finances?.balance ?? 8000).toLocaleString("en-GB")}`,
  });
  hud.setQuest({
    title: quest?.title || "Train the first team",
    progress: quest ? `${quest.progress}/${quest.target}` : `${Math.min(8, drills)}/8 drills`,
    reward: quest ? `Reward · €${quest.reward?.cash || 0}` : "Reward · gift box",
    timer: timer ? `${Math.ceil(timer.remainingSeconds)}s` : "04:00",
  });
}

function syncLiveWorld() {
  if (!liveAcademy?.state) return;
  liveAcademy = refreshLiveAcademy(liveAcademy);
  const siteStaff = (liveAcademy.state.staff || []).filter(
    (member) => !liveAcademy.state.activeSiteId || member.siteId === liveAcademy.state.activeSiteId,
  );
  staffView = siteStaff;
  world.setState(liveWorldState(liveAcademy));
  world.setStaffRoster?.(siteStaff);
  world.setCollectibles?.(liveAcademy.state.idle?.collectibles || []);
  if (liveAcademy.state.academy?.theme) document.querySelector("#theme").value = liveAcademy.snapshot.academy.theme;
  if (liveAcademy.state.academy?.location) document.querySelector("#location").value = liveAcademy.snapshot.academy.location;
  stageInput.value = String(liveAcademy.snapshot.academy.stage || 1);
  refreshHud();
}

document.querySelector("#debugToggle").addEventListener("click", () => {
  document.body.classList.toggle("debug-open");
});
document.querySelector("#buildModeSelect").addEventListener("change", (event) => {
  document.querySelector("#construction").value = event.target.value;
  document.querySelector("#construction").dispatchEvent(new Event("change"));
  document.querySelector("#buildStatus").textContent =
    event.target.value === "custom"
      ? "Custom build: place, move and rotate buildings, paths and lamps."
      : "Auto professional layout is active.";
});
document.querySelector("#buildPlace").addEventListener("click", () => {
  document.querySelector("#placeType").value = document.querySelector("#buildPlaceType").value;
  document.querySelector("#startPlace").click();
});
document.querySelector("#buildMove").addEventListener("click", () => document.querySelector("#moveBuild").click());
document.querySelector("#buildRotate").addEventListener("click", () => document.querySelector("#rotatePlace").click());
document.querySelector("#buildConfirm").addEventListener("click", () => document.querySelector("#confirmPlace").click());
document.querySelector("#buildCancel").addEventListener("click", () => document.querySelector("#cancelPlace").click());
document.querySelector("#buildRemove").addEventListener("click", () => document.querySelector("#removeBuild").click());
document.querySelector("#buildUndo").addEventListener("click", () => document.querySelector("#undoBuild").click());
document.querySelector("#buildRedo").addEventListener("click", () => document.querySelector("#redoBuild").click());
document.querySelector("#buildAuto").addEventListener("click", () => {
  document.querySelector("#construction").value = "automatic";
  document.querySelector("#construction").dispatchEvent(new Event("change"));
  document.querySelector("#buildModeSelect").value = "automatic";
});

liveAcademy = await createLiveAcademy({
  stage: 1,
  theme: document.querySelector("#theme").value,
  location: document.querySelector("#location").value,
});
syncLiveWorld();
setInterval(refreshHud, 1000);

document.querySelector("#upgrade").addEventListener("click", () => {
  const next = Math.min(25, Number(stageInput.value) + 1);
  stageInput.value = String(next);
  stageInput.dispatchEvent(new Event("input"));
  world.previewUpgrade({ stage: next, upgradeId: `stage-${next}` });
});
