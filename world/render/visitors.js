export function createVisitors(THREE, stage, hour = 16, weather = "clear", quality = "medium") {
  const group = new THREE.Group();
  group.name = "visitors";
  const people = [];
  if (stage < 5) return { group, update() {}, dispose() {} };
  const matchday = hour >= 15 && hour <= 21 && stage >= 14;
  const cap = quality === "low" ? 12 : quality === "high" ? 42 : 28;
  const count = Math.min(cap, 6 + Math.floor(stage / 2) + (matchday ? 12 : 0));
  for (let i = 0; i < count; i++) {
    const person = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 1.15, 0.28),
      new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? "#f0c14a" : i % 2 ? "#d9dde0" : "#c44536" }),
    );
    body.position.y = 0.7;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 6),
      new THREE.MeshStandardMaterial({ color: "#e0b089" }),
    );
    head.position.y = 1.38;
    person.add(body, head);
    if (weather === "rain" || weather === "snow") {
      const umbrella = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 0.22, 8),
        new THREE.MeshStandardMaterial({ color: i % 2 ? "#1d4e89" : "#c44536", roughness: 0.5 }),
      );
      umbrella.position.y = 1.64;
      person.add(umbrella);
    }
    group.add(person);
    people.push({
      mesh: person,
      phase: i * 0.7,
      lane: i % 3,
      radius: 28 + (i % 4) * 4,
    });
  }
  return {
    group,
    update(dt, reducedMotion) {
      people.forEach((person) => {
        if (!reducedMotion) person.phase += dt * 0.35;
        if (person.lane === 0) {
          person.mesh.position.set(Math.sin(person.phase) * 34, 0, 31);
        } else if (person.lane === 1) {
          person.mesh.position.set(Math.sin(person.phase) * 34, 0, -31);
        } else {
          person.mesh.position.set(Math.cos(person.phase) * person.radius, 0, Math.sin(person.phase) * person.radius * 0.55);
        }
        person.mesh.rotation.y = person.phase;
        person.mesh.position.y = reducedMotion ? 0 : Math.abs(Math.sin(person.phase * 6)) * 0.06;
      });
    },
    dispose() {},
  };
}
