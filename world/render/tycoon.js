function mat(THREE, color, extras = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: extras.roughness ?? 0.55,
    metalness: extras.metalness ?? 0.06,
    emissive: extras.emissive ?? "#000000",
    emissiveIntensity: extras.emissiveIntensity ?? 0,
    transparent: extras.transparent ?? false,
    opacity: extras.opacity ?? 1,
    map: extras.map ?? null,
  });
}

function starMesh(THREE) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.38 : 0.16;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(THREE, "#ffe14a", { roughness: 0.35 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.1;
  return mesh;
}

function lampPost(THREE) {
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8), mat(THREE, "#d5dde6", { metalness: 0.35 }));
  pole.position.y = 1.8;
  pole.castShadow = true;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    mat(THREE, "#fff4b0", { emissive: "#ffe9a0", emissiveIntensity: 0.55 }),
  );
  bulb.position.y = 3.65;
  lamp.add(pole, bulb);
  return lamp;
}

function stylizedTree(THREE, tint) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.7, 7), mat(THREE, "#8a5a32"));
  trunk.position.y = 0.85;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), mat(THREE, tint, { roughness: 0.7 }));
  crown.position.y = 2.35;
  crown.castShadow = true;
  tree.add(trunk, crown);
  return tree;
}

export function createTycoonCampus(THREE, stage = 1, landRadius = 78) {
  const group = new THREE.Group();
  group.name = "tycoon-campus";
  if (stage <= 2) return { group, dispose() {} };
  const pathMat = mat(THREE, "#2ec4c7", { roughness: 0.42 });
  const paths = [
    [0, 30, 7.2, 34],
    [20, 18, 26, 5.2],
    [-20, 18, 26, 5.2],
    [0, -6, 5.2, 18],
  ];
  if (stage >= 6) paths.push([34, 8, 5.2, 22], [-34, 8, 5.2, 22]);
  if (stage >= 12) paths.push([0, 48, 8, 16], [46, 0, 16, 5.2]);
  for (const [x, z, w, d] of paths) {
    const path = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), pathMat);
    path.position.set(x, 0.045, z);
    path.receiveShadow = true;
    group.add(path);
  }
  const starCount = stage >= 10 ? 16 : 8;
  for (let i = 0; i < starCount; i++) {
    const star = starMesh(THREE);
    star.position.x = -14 + (i % 5) * 6.4;
    star.position.z = 24 + Math.floor(i / 5) * 6.5;
    group.add(star);
  }
  const lampCount = Math.min(12, 4 + Math.floor(stage / 2));
  for (let i = 0; i < lampCount; i++) {
    const lamp = lampPost(THREE);
    const side = i % 2 === 0 ? 1 : -1;
    lamp.position.set(side * (11 + (i % 4) * 6), 0, 18 + Math.floor(i / 4) * 9);
    group.add(lamp);
  }
  if (stage >= 4) {
    const statue = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.45, 12), mat(THREE, "#d5dbe2"));
    plinth.position.y = 0.22;
    const figure = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.15, 4, 8), mat(THREE, "#f0c14a", { metalness: 0.25 }));
    figure.position.y = 1.35;
    statue.add(plinth, figure);
    statue.position.set(14, 0, 34);
    group.add(statue);
  }
  const treeCount = Math.min(22, 6 + stage);
  for (let i = 0; i < treeCount; i++) {
    const tree = stylizedTree(THREE, i % 2 ? "#3ecf4a" : "#2fb33d");
    const angle = (i / treeCount) * Math.PI * 2;
    const radius = Math.min(landRadius - 8, 54 + (i % 4) * 3.5);
    tree.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    group.add(tree);
  }
  if (stage >= 14) group.add(createStadiumDressing(THREE, stage));
  return { group, dispose() {} };
}

export function createStadiumDressing(THREE, stage = 18) {
  const group = new THREE.Group();
  group.name = "stadium-dressing";
  const colors = ["#ff5a5a", "#3d8bff", "#ffe14a", "#3ecf4a"];
  const tiers = stage >= 21 ? 3 : 2;
  for (let t = 0; t < tiers; t++) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(42 + t * 2.2, 0.28, 8, 36, Math.PI),
      mat(THREE, colors[t % colors.length], { roughness: 0.4 }),
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 8 + t * 2.4;
    group.add(band);
  }
  const frameMat = mat(THREE, "#f4f7fb", { metalness: 0.2 });
  for (let i = -3; i <= 3; i++) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 12, 6), frameMat);
    beam.position.set(i * 9, 7.2, -36);
    beam.rotation.z = i % 2 ? 0.42 : -0.42;
    group.add(beam);
  }
  const signCanvas = document.createElement("canvas");
  signCanvas.width = 1024;
  signCanvas.height = 160;
  const ctx = signCanvas.getContext("2d");
  ctx.fillStyle = "#1d4e89";
  ctx.fillRect(0, 0, 1024, 160);
  ctx.fillStyle = "#ffe14a";
  ctx.font = "800 58px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(stage >= 21 ? "HUNDRED THOUSAND STADIUM" : "ACADEMIA STADIUM", 512, 102);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 4),
    mat(THREE, "#ffffff", { map: new THREE.CanvasTexture(signCanvas) }),
  );
  sign.position.set(0, 13.2, -37.4);
  group.add(sign);
  return group;
}

