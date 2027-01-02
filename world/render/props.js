export function createTrainingProps(THREE) {
  const group = new THREE.Group();
  group.name = "training-props";
  const coneMat = new THREE.MeshStandardMaterial({ color: "#f0a33a", roughness: 0.55 });
  const cones = [];
  for (let i = 0; i < 6; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 8), coneMat);
    cone.position.set(-10 + i * 4, 0.35, 8);
    cone.castShadow = true;
    group.add(cone);
    cones.push(cone);
  }
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.0, 0.1),
    new THREE.MeshStandardMaterial({ color: "#f4f7f2", roughness: 0.45 }),
  );
  board.position.set(14, 1.7, -10);
  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.4, 0.12),
    new THREE.MeshStandardMaterial({ color: "#8b9298", metalness: 0.3 }),
  );
  stand.position.set(14, 0.85, -10);
  group.add(board, stand);
  group.visible = false;
  return {
    group,
    setRoutine(routine) {
      group.visible = routine === "fitness" || routine === "tactics";
      board.visible = routine === "tactics";
      stand.visible = routine === "tactics";
      cones.forEach((cone, i) => {
        if (routine === "fitness") {
          cone.position.x = i < 3 ? -22 : 22;
          cone.position.z = ((i % 3) - 1) * 5;
        } else {
          cone.position.z = routine === "tactics" ? -6 : 8;
          cone.position.x = routine === "tactics" ? -8 + (i % 3) * 8 : -10 + i * 4;
        }
      });
    },
    dispose() {
      coneMat.dispose();
    },
  };
}

export function createThemeLandmarks(THREE, look = {}, stage = 1) {
  const group = new THREE.Group();
  group.name = "theme-landmarks";
  if (stage < 4) return { group, dispose() {} };
  const accent = look.accent || "#c1f870";
  if (look.theme === "scandinavian" || look.theme === "historic" || look.theme === "europeanElite") {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 9, 8),
      new THREE.MeshStandardMaterial({ color: "#d9dde0", metalness: 0.4 }),
    );
    pole.position.set(18, 4.5, 32);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.3, 0.08),
      new THREE.MeshStandardMaterial({ color: accent }),
    );
    flag.position.set(19.3, 8.1, 32);
    group.add(pole, flag);
  } else if (look.theme === "japanese") {
    const toriiMat = new THREE.MeshStandardMaterial({ color: accent });
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 0.28), toriiMat);
    const right = left.clone();
    left.position.set(16, 2.1, 32);
    right.position.set(22, 2.1, 32);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 0.36), toriiMat);
    beam.position.set(19, 4.3, 32);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.22, 0.42), toriiMat);
    cap.position.set(19, 4.7, 32);
    group.add(left, right, beam, cap);
  } else if (look.theme === "mediterranean" || look.theme === "brazilian") {
    for (const x of [28, 32]) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 3.4, 6),
        new THREE.MeshStandardMaterial({ color: "#6b4a2c" }),
      );
      trunk.position.set(x - 12, 1.7, 32);
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 4.2, 7),
        new THREE.MeshStandardMaterial({ color: look.theme === "brazilian" ? "#2f9a3c" : "#3f6b34" }),
      );
      crown.position.set(x - 12, 4.6, 32);
      group.add(trunk, crown);
    }
  } else if (look.theme === "middleEasternLuxury" || look.theme === "billionaire") {
    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.6, 0.4, 16),
      new THREE.MeshStandardMaterial({ color: accent, metalness: 0.35 }),
    );
    fountain.position.set(18, 0.2, 32);
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: "#9fd4e6", transparent: true, opacity: 0.72 }),
    );
    spout.position.set(18, 1.2, 32);
    group.add(fountain, spout);
  } else if (look.theme === "manhattan" || look.theme === "futuristic") {
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 7, 0.4),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.35 }),
    );
    pylon.position.set(18, 3.5, 32);
    const pylonB = pylon.clone();
    pylonB.position.set(22, 3.5, 32);
    group.add(pylon, pylonB);
  }
  const flags = [];
  group.traverse((obj) => {
    if (obj.geometry?.type === "BoxGeometry" && obj.position.y > 7) flags.push(obj);
  });
  return {
    group,
    update(dt, reducedMotion) {
      if (reducedMotion) return;
      flags.forEach((flag, i) => {
        flag.rotation.y = Math.sin(performance.now() / 400 + i) * 0.25;
      });
      group.traverse((obj) => {
        if (obj.geometry?.type === "CylinderGeometry" && obj.position.y > 1 && obj.position.y < 1.5) {
          obj.position.y = 1.2 + Math.sin(performance.now() / 220) * 0.16;
        }
      });
    },
    dispose() {},
  };
}

export function createScoreboard(THREE) {
  const group = new THREE.Group();
  group.name = "scoreboard";
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(8, 3.2, 0.3),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }),
  );
  board.position.y = 4.2;
  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 4.2, 0.3),
    new THREE.MeshStandardMaterial({ color: "#8b9298", metalness: 0.4 }),
  );
  post.position.y = 2.1;
  group.add(board, post);
  group.position.set(0, 0, -30);
  group.scale.setScalar(1.15);
  group.visible = false;

  function paint(home = 0, away = 0, homeName = "HOME", awayName = "AWAY") {
    ctx.fillStyle = "#102419";
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = "#9ad0a8";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(homeName).slice(0, 12), 64, 24);
    ctx.fillText(String(awayName).slice(0, 12), 192, 24);
    ctx.fillStyle = "#c1f870";
    ctx.font = "bold 42px sans-serif";
    ctx.fillText(`${home} – ${away}`, 128, 70);
    texture.needsUpdate = true;
  }
  paint(0, 0);
  let last = "0-0";
  let names = { home: "HOME", away: "AWAY" };

  return {
    group,
    setVisible(visible) {
      group.visible = Boolean(visible);
    },
    setTeams(homeName, awayName) {
      names = { home: homeName || "HOME", away: awayName || "AWAY" };
      last = "";
    },
    setScore(home, away) {
      const key = `${home}-${away}-${names.home}-${names.away}`;
      if (key === last) return;
      last = key;
      paint(home, away, names.home, names.away);
    },
    dispose() {
      texture.dispose();
    },
  };
}

export function createDugouts(THREE, accent = "#c1f870") {
  const group = new THREE.Group();
  group.name = "dugouts";
  const mat = new THREE.MeshStandardMaterial({ color: "#2a3338", roughness: 0.55 });
  const seat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6 });
  for (const z of [-26, 26]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(10, 1.1, 1.6), mat);
    bench.position.set(0, 0.55, z);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.16, 2.2), seat);
    cover.position.set(0, 1.7, z);
    group.add(bench, cover);
  }
  group.visible = false;
  return {
    group,
    setVisible(visible) {
      group.visible = Boolean(visible);
    },
    dispose() {
      mat.dispose();
      seat.dispose();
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
