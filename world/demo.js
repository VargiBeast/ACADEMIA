import { createWorld, listStages } from "./index.js";
import { createMockSnapshot } from "./mock/simulation-mock.js";

const viewport = document.querySelector("#viewport");
const stageInput = document.querySelector("#stage");
const stageName = document.querySelector("#stageName");
const status = document.querySelector("#status");
const events = document.querySelector("#events");
const cameras = document.querySelector("#cameras");
const stages = listStages();

function log(message) {
  const item = document.createElement("li");
  item.textContent = message;
  events.prepend(item);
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

const world = await createWorld(viewport, {
  snapshot: snapshotFor(1),
  onReady(info) {
    status.textContent = info.fallback
      ? "Fallback renderer active"
      : `World ready · quality ${info.quality}`;
  },
  onError(error) {
    status.textContent = error.message;
    log(`Error: ${error.message}`);
  },
  onBuildingSelect(id) {
    log(`Building selected: ${id}`);
  },
  onPlayerSelect(id) {
    log(`Player selected: ${id}`);
  },
  onUpgradeRequest(id) {
    log(`Upgrade preview: ${id}`);
  },
  onPlacementRequest(building) {
    log(`Placement request: ${building.id}`);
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
});

document.querySelector("#hour").addEventListener("input", (e) => world.setTimeOfDay(e.target.value));
document.querySelector("#weather").addEventListener("change", (e) => world.setWeather(e.target.value));
document.querySelector("#quality").addEventListener("change", (e) => world.setQuality(e.target.value));
document.querySelector("#theme").addEventListener("change", (e) => world.setTheme(e.target.value));
document.querySelector("#location").addEventListener("change", () => world.setState(snapshotFor(stageInput.value)));
document.querySelector("#placeShop").addEventListener("click", () => {
  world.setConstructionMode("custom");
  const result = world.commitPlacement?.({
    id: `shop-${Date.now()}`,
    type: "shop",
    x: 18,
    z: 44,
    rotation: 0,
  });
  log(result?.ok ? "Shop placed" : `Placement blocked: ${(result?.reasons || []).join(", ")}`);
});
document.querySelector("#undoBuild").addEventListener("click", () => world.undoConstruction?.());
document.querySelector("#construction").addEventListener("change", (e) => {
  world.setConstructionMode(e.target.value);
  if (e.target.value === "assisted") {
    world.setState(createMockSnapshot({ academy: { stage: Number(stageInput.value), layout: "assisted-west" } }));
  }
});
document.querySelector("#resetCam").addEventListener("click", () => world.resetCamera?.());
document.querySelector("#cinematic").addEventListener("click", () => world.setCameraMode("cinematic"));
document.querySelector("#upgrade").addEventListener("click", () => {
  const next = Math.min(25, Number(stageInput.value) + 1);
  stageInput.value = String(next);
  stageInput.dispatchEvent(new Event("input"));
  world.previewUpgrade({ stage: next, upgradeId: `stage-${next}` });
});