export function createCollectibleMeshes(THREE, items) {
  const group = new THREE.Group();
  group.name = "collectibles";
  const meshes = items.map((item) => {
    const mesh =
      item.kind === "cash"
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 14), mat(THREE, "#7CFF6B", { metalness: 0.3 }))
        : new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), mat(THREE, "#ff7ad9", { roughness: 0.4 }));
    mesh.position.set(item.x, 1.25, item.z);
    mesh.castShadow = true;
    mesh.userData.pickupId = item.id;
    if (item.kind !== "cash") {
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.16), mat(THREE, "#ffe14a"));
      ribbon.position.y = 0.1;
      mesh.add(ribbon);
    }
    group.add(mesh);
    return { item, mesh };
  });
  return {
    group,
    meshes,
    update(t, reducedMotion) {
      meshes.forEach(({ item, mesh }, i) => {
        mesh.visible = !item.collected;
        if (!item.collected && !reducedMotion) mesh.position.y = 1.25 + Math.sin(t * 3 + i) * 0.16;
        mesh.rotation.y = t * 1.2;
      });
    },
    dispose() {},
  };
}

export function createYouthCrowd(THREE, count = 24) {
  const group = new THREE.Group();
  group.name = "youth-drills";
  const bodyGeo = new THREE.CapsuleGeometry(0.18, 0.55, 3, 6);
  const headGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const bodyMat = mat(THREE, "#ffffff");
  const headMat = mat(THREE, "#f1c27d");
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = ["#2f6fed", "#ff5a5a", "#ffe14a", "#3ecf4a", "#f4f7fb"];
  for (let i = 0; i < count; i++) {
    color.set(palette[i % palette.length]);
    bodies.setColorAt(i, color);
  }
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  group.add(bodies, heads);
  return {
    group,
    update(t, reducedMotion) {
      for (let i = 0; i < count; i++) {
        const lane = (i % 6) - 2.5;
        const run = reducedMotion ? i : t * (2.4 + (i % 3) * 0.3) + i;
        const x = -18 + ((run * 3) % 36);
        const z = 8 + lane * 2.2;
        dummy.position.set(x, 0.62, z);
        dummy.rotation.y = Math.PI / 2;
        dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);
        dummy.position.y = 1.22;
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);
      }
      bodies.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      bodyGeo.dispose();
      headGeo.dispose();
      bodyMat.dispose();
      headMat.dispose();
    },
  };
}

export function createFamilyWalkers(THREE, count = 8) {
  const group = new THREE.Group();
  const people = [];
  const tags = ["Family (well-off)", "Family (local)", "Family (academy)", "Staff"];
  for (let i = 0; i < count; i++) {
    const person = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.2, 0.7, 3, 8),
      mat(THREE, i % 4 === 3 ? "#2f6fed" : "#ff9f43"),
    );
    body.position.y = 0.75;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat(THREE, "#f1c27d"));
    head.position.y = 1.42;
    person.add(body, head);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "rgba(12,28,22,0.7)";
    ctx.fillRect(0, 8, 256, 48);
    ctx.fillStyle = "#fff";
    ctx.font = "700 22px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(tags[i % tags.length], 128, 40);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
    sprite.scale.set(2.8, 0.7, 1);
    sprite.position.y = 2.05;
    person.add(sprite);
    group.add(person);
    people.push({ mesh: person, phase: i * 0.8, lane: i % 3 });
  }
  return {
    group,
    update(dt, reducedMotion) {
      people.forEach((person) => {
        if (!reducedMotion) person.phase += dt * 0.45;
        person.mesh.position.set(Math.sin(person.phase) * 20, 0, 34 + person.lane * 2.4);
        person.mesh.rotation.y = person.phase;
      });
    },
    dispose() {},
  };
}

export function createBoostMarkers(THREE) {
  const group = new THREE.Group();
  const sprites = [];
  for (let i = 0; i < 6; i++) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffe14a";
    ctx.font = "800 36px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("-30s", 64, 44);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
    sprite.scale.set(2.2, 1.1, 1);
    sprite.position.set(-12 + i * 5, 2.4, 6);
    sprite.visible = false;
    group.add(sprite);
    sprites.push(sprite);
  }
  return {
    group,
    setVisible(visible) {
      sprites.forEach((sprite) => {
        sprite.visible = Boolean(visible);
      });
    },
    update(t, reducedMotion) {
      sprites.forEach((sprite, i) => {
        if (!sprite.visible || reducedMotion) return;
        sprite.position.y = 2.4 + Math.sin(t * 3 + i) * 0.2;
      });
    },
    dispose() {},
  };
}
