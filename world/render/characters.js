function limb(THREE, w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.65 }),
  );
  mesh.castShadow = true;
  return mesh;
}

export function createFootballer(THREE, player, lod = "high") {
  const group = new THREE.Group();
  group.userData.playerId = player.id;
  group.userData.role = player.role;
  const kit = player.kit || { shirt: "#c1f870", shorts: "#102419", socks: "#f4f7f2" };
  const skin = "#e0b089";

  if (lod === "low") {
    const body = limb(THREE, 0.45, 1.5, 0.3, kit.shirt);
    body.position.y = 0.85;
    group.add(body);
    return { group, lod, parts: {}, player };
  }

  const hips = new THREE.Group();
  hips.position.y = 0.92;
  const torso = limb(THREE, 0.46, 0.52, 0.26, kit.shirt);
  torso.position.y = 0.28;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: skin }));
  head.position.y = 0.66;
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.3, 0.46, 0);
  const leftUpper = limb(THREE, 0.12, 0.32, 0.12, kit.shirt);
  leftUpper.position.y = -0.16;
  const leftLower = limb(THREE, 0.1, 0.3, 0.1, skin);
  leftLower.position.y = -0.46;
  leftArm.add(leftUpper, leftLower);
  const rightArm = leftArm.clone();
  rightArm.position.x = 0.3;
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0, 0);
  const leftThigh = limb(THREE, 0.14, 0.38, 0.14, kit.shorts);
  leftThigh.position.y = -0.2;
  const leftShin = limb(THREE, 0.12, 0.36, 0.12, kit.socks);
  leftShin.position.y = -0.56;
  leftLeg.add(leftThigh, leftShin);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.12;
  hips.add(torso, head, leftArm, rightArm, leftLeg, rightLeg);
  group.add(hips);

  return {
    group,
    lod,
    player,
    parts: { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg },
    phase: Math.random() * Math.PI * 2,
    activity: player.role === "GK" ? "keeper" : "pass",
  };
}

export function createBall(THREE) {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 12),
    new THREE.MeshStandardMaterial({ color: "#f4f7f2", roughness: 0.4 }),
  );
  ball.castShadow = true;
  ball.position.set(0, 0.22, 0);
  return ball;
}

export function animateFootballer(actor, t, reducedMotion) {
  if (!actor.parts.leftLeg) return;
  const speed = reducedMotion ? 0 : 1;
  const swing = Math.sin(t * 6 * speed + actor.phase) * 0.55;
  actor.parts.leftLeg.rotation.x = swing;
  actor.parts.rightLeg.rotation.x = -swing;
  actor.parts.leftArm.rotation.x = -swing * 0.7;
  actor.parts.rightArm.rotation.x = swing * 0.7;
  if (actor.activity === "shoot") {
    actor.parts.rightLeg.rotation.x = -0.2 + Math.max(0, Math.sin(t * 3 + actor.phase)) * 1.1;
  }
  if (actor.activity === "keeper") {
    actor.parts.leftArm.rotation.z = 0.6;
    actor.parts.rightArm.rotation.z = -0.6;
    actor.parts.hips.rotation.z = reducedMotion ? 0 : Math.sin(t * 2.4 + actor.phase) * 0.18;
  } else if (actor.parts.hips) {
    actor.parts.hips.rotation.z = 0;
  }
  if (actor.activity === "header") {
    actor.group.position.y = reducedMotion ? 0 : Math.abs(Math.sin(t * 4 + actor.phase)) * 0.42;
    actor.parts.head.position.y = 0.66 + (reducedMotion ? 0 : Math.abs(Math.sin(t * 4 + actor.phase)) * 0.08);
    return;
  }
  if (actor.activity === "celebrate") {
    actor.parts.leftArm.rotation.z = 0.9;
    actor.parts.rightArm.rotation.z = -0.9;
    actor.group.position.y = reducedMotion ? 0 : Math.abs(Math.sin(t * 8 + actor.phase)) * 0.28;
    return;
  }
  actor.group.position.y = reducedMotion ? 0 : Math.abs(Math.sin(t * 6 + actor.phase)) * 0.04;
}

export function placeDrill(actors, ball, t, pitchCenter = { x: 0, z: 0 }, hour = 16, weather = "clear", youthCenter = null) {
  const evening = hour >= 19 || hour < 7;
  const shelter = weather === "rain" || weather === "snow";
  const session = hour < 11 ? "fitness" : hour < 16 ? "tactics" : "match";
  const n = actors.length;
  actors.forEach((actor, i) => {
    if (actor.player.role === "STAFF") return;
    const ring = actor.player.role === "GK" ? 0 : 1;
    if (evening || shelter) {
      actor.group.position.x = (shelter ? -48 : 46) + (i % 4) * 1.6;
      actor.group.position.z = (shelter ? -10 : 16) + Math.sin(t * 0.6 + i) * 2;
      actor.activity = "pass";
      return;
    }
    if (actor.player.role === "GK") {
      actor.group.position.x = pitchCenter.x - 28;
      actor.group.position.z = pitchCenter.z + Math.sin(t * 0.8) * 3;
      actor.group.rotation.y = Math.PI / 2;
      actor.activity = "keeper";
      return;
    }
    if (session === "fitness") {
      const lane = (i % 4) - 1.5;
      actor.group.position.x = pitchCenter.x - 22 + ((t * 6 + i * 3) % 44);
      actor.group.position.z = pitchCenter.z + lane * 5;
      actor.group.rotation.y = Math.PI / 2;
      actor.activity = "pass";
      return;
    }
    const angle = (i / Math.max(1, n)) * Math.PI * 2 + t * 0.25;
    const radius = (session === "tactics" ? 7 : 10) + (i % 3) * 3;
    const youth = youthCenter && i % 3 === 0;
    const center = youth ? youthCenter : pitchCenter;
    actor.group.position.x = center.x + Math.cos(angle) * radius * ring;
    actor.group.position.z = center.z + Math.sin(angle) * radius * 0.7 * ring;
    actor.group.rotation.y = -angle + Math.PI / 2;
    actor.activity = session === "tactics" && i % 5 === 0 ? "header" : i % 4 === 0 ? "shoot" : "pass";
  });
  if (ball) {
    if (shelter) {
      ball.position.x = -44 + Math.cos(t * 1.1) * 2;
      ball.position.z = -8 + Math.sin(t * 0.9) * 2;
      ball.position.y = 0.22;
    } else {
      ball.position.x = pitchCenter.x + Math.cos(t * 1.4) * 8;
      ball.position.z = pitchCenter.z + Math.sin(t * 1.1) * 5;
      ball.position.y = 0.22 + Math.abs(Math.sin(t * 3.2)) * 0.55;
    }
  }
}
