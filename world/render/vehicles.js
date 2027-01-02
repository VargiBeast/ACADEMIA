export function createVehicles(THREE, stage) {
  const group = new THREE.Group();
  group.name = "vehicles";
  const vehicles = [];
  if (stage < 9) return { group, vehicles, update() {}, dispose() {} };

  function makeBus(color) {
    const bus = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 2.2, 2.2),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45 }),
    );
    body.position.y = 1.3;
    body.castShadow = true;
    bus.add(body);
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.1, 2.05),
      new THREE.MeshStandardMaterial({ color: "#8ec4d6", roughness: 0.2, metalness: 0.3 }),
    );
    cabin.position.set(2.2, 1.7, 0);
    const wheelMat = new THREE.MeshStandardMaterial({ color: "#1b1f24", roughness: 0.8 });
    for (const [x, z] of [
      [-2.1, 1.05],
      [2.1, 1.05],
      [-2.1, -1.05],
      [2.1, -1.05],
    ]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 8), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.38, z);
      bus.add(wheel);
    }
    bus.add(cabin);
    const lampMat = new THREE.MeshStandardMaterial({ color: "#f4f1c8", emissive: "#f4f1c8", emissiveIntensity: 0.55 });
    for (const z of [-0.7, 0.7]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.28), lampMat);
      lamp.position.set(3.22, 1.15, z);
      bus.add(lamp);
    }
    return bus;
  }

  function makeCar(color) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.9, 1.6),
      new THREE.MeshStandardMaterial({ color, roughness: 0.4 }),
    );
    body.position.y = 0.7;
    body.castShadow = true;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.7, 1.45),
      new THREE.MeshStandardMaterial({ color: "#8ec4d6", roughness: 0.2, metalness: 0.3 }),
    );
    cabin.position.set(-0.2, 1.25, 0);
    const wheelMat = new THREE.MeshStandardMaterial({ color: "#1b1f24", roughness: 0.8 });
    for (const [x, z] of [
      [-1.05, 0.78],
      [1.05, 0.78],
      [-1.05, -0.78],
      [1.05, -0.78],
    ]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 8), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.28, z);
      car.add(wheel);
    }
    car.add(body, cabin);
    const lampMat = new THREE.MeshStandardMaterial({ color: "#f4f1c8", emissive: "#f4f1c8", emissiveIntensity: 0.45 });
    for (const z of [-0.52, 0.52]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.22), lampMat);
      lamp.position.set(1.72, 0.72, z);
      car.add(lamp);
    }
    return car;
  }

  const teamBus = makeBus("#c1f870");
  const visitor = makeBus("#d9dde0");
  group.add(teamBus, visitor);
  vehicles.push(
    { mesh: teamBus, radius: 52, speed: 0.18, phase: 0 },
    { mesh: visitor, radius: 58, speed: 0.12, phase: 2.1 },
  );
  if (stage >= 14) {
    const coach = makeBus("#6aa7d8");
    group.add(coach);
    vehicles.push({ mesh: coach, radius: 64, speed: 0.1, phase: 4.2 });
  }
  if (stage >= 9) {
    const colors = ["#c44536", "#f0c14a", "#d9dde0", "#2c3538", "#6aa7d8", "#8d5a34", "#1d4e89", "#e8c872"];
    const parked = stage >= 18 ? colors.length : stage >= 12 ? 4 : 2;
    colors.slice(0, parked).forEach((color, i) => {
      const car = makeCar(color);
      car.position.set(70 + (i % 2) * 4.2, 0, 12 + Math.floor(i / 2) * 3.4);
      car.rotation.y = Math.PI / 2;
      group.add(car);
    });
  }
  if (stage >= 20) {
    const shuttle = makeBus("#e8c872");
    group.add(shuttle);
    vehicles.push({ mesh: shuttle, radius: 70, speed: 0.08, phase: 1.4 });
  }
  return {
    group,
    vehicles,
    update(dt, reducedMotion) {
      vehicles.forEach((vehicle) => {
        if (!reducedMotion) vehicle.phase += dt * vehicle.speed;
        vehicle.mesh.position.set(Math.cos(vehicle.phase) * vehicle.radius, 0, Math.sin(vehicle.phase) * vehicle.radius * 0.72);
        vehicle.mesh.rotation.y = -vehicle.phase;
      });
    },
    dispose() {},
  };
}
