import * as T from "../assets/world/vendor/three/three.module.js";
export function park(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  r.shadowMap.autoUpdate = false;
  const camera = new T.OrthographicCamera(-60, 60, 40, -40, 0.1, 600);
  let scene,
    players,
    ball,
    angle = 0.38,
    elevation = 0.76,
    zoom = 1,
    dirty = true,
    reveal = 0,
    structures = [];
  const pointers = new Map();
  function pinch() {
    let [a, b] = pointers.values();
    return b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
  }
  function scale(q) {
    zoom = T.MathUtils.clamp(zoom * q, 0.68, 3);
    dirty = true;
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  };
  canvas.onpointermove = (e) => {
    let p = pointers.get(e.pointerId);
    if (!p) return;
    let d = pinch();
    pointers.set(e.pointerId, e);
    if (d) scale(pinch() / d);
    else {
      angle -= (e.clientX - p.clientX) * 0.007;
      elevation = T.MathUtils.clamp(
        elevation + (e.clientY - p.clientY) * 0.006,
        0.36,
        1.42,
      );
      dirty = true;
    }
  };
  canvas.onpointerup = canvas.onpointercancel = (e) =>
    pointers.delete(e.pointerId);
  canvas.onwheel = (e) => scale(Math.exp(-e.deltaY * 0.001));
  new ResizeObserver(() => {
    r.setSize(canvas.clientWidth, canvas.clientHeight, false);
    dirty = true;
  }).observe(canvas);
  function build(level, animate = false) {
    structures = [];
    reveal = animate && !quiet ? performance.now() : 0;
    if (animate) {
      angle = 0.38;
      elevation = 0.76;
      zoom = 1;
    }
    scene?.children.find((m) => m.isDirectionalLight)?.shadow.dispose();
    if (scene)
      scene.traverse((m) => {
        if (m.isMesh) {
          m.dispose?.();
          m.geometry.dispose();
          m.material.map?.dispose();
          m.material.dispose();
        }
      });
    scene = new T.Scene();
    scene.background = new T.Color(0xa3e5ff);
    scene.fog = new T.Fog(0xb0e4ff, 188, 305);
    let sun = new T.DirectionalLight(0xfff2d5, 2.35);
    sun.position.set(-35, 65, 28);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -67,
      right: 67,
      top: 65,
      bottom: -65,
      far: 180,
    });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.055;
    scene.add(new T.HemisphereLight(0xe5f3ff, 0xffeddf, 1.9), sun);
    let seed = 152,
      rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let district = false;
    const groups = [[], [], [], []],
      white = 0xfffdf4,
      navy = 0x152f52,
      green = 0x09c58a,
      gold = 0xffb31b;
    function box(x, y, z, w, h, d, c, a = 0, k = 0) {
      groups[k + (district ? 2 : 0)].push([x, y, z, w, h, d, c, a]);
    }
    function tree(x, z) {
      let h = 2 + rand() * 3;
      box(x, h * 0.28, z, 0.36, h * 0.56, 0.36, 0x704431);
      box(
        x,
        h * 0.8,
        z,
        h * 0.38,
        h * 1.4,
        h * 0.38,
        [0x217954, 0x188658, 0x479536, 0x86b82f][Math.floor(rand() * 4)],
        0,
        1,
      );
    }
    function sign(text, x, y, z, w, h) {
      let c = document.createElement("canvas");
      c.width = 1024;
      c.height = 160;
      let g = c.getContext("2d");
      g.fillStyle = "#102443";
      g.fillRect(0, 0, 1024, 160);
      g.fillStyle = "#fff";
      g.font = "900 104px sans-serif";
      g.textAlign = "center";
      g.fillText(text, 512, 118, 980);
      let map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      let m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map }),
      );
      m.position.set(x, y, z);
      scene.add(m);
      structures.push(m);
    }
    box(0, -3, 0, 600, 3, 600, 0x36add4);
    box(0, -1, 0, 320, 2, 124, 0x77b947);
    for (let i = 0; i < 120; i++) {
      let h = 20 + rand() * 56;
      box(
        rand() * 450 - 225,
        -5,
        -105 - rand() * 75,
        25 + rand() * 38,
        h,
        44,
        0x539595,
        rand(),
        1,
      );
    }
    for (let i = 0; i < 540; i++) {
      let x = rand() * 220 - 110,
        z = rand() * 119 - 60;
      if (Math.abs(x) > 50 || Math.abs(z) > 38) tree(x, z);
    }
    for (let x = -128; x < 130; x += 12) {
      let h = 4 + rand() * 9;
      box(x, h / 2, -51, 8, h, 8, rand() < 0.5 ? 0xe5d1ba : 0xc5d9e4);
      for (let y = 2; y < h; y += 2) box(x, y, -47, 7, 0.85, 0.1, 0x416583);
    }
    for (let z of [-38, 35]) {
      box(0, 0.04, z, 320, 0.08, 6, 0x4b596a);
      for (let i = -96; i < 96; i += 5) box(i, 0.09, z, 2, 0.05, 0.14, white);
    }
    for (let x of [-49, 49]) box(x, 0.04, 0, 6, 0.08, 75, 0x4b596a);
    box(0, 0.1, -1, 89, 0.2, 64, 0xe0e2d5);
    for (let [x, z, w, d] of [
      [-12, 5, 63, 47],
      [32, 11, 23, 35],
      [-12, -26, 62, 13],
      [32, -20, 23, 23],
    ])
      box(x, 0.21, z, w, 0.12, d, 0x7cb648);
    function field(x, z, w, d) {
      for (let i = 0; i < 12; i++)
        box(
          x - w / 2 + (w / 12) * (i + 0.5),
          0.31,
          z,
          w / 12,
          0.1,
          d,
          i % 2 ? 0x46b445 : 0x59c448,
        );
      function line(X, Z, W, D) {
        box(x + X, 0.385, z + Z, W, 0.04, D, white);
      }
      line(0, 0, 0.15, d);
      for (let j of [-1, 1]) {
        line(0, (j * d) / 2, w, 0.16);
        line((j * w) / 2, 0, 0.16, d);
        line(j * w * 0.34, 0, 0.15, d * 0.56);
        for (let a of [-1, 1]) {
          line(j * w * 0.42, a * d * 0.28, w * 0.16, 0.14);
          box(x + (j * w) / 2, 1.1, z + a * d * 0.11, 0.14, 1.5, 0.14, white);
        }
        box(x + (j * w) / 2, 1.85, z, 0.16, 0.16, d * 0.22, white);
        for (let i = -5; i <= 5; i++)
          box(
            x + j * (w / 2 + 0.7),
            1,
            z + i * d * 0.022,
            0.055,
            1.3,
            0.055,
            white,
          );
      }
      for (let i = 0; i < 48; i++) {
        let a = (i * Math.PI) / 24;
        box(
          x + Math.cos(a) * d * 0.16,
          0.39,
          z + Math.sin(a) * d * 0.16,
          0.14,
          0.05,
          d * 0.023,
          white,
          -a,
        );
      }
    }
    field(-12, 5, 36, 22);
    field(32, 12, 16, 27);
    for (let i = -8; i < 9; i++) {
      let x = i * 10 + 1;
      box(
        x,
        0.64,
        35,
        4,
        1.1,
        1.9,
        [white, navy, 0xea553d, 0x1478ee, gold][(i + 8) % 5],
      );
      box(x, 1.37, 35, 2.2, 0.7, 1.75, 0x355474);
      for (let j of [-1, 1]) box(x + j * 1.3, 0.52, 36, 0.64, 0.65, 0.24, navy);
      i += 2;
    }
    district = true;
    for (let x of [23, 41])
      for (let z = -2; z <= 26; z += 4) box(x, 1.5, z, 0.12, 2.7, 0.12, navy);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 5; j++)
        box(27 + j * 2, 0.72, 3 + 2 * i, 0.4, 0.8, 0.4, 0xff6320, 0, 1);
    // Continuous bowl formed by swept, rounded rectangular tiers.
    function point(i, b) {
      let a = (i * Math.PI) / 40;
      let f = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.55);
      return [-12 + (20 + b) * f(Math.cos(a)), 5 + (13 + b) * f(Math.sin(a))];
    }
    function ring(b, y, h, d, c) {
      for (let i = 0; i < 80; i++) {
        let [x, z] = point(i, b),
          [u, v] = point(i + 1, b),
          l = Math.hypot(u - x, v - z);
        box(
          (x + u) / 2,
          y,
          (z + v) / 2,
          l + d * 0.14,
          h,
          d,
          typeof c === "function" ? c(i) : c,
          -Math.atan2(v - z, u - x),
        );
      }
    }
    let rows = 5 + level * 2,
      top = rows * 0.49 + 1;
    ring(0.15, 0.8, 1, 0.35, (i) => (i % 3 ? navy : green));
    for (let j = 0; j < rows; j++)
      ring(0.8 + (j * 7) / rows, 0.6 + j * 0.49, 1, 7 / rows + 0.1, (i) =>
        i % 10 === 5
          ? white
          : (i + j) % 13 === 0
            ? 0x84deff
            : [0x1762cd, 0x1184f6, 0x1857b5, 0x0fa9ea][(i >> 2) % 4],
      );
    ring(8, top / 2, top, 0.9, navy);
    ring(8.5, top * 0.73, 0.48, 0.25, green);
    for (let i = 0; i < 80; i++) {
      let [x, z] = point(i, 8.6);
      box(x, top / 2 + 1, z, 0.54, top + 2, 0.54, white);
    }
    ring(7, top + 2, 0.48, 4.8, white);
    ring(4.55, top + 1.9, 0.37, 0.16, navy);
    if (level > 1)
      ring(6, top + 2.28, 0.15, 1, (i) => (i % 4 ? 0x59b8df : white));
    for (let x of [-35, 11])
      for (let z of [-12, 22]) {
        box(x, 6, z, 0.38, 12, 0.38, navy);
        box(x, 12, z, 4, 2, 0.5, navy);
        for (let i = -2; i <= 2; i++)
          for (let j of [-0.5, 0.5])
            box(x + i * 0.73, 12 + j * 0.8, z + 0.3, 0.58, 0.58, 0.16, white);
      }
    box(-12, 2.6, 27, 18, 5, 3, navy);
    box(-12, 5.1, 27, 19, 0.44, 4, white);
    sign("A C A D E M I A", -12, 3.7, 28.55, 14, 2);
    for (let i = -3; i <= 3; i++)
      box(-12 + i * 2, 1.4, 28.56, 1.65, 2, 0.1, 0x47a8c8);
    function block(x, z, w, d, f, title, c) {
      box(x, 1.6 * f, z, w, 3.2 * f, d, 0x20446a);
      for (let i = 0; i < f; i++) {
        box(x, 0.6 + i * 3.2, z, w + 0.6, 0.65, d + 0.6, white);
        for (let j = 1; j < w; j += 2)
          box(x - w / 2 + j, 2 + i * 3.2, z + d / 2, 0.23, 2.7, 0.4, c);
        box(x, 2.35 + i * 3.2, z + d / 2, w, 0.16, 0.12, 0x87dbff);
      }
      box(x, 3.2 * f, z, w + 1, 0.56, d + 1, white);
      box(x, 3.2 * f + 0.45, z, w * 0.66, 0.5, d * 0.62, 0x5a7688);
      box(x, 3.2 * f - 0.4, z + d / 2 + 0.35, w, 0.47, 0.3, c);
      sign(title, x, 3.2 * f + 0.45, z + d / 2 + 0.54, w * 0.8, 1.9);
    }
    block(-32, -26, 17, 9, level + 1, "RESIDENCE", gold);
    block(-10, -26, 20, 9, level + 2, "ACADEMY", green);
    block(10, -26, 13, 9, level + 1, "MEDICAL", 0xff6055);
    block(32, -25, 18, 10, level + 1, "PERFORMANCE", gold);
    box(32, 0.3, -12, 21, 0.1, 9, 0x657687);
    for (let i = 0; i < 8; i++) {
      let x = 23 + i * 2.5;
      box(x, 0.4, -12, 0.1, 0.1, 6, white);
      if (i % 3) {
        box(
          x + 1.25,
          0.91,
          -12,
          1.85,
          1,
          3.6,
          [white, navy, 0xff5544, gold][i % 4],
        );
        box(x + 1.25, 1.52, -12, 1.6, 0.54, 2, 0x335470);
      }
    }
    for (let i = -42; i <= 43; i += 4) if (Math.abs(i + 12) > 10) tree(i, 29);
    for (let i = -31; i < 28; i += 4) {
      tree(-43, i);
      tree(43, i);
      tree(19, i);
    }
    for (let i = -40; i < 40; i += 5) tree(i, -34);
    let geometry = [new T.BoxGeometry(), new T.ConeGeometry(1, 1, 7)];
    groups.forEach((list, k) => {
      let mesh = new T.InstancedMesh(
          geometry[k % 2],
          new T.MeshLambertMaterial(),
          list.length,
        ),
        o = new T.Object3D();
      list.forEach(([x, y, z, w, h, d, c, a], i) => {
        o.position.set(x, y, z);
        o.scale.set(w, h, d);
        o.rotation.y = a;
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, new T.Color(c));
      });
      mesh.receiveShadow = mesh.castShadow = true;
      scene.add(mesh);
      if (k > 1) structures.push(mesh);
    });
    players = Array.from({ length: 14 }, (_, i) => {
      let p = new T.Group();
      for (let [y, w, h, c] of [
        [0.38, 0.42, 0.67, navy],
        [0.93, 0.7, 0.75, i % 2 ? 0xff3c29 : white],
        [1.51, 0.49, 0.49, i % 3 ? 0xe9a26d : 0x73402b],
        [1.76, 0.51, 0.16, 0x302324],
      ]) {
        let m = new T.Mesh(
          new T.BoxGeometry(w, h, w),
          new T.MeshLambertMaterial({ color: c }),
        );
        m.position.y = y;
        p.add(m);
      }
      scene.add(p);
      return p;
    });
    ball = new T.Mesh(
      new T.SphereGeometry(0.34, 10, 8),
      new T.MeshBasicMaterial({ color: white }),
    );
    scene.add(ball);
    dirty = true;
    r.shadowMap.needsUpdate = true;
  }
  let last = 0,
    quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
  r.setAnimationLoop((t) => {
    if (!scene || (!dirty && (quiet || t - last < 40))) return;
    last = t;
    dirty = false;
    if (reveal) {
      let f = Math.min(1, Math.max(0, (performance.now() - reveal) / 1250));
      for (let m of structures) {
        if (m.isInstancedMesh) m.scale.y = Math.max(0.001, 1 - (1 - f) ** 3);
        else m.visible = f > 0.8;
      }
      if (f === 1) reveal = 0;
    }
    let ratio = canvas.clientWidth / canvas.clientHeight,
      w = Math.max(115, ratio * 102) / zoom;
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: w / ratio / 2,
      bottom: -w / ratio / 2,
    });
    let y = 3 - (ratio < 0.85 ? 5 : 0);
    camera.position.set(
      170 * Math.sin(angle) * Math.cos(elevation),
      y + 170 * Math.sin(elevation),
      170 * Math.cos(angle) * Math.cos(elevation),
    );
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    t /= 1000;
    players.forEach((p, i) =>
      p.position.set(
        -26 + (i >> 1) * 4.6 + Math.sin(t + i) * 1.65,
        0.39,
        5 + Math.sin(i * 23 + t * 0.6) * 7,
      ),
    );
    ball.position.set(-12 + Math.sin(t) * 9, 0.73, 5 + Math.sin(t * 1.6) * 4);
    r.render(scene, camera);
  });
  return {
    build,
    scale,
    reset() {
      angle = 0.38;
      elevation = 0.76;
      zoom = 1;
      dirty = true;
    },
  };
}
