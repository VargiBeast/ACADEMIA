import { CAMERA_MODES, CONSTRUCTION_MODES } from "./logic/constants.js";
import { resolveQuality } from "./logic/quality.js";
import { normalizeSnapshot } from "./logic/snapshot.js";
import { getStage } from "./logic/stages.js";
import { createConstructionState, previewPlacement, commitPlacement, undo, autoPaths } from "./logic/construction.js";
import { createTextureFactory } from "./render/textures.js";
import { createSky } from "./render/sky.js";
import { createTerrain, createPath } from "./render/terrain.js";
import { createVegetation } from "./render/vegetation.js";
import { createBuildingMesh, createSelectionHalo } from "./render/buildings.js";
import { createFootballer, createBall, animateFootballer, placeDrill } from "./render/characters.js";
import { createWeather } from "./render/weather.js";
import { createLighting } from "./render/lighting.js";
import { createCameraController } from "./render/camera-controller.js";
import { resolveLook } from "./logic/themes.js";

function hintsFromWindow() {
  return {
    mobile: /Mobi|Android|iPhone/i.test(navigator.userAgent),
    deviceMemory: navigator.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
    lowPower: false,
  };
}

export async function createRuntime(THREE, container, options = {}) {
  const reducedMotion =
    options.reducedMotion ?? window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  let qualityInfo = resolveQuality(options.quality || "auto", {
    ...hintsFromWindow(),
    lowPower: options.lowPower,
  });
  let snapshot = normalizeSnapshot(options.snapshot || {});
  let paused = false;
  let disposed = false;
  let hour = options.timeOfDay ?? snapshot.settings.timeOfDay ?? 16.5;
  let weatherName = options.weather ?? snapshot.settings.weather ?? "clear";
  let theme = snapshot.academy.theme;
  let construction = createConstructionState(snapshot.buildings);

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;";
  canvas.setAttribute("aria-label", "Interactive 3D academy");
  container.innerHTML = "";
  container.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: qualityInfo.preset.antialias,
    alpha: false,
    powerPreference: options.lowPower ? "low-power" : "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualityInfo.preset.pixelRatio));
  renderer.shadowMap.enabled = qualityInfo.preset.shadows;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#c9d7c4", 90, 280);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 800);
  const textures = createTextureFactory(THREE);
  const sky = createSky(THREE, scene);
  const lighting = createLighting(THREE, scene, qualityInfo.preset);
  let look = resolveLook(snapshot.academy.theme, snapshot.academy.location);
  let terrain = createTerrain(THREE, textures, snapshot.stageInfo.landRadius, look);
  scene.add(terrain.group);
  let vegetation = createVegetation(
    THREE,
    qualityInfo.preset.treeCount,
    snapshot.stageInfo.landRadius,
    reducedMotion,
  );
  scene.add(vegetation.group);
  const weather = createWeather(THREE, qualityInfo.preset.weatherParticles);
  scene.add(weather.points);
  const halo = createSelectionHalo(THREE);
  scene.add(halo);

  const campus = new THREE.Group();
  campus.name = "campus";
  scene.add(campus);
  const actors = [];
  const ball = createBall(THREE);
  scene.add(ball);

  const controls = createCameraController(THREE, camera, canvas, () => snapshot.buildings);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function resize() {
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 480;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function clearCampus() {
    while (campus.children.length) {
      const child = campus.children.pop();
      child.traverse?.((obj) => {
        obj.geometry?.dispose?.();
      });
    }
    actors.forEach((actor) => scene.remove(actor.group));
    actors.splice(0, actors.length);
  }

  function rebuild() {
    clearCampus();
    const stage = getStage(snapshot.academy.stage);
    snapshot.stageInfo = stage;
    terrain.setRadius(stage.landRadius);
    const night = hour < 6.5 || hour > 19.4 || stage.lighting !== "day";
    for (const building of snapshot.buildings) {
      campus.add(
        createBuildingMesh(THREE, building, {
          textures,
          pitchKind: stage.pitch,
          night: night && stage.id >= 6,
          stage: stage.id,
        }),
      );
    }
    for (const path of autoPaths(snapshot.buildings)) {
      campus.add(createPath(THREE, path.points, textures));
    }
    const lod = qualityInfo.resolved === "low" ? "low" : "high";
    snapshot.players.slice(0, Math.max(4, stage.activity)).forEach((player) => {
      const actor = createFootballer(THREE, player, lod);
      actors.push(actor);
      scene.add(actor.group);
    });
    look = resolveLook(snapshot.academy.theme, snapshot.academy.location);
    sky.setHour(hour, weatherName);
    lighting.setHour(hour, stage.id >= 6);
    weather.setWeather(weatherName);
    scene.fog.color.set(hour < 6.5 || hour > 19.4 ? "#1a2740" : "#c9d7c4");
    snapshot.staff.slice(0, 5).forEach((member, i) => {
      const actor = createFootballer(
        THREE,
        {
          id: member.id,
          name: member.name,
          role: "STAFF",
          kit: { shirt: "#d9dde0", shorts: "#1b2c24", socks: "#f4f7f2" },
        },
        lod,
      );
      actor.group.position.set(48 + i * 2.2, 0, 22);
      actors.push(actor);
      scene.add(actor.group);
    });
  }

  function pick(event) {
    if (controls.wasDrag()) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(campus.children, true);
    const buildingHit = hits.find((h) => h.object.userData.buildingId);
    if (buildingHit) {
      const id = buildingHit.object.userData.buildingId;
      const building = snapshot.buildings.find((b) => b.id === id);
      if (building) {
        halo.visible = true;
        halo.position.set(building.x, 0.12, building.z);
        controls.focus(building);
        options.onBuildingSelect?.(id, building);
      }
      return;
    }
    const playerHits = raycaster.intersectObjects(
      actors.map((a) => a.group),
      true,
    );
    if (playerHits[0]) {
      let obj = playerHits[0].object;
      while (obj && !obj.userData.playerId) obj = obj.parent;
      if (obj?.userData.playerId) options.onPlayerSelect?.(obj.userData.playerId);
    }
  }

  canvas.addEventListener("pointerup", pick);
  window.addEventListener("resize", resize);
  const onVisibility = () => {
    paused = document.hidden;
  };
  document.addEventListener("visibilitychange", onVisibility);
  resize();
  rebuild();
  controls.applyMode(options.cameraMode || "orbit");

  const clock = new THREE.Clock();
  let raf = 0;
  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (paused) return;
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    controls.update(dt, reducedMotion);
    sky.update(dt, reducedMotion);
    vegetation.update(dt);
    weather.update(dt, reducedMotion);
    placeDrill(actors, ball, reducedMotion ? 0 : t);
    actors.forEach((actor) => animateFootballer(actor, t, reducedMotion));
    renderer.render(scene, camera);
  }
  frame();
  options.onReady?.({ fallback: false, quality: qualityInfo.resolved });

  const api = {
    setState(next) {
      snapshot = normalizeSnapshot(next);
      construction = createConstructionState(snapshot.buildings);
      theme = snapshot.academy.theme;
      rebuild();
    },
    setCameraMode(mode) {
      if (CAMERA_MODES.includes(mode)) controls.applyMode(mode);
    },
    focusBuilding(buildingId) {
      const building = snapshot.buildings.find((b) => b.id === buildingId);
      if (!building) return false;
      halo.visible = true;
      halo.position.set(building.x, 0.12, building.z);
      controls.focus(building);
      options.onBuildingSelect?.(buildingId, building);
      return true;
    },
    previewUpgrade(upgradeData = {}) {
      const nextStage = upgradeData.stage || snapshot.academy.stage + 1;
      const preview = normalizeSnapshot({
        ...snapshot,
        academy: { ...snapshot.academy, stage: nextStage },
        buildings: [],
      });
      snapshot = preview;
      rebuild();
      options.onUpgradeRequest?.(upgradeData.upgradeId || `stage-${nextStage}`);
      return preview.stageInfo;
    },
    setConstructionMode(mode) {
      if (!CONSTRUCTION_MODES.includes(mode)) return;
      construction.mode = mode;
      snapshot.academy.constructionMode = mode;
    },
    setTheme(nextTheme) {
      theme = nextTheme;
      snapshot.academy.theme = nextTheme;
      scene.remove(terrain.group);
      terrain = createTerrain(THREE, textures, snapshot.stageInfo.landRadius, resolveLook(theme, snapshot.academy.location));
      scene.add(terrain.group);
      rebuild();
    },
    setWeather(nextWeather) {
      weatherName = nextWeather || "clear";
      rebuild();
    },
    setTimeOfDay(nextHour) {
      hour = Number(nextHour) || 0;
      rebuild();
    },
    setQuality(quality) {
      qualityInfo = resolveQuality(quality, { ...hintsFromWindow(), lowPower: options.lowPower });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualityInfo.preset.pixelRatio));
      renderer.shadowMap.enabled = qualityInfo.preset.shadows;
      resize();
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      clock.getDelta();
    },
    resize,
    destroy() {
      disposed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerup", pick);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      controls.dispose();
      weather.dispose();
      vegetation.dispose();
      sky.dispose();
      renderer.dispose();
      container.innerHTML = "";
    },
    previewPlacement(candidate) {
      return previewPlacement(construction, candidate, snapshot.academy.stage);
    },
    commitPlacement(candidate) {
      const result = commitPlacement(construction, candidate, snapshot.academy.stage);
      if (result.ok) {
        snapshot.buildings = construction.buildings.map((b) => ({ ...b }));
        rebuild();
        options.onPlacementRequest?.(result.building);
      }
      return result;
    },
    undoConstruction() {
      if (undo(construction)) {
        snapshot.buildings = construction.buildings.map((b) => ({ ...b }));
        rebuild();
      }
    },
    resetCamera() {
      controls.reset();
    },
    getSnapshot() {
      return snapshot;
    },
    getTheme() {
      return theme;
    },
  };

  return api;
}
