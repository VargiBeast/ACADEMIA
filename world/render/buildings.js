import { footprint } from "../logic/catalog.js";
import { buildingTier } from "../logic/tiers.js";

function mat(THREE, color, extras = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: extras.roughness ?? 0.72,
    metalness: extras.metalness ?? 0.08,
    transparent: extras.transparent ?? false,
    opacity: extras.opacity ?? 1,
    emissive: extras.emissive ?? "#000000",
    emissiveIntensity: extras.emissiveIntensity ?? 0,
    map: extras.map ?? null,
    flatShading: extras.flatShading ?? false,
  });
}

function box(THREE, w, h, d, material, y = h / 2) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addWindows(THREE, group, w, h, d, color = "#f3d48a") {
  const winMat = mat(THREE, color, { emissive: color, emissiveIntensity: 0.35, roughness: 0.3 });
  const cols = Math.max(2, Math.floor(w / 3.2));
  for (let i = 0; i < cols; i++) {
    const win = box(THREE, 1.1, 1.2, 0.12, winMat, h * 0.55);
    win.position.x = -w / 2 + 1.6 + i * ((w - 2.4) / Math.max(1, cols - 1));
    win.position.z = d / 2 + 0.04;
    group.add(win);
  }
}

function roof(THREE, w, d, color) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.4, 4), mat(THREE, color, { flatShading: true }));
  mesh.rotation.y = Math.PI / 4;
  mesh.position.y = 0;
  mesh.castShadow = true;
  return mesh;
}

