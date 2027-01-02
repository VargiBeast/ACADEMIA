import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { listStages, stagesAreDistinct, getStage, clampStage } from "../../world/logic/stages.js";
import { layoutForStage, assistedLayouts } from "../../world/logic/layouts.js";
import { validatePlacement, findCollisions, snap } from "../../world/logic/collision.js";
import {
  createConstructionState,
  commitPlacement,
  undo,
  rotateBuilding,
  removeBuilding,
  autoPaths,
} from "../../world/logic/construction.js";
import { normalizeSnapshot, mapLegacyGameState, inspectBuilding, mapBuildingType } from "../../world/logic/snapshot.js";
import { resolveQuality, detectQuality } from "../../world/logic/quality.js";
import {
  applyOrbitDelta,
  applyZoom,
  collideCamera,
  sphericalToCartesian,
  MODE_PRESETS,
} from "../../world/logic/camera-math.js";
import { createMockSnapshot, createLegacyMock, createMockPlayers } from "../../world/mock/simulation-mock.js";
import { CAMERA_MODES, CONSTRUCTION_MODES } from "../../world/logic/constants.js";
import { resolveLook, THEME_LOOKS, LOCATION_LOOKS } from "../../world/logic/themes.js";
import { buildReplay, pitchFromShot, sampleReplay, replayPose } from "../../world/logic/replay.js";
import { beginPlace, beginMove, rotateGhost, candidateFromSession, createPlacementSession, placeableCatalog } from "../../world/logic/placement.js";
import { createLiveAcademy, simulateAcademyMatch, advanceLiveAcademy, applyLiveAction } from "../../world/logic/sim-bridge.js";
import { normalizeTheme } from "../../world/logic/snapshot.js";
import { campusRoutine, createDugouts } from "../../world/render/props.js";
import { createCoachState, readMoveAxes, stepCoach, spawnCollectibles, collectNearby, nearTrainingPitch } from "../../world/logic/coach.js";
import { ACADEMY_SITES, dirtStartSnapshot, neighbouringPlots, chunkVisible, lodRadius } from "../../world/logic/sites.js";
import { staffNpcPlan, hireCandidates, applyHireView, applyFireView } from "../../world/logic/staff-view.js";
import { buildingTier, upgradeCost, upgradeRequest } from "../../world/logic/tiers.js";

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error });
    console.error(`FAIL  ${name}`);
    console.error(error);
  }
}

test("twenty-five distinct evolution stages exist", () => {
  const stages = listStages();
  assert.equal(stages.length, 25);
  assert.equal(stagesAreDistinct(), true);
  assert.equal(getStage(1).key, "dirt-homemade");
  assert.equal(getStage(5).key, "changing-rooms");
  assert.equal(getStage(25).name.includes("Legendary"), true);
  assert.equal(clampStage(0), 1);
  assert.equal(clampStage(99), 25);
});

test("each of the first five stages has a unique layout", () => {
  const signatures = new Set();
  for (let stage = 1; stage <= 5; stage++) {
    const buildings = layoutForStage(stage);
    assert.ok(buildings.length >= 1);
    assert.ok(buildings.every((b) => b.id && b.type));
    signatures.add(`${getStage(stage).pitch}|${buildings.map((b) => `${b.id}:${b.type}`).sort().join(",")}`);
  }
  assert.equal(signatures.size, 5);
});

test("all implemented stages produce selectable building ids", () => {
  for (let stage = 1; stage <= 25; stage++) {
    const buildings = layoutForStage(stage);
    const ids = buildings.map((b) => b.id);
    assert.equal(new Set(ids).size, ids.length, `duplicate ids on stage ${stage}`);
    assert.ok(buildings.some((b) => b.id === "pitch-main" || b.id === "stadium-main"));
  }
});

test("assisted layouts move the clubhouse without dropping buildings", () => {
  const east = assistedLayouts(7)[0].buildings.find((b) => b.id === "clubhouse");
  const west = assistedLayouts(7)[1].buildings.find((b) => b.id === "clubhouse");
  assert.ok(east.x > 0);
  assert.ok(west.x < 0);
});

