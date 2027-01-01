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
    return bus;
  }

  const teamBus = makeBus("#c1f870");
  const visitor = makeBus("#d9dde0");
  group.add(teamBus, visitor);
  vehicles.push(
    { mesh: teamBus, radius: 52, speed: 0.18, phase: 0 },
    { mesh: visitor, radius: 58, speed: 0.12, phase: 2.1 },
  );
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