function pitchMesh(THREE, building, textures, pitchKind) {
  const group = new THREE.Group();
  const dirt = building.type === "pitchDirt";
  const length = dirt ? 62 : 68;
  const width = dirt ? 40 : 44;
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(length, width),
    new THREE.MeshStandardMaterial({
      map: textures.pitch(dirt ? pitchKind : pitchKind === "dirt" ? "grass" : pitchKind),
      roughness: dirt ? 0.95 : 0.82,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.04;
  surface.receiveShadow = true;
  group.add(surface);

  const postMat = mat(THREE, dirt ? "#c4a574" : "#f4f7f2", { roughness: 0.45 });
  const netMat = mat(THREE, "#dfe8d8", { transparent: true, opacity: 0.28 });
  for (const side of [-1, 1]) {
    const goal = new THREE.Group();
    const left = box(THREE, 0.18, dirt ? 2.2 : 2.6, 0.18, postMat, dirt ? 1.1 : 1.3);
    left.position.z = -3.6;
    const right = left.clone();
    right.position.z = 3.6;
    const bar = box(THREE, 0.18, 0.18, 7.4, postMat, dirt ? 2.2 : 2.6);
    const net = new THREE.Mesh(new THREE.BoxGeometry(1.6, dirt ? 2.1 : 2.5, 7.2), netMat);
    net.position.set(side * -0.8, dirt ? 1.05 : 1.25, 0);
    goal.add(left, right, bar, net);
    goal.position.set(side * (length / 2 - 0.4), 0, 0);
    group.add(goal);
  }

  if (dirt) {
    const ropeMat = mat(THREE, "#d8c39a", { roughness: 0.9 });
    for (const z of [-width / 2 - 0.6, width / 2 + 0.6]) {
      const rope = box(THREE, length + 1.2, 0.06, 0.06, ropeMat, 0.55);
      rope.position.z = z;
      group.add(rope);
    }
    for (const x of [-length / 2 - 0.6, length / 2 + 0.6]) {
      const rope = box(THREE, 0.06, 0.06, width + 1.2, ropeMat, 0.55);
      rope.position.x = x;
      group.add(rope);
    }
    for (const [x, z] of [
      [-length / 2, -width / 2],
      [-length / 2, width / 2],
      [length / 2, -width / 2],
      [length / 2, width / 2],
    ]) {
      const stake = box(THREE, 0.1, 0.9, 0.1, mat(THREE, "#6b4a2c"), 0.45);
      stake.position.set(x, 0, z);
      group.add(stake);
    }
  }

  if (!dirt || pitchKind === "dirt-lined") {
    const flagMat = mat(THREE, "#e23b3b");
    for (const [x, z] of [
      [-length / 2, -width / 2],
      [-length / 2, width / 2],
      [length / 2, -width / 2],
      [length / 2, width / 2],
    ]) {
      const pole = box(THREE, 0.06, dirt ? 1.3 : 1.6, 0.06, mat(THREE, dirt ? "#c4a574" : "#f4f7f2"), dirt ? 0.65 : 0.8);
      pole.position.set(x, 0, z);
      const flag = box(THREE, 0.5, 0.28, 0.04, flagMat, dirt ? 1.15 : 1.4);
      flag.position.set(x + 0.25, 0, z);
      flag.userData.cornerFlag = true;
      group.add(pole, flag);
    }
  }
  return group;
}

function timberHall(THREE, w, d, h, wall, roofColor, textures, look = {}) {
  const group = new THREE.Group();
  const wood = look.theme === "scandinavian" || look.theme === "historic" || look.theme === "japanese" || !look.theme;
  group.add(box(THREE, w, h, d, mat(THREE, wall, wood ? { map: textures.wood() } : { roughness: 0.62 })));
  const r = roof(THREE, w, d, roofColor);
  r.position.y = h + 1.1;
  group.add(r);
  addWindows(THREE, group, w, h, d);
  const door = box(THREE, 1.4, 2.3, 0.12, mat(THREE, "#3b2718"), 1.15);
  door.position.z = d / 2 + 0.05;
  group.add(door);
  applyThemeTrim(THREE, group, w, d, h, look);
  return group;
}

function modernBlock(THREE, w, d, h, wall, glassMap, look = {}) {
  const group = new THREE.Group();
  group.add(box(THREE, w, h, d, mat(THREE, wall, { roughness: 0.55 })));
  const glass = box(THREE, w * 0.86, h * 0.62, 0.12, mat(THREE, "#8ec4d6", { map: glassMap, transparent: true, opacity: 0.72, metalness: 0.4, roughness: 0.15 }), h * 0.52);
  glass.position.z = d / 2 + 0.04;
  group.add(glass);
  const slab = box(THREE, w + 0.6, 0.28, d + 0.6, mat(THREE, look.roof || "#d9dde0"), h + 0.1);
  group.add(slab);
  applyThemeTrim(THREE, group, w, d, h, look);
  return group;
}

function applyThemeTrim(THREE, group, w, d, h, look = {}) {
  const theme = look.theme;
  const accent = look.accent || "#c1f870";
  if (theme === "japanese") {
    group.add(box(THREE, w + 1.2, 0.18, d + 1.2, mat(THREE, look.roof || "#3a3330"), h + 0.15));
    const post = box(THREE, 0.18, h * 0.7, 0.18, mat(THREE, accent), h * 0.35);
    post.position.set(-w / 2 + 0.4, 0, d / 2 + 0.2);
    group.add(post);
  } else if (theme === "mediterranean" || theme === "brazilian") {
    group.add(box(THREE, w + 0.4, 0.28, d + 0.4, mat(THREE, look.roof || "#c4653a"), h + 0.2));
    if (theme === "brazilian") {
      group.add(box(THREE, w + 0.2, 0.22, d + 0.2, mat(THREE, look.accent || "#ffd24a"), h * 0.62));
    }
  } else if (theme === "middleEasternLuxury") {
    group.add(box(THREE, w + 0.5, 0.22, d + 0.5, mat(THREE, accent, { metalness: 0.45, roughness: 0.35 }), h + 0.18));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.18, 12, 8), mat(THREE, accent, { metalness: 0.35 }));
    dome.position.y = h + 1.4;
    group.add(dome);
  } else if (theme === "manhattan" || theme === "futuristic") {
    const mast = box(THREE, 0.16, 3.2, 0.16, mat(THREE, accent, { metalness: 0.5 }), h + 1.8);
    group.add(mast);
  } else if (theme === "historic") {
    group.add(box(THREE, w + 0.3, 0.45, d + 0.3, mat(THREE, "#8a6a4a"), 0.22));
  } else if (theme === "billionaire") {
    group.add(box(THREE, w + 0.4, 0.16, d + 0.4, mat(THREE, accent, { metalness: 0.55, roughness: 0.28 }), h + 0.12));
  } else if (theme === "europeanElite") {
    const chimney = box(THREE, 0.7, 1.8, 0.7, mat(THREE, "#8d5a4a"), h + 1.4);
    chimney.position.x = w * 0.28;
    group.add(chimney);
  } else if (theme === "scandinavian" || !theme) {
    group.add(box(THREE, w + 0.8, 0.22, d + 0.8, mat(THREE, look.roof || "#3f4a3a"), h + 0.18));
    const beam = box(THREE, 0.16, h * 0.72, 0.16, mat(THREE, "#6b4328"), h * 0.36);
    beam.position.set(-w / 2 + 0.35, 0, d / 2 + 0.12);
    group.add(beam);
  }
}