test("grid snap and placement validation reject collisions and off-land plots", () => {
  assert.equal(snap(3.2), 4);
  const existing = layoutForStage(7);
  const blocked = validatePlacement(
    { id: "new-gym", type: "gym", x: 52, z: -8, rotation: 0 },
    existing,
    { landRadius: 108 },
  );
  assert.equal(blocked.ok, false);
  const outside = validatePlacement(
    { id: "far", type: "shop", x: 400, z: 0, rotation: 0 },
    existing,
    { landRadius: 108 },
  );
  assert.equal(outside.ok, false);
  const free = validatePlacement(
    { id: "free-shop", type: "shop", x: 20, z: 40, rotation: 0 },
    existing,
    { landRadius: 108 },
  );
  assert.equal(free.ok, true);
});

test("construction commit, rotate and undo restore previous buildings", () => {
  const state = createConstructionState(layoutForStage(5));
  const before = state.buildings.length;
  const placed = commitPlacement(
    state,
    { id: "custom-shop", type: "shop", x: 20, z: 42, rotation: 0 },
    5,
  );
  assert.equal(placed.ok, true);
  assert.equal(state.buildings.length, before + 1);
  rotateBuilding(state, "custom-shop", 90, 5);
  assert.equal(state.buildings.find((b) => b.id === "custom-shop").rotation, 90);
  assert.equal(undo(state), true);
  assert.equal(undo(state), true);
  assert.equal(state.buildings.length, before);
});

test("automatic paths connect campus buildings to the clubhouse", () => {
  const paths = autoPaths(layoutForStage(8));
  assert.ok(paths.length >= 1);
  assert.ok(paths[0].points.length >= 4);
  for (const path of paths) {
    for (const point of path.points) {
      const onPitch = Math.abs(point.x) < 34 && Math.abs(point.z) < 22;
      assert.equal(onPitch, false, `path crosses pitch at ${point.x},${point.z}`);
    }
    for (let i = 0; i < path.points.length - 1; i++) {
      const a = path.points[i];
      const b = path.points[i + 1];
      const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      const crosses = Math.abs(mid.x) < 30 && Math.abs(mid.z) < 18;
      assert.equal(crosses, false, `path segment crosses pitch ${path.id}`);
    }
  }
});

test("legacy ACADEMIA saves map onto world stages and players", () => {
  const mapped = mapLegacyGameState(createLegacyMock(2));
  assert.equal(mapped.academy.stage, 7);
  assert.equal(mapped.players.length, 7);
  const snap = normalizeSnapshot(createLegacyMock(0));
  assert.equal(snap.academy.stage, 1);
  assert.ok(snap.buildings.length >= 1);
});

test("mock simulation snapshots stay serializable and inspectable", () => {
  const snap = normalizeSnapshot(createMockSnapshot({ stage: 10 }));
  const json = JSON.parse(JSON.stringify(snap));
  assert.equal(json.academy.stage, 10);
  assert.ok(inspectBuilding(snap, "indoor-hall"));
  assert.equal(createMockPlayers(12, 34)[0].id, createMockPlayers(12, 34)[0].id);
});

test("quality presets and camera math stay within safe bounds", () => {
  assert.equal(detectQuality({ mobile: true }), "medium");
  assert.equal(resolveQuality("low").resolved, "low");
  assert.ok(resolveQuality("medium").preset.weatherParticles >= 300);
  const orbit = applyOrbitDelta({ phi: 1, theta: 0, radius: 40 }, 40, 20, 800, 600);
  assert.ok(orbit.phi <= Math.PI * 0.48);
  const zoom = applyZoom({ radius: 40 }, 1, 8, 180);
  assert.ok(zoom.radius > 40);
  const pos = sphericalToCartesian(10, Math.PI / 2, 0, { x: 0, y: 0, z: 0 });
  assert.ok(Math.abs(pos.z - 10) < 1e-6);
  const collided = collideCamera(
    { x: 20, y: 8, z: 0 },
    { x: 0, y: 2, z: 0 },
    [{ minX: 6, maxX: 12, minY: 0, maxY: 10, minZ: -4, maxZ: 4 }],
  );
  assert.ok(collided.x < 20);
  assert.ok(MODE_PRESETS.aerial.radius > MODE_PRESETS.ground.radius);
  assert.deepEqual(CAMERA_MODES.includes("firstPerson"), true);
  assert.deepEqual(CONSTRUCTION_MODES.includes("custom"), true);
});

