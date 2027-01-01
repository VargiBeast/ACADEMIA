export function createLighting(THREE, scene, quality) {
  const hemi = new THREE.HemisphereLight("#d7ecff", "#3d5a32", 0.85);
  const sun = new THREE.DirectionalLight("#fff1c9", 1.15);
  sun.position.set(40, 70, 20);
  sun.castShadow = Boolean(quality.shadows);
  if (quality.shadows) {
    sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 220;
    sun.shadow.camera.left = -90;
    sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 90;
    sun.shadow.camera.bottom = -90;
  }
  scene.add(hemi, sun);
  const floods = [];
  for (let i = 0; i < quality.maxLights; i++) {
    const spot = new THREE.SpotLight("#fff4cc", 0, 80, 0.55, 0.4, 1.2);
    spot.position.set(0, 16, 0);
    scene.add(spot);
    floods.push(spot);
  }
  return {
    hemi,
    sun,
    floods,
    setHour(hour, nightLights, weather = "clear") {
      const t = ((hour % 24) + 24) % 24;
      const night = t < 6.2 || t > 19.6;
      const dusk = t >= 17.5 && t <= 19.6;
      sun.intensity = night ? 0.22 : dusk ? 0.55 : 1.15;
      hemi.intensity = night ? 0.5 : 0.85;
      if (!night && (weather === "cloudy" || weather === "rain" || weather === "snow")) {
        sun.intensity *= weather === "cloudy" ? 0.78 : 0.62;
        hemi.intensity *= 0.9;
      }
      sun.color.set(dusk ? "#ffb070" : night ? "#8aa0c8" : "#fff1c9");
      const angle = ((t - 6) / 12) * Math.PI;
      sun.position.set(Math.cos(angle) * 70, Math.max(8, Math.sin(angle) * 80), 24);
      floods.forEach((spot, i) => {
        spot.intensity = nightLights && night ? 3.4 : 0;
        const x = i % 2 === 0 ? -36 : 36;
        const z = i < 2 ? -26 : 26;
        spot.position.set(x, 15.5, z);
        spot.target.position.set(0, 0, 0);
        scene.add(spot.target);
      });
    },
  };
}
