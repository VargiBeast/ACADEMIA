import * as T from "../public/three.js";
import { batch } from "./models.js";
import { colors } from "../core/game.js";
// Ring sections define an athletic silhouette. Hips, knees and shoulders
// articulate independently. Model height including the cap is 1.86 metres.
export function coach(scene, s) {
  const root = new T.Group(),
    body = new T.Group(),
    legs = [],
    arms = [],
    knees = [];
  scene.add(root);
  root.add(body);
  const navy = 0x111c28,
    skin = 0xad6741,
    lime = 0xc7ff46,
    kit = colors[s.assets.Tracksuit];
  function joint(parent, x, y, z) {
    let g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function form(parent, color, rings) {
    let positions = [],
      idx = [];
    rings.forEach(([y, w, d, z = 0], j) => {
      for (let i = 0; i < 24; i++) {
        let a = (i * Math.PI) / 12;
        positions.push(w * Math.cos(a), y, z + d * Math.sin(a));
        if (j) {
          let k = (j - 1) * 24 + i,
            l = (j - 1) * 24 + ((i + 1) % 24);
          idx.push(k, k + 24, l, l, k + 24, l + 24);
        }
      }
    });
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    let m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.86,
        side: T.DoubleSide,
      }),
    );
    parent.add(m);
    return m;
  }
  function oval(g, c, x, y, z, w, h, d) {
    let m = new T.Mesh(
      new T.SphereGeometry(1, 16, 12),
      new T.MeshStandardMaterial({ color: c }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  form(body, kit, [
    [0.85, 0, 0],
    [0.865, 0.185, 0.127],
    [0.915, 0.185, 0.126],
    [0.94, 0.171, 0.114],
    [1.02, 0.164, 0.119],
    [1.12, 0.17, 0.109],
    [1.27, 0.208, 0.136],
    [1.39, 0.23, 0.126],
    [1.43, 0.19, 0.117],
    [1.48, 0.093, 0.092],
    [1.49, 0, 0],
  ]);
  form(body, navy, [
    [1.445, 0.12, 0.113],
    [1.539, 0.107, 0.1],
    [1.54, 0, 0],
  ]);
  form(body, lime, [
    [1.51, 0.114, 0.102],
    [1.52, 0.111, 0.102],
  ]);
  form(body, skin, [
    [1.5, 0.073, 0.071],
    [1.665, 0.07, 0.071],
  ]);
  form(body, skin, [
    [1.544, 0.03, 0.024, -0.068],
    [1.56, 0.062, 0.055, -0.046],
    [1.62, 0.092, 0.093, -0.02],
    [1.7, 0.099, 0.106],
    [1.78, 0.08, 0.09],
    [1.805, 0.02, 0.02],
  ]);
  form(body, 0x281e19, [
    [1.602, 0.057, 0.042, 0.044],
    [1.65, 0.085, 0.066, 0.037],
    [1.745, 0.108, 0.1, 0.012],
  ]);
  form(body, navy, [
    [1.708, 0.113, 0.119],
    [1.78, 0.117, 0.12],
    [1.83, 0.085, 0.09],
    [1.852, 0, 0],
  ]);
  oval(body, navy, 0, 1.716, -0.119, 0.119, 0.013, 0.108);
  oval(body, lime, 0, 1.853, 0, 0.017, 0.01, 0.017);
  oval(body, skin, 0, 1.64, -0.123, 0.018, 0.025, 0.02);
  let logo = batch(body);
  logo.label("ACADEMIA", 0, 1.322, 0.139, 0.316, 0.061, null);
  logo.add(0, 1.265, 0.139, 0.118, 0.009, 0.007, lime);
  logo.finish();
  for (let j of [-1, 1]) {
    oval(body, skin, j * 0.097, 1.65, 0, 0.019, 0.03, 0.018);
    oval(body, navy, j * 0.042, 1.673, -0.101, 0.012, 0.005, 0.005);
    let arm = joint(body, j * 0.203, 1.375, 0);
    arms.push(arm);
    arm.rotation.z = j * 0.14;
    form(arm, kit, [
      [-0.51, 0.046, 0.043, -0.077],
      [-0.389, 0.062, 0.059, -0.012],
      [-0.29, 0.057, 0.059, 0.022],
      [-0.22, 0.068, 0.064, 0.009],
      [-0.06, 0.077, 0.074],
      [0.018, 0.064, 0.061],
      [0.05, 0, 0],
    ]);
    form(arm, lime, [
      [-0.48, 0.049, 0.047, -0.065],
      [-0.46, 0.054, 0.051, -0.055],
    ]);
    oval(arm, skin, 0, -0.567, -0.098, 0.039, 0.081, 0.042);
    oval(arm, skin, -0.027 * j, -0.54, -0.126, 0.017, 0.044, 0.022);
    let hip = joint(body, 0.094 * j, 0.89, 0);
    legs.push(hip);
    form(hip, navy, [
      [-0.424, 0.062, 0.065],
      [-0.37, 0.067, 0.069],
      [-0.27, 0.084, 0.093],
      [-0.11, 0.094, 0.11],
      [0, 0.097, 0.108],
      [0.047, 0.07, 0.06],
    ]);
    let knee = joint(hip, 0, -0.394, 0);
    knees.push(knee);
    form(knee, navy, [
      [-0.415, 0.04, 0.043],
      [-0.27, 0.051, 0.053, 0.01],
      [-0.148, 0.064, 0.067, 0.02],
      [0, 0.064, 0.071],
      [0.045, 0.05, 0.05],
    ]);
    form(knee, 0xf3f4f6, [
      [-0.47, 0.048, 0.088, -0.043],
      [-0.425, 0.061, 0.135, -0.063],
      [-0.405, 0.057, 0.13, -0.062],
      [-0.38, 0.048, 0.068, -0.017],
    ]);
    form(knee, lime, [
      [-0.49, 0.063, 0.13, -0.061],
      [-0.46, 0.063, 0.136, -0.061],
    ]);
  }
  let shadow = new T.Mesh(
    new T.CircleGeometry(0.405, 32),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.28,
      color: 0x09111c,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.041;
  root.add(shadow);
  root.step = (t, v) => {
    body.position.y = 0.029 + Math.sin(2 * t) * v * 0.026;
    body.rotation.x = -v * 0.108;
    body.rotation.y = 0.085 * v * Math.cos(t);
    for (let j = 0; j < 2; j++) {
      let a = t + j * Math.PI;
      legs[j].rotation.x = Math.sin(a) * 0.62 * v;
      knees[j].rotation.x = -Math.max(0, Math.cos(a)) * v * 0.89;
      arms[j].rotation.x = -Math.sin(a) * 0.53 * v;
    }
  };
  return root;
}