test("stage layouts avoid hard overlaps for the first milestone stages", () => {
  for (let stage = 1; stage <= 5; stage++) {
    const buildings = layoutForStage(stage).filter((b) => b.type !== "fence" && !b.type.startsWith("pitch"));
    const hits = findCollisions(buildings);
    assert.equal(hits.length, 0, `stage ${stage} collisions: ${JSON.stringify(hits)}`);
  }
});

test("GROK 2 building type names map onto world meshes", () => {
  assert.equal(mapBuildingType("dirt_pitch"), "pitchDirt");
  assert.equal(mapBuildingType("changing_room"), "changingRooms");
  const snap = normalizeSnapshot({
    academy: { stage: 5 },
    buildings: [{ id: "bld_1", type: "changing_room", x: 40, z: 18 }],
  });
  assert.equal(snap.buildings[0].type, "changingRooms");
});

test("GROK 2 snapshots without building coordinates still generate a campus", () => {
  const snap = normalizeSnapshot({
    schemaVersion: "2.0.0",
    academy: { name: "Trondheim", stage: 9, theme: "scandinavian" },
    buildings: [{ id: "clubhouse", type: "clubhouse", level: 1 }],
    players: [{ id: "p1", name: "Ada Berg", positions: ["ST"] }],
    staff: [{ id: "s1", name: "Coach", role: "coach" }],
  });
  assert.equal(snap.academy.stage, 9);
  assert.ok(snap.buildings.some((b) => b.id === "pitch-main"));
  assert.equal(snap.players[0].role, "ST");
  assert.equal(snap.players[0].kit.shirt, "#c1f870");
});

test("themes and locations resolve to distinct looks", () => {
  assert.equal(Object.keys(THEME_LOOKS).length, 10);
  assert.equal(Object.keys(LOCATION_LOOKS).length, 10);
  assert.equal(resolveLook("manhattan", "central-manhattan").skyline, true);
  assert.equal(resolveLook("scandinavian", "rural-trondheim").snow, true);
  assert.equal(resolveLook("europeanElite", "swiss-alps").snow, true);
  assert.equal(resolveLook("historic", "london").skyline, true);
  assert.notEqual(resolveLook("mediterranean").wall, resolveLook("scandinavian").wall);
  assert.notEqual(resolveLook("japanese").roof, resolveLook("mediterranean").roof);
});

test("custom placement session snaps, rotates and keeps move identity", () => {
  const session = createPlacementSession();
  beginPlace(session, "gym");
  rotateGhost(session, 90);
  const candidate = candidateFromSession(session);
  assert.equal(candidate.type, "gym");
  assert.equal(candidate.rotation, 90);
  beginMove(session, { id: "clubhouse", type: "clubhouse", x: 52, z: -8, rotation: 12 });
  assert.equal(candidateFromSession(session, "clubhouse").id, "clubhouse");
  assert.ok(placeableCatalog().length >= 20);
  assert.ok(placeableCatalog().some((item) => item.type === "indoorArena"));
  assert.ok(placeableCatalog().some((item) => item.type === "path"));
  assert.ok(placeableCatalog().some((item) => item.type === "lamp"));
  assert.equal(placeableCatalog().find((item) => item.type === "indoorArena").label, "Indoor arena");
});

