export function createBirds(THREE, count = 8) {
  const group = new THREE.Group();
  group.name = "birds";
  const birds = [];
  const mat = new THREE.MeshStandardMaterial({ color: "#2c3538", roughness: 0.6 });
  for (let i = 0; i < count; i++) {
    const bird = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.18), mat);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.55), mat);
    const right = left.clone();
    left.position.z = 0.28;
    right.position.z = -0.28;
    bird.add(body, left, right);
    group.add(bird);
    birds.push({ mesh: bird, left, right, phase: i * 0.8, radius: 28 + (i % 4) * 6, height: 16 + (i % 3) * 2 });
  }
  return {
    group,
    update(dt, reducedMotion) {
      birds.forEach((bird) => {
        if (!reducedMotion) bird.phase += dt * 0.35;
        bird.mesh.position.set(Math.cos(bird.phase) * bird.radius, bird.height + Math.sin(bird.phase * 2) * 0.6, Math.sin(bird.phase) * bird.radius * 0.7);
        bird.mesh.rotation.y = -bird.phase;
        const flap = reducedMotion ? 0 : Math.sin(bird.phase * 10) * 0.5;
        bird.left.rotation.x = flap;
        bird.right.rotation.x = -flap;
      });
    },
    dispose() {
      mat.dispose();
    },
  };
}