function floodlight(THREE, night) {
  const group = new THREE.Group();
  group.add(box(THREE, 0.28, 15, 0.28, mat(THREE, "#8b9298", { metalness: 0.6, roughness: 0.35 }), 7.5));
  const head = box(THREE, 2.4, 0.7, 0.8, mat(THREE, night ? "#fff6c8" : "#dfe4e8", { emissive: night ? "#ffe9a0" : "#000", emissiveIntensity: night ? 0.9 : 0 }), 15.2);
  group.add(head);
  return group;
}

function grandstand(THREE, night, look = {}) {
  const group = new THREE.Group();
  group.add(box(THREE, 26, 1.2, 7, mat(THREE, look.wall || "#8d9398"), 0.6));
  for (let i = 0; i < 5; i++) {
    const row = box(THREE, 25, 0.45, 1.1, mat(THREE, i % 2 ? look.accent || "#c1f870" : "#1d3b2c"), 1.4 + i * 0.55);
    row.position.z = -2.4 + i * 1.05;
    group.add(row);
  }
  const roofMesh = box(THREE, 27, 0.25, 8, mat(THREE, look.roof || "#2a3338", { metalness: 0.4 }), 6.2);
  group.add(roofMesh);
  if (night) {
    const lamp = box(THREE, 8, 0.2, 0.3, mat(THREE, "#fff4c4", { emissive: "#ffe9a0", emissiveIntensity: 0.8 }), 5.9);
    group.add(lamp);
  }
  return group;
}

function megaStadium(THREE, night, textures, look = {}, academyName = "ACADEMIA", spectacular = false) {
  const group = stadiumBowl(THREE, night, textures, look, academyName);
  const tiers = spectacular ? 4 : 3;
  const colors = [look.accent || "#c1f870", "#3d8bff", "#ffe14a", "#ff5a5a"];
  for (let t = 0; t < tiers; t++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(40 + t * 2.2, 0.38, 8, 36),
      mat(THREE, colors[t % colors.length], { roughness: 0.35, metalness: 0.15 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 8.4 + t * 1.5;
    group.add(ring);
  }
  for (const [x, z] of [
    [-52, -38],
    [52, -38],
    [-52, 38],
    [52, 38],
  ]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, spectacular ? 28 : 22, 8), mat(THREE, "#e8eef4", { metalness: 0.3 }));
    tower.position.set(x, spectacular ? 14 : 11, z);
    const lamp = box(THREE, 3.2, 0.5, 1.2, mat(THREE, "#fff6c8", { emissive: "#ffe9a0", emissiveIntensity: night || spectacular ? 1.1 : 0.25 }), spectacular ? 28 : 22);
    lamp.position.set(x, 0, z);
    group.add(tower, lamp);
  }
  const crown = new THREE.Mesh(
    new THREE.TorusGeometry(spectacular ? 46 : 42, 0.28, 8, 32),
    mat(THREE, "#f4f7fb", { metalness: 0.4, roughness: 0.25 }),
  );
  crown.rotation.x = Math.PI / 2;
  crown.position.y = spectacular ? 20 : 16;
  group.add(crown);
  if (spectacular) {
    for (const x of [-28, 28]) {
      const wing = box(THREE, 16, 18, 12, mat(THREE, look.wall || "#e7eef6", { roughness: 0.35 }), 9);
      wing.position.set(x, 0, 42);
      const glass = box(THREE, 14, 10, 0.2, mat(THREE, "#8ec4d6", { transparent: true, opacity: 0.7, metalness: 0.35 }), 10);
      glass.position.set(x, 0, 48.2);
      group.add(wing, glass);
    }
    const academy = box(THREE, 34, 14, 16, mat(THREE, look.wall || "#f4f1ea"), 7);
    academy.position.set(0, 0, 44);
    const sign = box(THREE, 18, 2.2, 0.3, mat(THREE, look.accent || "#ffe14a", { emissive: look.accent || "#ffe14a", emissiveIntensity: 0.45 }), 15);
    sign.position.set(0, 0, 52.2);
    group.add(academy, sign);
  }
  return group;
}

