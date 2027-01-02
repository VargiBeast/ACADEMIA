import * as T from "../public/three.js";
import { catalog, bounds } from "../core/land.js";
import { colors } from "../core/game.js";
const shape = {
  box: new T.BoxGeometry(),
  ball: new T.SphereGeometry(0.5, 12, 9),
  pine: new T.ConeGeometry(0.5, 1, 9),
  rock: new T.DodecahedronGeometry(0.5),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 14),
  ring: new T.TorusGeometry(0.5, 0.008, 6, 48),
};
const white = 0xfffbee,
  dark = 0x192e50,
  amber = 0xffb00f,
  wood = 0x9d542e;
export function batch(parent) {
  const batches = {},
    dummy = new T.Object3D();
  function add(x, y, z, w, h, d, c, type = "box", a = 0, b = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(b, 0, a);
    dummy.updateMatrix();
    (batches[type] ??= []).push([dummy.matrix.clone(), c]);
  }
  add.matrix = (m, c) => (batches.box ??= []).push([m.clone(), c]);
  function label(text, x, y, z, w, h, col = "#10294b") {
    let canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 128;
    let ctx = canvas.getContext("2d");
    if (col) {
      ctx.fillStyle = col;
      ctx.fillRect(0, 0, 768, 128);
    }
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "1000 100px sans-serif";
    ctx.fillText(text, 384, 102, 724);
    let map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    let m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true }),
    );
    m.position.set(x, y, z);
    parent.add(m);
  }
  function finish() {
    for (let [k, parts] of Object.entries(batches)) {
      let m = new T.InstancedMesh(
        shape[k],
        new T.MeshLambertMaterial({ flatShading: k === "rock" }),
        parts.length,
      );
      parts.forEach(([matrix, c], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, new T.Color(c));
      });
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
    }
  }
  return { add, label, finish };
}
export function tree(add, x, z, h, palm = false) {
  add(x, h * 0.26, z, h * 0.095, h * 0.53, h * 0.095, wood, "tube");
  if (palm) {
    for (let j = -2; j <= 2; j++)
      add(
        x + j * 0.16 * h,
        h * 0.62,
        z,
        h * 0.41,
        h * 0.115,
        h * 0.32,
        0x52a930,
        "rock",
        -0.38 * j,
      );
  } else if (Math.abs(x % 4) > 1.8) {
    for (let i = 0; i < 3; i++)
      add(
        x,
        h * (0.46 + i * 0.18),
        z,
        h * (0.63 - i * 0.1),
        h * 0.55,
        h * (0.63 - i * 0.1),
        [0x167944, 0x209c52, 0x5cb63b][i],
        "pine",
      );
  } else
    for (let i of [-1, 1, 0])
      add(
        x + i * h * 0.15,
        h * (i ? 0.57 : 0.79),
        z + i * 0.1,
        h * 0.55,
        h * 0.54,
        h * 0.55,
        [0x419929, 0x92c935, 0x73bc26][i + 1],
        "rock",
      );
}
export function landscape(scene, s) {
  const { add, finish } = batch(scene);
  let seed = 119,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let obstacles = [];
  let clear = (x, z, r) =>
    !s.pieces.some((p) => {
      let [l, a, u, b] = bounds(p);
      return x > l * 2 - r && x < u * 2 + r && z > a * 2 - r && z < b * 2 + r;
    });
  function grove(x, z, h, palm = false) {
    if (!clear(x, z, 2)) return;
    tree(add, x, z, h, palm);
    obstacles.push([x - 1, z - 1, x + 1, z + 1]);
  }
  let dry = s.climate === 2;
  add(0, -0.5, 0, 640, 0.9, 640, dry ? 0xe6ac58 : 0x7bc335);
  for (let key of s.land) {
    let [i, j] = key.split(",").map(Number);
    add(i * 64, -0.061, j * 64, 64, 0.12, 64, 0x83cc3a);
  }
  for (let i = 0; i < 68; i++) {
    let a = i * 2.4,
      dist = 142 + r() * 42,
      h = 24 + r() * 68,
      x = dist * Math.sin(a),
      z = dist * Math.cos(a);
    add(x, 0, z, 60, h * 1.9, 70, dry ? 0xd48355 : 0x4d91ac, "pine");
    if (h > 66 && !dry) add(x, h * 0.86, z, 10, h * 0.29, 11, 0xfcfeff, "pine");
  }
  for (let i = 0; i < 24; i++) {
    let a = i * 2.4,
      x = 120 * Math.sin(a),
      z = 120 * Math.cos(a);
    for (let j = 0; j < 5; j++)
      add(
        x + j * 5,
        26 + (i % 4) * 5 + Math.sin(j) * 2,
        z,
        15,
        6 + r() * 7,
        10,
        white,
        "ball",
      );
  }
  for (let i = 0; i < 800; i++) {
    let x = r() * 240 - 120,
      z = r() * 240 - 120;
    if (
      Math.max(Math.abs(x), Math.abs(z)) > 34 &&
      Math.abs(Math.abs(x) - 40) > 6 &&
      Math.abs(Math.abs(z) - 40) > 6 &&
      !s.land.includes(
        [Math.floor((x + 32) / 64), Math.floor((z + 32) / 64)].join(","),
      )
    )
      tree(add, x, z, 3 + r() * 11, s.climate === 1);
  }
  for (let i = -30; i < 31; i += 5) {
    if (Math.abs(i) < 9) continue;
    grove(i, -30, 6 + r() * 6, s.climate === 1);
    grove(30, i, 5 + r() * 5);
    grove(-30, i, 5 + r() * 6);
  }
  for (let j of [-1, 1]) {
    add(0, -0.04, j * 40, 256, 0.02, 7, 0x425671);
    add(j * 40, -0.04, 0, 7, 0.02, 256, 0x425671);
    for (let i = -120; i <= 120; i += 6) {
      add(i, -0.022, j * 40, 3, 0.01, 0.18, white);
      add(j * 40, -0.022, i, 0.18, 0.01, 3, white);
    }
    for (let i = -88; i < 89; i += 12) {
      let h = s.climate === 3 ? 16 + r() * 38 : 5 + r() * 12,
        x = i,
        z = 64 * j;
      if (s.land.includes([Math.floor((x + 32) / 64), j].join(","))) continue;
      obstacles.push([x - 5, z - 5, x + 5, z + 5]);
      add(
        x,
        h / 2,
        z,
        9,
        h,
        9,
        [0xf3944a, white, 0xbbdadf, 0xd85250, 0x617c9a][Math.floor(r() * 5)],
      );
      for (let y = 3; y < h; y += 2.6) add(x, y, z, 9.2, 1, 9.2, 0x365e80);
      add(x, h, z, 10, 0.8, 10, white);
    }
  }
  for (let i = -30; i <= 30; i += 3) {
    if (!clear(i, -27, 3)) continue;
    add(i, 0.88, -27, 0.17, 1.8, 0.17, wood);
    if (i < 30)
      for (let y of [0.6, 1.4]) add(i + 1.5, y, -27, 3, 0.16, 0.1, 0xc8814c);
  }
  for (let i = 0; i < 630; i++) {
    let x = r() * 60 - 30,
      z = r() * 60 - 30;
    if (Math.abs(x) < 16 && Math.abs(z) < 10) continue;
    add(
      x,
      0.025,
      z,
      0.08 + r() * 0.28,
      0.08,
      0.17,
      i % 12 ? 0x61b52c : white,
      "rock",
    );
  }
  finish();
  return obstacles;
}
function field(add, w, d, dirt, y = 0) {
  for (let i = 0; i < 12; i++)
    add(
      ((i - 5.5) * w) / 12,
      y + 0.025,
      0,
      w / 12 + 0.004,
      0.06,
      d,
      dirt ? 0xe19a54 : i % 2 ? 0x43be44 : 0x36ad46,
    );
  if (dirt)
    for (let i = 1; i < 240; i++)
      add(
        Math.sin(i * 35) * w * 0.48,
        y + 0.058,
        Math.cos(i * 77) * d * 0.49,
        0.08 + (i % 7) * 0.17,
        0.008,
        0.1 + (i % 5) * 0.1,
        i % 2 ? 0xd28b49 : 0xefae63,
        "tube",
      );
  w -= 2;
  d -= 2;
  function line(x, z, a, b) {
    add(x, y + 0.075, z, a, 0.024, b, white);
  }
  line(0, 0, 0.115, d);
  add(0, y + 0.095, 0, d * 0.33, d * 0.33, 0.1, white, "ring", 0, Math.PI / 2);
  for (let i of [-1, 1]) {
    line(0, (i * d) / 2, w, 0.115);
    line((i * w) / 2, 0, 0.115, d);
    line(i * w * 0.34, 0, 0.115, d * 0.6);
    for (let j of [-1, 1]) {
      line(i * w * 0.42, j * d * 0.3, w * 0.16, 0.115);
      add((i * w) / 2, y + 1.15, j * 2.4, 0.145, 2.3, 0.145, white, "tube");
      add((i * w) / 2, y + 0.9, (j * d) / 2, 0.065, 1.8, 0.065, dark);
      add((i * w) / 2 + 0.36, y + 1.6, (j * d) / 2, 0.72, 0.45, 0.08, amber);
    }
    add((i * w) / 2, y + 2.3, 0, 0.16, 0.16, 5, white);
    for (let j = -8; j <= 8; j++)
      add(i * (w / 2 + 0.7), y + 1, j * 0.3, 0.034, 2, 0.034, white);
    for (let j = 1; j <= 7; j++)
      add(i * (w / 2 + 0.7), y + 0.27 * j, 0, 0.034, 0.034, 4.8, white);
  }
}
function bowl(add, label, t, s, mega) {
  let hue = colors[s.assets.Seats],
    accent = colors[s.assets.Lighting],
    rows = t * 2 + 3,
    H = rows * 0.48 + 2;
  field(add, 27, 16, false);
  const point = (i, b) => {
    let a = (i * Math.PI) / 36,
      f = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.55);
    return [(14 + b) * f(Math.cos(a)), (8.5 + b) * f(Math.sin(a))];
  };
  function ring(b, y, h, d, c, tilt = 0) {
    for (let i = 0; i < 72; i++) {
      let [x, z] = point(i, b),
        [u, v] = point(i + 1, b);
      let a = -Math.atan2(v - z, u - x);
      let obj = new T.Object3D();
      obj.position.set((x + u) / 2, y, (z + v) / 2);
      obj.rotation.set(
        0,
        a,
        tilt ? Math.sign(tilt) * Math.atan2(H, Math.hypot(u - x, v - z)) : 0,
        "YXZ",
      );
      obj.scale.set(Math.hypot(u - x, v - z, tilt ? H : 0) + 0.12, h, d);
      obj.updateMatrix();
      let col = typeof c === "function" ? c(i) : c;
      add.matrix(obj.matrix, col);
    }
  }
  ring(4.8, H * 0.5, H, 0.28, dark);
  for (let i = 0; i < rows; i++)
    ring(0.5 + (4 * i) / rows, 0.38 + i * 0.48, 0.68, 4.5 / rows, (j) =>
      j % 8 === 0 ? white : (i + j) % 3 ? hue : 0x78b6ff,
    );
  ring(4.95, H * 0.68, 0.4, 0.21, accent);
  for (let i = 0; i < 72; i++) {
    let [x, z] = point(i, 5);
    add(x, H * 0.5, z, 0.21, H, 0.21, white);
  }
  if (t >= 2 || mega) {
    ring(4, H, 0.55, 2.8, white);
    ring(2.55, H, 0.2, 0.15, accent);
  }
  if (t === 3 || mega) {
    for (let d of [-1, 1])
      ring(
        5.24,
        H * 0.5,
        0.23,
        0.21,
        (i) => (i % 2 ? 0xffcd24 : 0x18ffff),
        d * 1.1,
      );
    ring(3, H + 0.32, 0.4, 1.4, 0x89e6ff);
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        add(i * 16, H * 0.72, j * 10, 4, H * 1.44, 4, 0x186299, "tube");
        for (let k = 1; k < 6; k++)
          add(i * 16, H * 0.25 * k, j * 10, 4.3, 0.3, 4.3, white, "tube");
      }
  }
  if (mega) {
    add(0, H + 1, -10, 21, 2, 9, dark);
    for (let i = -4; i <= 4; i++)
      add(i * 2, H + 2, -10, 2, 0.14, 8, i % 2 ? 0x54ce49 : 0x33ab41);
    add(0, H + 2.1, -10, 0.12, 0.1, 8, white);
    statue(add, 14.7);
  }
  label(mega ? "ACADEMIA CITY" : "ACADEMIA", 0, H * 0.53, 13.98, 11, 1.9);
}
function statue(add, z) {
  add(0, 0.7, z, 2, 1.4, 2, dark, "tube");
  add(0, 3, z, 1, 3.6, 1, amber, "tube");
  add(0, 5, z, 1.2, 1.2, 1.2, amber, "ball");
  for (let j of [-1, 1])
    add(j * 0.9, 4, z, 0.45, 2.4, 0.45, amber, "tube", -j * 0.84);
}
export function building(scene, p, s) {
  let g = new T.Group();
  scene.add(g);
  g.position.set(p.x * 2, 0, p.z * 2);
  g.rotation.y = (p.r * Math.PI) / 2;
  let { add, finish, label } = batch(g),
    [title, w, d] = catalog[p.type],
    t = p.tier,
    k = p.type,
    c = colors[s.assets.Kit];
  w *= 2;
  d *= 2;
  if (["dirt", "grass", "turf"].includes(k)) {
    field(add, w, d, k === "dirt" && t === 1);
    for (let i = -3; i <= 3; i++) {
      let x = i * 2,
        z = (i % 2) + 3;
      add(x, 0.19, z, 0.49, 0.18, 0.49, 0xf6530b);
      add(x, 0.49, z, 0.45, 0.65, 0.45, 0xff5912, "pine");
      add(x, 0.48, z, 0.27, 0.11, 0.27, white, "tube");
    }
    if (t >= 2)
      for (let j of [-1, 1]) lamp(add, j * (w / 2 - 0.5), d / 2 - 0.5);
    if (t === 3) {
      add(0, 1, -d / 2, 10, 2, 1, c);
      label("TRAINING", 0, 2, -d / 2 + 0.55, 7, 1.3);
    }
  } else if (["complex", "stadium"].includes(k))
    bowl(add, label, t, s, k === "complex");
  else if (k === "tree") tree(add, 0, 0, 3 + t * 1.7);
  else if (k === "light") lamp(add, 0, 0, 4 + t * 2);
  else if (k === "statue") {
    g.scale.y = t;
    statue(add, 0);
  } else if (["path", "parking", "plaza", "helipad"].includes(k)) {
    add(0, 0.05, 0, w, 0.12, d, [0, 0xe9d9be, 0xb7c8cf, 0x7985a2][t]);
    if (k === "parking")
      for (let i = -3; i <= 3; i += 3) car(add, i, 0, i ? c : amber);
    if (k === "plaza") statue(add, 0);
    if (t >= 2 && k !== "path")
      for (let j of [-1, 1]) lamp(add, j * (w / 2 - 0.3), -d / 2 + 0.4, 3);
    if (t === 3 && k !== "path")
      for (let j of [-1, 1]) tree(add, j * (w / 2 - 0.5), d / 2 - 0.5, 3);
    if (k === "path" && t > 1)
      for (let j of [-1, 1])
        add(j * 0.89, 0.13, 0, 0.13, 0.13, 2, t === 2 ? white : amber);
    if (k === "helipad" && s.assets.Helicopter) {
      add(0, 1.6, 0, 3, 2.5, 4, c, "ball");
      add(0, 2, -2, 1, 1, 5, dark);
      add(0, 3, 0, 8, 0.18, 0.3, dark);
    }
    if (k === "helipad") label("H", 0, 1, 0, 2, 2);
  } else {
    let h = t * 2 + 1.6,
      trim = s.climate === 2 ? amber : c;
    let cladding =
      k === "shed" ? 0x9a603b : s.climate === 2 ? 0xeee3cb : 0x373d49;
    add(0, 0.015, 0, w, 0.05, d, 0xc4b49d);
    add(0, 1.75, -d / 2 + 0.2, w, 3.5, 0.4, cladding);
    for (let j of [-1, 1]) {
      add(j * (w / 2 - 0.2), 1.75, 0, 0.4, 3.5, d, cladding);
      add(
        (j * (w / 2 + 1.4)) / 2,
        1.75,
        d / 2 - 0.2,
        w / 2 - 1.4,
        3.5,
        0.4,
        cladding,
      );
      add(j * 1.4, 1.7, d / 2, 0.1, 3.4, 0.1, white);
      add(
        (j * (w / 2 + 1.4)) / 2,
        1.82,
        d / 2,
        w / 2 - 1.7,
        1.6,
        0.04,
        0x355169,
      );
      add(j * (w / 2 - 1), 0.55, 0, 1.15, 1, 2.8, 0x8f6948);
      add(j * (w / 2 - 1), 1.1, 0, 1.24, 0.12, 2.8, white);
      if (k === "shed" || k === "gym")
        for (let i = -1; i <= 1; i++)
          add(
            j * (w / 2 - 1),
            1.45,
            i * 0.73,
            0.55,
            0.55,
            0.55,
            k === "shed" ? white : dark,
            "ball",
          );
      else {
        add(j * (w / 2 - 1), 1.48, 0, 0.13, 0.82, 1.36, dark);
        add(j * (w / 2 - 1.08), 1.5, 0, 0.04, 0.7, 1.2, c);
      }
    }
    add(0, 3.4, 0, w, 0.2, d, dark);
    add(0, 3.28, 0, 0.15, 0.09, d - 0.7, white);
    label(title.toUpperCase(), 0, 2.04, -d / 2 + 0.45, w * 0.77, 0.9);
    if (t > 1)
      add(0, 3.45 + (h - 3.45) / 2, 0, w - 0.4, h - 3.45, d - 0.4, cladding);
    if (k === "clinic") {
      add(0, h + 1.6, 0, 2, 0.6, 0.4, 0xff2744);
      add(0, h + 1.6, 0, 0.6, 2, 0.4, 0xff2744);
    }
    if (k === "indoor") {
      add(0, h + 1, 0, w, 2, d, 0x498ac5, "ball");
    }
    if (k === "shop" || k === "canteen")
      for (let i = 0; i < 10; i++)
        add(
          ((i - 4.5) * w) / 10,
          2.98,
          d / 2,
          w / 10,
          0.23,
          1,
          i % 2 ? white : c,
        );
    if (k === "house" && s.assets.Car) car(add, w * 0.28, d * 0.48, amber);
    for (let i = 1; i < t; i++) {
      add(0, 1.65 + 2 * i, 0, w - 0.28, 1.32, d - 0.3, 0x225275);
      for (let x = -w / 2 + 0.55; x < w / 2; x += 1.5)
        add(x, 1.68 + i * 2, d / 2 - 0.12, 0.1, 1.4, 0.18, white);
    }

    add(0, h, 0, w, 0.45, d, trim);
    if (t === 1) {
      for (let i of [-1, 1])
        add(
          i * w * 0.24,
          h + 0.55,
          0,
          w * 0.55,
          0.3,
          d,
          dark,
          "box",
          -i * 0.28,
        );
    } else {
      add(0, h + 0.55, 0, w * 0.72, 1, d * 0.68, 0x31658c);
      add(0, h + 1.1, 0, w * 0.8, 0.25, d * 0.72, white);
    }
    if (t === 3) {
      add(0, h + 1.4, 0, w * 0.73, 0.35, d * 0.65, 0x65c32c);
      for (let x of [-1, 1]) tree(add, x * w * 0.25, 0, h + 4);
    }
    label(title.toUpperCase(), 0, h - 0.28, d / 2 + 0.08, w * 0.84, 1.15);
  }
  finish();
}
function lamp(add, x, z, h = 7) {
  add(x, h * 0.5, z, 0.14, h, 0.14, dark, "tube");
  add(x, h, z, 2, 1, 0.25, dark);
  for (let i = -2; i <= 2; i++)
    add(x + i * 0.35, h, z + 0.15, 0.26, 0.76, 0.11, white);
}
function car(add, x, z, c) {
  add(x, 0.68, z, 2, 0.92, 4, c);
  add(x, 1.25, z, 1.8, 0.8, 2.3, dark);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      add(x + i, 0.43, z + j * 1.3, 0.38, 0.8, 0.8, dark, "ball");
}
