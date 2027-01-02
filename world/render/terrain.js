export function createTerrain(THREE, textures, landRadius, look = {}, weather = "clear") {
  const group = new THREE.Group();
  group.name = "terrain";

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(landRadius + 36, 64),
    new THREE.MeshStandardMaterial({
      map: weather === "snow" ? null : textures.grass(),
      color: weather === "snow" ? "#e8eef2" : weather === "rain" ? "#3d7a3c" : look.grass || "#4c9a45",
      roughness: weather === "snow" ? 0.7 : 0.95,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const hills = new THREE.Mesh(
    new THREE.RingGeometry(landRadius + 20, landRadius + 90, 48, 1),
    new THREE.MeshStandardMaterial({
      color: weather === "snow" ? "#d7e2d4" : weather === "rain" ? "#2f5a30" : look.grass || "#3d6b3a",
      roughness: 1,
    }),
  );
  hills.rotation.x = -Math.PI / 2;
  hills.position.y = -0.4;
  group.add(hills);

  const mountainMat = new THREE.MeshStandardMaterial({
    color: look.mountain || "#6d7f78",
    roughness: 0.92,
    flatShading: true,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: "#e8eef2", roughness: 0.7, flatShading: true });
  for (let i = 0; i < 11; i++) {
    const h = 28 + (i % 5) * 10;
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(18 + (i % 4) * 6, h, 5), mountainMat);
    const angle = -0.9 + i * 0.18;
    mountain.position.set(Math.sin(angle) * (landRadius + 120), h / 2 - 4, -Math.cos(angle) * (landRadius + 130));
    mountain.rotation.y = i;
    group.add(mountain);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(7 + (i % 3) * 2, h * 0.28, 5), snowMat);
    cap.position.copy(mountain.position);
    cap.position.y = h * 0.72;
    cap.visible = look.snow !== false;
    group.add(cap);
  }

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(46, 28),
    new THREE.MeshStandardMaterial({
      map: textures.water(),
      color: "#3a8eaa",
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.9,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(-landRadius - 10, -0.6, 48);
  water.visible = look.water !== false;
  group.add(water);

  if (look.skyline) {
    const towerMat = new THREE.MeshStandardMaterial({ color: "#8b97a3", roughness: 0.45, metalness: 0.2 });
    for (let i = 0; i < 22; i++) {
      const h = 22 + (i % 7) * 9;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(9 + (i % 3) * 2, h, 9), towerMat);
      const angle = (i / 22) * Math.PI * 2;
      const radius = landRadius + 38 + (i % 3) * 8;
      tower.position.set(Math.cos(angle) * radius, h / 2 - 1, Math.sin(angle) * radius);
      group.add(tower);
      const winMat = new THREE.MeshStandardMaterial({
        color: "#f3d48a",
        emissive: "#f3d48a",
        emissiveIntensity: 0.35,
        roughness: 0.3,
      });
      for (let row = 0; row < 3; row++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 0.12), winMat);
        win.position.set(tower.position.x, 6 + row * 5, tower.position.z + 4.6);
        group.add(win);
      }
    }
  }

  return {
    group,
    ground,
    setRadius(radius) {
      ground.scale.setScalar((radius + 36) / (landRadius + 36));
    },
    update(dt, reducedMotion) {
      if (reducedMotion || !water.visible || !water.material.map) return;
      water.material.map.offset.x = (water.material.map.offset.x + dt * 0.03) % 1;
      water.material.map.offset.y = (water.material.map.offset.y + dt * 0.02) % 1;
    },
  };
}

export function createPath(THREE, points, textures) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: textures.dirt(),
    color: "#c2b089",
    roughness: 1,
  });
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, len), mat);
    mesh.position.set((a.x + b.x) / 2, 0.05, (a.z + b.z) / 2);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