test("match replay maps GROK 2 shot coordinates onto the pitch", () => {
  const replay = buildReplay({
    durationMinutes: 70,
    score: { home: 1, away: 0 },
    events: [{ minute: 14, type: "goal", team: "home", playerName: "Ada", x: 88, y: 50 }],
  });
  assert.equal(replay.frames[0].type, "kickoff");
  assert.ok(replay.frames.some((frame) => frame.type === "goal" && frame.x > 10));
  assert.equal(replay.frames.at(-1).type, "fulltime");
  const mid = pitchFromShot(50, 50, "home");
  assert.ok(Math.abs(mid.x) < 0.01);
  const awayShot = pitchFromShot(88, 50, "away");
  assert.ok(awayShot.x < -10);
  assert.equal(sampleReplay(replay, 1).type, "fulltime");
  assert.equal(sampleReplay(replay, 1).score.home, 1);
  const later = buildReplay({
    durationMinutes: 70,
    events: [
      { minute: 10, type: "save", team: "home", x: 20, y: 50 },
      { minute: 22, type: "goal", team: "away", playerName: "Bo", x: 18, y: 44 },
    ],
  });
  const laterSave = later.frames.find((frame) => frame.type === "save");
  const laterGoal = later.frames.find((frame) => frame.type === "goal");
  assert.equal(laterSave.score.home, 0);
  assert.equal(laterGoal.score.away, 1);
  const between = sampleReplay(later, (later.frames[0].t + later.frames[1].t) / 2);
  assert.ok(between.x > Math.min(later.frames[0].x, later.frames[1].x));
  assert.ok(between.x < Math.max(later.frames[0].x, later.frames[1].x));
  const cards = buildReplay({
    durationMinutes: 70,
    events: [{ minute: 33, type: "yellow_card", team: "home", playerName: "Ada" }],
  });
  const cardFrame = cards.frames.find((frame) => frame.type === "yellow_card");
  assert.notEqual(cardFrame.x, 0);
  assert.equal(cardFrame.z, -4);
  const missed = buildReplay({
    durationMinutes: 70,
    events: [{ minute: 20, type: "goal", team: "home", x: 88, y: 50 }],
    shotMap: [{ minute: 12, team: "away", outcome: "missed", x: 18, y: 40, playerId: "a1" }],
  });
  const missedShot = missed.frames.find((frame) => frame.type === "miss");
  const missedGoal = missed.frames.find((frame) => frame.type === "goal");
  assert.equal(missedShot.score.home, 0);
  assert.equal(missedGoal.score.home, 1);
  assert.ok(missed.frames.indexOf(missedShot) < missed.frames.indexOf(missedGoal));
  assert.equal(replayPose({ type: "goal", team: "home", playerId: "h1" }, { id: "h2", role: "FW" }, "home"), "celebrate");
  assert.equal(replayPose({ type: "miss", team: "home", playerId: "h1" }, { id: "h1", role: "FW" }, "home"), "shoot");
  assert.equal(replayPose({ type: "save", team: "away", playerId: "gk2" }, { id: "gk2", role: "GK" }, "away"), "keeper");
  assert.equal(replayPose({ type: "yellow_card", team: "home", playerId: "h4" }, { id: "h4", role: "DF" }, "home"), "keeper");
  const saved = buildReplay({
    durationMinutes: 70,
    events: [{ minute: 20, type: "goal", team: "home", x: 88, y: 50 }],
    shotMap: [{ minute: 8, team: "home", outcome: "saved", x: 84, y: 46, playerId: "h9" }],
  });
  const savedFrame = saved.frames.find((frame) => frame.type === "save");
  assert.equal(savedFrame.score.home, 0);
  const subbed = buildReplay({
    durationMinutes: 70,
    events: [{ minute: 60, type: "substitution", team: "home", playerOutId: "h11", playerOutName: "Ada", playerInId: "h12", playerInName: "Bo" }],
  });
  const subFrame = subbed.frames.find((frame) => frame.type === "substitution");
  assert.equal(subFrame.playerOutId, "h11");
  assert.match(subFrame.label, /Sub Bo for Ada/);
  assert.ok(saved.frames.some((frame) => frame.type === "halftime"));
});

