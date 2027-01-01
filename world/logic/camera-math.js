/** Pure camera helpers used by the runtime and by Node tests. */

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function sphericalToCartesian(radius, phi, theta, target = { x: 0, y: 0, z: 0 }) {
  const sinPhi = Math.sin(phi);
  return {
    x: target.x + radius * sinPhi * Math.sin(theta),
    y: target.y + radius * Math.cos(phi),
    z: target.z + radius * sinPhi * Math.cos(theta),
  };
}

export function applyOrbitDelta(state, dx, dy, width, height) {
  const next = { ...state };
  next.theta -= (dx / Math.max(1, width)) * Math.PI * 1.4;
  next.phi = clamp(next.phi + (dy / Math.max(1, height)) * Math.PI, 0.12, Math.PI * 0.48);
  return next;
}

export function applyZoom(state, delta, minRadius, maxRadius) {
  const next = { ...state };
  const factor = delta > 0 ? 1.08 : 0.92;
  next.radius = clamp(next.radius * factor, minRadius, maxRadius);
  return next;
}

export function pinchDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function collideCamera(cameraPos, target, obstacles, minDistance = 2.4) {
  const dir = {
    x: cameraPos.x - target.x,
    y: cameraPos.y - target.y,
    z: cameraPos.z - target.z,
  };
  const length = Math.hypot(dir.x, dir.y, dir.z) || 1;
  dir.x /= length;
  dir.y /= length;
  dir.z /= length;
  let allowed = length;
  for (const box of obstacles) {
    const hit = rayAabb(target, dir, box);
    if (hit !== null && hit > minDistance && hit < allowed) allowed = hit - 0.4;
  }
  allowed = Math.max(minDistance, allowed);
  return {
    x: target.x + dir.x * allowed,
    y: Math.max(1.2, target.y + dir.y * allowed),
    z: target.z + dir.z * allowed,
  };
}

export function rayAabb(origin, dir, box) {
  let tmin = 0;
  let tmax = Infinity;
  for (const axis of ["x", "y", "z"]) {
    const o = origin[axis];
    const d = dir[axis];
    const min = box[`min${axis.toUpperCase()}`];
    const max = box[`max${axis.toUpperCase()}`];
    if (Math.abs(d) < 1e-8) {
      if (o < min || o > max) return null;
      continue;
    }
    let t1 = (min - o) / d;
    let t2 = (max - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  return tmin >= 0 ? tmin : tmax >= 0 ? tmax : null;
}

export const MODE_PRESETS = {
  orbit: { radius: 78, phi: 1.05, theta: 0.7, targetY: 2 },
  aerial: { radius: 118, phi: 0.42, theta: 0.2, targetY: 0 },
  ground: { radius: 28, phi: 1.38, theta: 0.9, targetY: 1.6 },
  firstPerson: { radius: 0.2, phi: 1.45, theta: 0.4, targetY: 1.7 },
  thirdPerson: { radius: 8.5, phi: 1.22, theta: 0.5, targetY: 1.5 },
  cinematic: { radius: 96, phi: 0.92, theta: 0.15, targetY: 3 },
};
