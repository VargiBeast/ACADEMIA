import { neighbouringPlots, chunkVisible, lodRadius, WORLD_RADIUS } from "../logic/sites.js";

function mat(THREE, color, extras = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: extras.roughness ?? 0.7,
    metalness: extras.metalness ?? 0.04,
  });
}

function road(THREE, x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat(THREE, "#5d646c", { roughness: 0.85 }));
  mesh.position.set(x, 0.03, z);
  mesh.receiveShadow = true;
  return mesh;
}

function townHouse(THREE, x, z, tint) {
  const house = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 6), mat(THREE, tint));
  body.position.y = 2.1;
  body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.2, 4), mat(THREE, "#8d4b3a"));
  roof.position.y = 5.2;
  roof.rotation.y = Math.PI / 4;
  house.add(body, roof);
  house.position.set(x, 0, z);
  return house;
}

export function createOpenWorld(THREE, siteId = "trondheim", look = {}, quality = "medium") {
  const group = new THREE.Group();
  group.name = "open-world";
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(WORLD_RADIUS + 20, 48),
    mat(THREE, look.grass || "#4c9a45", { roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  group.add(ground);

  group.add(road(THREE, 0, 110, 8, 140));
  group.add(road(THREE, 110, 20, 140, 8));
  group.add(road(THREE, -110, 8, 140, 8));
  group.add(road(THREE, 0, -110, 8, 120));

  const chunks = [];
  const plots = neighbouringPlots(siteId);
  plots.forEach((plot) => {
    const chunk = new THREE.Group();
    chunk.position.set(plot.x, 0, plot.z);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(plot.w, 0.08, plot.d), mat(THREE, "#c2b089"));
    pad.position.y = 0.04;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), mat(THREE, "#f4f7f2"));
    post.position.set(0, 1.1, plot.d / 2 - 1);
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 0.1), mat(THREE, "#ffe14a"));
    board.position.set(0, 2.1, plot.d / 2 - 1);
    chunk.add(pad, post, board);
    chunk.userData.plotId = plot.id;
    group.add(chunk);
    chunks.push({ group: chunk, x: plot.x, z: plot.z });
  });

  const town = new THREE.Group();
  const houseCount = quality === "low" ? 6 : quality === "high" ? 14 : 10;
  for (let i = 0; i < houseCount; i++) {
    town.add(townHouse(THREE, -40 + i * 9, 188 + (i % 3) * 8, i % 2 ? "#f0e2c8" : "#d9dde3"));
  }
  group.add(town);
  chunks.push({ group: town, x: 0, z: 190 });

  return {
    group,
    plots,
    update(coach, qualityName = quality) {
      const radius = lodRadius(qualityName);
      chunks.forEach((chunk) => {
        chunk.group.visible = chunkVisible(chunk, coach, radius);
      });
    },
    dispose() {},
  };
}
