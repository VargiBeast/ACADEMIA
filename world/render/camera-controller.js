import {
  applyOrbitDelta,
  applyZoom,
  collideCamera,
  damp,
  MODE_PRESETS,
  pinchDistance,
  sphericalToCartesian,
} from "../logic/camera-math.js";
import { aabbFromBuilding } from "../logic/collision.js";

export function createCameraController(THREE, camera, dom, getBuildings) {
  const state = {
    mode: "orbit",
    radius: MODE_PRESETS.orbit.radius,
    phi: MODE_PRESETS.orbit.phi,
    theta: MODE_PRESETS.orbit.theta,
    target: new THREE.Vector3(0, 2, 0),
    desiredTarget: new THREE.Vector3(0, 2, 0),
    cinematic: false,
    transitioning: false,
  };
  const pointers = new Map();
  let lastPinch = 0;
  let dragging = false;
  let moved = 0;

  function obstacles() {
    return getBuildings()
      .filter((b) => !String(b.type).startsWith("pitch") && b.type !== "fence" && b.type !== "parking")
      .map((b) => {
        const box = aabbFromBuilding(b);
        return { minX: box.minX, maxX: box.maxX, minY: 0, maxY: box.h, minZ: box.minZ, maxZ: box.maxZ };
      });
  }

  function applyMode(mode) {
    const preset = MODE_PRESETS[mode] || MODE_PRESETS.orbit;
    state.mode = mode;
    state.radius = preset.radius;
    state.phi = preset.phi;
    state.theta = preset.theta;
    state.desiredTarget.set(0, preset.targetY, 0);
    state.cinematic = mode === "cinematic";
  }

  function onPointerDown(e) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging = true;
    moved = 0;
    dom.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved += Math.hypot(dx, dy);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = pinchDistance(a, b);
      if (lastPinch) {
        const next = applyZoom(state, lastPinch - dist, 8, 180);
        state.radius = next.radius;
      }
      lastPinch = dist;
      return;
    }
    if (!dragging) return;
    if (state.mode === "firstPerson") {
      state.theta -= dx * 0.005;
      state.phi = Math.min(Math.PI * 0.48, Math.max(0.2, state.phi + dy * 0.005));
      return;
    }
    const next = applyOrbitDelta(state, dx, dy, dom.clientWidth, dom.clientHeight);
    state.theta = next.theta;
    state.phi = next.phi;
  }

  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinch = 0;
    if (pointers.size === 0) dragging = false;
  }

  function onWheel(e) {
    e.preventDefault();
    const next = applyZoom(state, e.deltaY, state.mode === "firstPerson" ? 0.2 : 8, 190);
    state.radius = next.radius;
  }

  function onKey(e) {
    if (dom.dataset.placing === "1" || dom.dataset.playable === "1") return;
    if (state.mode !== "firstPerson" && state.mode !== "thirdPerson" && state.mode !== "ground") return;
    const step = 1.4;
    const forward = new THREE.Vector3(Math.sin(state.theta), 0, Math.cos(state.theta));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    if (e.key === "w" || e.key === "ArrowUp") state.desiredTarget.addScaledVector(forward, -step);
    if (e.key === "s" || e.key === "ArrowDown") state.desiredTarget.addScaledVector(forward, step);
    if (e.key === "a" || e.key === "ArrowLeft") state.desiredTarget.addScaledVector(right, -step);
    if (e.key === "d" || e.key === "ArrowRight") state.desiredTarget.addScaledVector(right, step);
  }

  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerUp);
  dom.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);

  return {
    state,
    applyMode,
    reset() {
      applyMode("orbit");
      state.desiredTarget.set(0, 2, 0);
    },
    focus(position) {
      state.desiredTarget.set(position.x, 2.4, position.z);
      state.radius = Math.min(state.radius, 28);
      state.transitioning = true;
    },
    wasDrag() {
      return moved > 6;
    },
    update(dt, reducedMotion) {
      if (state.cinematic && !reducedMotion) state.theta += dt * 0.12;
      state.target.x = damp(state.target.x, state.desiredTarget.x, 4.2, dt);
      state.target.y = damp(state.target.y, state.desiredTarget.y, 4.2, dt);
      state.target.z = damp(state.target.z, state.desiredTarget.z, 4.2, dt);
      const raw = sphericalToCartesian(state.radius, state.phi, state.theta, state.target);
      const collided = collideCamera(raw, state.target, obstacles());
      camera.position.set(collided.x, collided.y, collided.z);
      camera.lookAt(state.target);
    },
    dispose() {
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    },
  };
}
