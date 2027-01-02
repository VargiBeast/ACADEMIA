import { CAMERA_MODES, CONSTRUCTION_MODES } from "./logic/constants.js";
import { resolveQuality } from "./logic/quality.js";
import { normalizeSnapshot } from "./logic/snapshot.js";
import { getStage } from "./logic/stages.js";
import { createConstructionState, previewPlacement, commitPlacement, undo, redo, rotateBuilding, removeBuilding, autoPaths } from "./logic/construction.js";
import { footprint } from "./logic/catalog.js";
import {
  createPlacementSession,
  beginPlace,
  beginMove,
  updateGhost,
  rotateGhost,
  cancelPlacement,
  candidateFromSession,
} from "./logic/placement.js";
import { sampleReplay, replayPose } from "./logic/replay.js";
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
import { createCrowd } from "./render/crowd.js";
import { createVehicles } from "./render/vehicles.js";
import { createVisitors } from "./render/visitors.js";
import { createTrainingProps, createThemeLandmarks, createScoreboard, createDugouts, campusRoutine } from "./render/props.js";
import { createBirds } from "./render/birds.js";
import {
  createCoachState,
  readMoveAxes,
  stepCoach,
  nearTrainingPitch,
  collectNearby,
  spawnCollectibles,
  trainingBoostEvent,
  followCameraPose,
} from "./logic/coach.js";
import { createCoachAvatar, animateCoach } from "./render/coach.js";
import {
  createTycoonCampus,
  createCollectibleMeshes,
  createYouthCrowd,
  createFamilyWalkers,
  createBoostMarkers,
} from "./render/tycoon.js";
import { createOpenWorld } from "./render/openworld.js";
import { WORLD_RADIUS } from "./logic/sites.js";
import { staffNpcPlan } from "./logic/staff-view.js";
import { upgradeRequest } from "./logic/tiers.js";

function hintsFromWindow() {
  return {
    mobile: /Mobi|Android|iPhone/i.test(navigator.userAgent),
    deviceMemory: navigator.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
    lowPower: false,
  };
}

