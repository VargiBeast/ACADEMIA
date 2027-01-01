export function createTrainingProps(THREE) {
  const group = new THREE.Group();
  group.name = "training-props";
  const coneMat = new THREE.MeshStandardMaterial({ color: "#f0a33a", roughness: 0.55 });
  const cones = [];
  for (let i = 0; i < 6; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 8), coneMat);
    cone.position.set(-10 + i * 4, 0.35, 8);
    cone.castShadow = true;
    group.add(cone);
    cones.push(cone);
  }
  group.visible = false;
  return {
    group,
    setRoutine(routine) {
      group.visible = routine === "fitness" || routine === "tactics";
      cones.forEach((cone, i) => {
        cone.position.z = routine === "tactics" ? -6 : 8;
        cone.position.x = routine === "tactics" ? -8 + (i % 3) * 8 : -10 + i * 4;
      });
    },
    dispose() {
      coneMat.dispose();
    },
  };
}

export function campusRoutine(hour) {
  const t = Number(hour) || 0;
  if (t < 7 || t >= 19) return "evening";
  if (t < 11) return "fitness";
  if (t < 16) return "tactics";
  return "match";
}
