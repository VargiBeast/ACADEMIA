/** Playable coach movement, proximity and collect rules. No money is written here. */

export const COACH_SPEED = 9.2;
export const COLLECT_RADIUS = 1.8;
export const PITCH_NEAR = { x: 40, z: 28 };

export function createCoachState(spawn = {}) {
  return {
    x: Number.isFinite(Number(spawn.x)) ? Number(spawn.x) : 14,
    z: Number.isFinite(Number(spawn.z)) ? Number(spawn.z) : 78,
    yaw: Number.isFinite(Number(spawn.yaw)) ? Number(spawn.yaw) : Math.PI,
    moving: false,
  };
}

export function readMoveAxes(keys = new Set(), stick = {}) {
  let x = Number(stick.x) || 0;
  let z = Number(stick.z) || 0;
  if (keys.has("a") || keys.has("A") || keys.has("ArrowLeft")) x -= 1;
  if (keys.has("d") || keys.has("D") || keys.has("ArrowRight")) x += 1;
  if (keys.has("w") || keys.has("W") || keys.has("ArrowUp")) z -= 1;
  if (keys.has("s") || keys.has("S") || keys.has("ArrowDown")) z += 1;
  const length = Math.hypot(x, z);
  if (length > 1) {
    x /= length;
    z /= length;
  }
  return { x, z };
}

export function cameraRelativeMove(axes, cameraTheta = 0) {
  const forwardX = -Math.sin(cameraTheta);
  const forwardZ = -Math.cos(cameraTheta);
  const rightX = Math.cos(cameraTheta);
  const rightZ = -Math.sin(cameraTheta);
  return {
    x: rightX * axes.x + forwardX * -axes.z,
    z: rightZ * axes.x + forwardZ * -axes.z,
  };
}

export function stepCoach(coach, axes, cameraTheta, dt, landRadius = 78) {
  const move = cameraRelativeMove(axes, cameraTheta);
  const speed = Math.hypot(move.x, move.z);
  coach.moving = speed > 0.05;
  if (!coach.moving) return coach;
  coach.x += move.x * COACH_SPEED * dt;
  coach.z += move.z * COACH_SPEED * dt;
  const limit = Math.max(8, landRadius - 3);
  const dist = Math.hypot(coach.x, coach.z);
  if (dist > limit) {
    coach.x *= limit / dist;
    coach.z *= limit / dist;
  }
  coach.yaw = Math.atan2(move.x, move.z);
  return coach;
}

export function nearTrainingPitch(coach, pitch = { x: 0, z: 0 }) {
  return Math.abs(coach.x - pitch.x) <= PITCH_NEAR.x && Math.abs(coach.z - pitch.z) <= PITCH_NEAR.z;
}

export function collectNearby(coach, items = [], radius = COLLECT_RADIUS) {
  const taken = [];
  for (const item of items) {
    if (item.collected) continue;
    if (Math.hypot(coach.x - item.x, coach.z - item.z) <= radius) {
      item.collected = true;
      taken.push(item);
    }
  }
  return taken;
}

export function spawnCollectibles(stage = 1) {
  const count = Math.min(10, 3 + Math.floor(stage / 3));
  const items = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.4;
    const radius = 18 + (i % 3) * 7;
    items.push({
      id: `pickup-${i + 1}`,
      kind: i % 2 === 0 ? "gift" : "cash",
      x: Math.cos(angle) * radius,
      z: 26 + Math.sin(angle) * (radius * 0.45),
      collected: false,
    });
  }
  return items;
}

export function trainingBoostEvent(coach, source = "proximity") {
  if (!nearTrainingPitch(coach)) return null;
  return {
    type: "training-boost",
    source,
    seconds: 30,
    x: coach.x,
    z: coach.z,
  };
}

export function followCameraPose(coach, distance = 11, height = 5.4, yaw = 0) {
  return {
    x: coach.x + Math.sin(yaw) * distance,
    y: height,
    z: coach.z + Math.cos(yaw) * distance,
    lookX: coach.x,
    lookY: 3.2,
    lookZ: coach.z,
  };
}