function stadiumBowl(THREE, night, textures, look = {}, academyName = "ACADEMIA") {
  const group = new THREE.Group();
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(68, 44),
    new THREE.MeshStandardMaterial({
      map: textures?.pitch?.("striped") || null,
      color: textures ? "#ffffff" : "#2f8a34",
      roughness: 0.8,
    }),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.05;
  group.add(pitch);
  const standMat = mat(THREE, "#d5dee6", { roughness: 0.42 });
  const seatMat = mat(THREE, look.accent || "#c1f870");
  for (const [x, z, rot] of [
    [0, -30, 0],
    [0, 30, Math.PI],
    [-42, 0, Math.PI / 2],
    [42, 0, -Math.PI / 2],
  ]) {
    const stand = new THREE.Group();
    stand.add(box(THREE, 70, 8, 10, standMat, 4));
    stand.add(box(THREE, 68, 0.4, 8, seatMat, 5.4));
    for (let i = 0; i < 4; i++) {
      const row = box(THREE, 66, 0.28, 1.1, mat(THREE, i % 2 ? look.accent || "#c1f870" : "#1d3b2c"), 2.2 + i * 0.7);
      row.position.z = -2.4 + i * 1.15;
      stand.add(row);
    }
    stand.add(box(THREE, 72, 0.28, 11, mat(THREE, look.roof || "#2a3338", { metalness: 0.35 }), 8.3));
    stand.position.set(x, 0, z);
    stand.rotation.y = rot;
    group.add(stand);
  }
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 48;
  const ctx2d = canvas.getContext("2d");
  ctx2d.fillStyle = look.accent || "#c1f870";
  ctx2d.fillRect(0, 0, 256, 48);
  ctx2d.fillStyle = "#102419";
  ctx2d.font = "bold 22px sans-serif";
  ctx2d.textAlign = "center";
  ctx2d.fillText(String(academyName || "ACADEMIA").slice(0, 18), 128, 32);
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(16, 1.6, 0.2),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas), roughness: 0.5 }),
  );
  banner.position.set(0, 7.2, -35.2);
  group.add(banner);
  if (night) {
    for (const [x, z] of [
      [-38, -28],
      [38, -28],
      [-38, 28],
      [38, 28],
    ]) {
      const light = floodlight(THREE, true);
      light.position.set(x, 0, z);
      group.add(light);
    }
  }
  return group;
}

