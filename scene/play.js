import { broadcast } from "./matchday.js";
import { drill } from "./shoot.js";
import { arena, daylight, suite } from "./venue.js";
import {
  entries,
  houseWalls,
  suiteWall,
  venueWalls,
  gate,
  location,
  turn,
  zone,
} from "../core/venue.js";
import { coach } from "./coach.js";
import * as T from "../public/three.js";
import { landscape, building, batch } from "./models.js";
import { bounds, snap, valid, catalog } from "../core/land.js";
import { colors } from "../core/game.js";
const up = new T.Vector3(0, 1, 0),
  clamp = T.MathUtils.clamp;
const field = (p) => ["grass", "dirt", "turf"].includes(p.type);
const solid = (p) =>
  !field(p) && !["parking", "path", "helipad", "tree"].includes(p.type);
function distance(p, x, z) {
  let [l, a, r, b] = bounds(p);
  return Math.max(l * 2 - x, x - r * 2, a * 2 - z, z - b * 2);
}
export function play(canvas, app) {
  let gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) return fallback(canvas, app);
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let perspective = new T.PerspectiveCamera(50, 1, 0.2, 480),
    ortho = new T.OrthographicCamera(-40, 40, 40, -40, 0.1, 400);
  const pos = new T.Vector3(4, 0, 15),
    target = new T.Vector3(),
    ray = new T.Raycaster();
  let angle = 0.42,
    tilt = 0.63,
    yaw = 0.34,
    pitch = 0.255,
    zoom = 6.65,
    span = 85,
    panX = 0,
    panZ = 0,
    scene,
    s,
    hero,
    ghost,
    people,
    loot,
    grid,
    old = 0,
    time = 0,
    quality = 1.65,
    frames = 0,
    avg = 0,
    crowd,
    actors,
    blocks,
    keys = {},
    drag = new Map();
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function resize() {
    let w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, app.low() ? 0.85 : quality),
    );
    renderer.setSize(w, h, false);
    perspective.aspect = w / h;
    perspective.fov = w < h ? 69 : 50;
    perspective.updateProjectionMatrix();
    let size = span / 2;
    Object.assign(ortho, {
      left: -size * Math.max(1, w / h),
      right: size * Math.max(1, w / h),
      top: size * Math.max(1, h / w),
      bottom: -size * Math.max(1, h / w),
    });
    ortho.position.set(panX, 160, panZ);
    ortho.up.set(0, 0, -1);
    ortho.lookAt(panX, 0, panZ);
    ortho.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();
  function person(i) {
    let g = new T.Group(),
      body = new T.Group(),
      legs = [],
      arms = [];
    scene.add(g);
    g.add(body);
    let skin = [0xf3b07c, 0x985330, 0xd88855, 0x683826][i % 4],
      navy = 0x142545,
      c = (pentagon ? i < 7 : i % 3) ? colors[s.assets.Kit] : 0xff6637;
    const part = (parent, x, y, z, w, h, d, col, ball = false) => {
      let o = new T.Mesh(
        ball
          ? new T.SphereGeometry(0.5, 14, 10)
          : new T.CapsuleGeometry(0.5, 1, 4, 10),
        new T.MeshLambertMaterial({ color: col }),
      );
      o.position.set(x, y, z);
      o.scale.set(w, ball ? h : h / 2, d);
      parent.add(o);
      return o;
    };
    part(body, 0, 1.22, 0, 0.56, 0.88, 0.358, c);
    part(body, 0, 1.6, 0, 0.252, 0.28, 0.22, skin);
    part(body, 0, 1.836, 0, 0.381, 0.46, 0.39, skin, true);
    part(
      body,
      0,
      1.95,
      0.023,
      0.408,
      0.276,
      0.407,
      [0x36211b, 0x171615, 0xa26733, 0x191417][i % 4],
      true,
    );
    part(body, 0, 0.927, 0, 0.508, 0.245, 0.38, navy);
    for (let j of [-1, 1]) {
      part(body, 0.181 * j, 1.81, 0, 0.073, 0.092, 0.08, skin, true);
      part(body, 0.074 * j, 1.829, -0.176, 0.031, 0.032, 0.021, navy, true);
      let leg = new T.Group();
      leg.position.set(0.13 * j, 0.957, 0);
      body.add(leg);
      legs.push(leg);
      part(leg, 0, -0.27, 0, 0.173, 0.52, 0.185, skin);
      part(leg, 0, -0.15, 0, 0.23, 0.39, 0.248, navy);
      part(leg, 0, -0.658, 0, 0.143, 0.445, 0.155, c);
      part(leg, 0, -0.523, 0, 0.15, 0.05, 0.159, 0xffffff, true);
      part(leg, 0, -0.855, -0.062, 0.18, 0.156, 0.33, 0xf3fcff, true);
      let arm = new T.Group();
      body.add(arm);
      arms.push(arm);
      arm.position.set(0.273 * j, 1.449, 0);
      arm.rotation.z = j * 0.143;
      part(arm, 0, -0.34, 0, 0.113, 0.64, 0.131, skin);
      part(arm, 0, -0.091, 0, 0.165, 0.358, 0.177, c);
      part(arm, 0, -0.66, -0.02, 0.116, 0.19, 0.11, skin, true);
    }
    let shade = new T.Mesh(
      new T.CircleGeometry(0.6, 18),
      new T.MeshBasicMaterial({
        color: 0x14251c,
        transparent: true,
        opacity: 0.29,
      }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.12;
    g.add(shade);
    g.scale.setScalar(pentagon ? 0.82 : 0.747);
    g.step = (t, walk) => {
      for (let n = 0; n < 2; n++) {
        legs[n].rotation.x = walk * Math.sin(t + n * Math.PI) * 0.74;
        arms[n].rotation.x = -legs[n].rotation.x * 0.88;
      }
      body.position.y = Math.abs(Math.cos(t)) * 0.055 * walk;
    };
    return g;
  }
  let replay = null,
    practice = null,
    upstairs = false,
    pentagon = false,
    flight = false,
    flightAngle = 0.26,
    flightElev = 0.76,
    flightDist = 247;
  function travel(id) {
    upstairs = id === 8;
    flight = id === 7;
    if (flight) return;
    if (id === 8) {
      pos.set(0, 23, 83);
      yaw = 0.31;
      pitch = 0.13;
      zoom = 5.45;
    } else if (id === 6) {
      pos.set(0, 0, 127);
      yaw = 0;
      pitch = -0.036;
      zoom = 5.8;
    } else if (id === 5) {
      pos.set(0, 0, 34);
      yaw = Math.PI;
      pitch = 0.16;
      zoom = 4.9;
    } else {
      const [x, z] = gate(id, 84);
      pos.set(x, 0, z);
      yaw = turn * id;
      pitch = 0.09;
      zoom = 4.9;
    }
  }
  function reset(newSite = false) {
    const changed = pentagon !== app.venue();
    pentagon = app.venue();
    replay = null;
    practice = null;
    if (scene?.background?.isTexture) scene.background.dispose();
    if (scene)
      scene.traverse((o) => {
        o.shadow?.dispose();
        if (o.geometry) {
          o.geometry.dispose();
          o.dispose?.();
          for (let m of [o.material].flat()) {
            m.map?.dispose();
            m.dispose();
          }
        }
      });
    s = app.site();
    if (newSite || changed) {
      pos.set(4, 0, 15);
      yaw = 0.34;
      panX = panZ = 0;
      span = 85;
      flight = false;
      pitch = 0.23;
      zoom = 5.6;
      if (pentagon) travel(6);
    }
    scene = new T.Scene();
    scene.fog = new T.FogExp2(0xa3dcff, 0.0066);
    let sun = new T.DirectionalLight(0xffecd2, 2.05);
    sun.position.set(28, 52, 23);
    sun.castShadow = !app.low();
    Object.assign(sun.shadow.camera, {
      left: -50,
      right: 50,
      top: 52,
      bottom: -52,
      far: 140,
    });
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.normalBias = 0.04;
    sun.shadow.bias = -0.0003;
    scene.add(new T.HemisphereLight(0xfffeff, 0xffe6c8, 1.81), sun);
    if (pentagon) {
      sun.position.set(40, 92, 61);
      sun.intensity = 2.15;
      Object.assign(sun.shadow.camera, {
        left: -131,
        right: 131,
        top: 130,
        bottom: -130,
        far: 290,
      });
      sun.shadow.mapSize.set(2048, 2048);
      scene.fog = new T.FogExp2(0xd2dfe1, 0.00225);
      arena(scene, s);
      suite(scene, s);
      practice = drill(scene, s);
      replay = broadcast(scene, s);
      blocks = [];
    } else {
      blocks = landscape(scene, s);
      for (let p of s.pieces)
        if (entries[p.type]) blocks.push(...houseWalls(p));
        else if (solid(p) || p.type === "tree")
          blocks.push(bounds(p).map((x) => x * 2));
      daylight(scene);
      for (let p of s.pieces) building(scene, p, s);
    }
    if (blocked(pos.x, pos.z, 0.4)) {
      let i = 0;
      while (i++ < 1000 && blocked(pos.x, pos.z, 0.5)) pos.z += 1;
    }
    hero = coach(scene, s);
    people = Array.from(
      {
        length: Math.max(
          pentagon ? 14 : 0,
          Math.min(30, s.squad.length + s.staff.length + 3),
        ),
      },
      (_, i) => person(i),
    );
    // Animate articulated skeletons offscreen and draw their parts in three batches.
    actors = [];
    for (let g of people) {
      g.visible = false;
      g.traverse((o) => {
        if (!o.geometry) return;
        let entry = actors.find((e) => e.type === o.geometry.type);
        if (!entry) {
          entry = { type: o.geometry.type, parts: [] };
          actors.push(entry);
        }
        entry.parts.push([g, o]);
      });
    }
    for (let e of actors) {
      const src = e.parts[0][1];
      e.mesh = new T.InstancedMesh(
        src.geometry,
        src.material.transparent ? src.material : new T.MeshLambertMaterial(),
        e.parts.length,
      );
      e.mesh.frustumCulled = false;
      e.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      if (!src.material.transparent)
        e.parts.forEach(([, part], i) =>
          e.mesh.setColorAt(i, part.material.color),
        );
      scene.add(e.mesh);
    }
    crowd = new T.Group();
    scene.add(crowd);
    let fans = batch(crowd);
    let stadium = s.pieces.find(
      (p) => p.type === "stadium" || p.type === "complex",
    );
    let ground = stadium || s.pieces.find(field);
    if (pentagon) {
      for (let j = 0; j < 5; j++) {
        let section = new T.Group();
        section.rotation.y = turn * j;
        crowd.add(section);
        let fans = batch(section);
        for (let i = 0; i < 850; i++) {
          let row = Math.floor(i / 50),
            x = ((i % 50) - 25) * 1.63,
            z = 65 + row * 0.94;
          if (Math.abs(x) < 5) continue;
          fans.add(
            x,
            2.03 + row * 0.55,
            z,
            0.48,
            0.68,
            0.45,
            colors[(i * 137 + j) % 6],
          );
          fans.add(x, 2.52 + row * 0.55, z, 0.34, 0.38, 0.34, 0xcd8758, "ball");
        }
        fans.finish();
      }
    } else if (ground) {
      crowd.position.set(ground.x * 2, 0, ground.z * 2);
      crowd.rotation.y = (ground.r * Math.PI) / 2;
      for (let i = 0; i < (stadium ? 150 : 28); i++) {
        let x = (i % 25) - 12,
          z = stadium ? -9 - Math.floor(i / 25) * 0.67 : -10.6,
          y = stadium ? 1.2 + Math.floor(i / 25) * 0.48 : 0.62;
        fans.add(x, y, z, 0.57, 0.85, 0.47, colors[i % 6], "tube");
        fans.add(x, y + 0.63, z, 0.48, 0.51, 0.48, 0xbd7955, "ball");
      }
    }
    fans.finish();
    let props = batch(scene);
    let original = s.pieces.find(field);
    if (original && !pentagon) {
      let group = new T.Group();
      group.position.set(original.x * 2, 0, original.z * 2);
      group.rotation.y = (original.r * Math.PI) / 2;
      scene.add(group);
      props = batch(group);
      for (let i of [-1, 1]) {
        props.add(i * 17, 4, -10, 0.14, 8, 0.14, 0xeaeef9, "tube");
        props.add(i * 17 + 1.45, 7, -10, 3, 1.8, 0.12, colors[s.assets.Kit]);
        props.add(i * 17 + 0.5, 7, -9.92, 0.24, 1.8, 0.06, 0xffc02b);
      }
      for (let i = 0; i < 4; i++) {
        let x = i * 3 - 4;
        props.add(x, 0.38, 6, 0.58, 0.58, 0.58, 0xfffcee, "ball");
        props.add(x, 0.43, 6.25, 0.23, 0.23, 0.12, 0x1e3341, "rock");
      }
      props.finish();
    }
    loot = pentagon
      ? []
      : [
          [-3, 12],
          [8, 12],
          [17, 1],
          [-15, -13],
          [4, -13],
        ].map(([x, z], i) => {
          let g = new T.Group();
          scene.add(g);
          while (blocked(x, z, 1) && z < 310) z++;
          g.position.set(x, 0.9, z);
          let b = batch(g);
          if (i % 2) {
            b.add(0, 0, 0, 1.2, 1, 1.2, 0xed2441);
            b.add(0, 0.4, 0, 1.33, 0.24, 1.33, 0xff5842);
            for (let j of [1, -1])
              b.add(j * 0.19, 0.62, 0, 0.54, 0.33, 0.35, 0xffc520, "ball");
            b.add(0, 0, 0, 0.27, 1.2, 1.37, 0xffc008);
          } else {
            b.add(0, 0, 0, 1.15, 0.28, 1.15, 0xffac06, "tube", 0, Math.PI / 2);
            b.add(0, 0, 0, 0.91, 0.32, 0.91, 0xffde28, "tube", 0, Math.PI / 2);
            b.label("€", 0, 0, 0.19, 0.67, 0.63, null);
          }
          b.finish();
          return g;
        });
    grid = new T.Group();
    scene.add(grid);
    for (let key of s.land) {
      let [x, z] = key.split(",").map(Number),
        o = new T.GridHelper(64, 32, 0xffffff, 0x254739);
      o.material.transparent = true;
      o.material.opacity = 0.44;
      o.position.set(x * 64, 0.23, z * 64);
      grid.add(o);
    }
    ghost = new T.Mesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.7,
        depthTest: false,
      }),
    );
    ghost.renderOrder = 999;
    scene.add(ghost);
    renderer.shadowMap.needsUpdate = true;
    resize();
  }
  function blocked(x, z, r) {
    if (pentagon && upstairs) return suiteWall(x, z, r);
    if (pentagon) return venueWalls(x, z, r);
    if (Math.abs(x) > 310 || Math.abs(z) > 310) return true;
    for (let [l, a, u, b] of blocks)
      if (x > l - r && x < u + r && z > a - r && z < b + r) return true;
    return false;
  }
  function tick(t) {
    if (app.building()) return false;
    if (flight) {
      let dst = flightDist * Math.max(1, 0.74 / perspective.aspect);
      perspective.far = 850;
      perspective.updateProjectionMatrix();
      perspective.position.set(
        dst * Math.cos(flightElev) * Math.sin(flightAngle),
        dst * Math.sin(flightElev),
        dst * Math.cos(flightElev) * Math.cos(flightAngle),
      );
      perspective.lookAt(0, 0, 0);
      return;
    }
    let dt = Math.min(0.095, t),
      x = +!!keys.d - !!keys.a + app.stick.x,
      z = +!!keys.s - !!keys.w + app.stick.z;
    let mag = Math.hypot(x, z);
    if (mag > 0.05 && !document.querySelector("dialog[open]")) {
      let d = (dt * 6.8) / Math.max(1, mag);
      let dx = (Math.cos(yaw) * x + Math.sin(yaw) * z) * d,
        dz = (Math.cos(yaw) * z - Math.sin(yaw) * x) * d;
      const free = (x, z) => !blocked(x, z, 0.4);
      if (free(pos.x + dx, pos.z)) pos.x += dx;
      if (free(pos.x, pos.z + dz)) pos.z += dz;
      hero.rotation.y = Math.atan2(-dx, -dz);
    } else hero.rotation.y = yaw;
    hero.position.copy(pos);
    hero.step(time * 11, Math.min(1, mag));
    target.set(pos.x, 1.45, pos.z);
    let dst = zoom;
    for (let i = 0.3; i < zoom; i += 0.25) {
      let x = pos.x + Math.sin(yaw) * i,
        z = pos.z + Math.cos(yaw) * i;
      if (blocked(x, z, 0.32)) {
        dst = Math.max(0.22, i - 0.27);
        break;
      }
    }
    let indoor =
      !pentagon &&
      s.pieces.some((p) => entries[p.type] && distance(p, pos.x, pos.z) < 2);
    let inside =
      pentagon &&
      zone(pos.x, pos.z).depth > 60 &&
      zone(pos.x, pos.z).depth < 97;
    let y = Math.min(
      indoor ? 2.6 : inside ? 3.8 : 14,
      1.68 + pitch * dst + (zoom - dst) * 0.24,
    );
    hero.visible = dst > 1.08;
    perspective.position.set(
      pos.x + Math.sin(yaw) * dst,
      y + pos.y,
      pos.z + Math.cos(yaw) * dst,
    );
    perspective.lookAt(
      target.x - Math.sin(yaw) * 2,
      (pentagon && pitch < 0 ? 1.92 : 1.28) + pos.y,
      target.z - Math.cos(yaw) * 2,
    );

    loot.forEach((l, i) => {
      l.visible = !(s.pickups[i] > s.seconds);
      l.position.y = 1.04 + Math.sin(time * 2 + i) * 0.18;
      l.rotation.y = Math.sin(time) * 0.55;
      if (
        l.visible &&
        Math.hypot(pos.x - l.position.x, pos.z - l.position.z) < 1.3
      ) {
        s.pickups[i] = s.seconds + 65;
        app.collect(i % 2 ? 500 : 150);
      }
    });
  }

  const hide = new T.Matrix4().makeTranslation(0, -400, 0);
  function draw(ms) {
    if (!s || ms - old < (app.low() ? 32 : 14)) return;
    let dt = (ms - old) / 1000;
    if (document.querySelector("dialog[open]") && dt < 0.083) return;
    old = ms;
    time += Math.min(dt, 0.05);
    if (dt < 5) {
      avg += dt;
      if (++frames === 40) {
        if (avg > 1.28 && quality > 1) {
          quality -= 0.35;
          resize();
        }
        frames = avg = 0;
      }
    }
    let build = app.building();
    grid.visible = build && !app.orbit();
    if (build && app.orbit()) {
      ortho.up.set(0, 1, 0);
      ortho.position.set(
        panX + 140 * Math.sin(angle) * Math.cos(tilt),
        140 * Math.sin(tilt),
        panZ + 140 * Math.cos(angle) * Math.cos(tilt),
      );
      ortho.lookAt(panX, 3, panZ);
    } else if (build) {
      ortho.position.set(panX, 160, panZ);
      ortho.up.set(0, 0, -1);
      ortho.lookAt(panX, 0, panZ);
    }

    scene.fog.density = build || flight ? 0 : pentagon ? 0.00225 : 0.005;
    hero.visible = !build && !flight;
    let b = app.pending();
    ghost.visible = build && !!b;
    if (ghost.visible) {
      let [x, z, u, v] = bounds(b);
      ghost.scale.set((u - x) * 2, 0.35, (v - z) * 2);
      ghost.position.set(b.x * 2, 0.6, b.z * 2);
      ghost.material.color.set(
        valid(s, b, app.selected()) ? 0x1dff80 : 0xff2744,
      );
    }
    replay?.run(ms);
    if (!practice?.active && !replay?.active) tick(dt);
    else hero.visible = false;
    let fields = pentagon ? [{ x: 0, z: 0, r: 0 }] : s.pieces.filter(field);
    people.forEach((o, i) => {
      let f = fields[i % fields.length],
        t = (reduced ? 1 : time) * 0.9 + i * 2.5;
      if (replay?.active) {
        o.active = i < 14;
        if (o.active) replay.pose(o, i);
        return;
      }
      o.active = !build && i < s.squad.length + s.staff.length + 3;
      if (!o.active) return;
      if (build) return;
      if (i < s.squad.length && f) {
        o.position.set(
          f.x * 2 + Math.sin(t) * 9,
          0.08,
          f.z * 2 + Math.sin(i * 32) * 5,
        );
        o.rotation.y = Math.cos(t) > 0 ? -1.57 : 1.57;
        if (f.r % 2) {
          let dx = o.position.x - f.x * 2;
          o.position.x = f.x * 2 + Math.sin(i * 32) * 5;
          o.position.z = f.z * 2 + dx;
          o.rotation.y += Math.PI / 2;
        }
      } else {
        let m = s.staff[i - s.squad.length],
          p =
            m &&
            s.pieces.find(
              (p) =>
                p.type ===
                {
                  Coach: "dirt",
                  Medic: "clinic",
                  Analyst: "analysis",
                  Groundskeeper: "shed",
                  Receptionist: "reception",
                }[m.role],
            );
        o.position.set(
          p ? p.x * 2 + Math.sin(t) * 3 : -18 + (i % 4),
          0,
          p ? bounds(p)[3] * 2 + 1 : 14 * Math.sin(t * 0.32),
        );
        if (m?.role === "Scout" && s.missions.length)
          o.position.z = 25 + Math.sin(t * 0.26) * 14;
        if (m?.role === "Coach" && f)
          o.position.set(f.x * 2 + Math.sin(t) * 3, 0, f.z * 2 + 7);
        o.rotation.y = Math.cos(t * 0.32) > 0 ? Math.PI : 0;
      }
      if (pentagon) {
        if (i < s.squad.length) {
          o.position.x *= 2.52;
          o.position.z = Math.sin(i * 67) * 24 + Math.sin(t * 0.34) * 6;
        } else {
          o.position.set(i % 2 ? 7 : -7, 0, 78.4);
          if (i >= s.squad.length + 2)
            o.position.set(2, 0, 75 + Math.sin(t * 0.27) * 15);
        }
      }
      o.active = o.position.distanceToSquared(pos) < (app.low() ? 950 : 5200);
      if (o.active) {
        o.step(t * 9, reduced ? 0 : 1);
        o.updateMatrixWorld(true);
      }
    });
    for (let { mesh, parts } of actors) {
      mesh.visible = !build;
      if (build) continue;
      parts.forEach(([actor, part], i) =>
        mesh.setMatrixAt(i, actor.active ? part.matrixWorld : hide),
      );
      mesh.instanceMatrix.needsUpdate = true;
    }
    crowd.visible = replay?.active || s.crowdUntil > s.seconds;
    if (practice?.frame(ms)) app.completed();
    renderer.render(
      scene,
      replay?.active
        ? replay.camera
        : practice?.active
          ? practice.camera
          : build
            ? ortho
            : perspective,
    );
  }
  const map = { arrowup: "w", arrowleft: "a", arrowdown: "s", arrowright: "d" };
  function key(e) {
    if (e.type === "keydown" && e.target.matches("input,select,textarea"))
      return;
    let k = e.key.toLowerCase();
    keys[map[k] || k] = e.type === "keydown";
  }
  addEventListener("keydown", key);
  addEventListener("keyup", key);
  addEventListener("blur", () => (keys = {}));
  function scale(d) {
    if (flight) {
      flightDist = clamp(flightDist * d, 135, 320);
      return;
    }
    if (app.building()) {
      span = clamp(span * d, 24, 300);
      resize();
    } else zoom = clamp(zoom * d, 3.6, 15);
  }
  function gap() {
    let [a, b] = drag.values();
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  canvas.onpointerdown = (e) => {
    if (practice?.active) return;
    canvas.setPointerCapture(e.pointerId);
    drag.set(e.pointerId, { x: e.clientX, y: e.clientY, m: 0 });
  };
  canvas.onpointermove = (e) => {
    let p = drag.get(e.pointerId);
    if (!p) return;
    let d = gap(),
      dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x += dx;
    p.y += dy;
    p.m += Math.abs(dx) + Math.abs(dy);
    if (d) {
      scale(d / Math.max(1, gap()));
      for (let p of drag.values()) p.m = 100;
    } else if (flight) {
      flightAngle -= dx * 0.006;
      flightElev = clamp(flightElev + dy * 0.006, 0.2, 1.53);
    } else if (app.building() && app.orbit()) {
      angle -= dx * 0.006;
      tilt = clamp(tilt + dy * 0.006, 0.23, 1.43);
    } else if (app.building()) {
      let k = span / Math.min(innerWidth, innerHeight);
      panX -= dx * k;
      panZ -= dy * k;
      resize();
    } else {
      yaw -= dx * 0.006;
      pitch = clamp(pitch + dy * 0.005, -0.06, 1.65);
    }
  };
  canvas.onpointerup = (e) => {
    if (practice?.active) {
      practice.kick(e.clientX, e.clientY);
      return;
    }
    let p = drag.get(e.pointerId);
    drag.delete(e.pointerId);
    if (p?.m < 7 && app.building() && !app.orbit()) {
      let v = new T.Vector3(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
        0,
      ).unproject(ortho);
      app.click(v.x / 2, v.z / 2);
    }
  };
  canvas.onpointercancel = (e) => drag.delete(e.pointerId);
  canvas.onwheel = (e) => scale(Math.exp(e.deltaY * 0.001));
  reset(true);
  renderer.setAnimationLoop(draw);
  return {
    room() {
      return s.pieces.find(
        (p) => entries[p.type] && distance(p, pos.x, pos.z) < 0,
      );
    },
    replay: () => replay,
    practice: () => practice,
    reset,
    travel,
    zone: () =>
      upstairs
        ? ["Sky penthouse", "Penthouse", "Owner’s suite"]
        : flight
          ? ["Pentagon aerial", "travel:6", "Walk in"]
          : location(pos.x, pos.z),
    scale,
    near: () =>
      pentagon
        ? !flight && Math.abs(pos.x) < 35 && Math.abs(pos.z) < 54
        : !app.building() &&
          s.pieces.some((p) => field(p) && distance(p, pos.x, pos.z) < 3),
    home() {
      panX = panZ = 0;
      span = 85;
      flight = false;
      pitch = 0.23;
      zoom = 5.6;
      if (pentagon) travel(6);
      resize();
    },
    center: () => [panX / 2, panZ / 2],
  };
}
function fallback(canvas, app) {
  const ctx = canvas.getContext("2d");
  let x = 2,
    z = 7.5,
    cx = 0,
    cz = 0,
    span = 36,
    drag = null,
    keys = {};
  const scale = () => Math.min(innerWidth, innerHeight) / span;
  function paint() {
    const s = app.site(),
      size = scale();
    const ok = (a, b) =>
      Math.max(Math.abs(a), Math.abs(b)) < 155 &&
      !s.pieces.some((p) => solid(p) && distance(p, a * 2, b * 2) < 0.3);
    if (!app.building()) {
      let a = x + (app.stick.x + !!keys.d - !!keys.a) * 0.23,
        b = z + (app.stick.z + !!keys.s - !!keys.w) * 0.23;
      if (ok(a, b)) {
        x = a;
        z = b;
      }
      cx = Math.round(x / 32) * 32;
      cz = Math.round(z / 32) * 32;
    }
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    ctx.translate(innerWidth / 2 - cx * size, innerHeight / 2 - cz * size);
    ctx.scale(size, size);
    ctx.fillStyle = "#549d57";
    ctx.fillRect(-320, -320, 640, 640);
    for (let plot of s.land) {
      let [i, j] = plot.split(",").map(Number);
      ctx.fillStyle = "#83bf4b";
      ctx.fillRect(i * 32 - 16, j * 32 - 16, 32, 32);
    }
    let b = app.pending();
    for (let p of [...s.pieces, b].filter(Boolean)) {
      let [l, t, r, d] = bounds(p);
      ctx.fillStyle =
        p === b
          ? valid(s, p, app.selected())
            ? "lime"
            : "red"
          : field(p)
            ? p.type === "dirt"
              ? "peru"
              : "#28825b"
            : "#193253";
      ctx.fillRect(l, t, r - l, d - t);
      ctx.strokeStyle = "white";
      ctx.lineWidth = 0.07;
      if (field(p)) {
        ctx.strokeRect(l + 0.4, t + 0.4, r - l - 0.8, d - t - 0.8);
        ctx.beginPath();
        ctx.arc(p.x, p.z, 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "white";
      ctx.font = ".8px sans-serif";
      ctx.fillText(p.type, l + 0.15, t + 1, r - l - 0.25);
    }
    if (!app.building()) {
      for (const [i, [u, v]] of [
        [-1.5, 6],
        [4, 6],
        [8.5, 0.5],
        [-7.5, -6.5],
        [2, -6.5],
      ].entries()) {
        if (s.pickups[i] > s.seconds) continue;
        ctx.fillStyle = i % 2 ? "#eb4824" : "gold";
        ctx.fillRect(u - 0.4, v - 0.4, 0.8, 0.8);
        if (Math.hypot(x - u, z - v) < 0.72) {
          s.pickups[i] = s.seconds + 65;
          app.collect(i % 2 ? 500 : 150);
        }
      }
      ctx.fillStyle = "#0a284b";
      ctx.beginPath();
      ctx.arc(x, z, 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  const key = (e) => {
    if (!e.target.matches("input,select"))
      keys[
        { ArrowUp: "w", ArrowDown: "s", ArrowLeft: "a", ArrowRight: "d" }[
          e.key
        ] || e.key.toLowerCase()
      ] = e.type === "keydown";
  };
  addEventListener("keydown", key);
  addEventListener("keyup", key);
  addEventListener("blur", () => (keys = {}));
  setInterval(paint, 65);
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, cx, cz];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag || !app.building()) return;
    cx = drag[2] - (e.clientX - drag[0]) / scale();
    cz = drag[3] - (e.clientY - drag[1]) / scale();
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 7)
      app.click(
        cx + (e.clientX - innerWidth / 2) / scale(),
        cz + (e.clientY - innerHeight / 2) / scale(),
      );
    drag = null;
  };
  return {
    reset(newSite) {
      if (newSite) {
        x = 2;
        z = 7.5;
        cx = cz = 0;
      }
      paint();
    },
    near: () =>
      !app.building() &&
      app.site().pieces.some((p) => field(p) && distance(p, x * 2, z * 2) < 3),
    center: () => [cx, cz],
    scale(k) {
      span = clamp(span * k, 16, 220);
    },
    flat: true,
  };
}
