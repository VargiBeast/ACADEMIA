import * as T from "../public/three.js";
import { coach } from "./coach.js";
import { rand, train, log } from "../core/game.js";
export function drill(scene, s) {
  const camera = new T.PerspectiveCamera(29, 1, 0.1, 250),
    ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 0, 1), 52.5);
  const keeper = coach(scene, { assets: { Tracksuit: 4 } }),
    ball = new T.Group();
  scene.add(ball);
  keeper.rotation.y = Math.PI;
  const leather = new T.Mesh(
    new T.SphereGeometry(0.115, 20, 12),
    new T.MeshStandardMaterial({ color: 0xffffff }),
  );
  ball.add(leather);
  for (let i = 0; i < 12; i++) {
    let a = i * 2.4,
      y = (i - 6) / 6,
      r = Math.sqrt(1 - y * y);
    let patch = new T.Mesh(
      new T.CircleGeometry(0.032, 5),
      new T.MeshBasicMaterial({ color: 0x172025 }),
    );
    patch.position.set(
      0.114 * r * Math.cos(a),
      0.114 * y,
      0.114 * r * Math.sin(a),
    );
    patch.lookAt(patch.position.clone().multiplyScalar(2));
    ball.add(patch);
  }
  const shade = new T.Mesh(
    new T.CircleGeometry(0.14, 15),
    new T.MeshBasicMaterial({
      color: 0x102314,
      transparent: true,
      opacity: 0.48,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  scene.add(shade);
  let shots = 0,
    goals = 0,
    start = null,
    k = 0,
    aim,
    active = false,
    done = false,
    result = "",
    bias = 0;
  function message(text) {
    document.querySelector("#kick span").textContent = text;
    document.querySelector("#kick b").textContent =
      goals + " goals   /   " + shots + " of 5";
  }
  function begin() {
    active = true;
    shots = goals = 0;
    start = null;
    done = false;
    document.body.classList.add("drill");
    message("Tap inside the goal to shoot");
  }
  function end() {
    active = false;
    document.body.classList.remove("drill");
  }
  function kick(x, y) {
    if (!active || start !== null || done) return;
    ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      camera,
    );
    aim = ray.ray.intersectPlane(plane, new T.Vector3());
    if (!aim || Math.abs(aim.x) > 5.2 || aim.y > 3.65 || aim.y < -0.8) {
      message("Aim at the net");
      return;
    }
    const side = Math.sign(aim.x);
    k =
      (rand(s, 100) < (bias === side ? 57 : 33) ? side : rand(s, 3) - 1) * 2.48;
    bias = side;
    const off = Math.abs(aim.x) > 3.55 || aim.y > 2.32 || aim.y < 0;
    const blocked = Math.abs(k - aim.x) < 1.25 && aim.y < (k ? 2.12 : 1.96);
    result = off ? "Wide" : blocked ? "Saved" : "Goal";
    start = performance.now();
  }
  function frame(ms) {
    ball.visible = shade.visible = keeper.visible = active;
    if (!active) return;
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.max(
      27,
      (2 * Math.atan(4.9 / (15.3 * camera.aspect)) * 180) / Math.PI,
    );
    camera.position.set(0, 1.38, -36.6);
    camera.lookAt(0, 0.44, -52.5);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    let f = start === null ? 0 : Math.min(1, (ms - start) / 690),
      t = Math.max(0, Math.min(1, (f - 0.14) / 0.86));
    let d = k * Math.sin(t * 1.57);
    keeper.position.set(d, 0.03 + Math.abs(d) * 0.26, -52.08);
    keeper.rotation.order = "YXZ";
    keeper.rotation.z = d * 0.29;
    ball.position.set(
      f ? aim.x * f : 0,
      0.14 + (f ? (aim.y - 0.14) * f + 2.6 * f * (1 - f) : 0),
      -41.5 - 11 * f,
    );
    shade.position.set(ball.position.x, 0.045, ball.position.z);
    ball.rotation.x = -f * 20;
    if (start !== null && ms - start > 970) {
      shots++;
      if (result === "Goal") goals++;
      start = null;
      message(result + " · Aim again");
      if (shots === 5) {
        done = true;
        let fee = goals * 110;
        s.cash += fee;
        train(s, goals);
        s.bestDrill = Math.max(s.bestDrill || 0, goals);
        message("Session finished · +€" + fee);
        log(s, "Penalty practice · " + goals + "/5 · €" + fee);
        return true;
      }
    }
  }
  return {
    camera,
    frame,
    begin,
    kick,
    end,
    get active() {
      return active;
    },
    get done() {
      return done;
    },
  };
}