export async function createRuntime(THREE, container, options = {}) {
  let reducedMotion =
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
  let lightning = 0;
  let theme = snapshot.academy.theme;
  let construction = createConstructionState(snapshot.buildings);
  const placement = createPlacementSession();
  let replay = null;
  let replayProgress = 0;
  let replayPlaying = false;
  let replayPaused = false;
  let replaySpeed = 1;
  let crowdCheer = 0;
  let lastStage = snapshot.academy.stage;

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
  renderer.toneMapping = options.playable ? THREE.ACESFilmicToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.playable ? 1.12 : 1;
  const playable = Boolean(options.playable);
  let buildMode = !playable;
  if (playable) canvas.dataset.playable = "1";

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#c9d7c4", 90, 280);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 800);
  const textures = createTextureFactory(THREE);
  const sky = createSky(THREE, scene);
  const lighting = createLighting(THREE, scene, qualityInfo.preset);
  let look = resolveLook(snapshot.academy.theme, snapshot.academy.location);
  let terrain = createTerrain(THREE, textures, snapshot.stageInfo.landRadius, look, weatherName);
  scene.add(terrain.group);
  let vegetation = createVegetation(
    THREE,
    qualityInfo.preset.treeCount,
    snapshot.stageInfo.landRadius,
    reducedMotion,
    look,
    weatherName,
  );
  scene.add(vegetation.group);
  const weather = createWeather(THREE, qualityInfo.preset.weatherParticles);
  scene.add(weather.points);
  const halo = createSelectionHalo(THREE);
  scene.add(halo);
  const ghost = new THREE.Mesh(
    new THREE.BoxGeometry(8, 4, 8),
    new THREE.MeshStandardMaterial({ color: "#c1f870", transparent: true, opacity: 0.72, depthWrite: false }),
  );
  ghost.visible = false;
  scene.add(ghost);
  const grid = new THREE.GridHelper(120, 60, "#c1f870", "#2d4a3a");
  grid.position.y = 0.08;
  grid.visible = false;
  scene.add(grid);
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundHit = new THREE.Vector3();

  const campus = new THREE.Group();
  campus.name = "campus";
  scene.add(campus);
  const actors = [];
  const replayActors = [];
  let actorLod = "high";
  const ball = createBall(THREE);
  scene.add(ball);
  let crowd = createCrowd(THREE, 0, false);
  let vehicles = createVehicles(THREE, 1);
  let visitors = createVisitors(THREE, 1);
  const trainingProps = createTrainingProps(THREE);
  const scoreboard = createScoreboard(THREE);
  let dugouts = createDugouts(THREE, look.accent);
  const birds = createBirds(THREE, qualityInfo.resolved === "low" ? 3 : qualityInfo.resolved === "high" ? 12 : 8);
  let landmarks = createThemeLandmarks(THREE, look, 1);
  scene.add(crowd.group, vehicles.group, visitors.group, trainingProps.group, landmarks.group, scoreboard.group, dugouts.group, birds.group);

  const controls = createCameraController(THREE, camera, canvas, () => snapshot.buildings);
  const coachState = createCoachState();
  const coachAvatar = playable ? createCoachAvatar(THREE) : null;
  if (coachAvatar) scene.add(coachAvatar.group);
  let tycoon = playable ? createTycoonCampus(THREE, snapshot.academy.stage, snapshot.stageInfo.landRadius) : null;
  if (tycoon) scene.add(tycoon.group);
  let pickups = spawnCollectibles(snapshot.academy.stage);
  let pickupView = playable ? createCollectibleMeshes(THREE, pickups) : null;
  if (pickupView) scene.add(pickupView.group);
  const youth = playable ? createYouthCrowd(THREE, qualityInfo.resolved === "low" ? 12 : 28) : null;
  if (youth) scene.add(youth.group);
  const families = playable ? createFamilyWalkers(THREE, qualityInfo.resolved === "low" ? 4 : 8) : null;
  if (families) scene.add(families.group);
  const boosts = playable ? createBoostMarkers(THREE) : null;
  if (boosts) scene.add(boosts.group);
  let openWorld = playable ? createOpenWorld(THREE, options.siteId || "trondheim", look, qualityInfo.resolved) : null;
  if (openWorld) scene.add(openWorld.group);
  const staffNpcs = [];
  const coachKeys = new Set();
  let coachStick = { x: 0, z: 0 };
  let followDistance = 22;
  let followYaw = 0;
  let lastBoostAt = 0;
  const onCoachKeyDown = (event) => {
    if (!playable || buildMode) return;
    if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    coachKeys.add(event.key);
  };
  const onFollowWheel = (event) => {
    if (!playable || buildMode) return;
    event.preventDefault();
    followDistance = Math.min(18, Math.max(6, followDistance + (event.deltaY > 0 ? 0.8 : -0.8)));
  };
  const onCoachKeyUp = (event) => coachKeys.delete(event.key);
  if (playable) {
    window.addEventListener("keydown", onCoachKeyDown);
    window.addEventListener("keyup", onCoachKeyUp);
    canvas.addEventListener("wheel", onFollowWheel, { passive: false });
    lighting.hemi.intensity = 1.35;
    lighting.sun.intensity = 1.55;
    scene.fog.near = 120;
    scene.fog.far = 340;
  }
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
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((mat) => mat.dispose?.());
      });
    }
    actors.forEach((actor) => {
      actor.group.traverse?.((obj) => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((mat) => mat.dispose?.());
      });
      scene.remove(actor.group);
    });
    actors.splice(0, actors.length);
    staffNpcs.splice(0, staffNpcs.length);
    clearReplayCast();
  }

  function clearReplayCast() {
    replayActors.forEach((actor) => {
      actor.group.traverse?.((obj) => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((mat) => mat.dispose?.());
      });
      scene.remove(actor.group);
    });
    replayActors.splice(0, replayActors.length);
  }

  function ensureReplayCast() {
    if (replayActors.length) return;
    const count = Math.min(11, Math.max(5, Number(replay?.teamSize) || 7));
    const named = Array.isArray(replay?.awayPlayers) ? replay.awayPlayers : [];
    for (let i = 0; i < count; i++) {
      const listed = named[i];
      const actor = createFootballer(
        THREE,
        {
          id: listed?.id || `away-${i + 1}`,
          name: listed?.name || `Opponent ${i + 1}`,
          role: listed?.role || (i === 0 ? "GK" : "ST"),
          kit: { shirt: i === 0 || listed?.role === "GK" ? "#f0c14a" : "#c44536", shorts: "#1b1f24", socks: "#f4f7f2" },
        },
        actorLod,
      );
      replayActors.push(actor);
      scene.add(actor.group);
    }
  }

  function rebuild() {
    clearCampus();
    const stage = getStage(snapshot.academy.stage);
    snapshot.stageInfo = stage;
    terrain.setRadius(stage.landRadius);
    if (stage.id !== lastStage && controls.state.mode === "orbit") {
      controls.state.radius = Math.max(78, Math.min(148, stage.landRadius * 0.46));
    }
    lastStage = stage.id;
    if (playable && stage.id >= 14 && Math.hypot(coachState.x, coachState.z) < 100) {
      coachState.x = 62;
      coachState.z = 58;
    }
    if (playable) {
      if (tycoon) {
        scene.remove(tycoon.group);
        tycoon = createTycoonCampus(THREE, stage.id, stage.landRadius);
        scene.add(tycoon.group);
      }
      if (openWorld) {
        scene.remove(openWorld.group);
        openWorld = createOpenWorld(THREE, options.siteId || snapshot.academy.location, look, qualityInfo.resolved);
        scene.add(openWorld.group);
      }
      pickups = spawnCollectibles(stage.id);
      if (pickupView) scene.remove(pickupView.group);
      pickupView = createCollectibleMeshes(THREE, pickups);
      scene.add(pickupView.group);
    }
    const night = hour < 6.5 || hour > 19.4 || stage.lighting !== "day";
    look = resolveLook(snapshot.academy.theme, snapshot.academy.location);
    for (const building of snapshot.buildings) {
      campus.add(
        createBuildingMesh(THREE, building, {
          textures,
          pitchKind: stage.pitch,
          night: night && stage.id >= 6,
          stage: stage.id,
          look,
          academyName: snapshot.academy.name,
          weather: weatherName,
        }),
      );
    }
    for (const path of autoPaths(snapshot.buildings)) {
      campus.add(createPath(THREE, path.points, textures));
    }
    const lod = qualityInfo.resolved === "low" ? "low" : "high";
    actorLod = lod;
    snapshot.players.slice(0, Math.max(4, stage.activity)).forEach((player) => {
      const actor = createFootballer(
        THREE,
        {
          ...player,
          kit: {
            shirt: player.role === "GK" ? "#f0c14a" : look.accent || player.kit?.shirt || "#c1f870",
            shorts: player.kit?.shorts || "#102419",
            socks: player.kit?.socks || "#f4f7f2",
          },
        },
        lod,
      );
      actors.push(actor);
      scene.add(actor.group);
    });
    sky.setHour(hour, weatherName, look);
    lighting.setHour(hour, stage.id >= 6, weatherName);
    weather.setWeather(weatherName);
    trainingProps.setRoutine(campusRoutine(hour));
    scene.remove(dugouts.group);
    dugouts.dispose?.();
    dugouts = createDugouts(THREE, look.accent);
    dugouts.setVisible(stage.id >= 14);
    scene.add(dugouts.group);
    scene.remove(landmarks.group);
    landmarks = createThemeLandmarks(THREE, look, stage.id);
    scene.add(landmarks.group);
    scene.fog.color.set(hour < 6.5 || hour > 19.4 ? "#1a2740" : weatherName === "rain" ? "#8aa0a8" : "#c9d7c4");
    const morningMist = hour >= 6.5 && hour < 9 && weatherName !== "wind";
    scene.fog.near = morningMist ? 36 : weatherName === "rain" || weatherName === "snow" ? 58 : 90;
    scene.fog.far = morningMist ? 150 : weatherName === "rain" || weatherName === "snow" ? 210 : 280;
    scene.remove(crowd.group);
    scene.remove(vehicles.group);
    crowd.dispose?.();
    const crowdCap = qualityInfo.resolved === "low" ? 64 : qualityInfo.resolved === "medium" ? 220 : 380;
    crowd = createCrowd(
      THREE,
      stage.id >= 18
        ? Math.min(crowdCap, 200 + stage.activity * 7)
        : stage.id >= 14
          ? Math.min(crowdCap, 140 + stage.activity * 6)
          : stage.id >= 7
            ? Math.min(64, crowdCap)
            : 0,
      night,
      look.accent,
      stage.id >= 18,
    );
    vehicles = createVehicles(THREE, stage.id);
    scene.remove(visitors.group);
    visitors = createVisitors(THREE, stage.id, hour, weatherName, qualityInfo.resolved);
    scene.add(crowd.group, vehicles.group, visitors.group);
    staffNpcPlan(snapshot.staff).slice(0, qualityInfo.resolved === "low" ? 4 : 8).forEach((member, i) => {
      const actor = createFootballer(
        THREE,
        {
          id: member.id,
          name: member.name,
          role: "STAFF",
          kit: {
            shirt: member.appearance?.kitColor || (member.role === "coach" ? "#2f6fed" : member.role === "scout" ? "#f0c14a" : "#d9dde0"),
            shorts: "#1b2c24",
            socks: member.appearance?.accentColor || "#f4f7f2",
          },
        },
        lod,
      );
      actor.staffRole = member.role;
      const hint = member.positionHint;
      actor.group.position.set(
        Number.isFinite(hint?.x) ? hint.x : member.role === "coach" ? -18 : 48 + i * 2.2,
        0,
        Number.isFinite(hint?.z) ? hint.z : member.role === "scout" ? 70 : 22,
      );
      if (member.appearance?.heightScale) actor.group.scale.setScalar(member.appearance.heightScale);
      if (member.activity === "scouting_mission") actor.group.visible = false;
      actors.push(actor);
      staffNpcs.push(actor);
      scene.add(actor.group);
    });
  }

  function pointerToGround(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.ray.intersectPlane(groundPlane, groundHit);
  }

  function refreshGhost() {
    if (!placement.active) {
      canvas.dataset.placing = "0";
      ghost.visible = false;
      options.onPlacementPreview?.(null);
      return;
    }
    const preview = previewPlacement(
      construction,
      candidateFromSession(placement, placement.moving ? placement.selectedId : null),
      snapshot.academy.stage,
    );
    canvas.dataset.placing = "1";
    const size = footprint(placement.type, placement.rotation);
    ghost.scale.set(size.w / 8, size.h / 4, size.d / 8);
    ghost.visible = true;
    ghost.position.set(placement.x, size.h / 2, placement.z);
    ghost.rotation.y = (placement.rotation * Math.PI) / 180;
    ghost.material.color.set(preview.ok ? "#c1f870" : "#e07070");
    options.onPlacementPreview?.(preview);
  }

  function onPointerMovePlace(event) {
    if (!placement.active || controls.wasDrag()) return;
    if (!pointerToGround(event)) return;
    updateGhost(placement, groundHit.x, groundHit.z);
    refreshGhost();
  }

  function confirmPlacement() {
    const candidate = candidateFromSession(placement, placement.moving ? placement.selectedId : `${placement.type}-${Date.now()}`);
    const result = commitPlacement(construction, candidate, snapshot.academy.stage);
    if (result.ok) {
      snapshot.buildings = construction.buildings.map((b) => ({ ...b }));
      cancelPlacement(placement);
      ghost.visible = false;
      rebuild();
      options.onPlacementRequest?.(result.building);
    } else {
      refreshGhost();
      options.onError?.(new Error(`Placement blocked: ${result.reasons.join(", ")}`));
    }
    return result;
  }

  function pick(event) {
    if (playable && !buildMode) return;
    if (controls.wasDrag()) return;
    pointerToGround(event);
    if (placement.active) {
      updateGhost(placement, groundHit.x, groundHit.z);
      confirmPlacement();
      return;
    }
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(campus.children, true);
    const buildingHit = hits.find((h) => h.object.userData.buildingId);
    if (buildingHit) {
      const id = buildingHit.object.userData.buildingId;
      const building = snapshot.buildings.find((b) => b.id === id);
      if (building) {
        halo.visible = true;
        halo.position.set(building.x, 0.12, building.z);
        construction.selectedId = id;
        if (construction.mode === "custom") {
          beginMove(placement, building);
          refreshGhost();
        }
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
  canvas.addEventListener("pointermove", onPointerMovePlace);
  window.addEventListener("resize", resize);
  const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(() => resize()) : null;
  resizeObserver?.observe(container);
  const onVisibility = () => {
    paused = document.hidden;
  };
  document.addEventListener("visibilitychange", onVisibility);
  const onKeyPlace = (event) => {
    if (event.key === "r" || event.key === "R") {
      if (placement.active) {
        rotateGhost(placement, 90);
        refreshGhost();
      } else if (construction.selectedId) {
        api.rotatePlacement(90);
      }
    }
    if (event.key === "Escape") {
      cancelPlacement(placement);
      ghost.visible = false;
    }
    if (event.key === "Enter" && placement.active) {
      confirmPlacement();
    }
    if (!placement.active) return;
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[event.key];
    if (step) {
      event.preventDefault();
      updateGhost(placement, placement.x + step[0], placement.z + step[1]);
      refreshGhost();
    }
  };
  window.addEventListener("keydown", onKeyPlace);
  resize();
  rebuild();
  controls.applyMode(options.cameraMode || "orbit");

  const clock = new THREE.Clock();
  let raf = 0;
  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (paused) return;
    const dt = Math.min(0.1, clock.getDelta());
    const t = clock.elapsedTime;
    options.onIdleTick?.(dt);
    if (playable) {
      if (!buildMode) {
        const axes = readMoveAxes(coachKeys, coachStick);
        stepCoach(coachState, axes, followYaw, dt, WORLD_RADIUS);
        const pose = followCameraPose(coachState, followDistance, 15, followYaw);
        camera.position.x += (pose.x - camera.position.x) * Math.min(1, dt * 6);
        camera.position.y += (pose.y - camera.position.y) * Math.min(1, dt * 6);
        camera.position.z += (pose.z - camera.position.z) * Math.min(1, dt * 6);
        camera.lookAt(pose.lookX, pose.lookY, pose.lookZ);
        const taken = collectNearby(coachState, pickups);
        taken.forEach((item) => options.onCollect?.(item));
        const near = nearTrainingPitch(coachState);
        boosts?.setVisible(near);
        if (near && t - lastBoostAt > 5) {
          lastBoostAt = t;
          const boost = trainingBoostEvent(coachState, "proximity");
          if (boost) options.onTrainingBoost?.(boost);
        }
      } else {
        controls.update(dt, reducedMotion);
        boosts?.setVisible(false);
      }
      if (coachAvatar) {
        coachAvatar.group.position.set(coachState.x, 0, coachState.z);
        coachAvatar.group.rotation.y = coachState.yaw;
        animateCoach(coachAvatar, t, !buildMode && coachState.moving, reducedMotion);
      }
      pickupView?.update(t, reducedMotion);
      youth?.update(t, reducedMotion);
      families?.update(dt, reducedMotion);
      boosts?.update(t, reducedMotion);
      openWorld?.update(coachState, qualityInfo.resolved);
      staffNpcs.forEach((npc, i) => {
        if (reducedMotion) return;
        if (npc.staffRole === "scout") {
          npc.group.position.x = 40 + Math.sin(t * 0.25 + i) * 70;
          npc.group.position.z = 90 + Math.cos(t * 0.2 + i) * 40;
        } else if (npc.staffRole === "coach") {
          npc.group.position.x = -16 + Math.sin(t * 0.8 + i) * 6;
          npc.group.position.z = 10 + (i % 3) * 3;
        }
      });
    } else {
      controls.update(dt, reducedMotion);
    }
    sky.update(dt, reducedMotion);
    terrain.update?.(dt, reducedMotion);
    if (sky.stars) {
      sky.stars.position.copy(camera.position);
      sky.stars.quaternion.copy(camera.quaternion);
    }
    vegetation.update(dt, weatherName === "wind", reducedMotion);
    weather.update(dt, reducedMotion);
    if (weatherName === "rain" && !reducedMotion) {
      lightning = Math.max(0, lightning - dt);
      if (lightning <= 0 && Math.sin(t * 0.41) > 0.993) lightning = 0.12;
      lighting.setHour(hour, snapshot.stageInfo.id >= 6, weatherName);
      if (lightning > 0) lighting.hemi.intensity += 1.15;
    }
    crowdCheer = Math.max(0, crowdCheer - dt);
    crowd.update(dt, reducedMotion, crowdCheer > 0);
    vehicles.update(dt, reducedMotion);
    visitors.update(dt, reducedMotion);
    landmarks.update?.(dt, reducedMotion);
    birds.update(dt, reducedMotion);
    birds.group.visible = hour >= 6.5 && hour <= 19.5 && weatherName !== "rain" && weatherName !== "snow";
    if (replayPlaying && replay && !replayPaused) {
      replayProgress = Math.min(1, replayProgress + (dt * replaySpeed) / Math.max(8, replay.durationMinutes * 0.18));
      const frame = sampleReplay(replay, replayProgress);
      if (frame) {
        try {
          options.onReplayFrame?.(frame, replay);
        } catch (error) {
          options.onError?.(error);
        }
        ball.position.set(frame.x, reducedMotion ? 0.35 : 0.35 + Math.abs(Math.sin(replayProgress * 36)) * 0.45, frame.z);
        if (frame.type === "goal" || frame.type === "penalty_goal") crowdCheer = 1.6;
        if (frame.score) scoreboard.setScore(frame.score.home, frame.score.away);
        if (controls.state.mode === "cinematic") {
          controls.state.desiredTarget.set(frame.x, 2.2, frame.z);
        }
        ensureReplayCast();
        if (frame.type === "substitution" && frame.playerOutId) {
          const leaving = [...actors, ...replayActors].find((a) => a.player.id === frame.playerOutId);
          if (leaving) {
            leaving.group.position.x = frame.x;
            leaving.group.position.z = 22;
            leaving.activity = "pass";
          }
        }
        const actor = actors.find((a) => a.player.id === frame.playerId) || actors.find((a) => a.player.role !== "STAFF");
        const homePlayers = actors.filter((a) => a.player.role !== "STAFF");
        homePlayers.forEach((home, i) => {
          const row = Math.floor(i / 4);
          const col = i % 4;
          if (home === actor) {
            home.group.position.x = frame.x * 0.78;
            home.group.position.z = frame.z * 0.78;
            home.activity = replayPose(frame, home.player, "home");
            return;
          }
          home.group.position.x = -18 + row * 8 + frame.x * 0.18;
          home.group.position.z = -12 + col * 8 + frame.z * 0.12;
          home.activity = replayPose(frame, home.player, "home");
        });
        replayActors.forEach((away, i) => {
          const row = Math.floor(i / 4);
          const col = i % 4;
          away.group.position.x = 18 - row * 8 + frame.x * 0.18;
          away.group.position.z = 12 - col * 8 + frame.z * 0.12;
          away.activity = replayPose(frame, away.player, "away");
        });
      }
      if (replayProgress >= 1) {
        replayPlaying = false;
        clearReplayCast();
        scoreboard.setVisible(false);
        grid.visible = construction.mode === "custom";
        try {
          options.onReplayEnd?.(replay);
        } catch (error) {
          options.onError?.(error);
        }
      }
    } else {
      if (replayActors.length) clearReplayCast();
      const youth = snapshot.buildings.find((b) => b.id === "pitch-youth");
      placeDrill(actors, ball, reducedMotion ? 0 : t, { x: 0, z: 0 }, hour, weatherName, youth ? { x: youth.x, z: youth.z } : null);
    }
    if (!replayPlaying) {
      actors.forEach((actor, i) => {
        if (actor.player.role !== "STAFF" || reducedMotion) return;
        actor.group.position.x = 48 + (i % 5) * 2.2 + Math.sin(t * 0.4 + i) * 1.4;
        actor.group.position.z = 22 + Math.cos(t * 0.35 + i) * 1.1;
      });
    }
    actors.forEach((actor) => animateFootballer(actor, t, reducedMotion));
    replayActors.forEach((actor) => animateFootballer(actor, t, reducedMotion));
    if (!reducedMotion) {
      campus.traverse((obj) => {
        if (obj.userData.buildingType === "fountain" && obj.children[1]) {
          obj.children[1].position.y = 1.3 + Math.sin(t * 3) * 0.18;
        }
        if (obj.userData.cornerFlag) {
          obj.rotation.y = Math.sin(t * 3.2 + obj.position.x) * (weatherName === "wind" ? 0.55 : 0.22);
        }
        if (obj.userData.poolWater && obj.material?.map) {
          obj.material.map.offset.x = (t * 0.04) % 1;
          obj.material.map.offset.y = (t * 0.03) % 1;
        }
      });
    }
    renderer.render(scene, camera);
  }
  frame();
  options.onReady?.({ fallback: false, quality: qualityInfo.resolved });

  const api = {
    setState(next) {
      snapshot = normalizeSnapshot(next);
      construction = createConstructionState(snapshot.buildings);
      theme = snapshot.academy.theme;
      cancelPlacement(placement);
      ghost.visible = false;
      canvas.dataset.placing = "0";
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
      const request = { ...upgradeRequest(upgradeData.fromStage || nextStage - 1), ...upgradeData, stage: nextStage };
      options.onUpgradeRequest?.(request);
      return preview.stageInfo;
    },
    setConstructionMode(mode) {
      if (!CONSTRUCTION_MODES.includes(mode)) return;
      construction.mode = mode;
      snapshot.academy.constructionMode = mode;
      grid.visible = mode === "custom";
    },
    setTheme(nextTheme) {
      theme = nextTheme;
      snapshot.academy.theme = nextTheme;
      scene.remove(terrain.group);
      scene.remove(vegetation.group);
      const nextLook = resolveLook(theme, snapshot.academy.location);
      terrain = createTerrain(THREE, textures, snapshot.stageInfo.landRadius, nextLook, weatherName);
      vegetation = createVegetation(THREE, qualityInfo.preset.treeCount, snapshot.stageInfo.landRadius, reducedMotion, nextLook, weatherName);
      scene.add(terrain.group, vegetation.group);
      rebuild();
    },
    setWeather(nextWeather) {
      weatherName = nextWeather || "clear";
      scene.remove(terrain.group);
      terrain = createTerrain(THREE, textures, snapshot.stageInfo.landRadius, look, weatherName);
      scene.add(terrain.group);
      scene.remove(vegetation.group);
      vegetation.dispose?.();
      vegetation = createVegetation(THREE, qualityInfo.preset.treeCount, snapshot.stageInfo.landRadius, reducedMotion, look, weatherName);
      scene.add(vegetation.group);
      rebuild();
    },
    getCampusRoutine() {
      return campusRoutine(hour);
    },
    setTimeOfDay(nextHour) {
      hour = Number(nextHour) || 0;
      trainingProps.setRoutine(campusRoutine(hour));
      rebuild();
    },
    setReducedMotion(value) {
      reducedMotion = Boolean(value);
    },
    setQuality(quality) {
      qualityInfo = resolveQuality(quality, { ...hintsFromWindow(), lowPower: options.lowPower });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualityInfo.preset.pixelRatio));
      renderer.shadowMap.enabled = qualityInfo.preset.shadows;
      rebuild();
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
      canvas.removeEventListener("pointermove", onPointerMovePlace);
      window.removeEventListener("resize", resize);
      resizeObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKeyPlace);
      window.removeEventListener("keydown", onCoachKeyDown);
      window.removeEventListener("keyup", onCoachKeyUp);
      canvas.removeEventListener("wheel", onFollowWheel);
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
    redoConstruction() {
      if (redo(construction)) {
        snapshot.buildings = construction.buildings.map((b) => ({ ...b }));
        rebuild();
      }
    },
    beginPlacement(type) {
      construction.mode = "custom";
      grid.visible = true;
      beginPlace(placement, type);
      const spots = [
        [20, 40],
        [20, -40],
        [-20, 40],
        [-20, -40],
        [48, 36],
        [-48, 36],
        [24, 48],
      ];
      for (const [x, z] of spots) {
        updateGhost(placement, x, z);
        const preview = previewPlacement(
          construction,
          candidateFromSession(placement),
          snapshot.academy.stage,
        );
        if (preview.ok) break;
      }
      refreshGhost();
      controls.focus({ x: placement.x, z: placement.z });
    },
    beginMoveSelected() {
      const building = snapshot.buildings.find((b) => b.id === construction.selectedId);
      if (!building) return false;
      construction.mode = "custom";
      grid.visible = true;
      beginMove(placement, building);
      refreshGhost();
      controls.focus({ x: placement.x, z: placement.z });
      return true;
    },
    rotatePlacement(delta = 90) {
      if (placement.active) {
        rotateGhost(placement, delta);
        refreshGhost();
        return placement.rotation;
      }
      if (construction.selectedId) {
        const result = rotateBuilding(construction, construction.selectedId, delta, snapshot.academy.stage);
        if (result.ok) {
          snapshot.buildings = construction.buildings.map((b) => ({ ...b }));
          rebuild();
        }
        return result;
      }
      return null;
    },
    cancelPlacement() {
      cancelPlacement(placement);
      ghost.visible = false;
      canvas.dataset.placing = "0";
      refreshGhost();
    },
    confirmPlacement() {
      if (!placement.active) return { ok: false, reasons: ["inactive"] };
      return confirmPlacement();
    },
    removeSelected() {
      if (!construction.selectedId) return { ok: false, reasons: ["missing"] };
      const result = removeBuilding(construction, construction.selectedId);
      if (result.ok) {
        snapshot.buildings = construction.buildings.map((b) => ({ ...b }));
        construction.selectedId = null;
        rebuild();
      }
      return result;
    },
    playReplay(nextReplay) {
      replay = nextReplay;
      replayProgress = 0;
      replayPaused = false;
      replayPlaying = Boolean(nextReplay?.frames?.length);
      cancelPlacement(placement);
      ghost.visible = false;
      canvas.dataset.placing = "0";
      if (replayPlaying) {
        ensureReplayCast();
        controls.state.radius = Math.min(controls.state.radius, 54);
        grid.visible = false;
        scoreboard.setVisible(snapshot.academy.stage >= 14);
        scoreboard.setTeams?.(replay.homeName, replay.awayName);
        scoreboard.setScore(0, 0);
      } else {
        clearReplayCast();
        scoreboard.setVisible(false);
        grid.visible = construction.mode === "custom";
      }
      return replay;
    },
    pauseReplay() {
      replayPaused = true;
    },
    resumeReplay() {
      replayPaused = false;
    },
    setReplaySpeed(speed) {
      replaySpeed = Math.min(4, Math.max(0.25, Number(speed) || 1));
      return replaySpeed;
    },
    getReplay() {
      return replay;
    },
    resetCamera() {
      controls.reset();
    },
    getSnapshot() {
      return snapshot;
    },
    getActorPositions() {
      return [
        ...actors.map((actor) => ({ actor, team: "home" })),
        ...replayActors.map((actor) => ({ actor, team: "away" })),
      ]
        .filter(({ actor }) => actor.player?.role !== "STAFF")
        .map(({ actor, team }) => ({
          id: actor.player.id,
          role: actor.player.role,
          team,
          x: actor.group.position.x,
          z: actor.group.position.z,
        }));
    },
    getTheme() {
      return theme;
    },
    setCoachInput(stick = {}) {
      coachStick = { x: Number(stick.x) || 0, z: Number(stick.z) || 0 };
    },
    blowWhistle() {
      const boost = trainingBoostEvent(coachState, "whistle");
      if (boost) options.onTrainingBoost?.(boost);
      return boost;
    },
    getCoachState() {
      return { ...coachState, nearPitch: nearTrainingPitch(coachState) };
    },
    setFollowZoom(delta) {
      followDistance = Math.min(18, Math.max(6, followDistance + Number(delta) || 0));
      return followDistance;
    },
    setBuildMode(enabled) {
      if (!playable) return Boolean(enabled);
      buildMode = Boolean(enabled);
      canvas.dataset.playable = buildMode ? "0" : "1";
      coachKeys.clear();
      coachStick = { x: 0, z: 0 };
      if (buildMode) {
        controls.applyMode("aerial");
        controls.state.desiredTarget.set(0, 2, 0);
        grid.visible = construction.mode === "custom";
      } else {
        cancelPlacement(placement);
        ghost.visible = false;
        canvas.dataset.placing = "0";
        grid.visible = false;
      }
      return buildMode;
    },
    getBuildMode() {
      return buildMode;
    },
    setStaffRoster(staff = []) {
      snapshot.staff = Array.isArray(staff) ? staff.map((member) => ({ ...member })) : [];
      rebuild();
      return snapshot.staff;
    },
    getOpenWorldPlots() {
      return openWorld?.plots || [];
    },
    setCollectibles(items = []) {
      pickups = (Array.isArray(items) ? items : [])
        .filter((item) => !item.collected)
        .map((item) => ({
          id: item.id,
          kind: item.type || item.kind || "gift",
          x: Number(item.positionHint?.x ?? item.x) || 0,
          z: Number(item.positionHint?.z ?? item.z) || 0,
          collected: Boolean(item.collected),
        }));
      if (pickupView) scene.remove(pickupView.group);
      pickupView = createCollectibleMeshes(THREE, pickups);
      scene.add(pickupView.group);
      return pickups;
    },
  };

  return api;
}