export function createBuildingMesh(THREE, building, ctx) {
  const { textures, pitchKind, night, stage, look = {}, academyName, weather } = ctx;
  const group = new THREE.Group();
  group.userData.buildingId = building.id;
  group.userData.buildingType = building.type;
  const timber =
    look.theme !== "manhattan" &&
    look.theme !== "futuristic" &&
    (stage < 11 || look.theme === "scandinavian" || look.theme === "historic" || look.theme === "japanese" || look.theme === "mediterranean" || look.theme === "brazilian");
  const wall = look.wall || (timber ? "#8d5a34" : "#d7d2c6");
  const roofColor = look.roof || (timber ? "#3f4a3a" : "#2c3538");

  switch (building.type) {
    case "pitchDirt":
    case "pitchNatural":
    case "pitchArtificial":
      group.add(pitchMesh(THREE, building, textures, pitchKind));
      break;
    case "changingRooms":
      group.add(timberHall(THREE, 14, 8, 4.2, wall, roofColor, textures, look));
      break;
    case "clubhouse":
      group.add(timberHall(THREE, 18, 12, 6.4, wall, roofColor, textures, look));
      if (look.theme === "japanese") {
        const torii = box(THREE, 4.2, 0.22, 0.22, mat(THREE, look.accent || "#d4544a"), 3.4);
        group.add(torii);
      }
      if (look.theme === "mediterranean" || look.theme === "brazilian") {
        group.add(box(THREE, 18.4, 0.35, 12.4, mat(THREE, look.roof || "#c4653a"), 6.6));
      }
      group.add(box(THREE, 8, 0.2, 4, mat(THREE, "#c2b089"), 0.2));
      break;
    case "indoorArena":
      group.add(
        timber && look.theme !== "manhattan"
          ? timberHall(THREE, 46, 30, 13, wall, roofColor, textures, look)
          : modernBlock(THREE, 46, 30, 13, look.wall || "#d5dde2", textures.glass(), look),
      );
      const sign = box(THREE, 10, 1.4, 0.2, mat(THREE, look.accent || "#c1f870"), 8.4);
      sign.position.z = 15.2;
      group.add(sign);
      break;
    case "offices":
      group.add(modernBlock(THREE, 18, 12, building.id === "headquarters" ? 22 : 10, look.wall || "#e4e0d6", textures.glass(), look));
      break;
    case "gym":
    case "medical":
    case "recovery":
    case "nutrition":
    case "classroom":
    case "laboratory":
    case "scouting":
    case "reception":
    case "shop":
    case "restaurant":
    case "museum":
      group.add(
        stage < 12
          ? timberHall(THREE, footprint(building.type).w, footprint(building.type).d, footprint(building.type).h, wall, roofColor, textures, look)
          : modernBlock(THREE, footprint(building.type).w, footprint(building.type).d, footprint(building.type).h, look.wall || "#ddd8cc", textures.glass(), look),
      );
      break;
    case "accommodation":
    case "hotel":
    case "university":
      group.add(modernBlock(THREE, footprint(building.type).w, footprint(building.type).d, footprint(building.type).h, look.wall || "#e7e2d6", textures.glass(), look));
      break;
    case "floodlight":
      group.add(floodlight(THREE, night));
      break;
    case "grandstand":
      group.add(grandstand(THREE, night, look));
      break;
    case "stadium": {
      const tier = buildingTier(stage);
      group.add(
        tier >= 5
          ? megaStadium(THREE, night, textures, look, academyName, true)
          : tier >= 4
            ? megaStadium(THREE, night, textures, look, academyName, false)
            : stadiumBowl(THREE, night, textures, look, academyName),
      );
      break;
    }
    case "parking": {
      const lot = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), mat(THREE, "#5c6166", { map: textures.concrete() }));
      lot.rotation.x = -Math.PI / 2;
      lot.position.y = 0.05;
      group.add(lot);
      const lineMat = mat(THREE, "#f4f7f2");
      for (let i = -2; i <= 2; i++) {
        const line = box(THREE, 0.12, 0.04, 6.4, lineMat, 0.08);
        line.position.set(i * 4.2, 0, 0);
        group.add(line);
      }
      break;
    }
    case "pool": {
      group.add(box(THREE, 20, 0.28, 12, mat(THREE, "#d9dde0"), 0.14));
      const water = box(THREE, 18, 0.4, 10, mat(THREE, "#3aa0c2", { map: textures.water(), roughness: 0.15, metalness: 0.3 }), 0.28);
      water.userData.poolWater = true;
      group.add(water);
      break;
    }
    case "fountain": {
      group.add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.5, 16), mat(THREE, "#c9c3b6")));
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.2, 8), mat(THREE, "#9fd4e6", { transparent: true, opacity: 0.7 }));
      spout.position.y = 1.3;
      group.add(spout);
      break;
    }
    case "statue":
      group.add(box(THREE, 1.6, 1.2, 1.6, mat(THREE, "#b7b3a8"), 0.6));
      group.add(box(THREE, 0.7, 2.4, 0.5, mat(THREE, look.accent || "#c1f870"), 2.4));
      break;
    case "path":
      group.add(box(THREE, 8, 0.08, 3, mat(THREE, "#2ec4c7", { roughness: 0.42 }), 0.04));
      break;
    case "lamp": {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8), mat(THREE, "#d5dde6", { metalness: 0.35 }));
      pole.position.y = 1.8;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        mat(THREE, "#fff4b0", { emissive: "#ffe9a0", emissiveIntensity: 0.55 }),
      );
      bulb.position.y = 3.65;
      group.add(pole, bulb);
      break;
    }
    case "trainingCage": {
      const cage = new THREE.Mesh(
        new THREE.BoxGeometry(18, 6, 12),
        mat(THREE, "#dfe8d8", { transparent: true, opacity: 0.18 }),
      );
      cage.position.y = 3;
      group.add(cage);
      break;
    }
    case "equipment":
      group.add(box(THREE, 6, 1.2, 2.2, mat(THREE, "#6b4a2c", { map: textures.wood() }), 0.6));
      if (building.id === "bench-north" && stage <= 3) {
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.6, 1.1, 10),
          mat(THREE, "#6f8ea3", { roughness: 0.4, metalness: 0.2 }),
        );
        barrel.position.set(4.2, 0.55, 0);
        group.add(barrel);
      }
      if (building.id === "equipment-shed") {
        const bag = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 8, 8),
          mat(THREE, look.accent || "#c1f870", { roughness: 0.7 }),
        );
        bag.position.set(3.4, 0.55, 0.4);
        group.add(bag);
      }
      break;
    case "fence": {
      const postMat = mat(THREE, "#6b4a2c", { map: textures.wood() });
      for (let x = -34; x <= 34; x += 4) {
        for (const z of [-24, 24]) {
          const post = box(THREE, 0.16, 2.1, 0.16, postMat, 1.05);
          post.position.set(x, 0, z);
          group.add(post);
        }
      }
      for (let z = -24; z <= 24; z += 4) {
        for (const x of [-34, 34]) {
          const post = box(THREE, 0.16, 2.1, 0.16, postMat, 1.05);
          post.position.set(x, 0, z);
          group.add(post);
        }
      }
      for (const z of [-24, 24]) {
        const rail = box(THREE, 68, 0.08, 0.08, postMat, 1.7);
        rail.position.z = z;
        group.add(rail);
      }
      for (const x of [-34, 34]) {
        const rail = box(THREE, 0.08, 0.08, 48, postMat, 1.7);
        rail.position.x = x;
        group.add(rail);
      }
      break;
    }
    case "busStation":
      group.add(box(THREE, 14, 3.4, 4, mat(THREE, look.wall || "#d7d2c6"), 1.7));
      group.add(box(THREE, 15.2, 0.22, 5.2, mat(THREE, look.roof || "#2c3538"), 3.5));
      const stop = box(THREE, 0.18, 2.4, 0.18, mat(THREE, look.accent || "#c1f870"), 1.2);
      stop.position.set(6.4, 0, 2.4);
      group.add(stop);
      break;
    case "rooftopPitch": {
      const roofPitch = pitchMesh(THREE, { type: "pitchNatural" }, textures, "striped");
      roofPitch.scale.setScalar(0.48);
      roofPitch.position.y = 22.2;
      group.add(roofPitch);
      break;
    }
    default:
      group.add(box(THREE, 8, 4, 8, mat(THREE, wall)));
  }

  applyBuildingTier(THREE, group, building, stage, look, night);
  if (weather === "snow" && !String(building.type).startsWith("pitch") && building.type !== "stadium" && building.type !== "parking" && building.type !== "pool" && building.type !== "floodlight" && building.type !== "fence") {
    const size = footprint(building.type, building.rotation);
    const cap = box(THREE, Math.max(3, size.w * 0.72), 0.12, Math.max(3, size.d * 0.72), mat(THREE, "#e8eef2", { roughness: 0.7 }), size.h + 0.18);
    group.add(cap);
  }
  group.position.set(building.x, 0, building.z);
  group.rotation.y = THREE.MathUtils.degToRad(building.rotation || 0);
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.buildingId = building.id;
    }
  });
  return group;
}

