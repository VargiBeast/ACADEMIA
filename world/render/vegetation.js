export function createVegetation(THREE, count, landRadius, reducedMotion, look = {}, weather = "clear") {
  const group = new THREE.Group();
  group.name = "vegetation";
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 5);
  const pineGeo = new THREE.ConeGeometry(1.5, 4.2, 6);
  const birchGeo = new THREE.SphereGeometry(1.35, 6, 5);
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#5a3b24", roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({
    color: weather === "snow" ? "#d7e2d4" : weather === "rain" ? "#1a4a2c" : look.theme === "mediterranean" || look.theme === "middleEasternLuxury" ? "#6b8f3a" : "#1f5a32",
    roughness: 0.85,
    flatShading: true,
  });
  const birchMat = new THREE.MeshStandardMaterial({
    color: weather === "snow" ? "#e8eef2" : weather === "rain" ? "#3d7a3c" : look.theme === "japanese" ? "#d98aa0" : look.theme === "brazilian" ? "#3fbf55" : "#6aa34a",
    roughness: 0.8,
    flatShading: true,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const pines = new THREE.InstancedMesh(pineGeo, pineMat, count);
  const birches = new THREE.InstancedMesh(birchGeo, birchMat, count);
  trunks.castShadow = pines.castShadow = birches.castShadow = true;
  const dummy = new THREE.Object3D();
  const trees = [];

  for (let i = 0; i < count; i++) {
    const ring = landRadius * (0.72 + (i % 7) * 0.04);
    const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.07;
    const x = Math.cos(angle) * ring + ((i * 13) % 9) - 4;
    const z = Math.sin(angle) * ring + ((i * 7) % 8) - 4;
    const scale = 0.75 + (i % 5) * 0.12;
    dummy.position.set(x, 1.1 * scale, z);
    dummy.scale.setScalar(scale);
    dummy.rotation.y = i;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 3.3 * scale;
    dummy.updateMatrix();
    if (i % 3 === 0) {
      pines.setMatrixAt(i, dummy.matrix);
      dummy.scale.setScalar(0.001);
      dummy.updateMatrix();
      birches.setMatrixAt(i, dummy.matrix);
    } else {
      birches.setMatrixAt(i, dummy.matrix);
      dummy.scale.setScalar(0.001);
      dummy.updateMatrix();
      pines.setMatrixAt(i, dummy.matrix);
    }
    trees.push({ x, z, scale, pine: i % 3 === 0 });
  }
  group.add(trunks, pines, birches);

  const bushGeo = new THREE.SphereGeometry(0.7, 5, 4);
  const bushMat = new THREE.MeshStandardMaterial({ color: "#2f6d34", flatShading: true });
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, Math.floor(count * 0.6));
  for (let i = 0; i < bushes.count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    dummy.position.set(((i * 17) % 70) - 35, 0.45, side * (30 + (i % 9)));
    if (Math.abs(dummy.position.x) < 38 && Math.abs(dummy.position.z) < 26) {
      dummy.position.z = side * 32;
    }
    dummy.scale.setScalar(0.7 + (i % 4) * 0.15);
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
  }
  group.add(bushes);

  let time = 0;
  return {
    group,
    trees,
    update(dt, windy = false, freeze = reducedMotion) {
      if (freeze) return;
      time += dt;
      const sway = windy ? 0.045 : 0.012;
      pines.rotation.y = Math.sin(time * (windy ? 1.4 : 0.4)) * sway;
      birches.rotation.y = Math.cos(time * (windy ? 1.2 : 0.35)) * sway;
    },
    dispose() {
      trunkGeo.dispose();
      pineGeo.dispose();
      birchGeo.dispose();
      bushGeo.dispose();
      trunkMat.dispose();
      pineMat.dispose();
      birchMat.dispose();
      bushMat.dispose();
    },
  };
}