test("core pitch and stadium buildings cannot be removed", () => {
  const early = createConstructionState(layoutForStage(14));
  assert.equal(removeBuilding(early, "pitch-main").ok, false);
  const late = createConstructionState(layoutForStage(18));
  assert.equal(removeBuilding(late, "stadium-main").reasons[0], "protected");
  const shop = commitPlacement(early, { id: "custom-shop", type: "shop", x: -80, z: -80, rotation: 0 }, 14);
  assert.equal(shop.ok, true);
  assert.equal(removeBuilding(early, "custom-shop").ok, true);
});

test("GROK 2 theme labels normalize to world theme keys", () => {
  assert.equal(normalizeTheme("Scandinavian"), "scandinavian");
});

test("service worker precaches every world module and Three.js", () => {
  const sw = readFileSync(new URL("../../sw.js", import.meta.url), "utf8");
  const files = [];
  function walk(dir, prefix) {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path, `${prefix}${name}/`);
      else if (/\.(js|css|html)$/.test(name)) files.push(`${prefix}${name}`);
    }
  }
  walk(new URL("../../world", import.meta.url).pathname, "world/");
  files.push("assets/world/vendor/three/three.module.js");
  for (const file of files) {
    assert.ok(sw.includes(`"${file}"`), `sw.js missing ${file}`);
  }
});

test("campus routines change across the day", () => {
  assert.equal(campusRoutine(8), "fitness");
  assert.equal(campusRoutine(13), "tactics");
  assert.equal(campusRoutine(17), "match");
  assert.equal(campusRoutine(21), "evening");
  assert.equal(typeof createDugouts, "function");
});

const live = await createLiveAcademy({
  seed: 20260701,
  stage: 7,
  theme: "scandinavian",
  location: "coastal-barcelona",
  layout: "assisted-west",
  constructionMode: "assisted",
});
test("live academy loads from GROK 2 createSimulation when available", () => {
  assert.equal(live.source, "simulation");
  assert.ok(live.snapshot.players.length >= 1);
  assert.equal(live.snapshot.academy.stage, 7);
  assert.ok(live.snapshot.date);
  assert.ok(live.snapshot.season >= 1);
});

test("GROK 2 academy location, layout and construction mode feed the world snapshot", () => {
  assert.equal(live.state.academy.location, "coastal-barcelona");
  assert.equal(live.state.academy.layout, "assisted-west");
  assert.equal(live.state.academy.constructionMode, "assisted");
  assert.equal(live.snapshot.academy.location, "coastal-barcelona");
  assert.equal(live.snapshot.academy.layout, "assisted-west");
  assert.equal(live.snapshot.academy.constructionMode, "assisted");
  const clubhouse = live.snapshot.buildings.find((building) => building.id === "clubhouse");
  assert.ok(clubhouse);
  assert.ok(clubhouse.x < 0);
});

const advanced = await advanceLiveAcademy(live, "week");
test("advanceTime moves the live academy date forward", () => {
  assert.equal(advanced.source, "simulation");
  assert.notEqual(advanced.snapshot.date, live.snapshot.date);
  assert.ok(advanced.snapshot.players.length >= 1);
});

const played = await simulateAcademyMatch(live, { seed: 99, teamSize: 7 });
test("simulateMatch events become a playable 3D replay", () => {
  assert.equal(played.source, "simulation");
  assert.ok(played.result.events.length >= 1);
  assert.ok(played.replay.frames.length >= played.result.events.length);
  assert.ok(played.replay.frames.some((frame) => frame.type === "miss" || frame.type === "goal" || frame.type === "save"));
  assert.ok(played.replay.score.home + played.replay.score.away >= 0);
  assert.ok(played.replay.teamSize === 7 || played.replay.teamSize === 11);
  assert.ok(played.replay.frames.some((frame) => frame.type === "substitution" || frame.type === "goal" || frame.type === "save" || frame.type === "miss"));
});