function applyBuildingTier(THREE, group, building, stage, look = {}, night = false) {
  const tier = buildingTier(stage);
  if (tier <= 1 || building.type === "fence") return;
  const accent = look.accent || "#c1f870";
  if (String(building.type).startsWith("pitch")) {
    if (tier >= 3) {
      const board = box(THREE, 8, 1.2, 0.2, mat(THREE, "#102419", { emissive: accent, emissiveIntensity: 0.35 }), 1.4);
      board.position.set(0, 0, -24);
      group.add(board);
    }
    return;
  }
  if (tier >= 2) {
    const band = box(THREE, 0.3, 0.3, 0.3, mat(THREE, accent), 0.2);
    band.visible = false;
    group.add(band);
  }
  if (building.type === "gym" || building.type === "medical" || building.type === "classroom" || building.type === "reception" || building.type === "clubhouse" || building.type === "accommodation") {
    if (tier >= 2) {
      const canopy = box(THREE, 6, 0.18, 2.2, mat(THREE, accent), 3.4);
      canopy.position.z = 5.2;
      group.add(canopy);
    }
    if (tier >= 3) {
      const glass = box(THREE, 8, 2.4, 0.12, mat(THREE, "#8ec4d6", { transparent: true, opacity: 0.65, metalness: 0.3 }), 3.2);
      glass.position.z = 6.3;
      group.add(glass);
    }
    if (tier >= 4) {
      const tower = box(THREE, 3.2, 8, 3.2, mat(THREE, look.wall || "#e7eef6"), 8);
      tower.position.set(6, 0, -2);
      group.add(tower);
    }
    if (tier >= 5) {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.18, 8, 20), mat(THREE, accent, { emissive: accent, emissiveIntensity: night ? 0.7 : 0.25 }));
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 12;
      group.add(crown);
    }
  }
}

export function createSelectionHalo(THREE) {
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.8, 32),
    new THREE.MeshBasicMaterial({ color: "#c1f870", side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.12;
  halo.visible = false;
  return halo;
}
