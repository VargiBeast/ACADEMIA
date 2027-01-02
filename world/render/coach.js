import { createFootballer, animateFootballer } from "./characters.js";

function nameTag(THREE, text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(12, 28, 22, 0.72)";
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(8, 16, 496, 64, 18);
    ctx.fill();
  } else {
    ctx.fillRect(8, 16, 496, 64);
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 60);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(4.6, 0.86, 1);
  sprite.position.y = 2.35;
  return sprite;
}

export function createCoachAvatar(THREE, label = "Coach - Pro License") {
  const actor = createFootballer(
    THREE,
    {
      id: "coach",
      name: label,
      role: "STAFF",
      kit: { shirt: "#2f6fed", shorts: "#1c2f4a", socks: "#f4f7f2" },
    },
    "high",
  );
  actor.group.name = "coach";
  actor.group.add(nameTag(THREE, label));
  const whistle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: "#f0c14a", metalness: 0.45, roughness: 0.3 }),
  );
  whistle.rotation.z = Math.PI / 2;
  whistle.position.set(0.18, 1.18, 0.16);
  actor.group.add(whistle);
  return actor;
}

export function animateCoach(coach, t, moving, reducedMotion) {
  if (!coach) return;
  coach.activity = moving ? "pass" : "keeper";
  animateFootballer(coach, t, reducedMotion || !moving);
}