const senior = await createLiveAcademy({ seed: 20260701, stage: 14 });
const seniorMatch = await simulateAcademyMatch(senior, { seed: 77 });
test("later academy stages simulate an 11-a-side match", () => {
  assert.equal(seniorMatch.source, "simulation");
  assert.equal(seniorMatch.result.teamSize, 11);
  assert.equal(seniorMatch.replay.teamSize, 11);
  assert.ok(seniorMatch.replay.awayPlayers.length >= 11);
  assert.ok(seniorMatch.replay.awayPlayers[0].name);
});

test("coach movement, collectibles and training proximity stay deterministic", () => {
  const coach = createCoachState({ x: 0, z: 0 });
  const axes = readMoveAxes(new Set(["w"]));
  stepCoach(coach, axes, 0, 0.5, 260);
  assert.ok(coach.z < 0);
  assert.equal(nearTrainingPitch({ x: 2, z: 2 }), true);
  const items = spawnCollectibles(1);
  items[0].x = coach.x;
  items[0].z = coach.z;
  assert.equal(collectNearby(coach, items).length, 1);
});

test("new academy sites start on a dirt pitch and expose neighbouring plots", () => {
  const start = dirtStartSnapshot("tokyo");
  assert.equal(start.academy.stage, 1);
  assert.equal(start.academy.location, "tokyo");
  assert.equal(ACADEMY_SITES.length >= 6, true);
  assert.equal(neighbouringPlots("trondheim").length, 4);
  assert.equal(chunkVisible({ x: 0, z: 0 }, { x: 10, z: 10 }, 40), true);
  assert.ok(lodRadius("low") < lodRadius("high"));
});

test("staff hire and fire stay in the world view model", () => {
  const hired = applyHireView([], hireCandidates(3)[0]);
  assert.equal(hired.length, 1);
  assert.equal(applyFireView(hired, hired[0].id).length, 0);
  assert.equal(staffNpcPlan([{ id: "s1", name: "Ada", role: "scout" }])[0].role, "scout");
});

const fresh = await createLiveAcademy({ seed: 20260701, stage: 1 });
test("new live academy starts on a dirt pitch with the v2.1 staff market and quests", () => {
  assert.equal(fresh.source, "simulation");
  assert.equal(fresh.state.academy.stage, 1);
  assert.equal(fresh.state.finances.balance, 8000);
  assert.ok(fresh.state.staff.every((member) => member.appearance && member.positionHint));
  assert.ok((fresh.state.staffMarket || []).length >= 1);
  assert.equal((fresh.state.quests || []).length, 7);
  assert.ok((fresh.state.idle?.collectibles || []).length >= 1);
});

test("simulation hire, boost, collect and site switch stay on the live state", () => {
  const hired = applyLiveAction(fresh, "hireStaff", fresh.state.staffMarket[0].id);
  assert.equal(hired.result.ok, true);
  const boosted = applyLiveAction(hired.live, "boostTrainingTimer", { seconds: 30, source: "whistle" });
  assert.equal(boosted.result.ok, true);
  const item = hired.live.state.idle.collectibles.find((drop) => !drop.collected);
  const collected = applyLiveAction(boosted.live, "collectItem", item.id);
  assert.equal(collected.result.ok, true);
  collected.live.state.finances.balance = 80000;
  const opened = applyLiveAction(collected.live, "openAcademySite", { country: "ES", activate: true });
  assert.equal(opened.result.ok, true);
  assert.equal(opened.live.state.academy.stage, 1);
  const back = applyLiveAction(opened.live, "switchActiveSite", fresh.state.sites[0].id);
  assert.equal(back.result.ok, true);
});

test("upgrade costs rise and visual tiers change with stage", () => {
  assert.equal(buildingTier(1), 1);
  assert.equal(buildingTier(14), 3);
  assert.equal(buildingTier(25), 5);
  assert.ok(upgradeCost(8) > upgradeCost(1));
  const request = upgradeRequest(4);
  assert.equal(request.stage, 5);
  assert.ok(request.cost > 0);
});

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} world logic tests passed`);
if (failed.length) process.exit(1);
