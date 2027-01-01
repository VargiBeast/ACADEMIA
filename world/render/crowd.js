const CROWD_COLORS = ["#c1f870", "#f0c14a", "#d9dde0", "#c44536", "#6aa7d8", "#e8c872"];

export function createCrowd(THREE, count, night) {
  const group = new THREE.Group();
  group.name = "crowd";
  if (count <= 0) return { group, update() {}, dispose() {} };
  const geo = new THREE.BoxGeometry(0.42, 1.05, 0.32);
  const mat = new THREE.MeshStandardMaterial({
    color: night ? "#d9c48a" : "#ffffff",
    roughness: 0.7,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const bank = i % 4;
    if (bank === 0) dummy.position.set(-36 - (i % 6) * 0.85, 1.6 + (i % 5) * 0.42, -20 + (i % 22) * 1.85);
    else if (bank === 1) dummy.position.set(36 + (i % 6) * 0.85, 1.6 + (i % 5) * 0.42, -20 + (i % 22) * 1.85);
    else if (bank === 2) dummy.position.set(-28 + (i % 24) * 2.3, 1.5 + (i % 4) * 0.4, -30 - (i % 3) * 0.7);
    else dummy.position.set(-28 + (i % 24) * 2.3, 1.5 + (i % 4) * 0.4, 30 + (i % 3) * 0.7);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.set(night ? "#e6d3a0" : CROWD_COLORS[i % CROWD_COLORS.length]);
    mesh.setColorAt(i, color);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  group.add(mesh);
  let t = 0;
  return {
    group,
    update(dt, reducedMotion, cheer = false) {
      if (reducedMotion) return;
      t += dt;
      mesh.position.y = Math.sin(t * (cheer ? 6 : 2.2)) * (cheer ? 0.18 : 0.04);
      mesh.rotation.y = Math.sin(t * 0.7) * 0.01;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
