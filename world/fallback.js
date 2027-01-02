import { getStage, listStages } from "./logic/stages.js";
import { normalizeSnapshot } from "./logic/snapshot.js";

export function createFallbackWorld(container, options = {}) {
  const root = document.createElement("div");
  root.className = "academia-world-fallback";
  root.setAttribute("role", "img");
  container.innerHTML = "";
  container.appendChild(root);
  let snapshot = normalizeSnapshot(options.snapshot || { academy: { stage: 1 } });

  function paint() {
    const stage = getStage(snapshot.academy.stage);
    root.innerHTML = `
      <div style="padding:18px;background:linear-gradient(#6ea8c9,#3f8a38);color:#102419;min-height:280px;border-radius:16px;font-family:system-ui">
        <strong>ACADEMIA campus</strong>
        <p>WebGL is unavailable, so the academy is shown as a illustrated fallback.</p>
        <h2>${stage.id}. ${stage.name}</h2>
        <p>${stage.summary}</p>
        <p>${snapshot.buildings.length} buildings · ${snapshot.players.length} players</p>
        <p>${snapshot.academy.theme} · ${snapshot.academy.location} · ${snapshot.settings.weather || "clear"} · ${Math.round(snapshot.settings.timeOfDay ?? 16)}:00</p>
        <p>Season ${snapshot.season || 1} · ${snapshot.date || "2027-01-01"}</p>
        <p>${snapshot.buildings.slice(0, 8).map((b) => b.type).join(", ")}</p>
      </div>`;
    root.setAttribute("aria-label", `${snapshot.academy.name} stage ${stage.id}: ${stage.name}`);
  }

  paint();
  options.onReady?.({ fallback: true, stages: listStages() });

  return {
    setState(next) {
      snapshot = normalizeSnapshot(next);
      paint();
    },
    setCameraMode() {},
    focusBuilding(id) {
      options.onBuildingSelect?.(id);
    },
    previewUpgrade() {},
    setConstructionMode() {},
    setTheme(theme) {
      snapshot.academy.theme = theme;
      paint();
    },
    setWeather(weather) {
      snapshot.settings.weather = weather;
      paint();
    },
    setTimeOfDay(hour) {
      snapshot.settings.timeOfDay = hour;
      paint();
    },
    setQuality() {},
    setReducedMotion() {},
    pause() {},
    resume() {},
    resize() {},
    destroy() {
      container.innerHTML = "";
    },
    beginPlacement() {},
    beginMoveSelected() {
      return false;
    },
    rotatePlacement() {},
    cancelPlacement() {},
    confirmPlacement() {
      return { ok: false, reasons: ["fallback"] };
    },
    removeSelected() {
      return { ok: false, reasons: ["fallback"] };
    },
    undoConstruction() {},
    redoConstruction() {},
    playReplay() {},
    pauseReplay() {},
    resumeReplay() {},
    setReplaySpeed() {},
    getCampusRoutine() {
      return "match";
    },
    getReplay() {
      return null;
    },
    getSnapshot() {
      return snapshot;
    },
    getActorPositions() {
      return (snapshot.players || []).map((player, i) => ({
        id: player.id,
        role: player.role,
        x: -12 + (i % 4) * 8,
        z: -8 + Math.floor(i / 4) * 7,
      }));
    },
    setCoachInput() {},
    blowWhistle() {
      return null;
    },
    getCoachState() {
      return { x: 14, z: 78, yaw: Math.PI, moving: false, nearPitch: false };
    },
    setFollowZoom() {
      return 11;
    },
    setBuildMode() {
      return false;
    },
    getBuildMode() {
      return false;
    },
    setStaffRoster(staff = []) {
      snapshot.staff = Array.isArray(staff) ? staff : [];
      paint();
      return snapshot.staff;
    },
    getOpenWorldPlots() {
      return [];
    },
    setCollectibles() {
      return [];
    },
  };
}

export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}
