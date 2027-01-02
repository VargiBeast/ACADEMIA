export function createSky(THREE, scene) {
  const uniforms = {
    topColor: { value: new THREE.Color("#6ea8c9") },
    bottomColor: { value: new THREE.Color("#f0d7a4") },
    offset: { value: 18 },
    exponent: { value: 0.7 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorld;
      void main() {
        float h = normalize(vWorld + vec3(0.0, offset, 0.0)).y;
        float f = pow(max(h, 0.0), exponent);
        gl_FragColor = vec4(mix(bottomColor, topColor, f), 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), material);
  mesh.name = "sky";
  mesh.renderOrder = -1;
  scene.add(mesh);

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(8, 16, 16),
    new THREE.MeshBasicMaterial({ color: "#fff1b0" }),
  );
  sun.name = "sun";
  scene.add(sun);

  const clouds = new THREE.Group();
  clouds.name = "clouds";
  const cloudMat = new THREE.MeshLambertMaterial({
    color: "#f4f7fb",
    transparent: true,
    opacity: 0.78,
  });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(6 + Math.random() * 5, 8, 8), cloudMat);
      puff.position.set(j * 6 - 8, Math.random() * 2, Math.random() * 4);
      puff.scale.y = 0.55;
      g.add(puff);
    }
    g.position.set(-180 + i * 42, 78 + (i % 3) * 8, -160 - (i % 4) * 18);
    clouds.add(g);
  }
  scene.add(clouds);

  const stars = new THREE.Group();
  stars.name = "stars";
  const starMat = new THREE.MeshBasicMaterial({ color: "#f4f7fb", fog: false });
  for (let i = 0; i < 42; i++) {
    const star = new THREE.Mesh(new THREE.SphereGeometry(0.28 + (i % 3) * 0.08, 6, 6), starMat);
    const u = ((i * 47 + 13) % 97) / 97;
    const v = ((i * 29 + 7) % 89) / 89;
    star.position.set(-42 + u * 84, 25 + v * 13, -74);
    stars.add(star);
  }
  stars.visible = false;
  stars.renderOrder = 2;
  scene.add(stars);

  return {
    mesh,
    sun,
    clouds,
    stars,
    setHour(hour, weather, look = {}) {
      const t = ((hour % 24) + 24) % 24;
      const night = t < 6 || t > 20;
      const dusk = (t >= 6 && t < 8) || (t >= 18 && t <= 20);
      if (night) {
        uniforms.topColor.value.set("#071422");
        uniforms.bottomColor.value.set("#1a2740");
        sun.visible = false;
      } else if (dusk) {
        uniforms.topColor.value.set("#3d5f86");
        uniforms.bottomColor.value.set("#f0a36a");
        sun.visible = true;
      } else {
        uniforms.topColor.value.set(weather === "rain" ? "#6d7f8c" : look.skyTop || "#6ea8c9");
        uniforms.bottomColor.value.set(weather === "snow" ? "#d9e4ea" : look.skyBottom || "#f0d7a4");
        sun.visible = true;
      }
      const angle = ((t - 6) / 12) * Math.PI;
      sun.position.set(Math.cos(angle) * 220, Math.sin(angle) * 160 + 20, -80);
      stars.visible = night;
      clouds.visible = weather !== "clear" || t > 7;
      clouds.children.forEach((cloud) => {
        cloud.scale.setScalar(weather === "rain" || weather === "snow" ? 1.35 : weather === "cloudy" ? 1.15 : 1);
      });
    },
    update(dt, reducedMotion) {
      if (reducedMotion) return;
      clouds.children.forEach((c, i) => {
        c.position.x += dt * (2.2 + (i % 3));
        if (c.position.x > 220) c.position.x = -220;
      });
    },
    dispose() {
      material.dispose();
      mesh.geometry.dispose();
      sun.geometry.dispose();
      sun.material.dispose();
    },
  };
}
