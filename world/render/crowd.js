export function createCrowd(THREE, count, night) {
  const group = new THREE.Group();
  group.name = "crowd";
  if (count <= 0) return { group, update() {}, dispose() {} };
  const geo = new THREE.BoxGeometry(0.28, 0.7, 0.22);
  const mat = new THREE.MeshStandardMaterial({
    color: night ? "#d9c48a" : "#c1f870",
    roughness: 0.7,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    dummy.position.set(side * (38 + (i % 5) * 0.7), 2.2 + (i % 4) * 0.35, -16 + (i % 18) * 1.8);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  group.add(mesh);
  let t = 0;
  return {
    group,
    update(dt, reducedMotion) {
      if (reducedMotion) return;
      t += dt;
      mesh.position.y = Math.sin(t * 2.2) * 0.04;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
