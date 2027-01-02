export function createWeather(THREE, count) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 180;
    positions[i * 3 + 1] = Math.random() * 50;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 180;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: "#d7e6f2",
    size: 0.18,
    transparent: true,
    opacity: 0.75,
  });
  const points = new THREE.Points(geometry, material);
  points.visible = false;
  let mode = "clear";

  return {
    points,
    setWeather(weather) {
      mode = weather || "clear";
      points.visible = mode === "rain" || mode === "snow" || mode === "wind";
      material.color.set(mode === "snow" ? "#f4f7fb" : mode === "wind" ? "#d9e2c8" : "#9eb6c9");
      material.size = mode === "snow" ? 0.34 : mode === "wind" ? 0.16 : 0.2;
      material.opacity = mode === "rain" ? 0.9 : 0.75;
    },
    update(dt, reducedMotion) {
      if (!points.visible || reducedMotion) return;
      const arr = geometry.attributes.position.array;
      const fall = mode === "snow" ? 4 : mode === "wind" ? 1.2 : 18;
      for (let i = 0; i < count; i++) {
        arr[i * 3 + 1] -= fall * dt;
        if (mode === "snow") arr[i * 3] += Math.sin(i + arr[i * 3 + 1]) * dt;
        if (mode === "wind" || mode === "rain") arr[i * 3] += (mode === "wind" ? 14 : 3) * dt;
        if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 48;
        if (arr[i * 3] > 90) arr[i * 3] = -90;
      }
      geometry.attributes.position.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
