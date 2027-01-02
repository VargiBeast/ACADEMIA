import * as T from "../public/three.js";
// Presentation only. Replaying a match never consumes simulation randomness.
const clamp = (x) => Math.max(0, Math.min(1, x));
export function broadcast(scene, s) {
  let camera = new T.PerspectiveCamera(40, 1, 0.2, 520);
  let ball = new T.Mesh(
    new T.SphereGeometry(0.18, 16, 12),
    new T.MeshLambertMaterial({ color: 0xffffff }),
  );
  let mark = new T.Mesh(
    new T.CircleGeometry(0.21, 14),
    new T.MeshBasicMaterial({
      color: 0x11291a,
      opacity: 0.46,
      transparent: true,
    }),
  );
  mark.rotation.x = -Math.PI / 2;
  scene.add(ball, mark);
  let active = false,
    elapsed = 0,
    paused = false,
    over = false,
    index = 0,
    part = 0,
    side = 1,
    dir = 1,
    event,
    previous = 0;
  function start() {
    elapsed = previous = 0;
    active = true;
    paused = over = false;
    document.body.classList.add("replay");
    document.querySelector("#pause").textContent = "Pause";
  }
  function end() {
    active = false;
    document.body.classList.remove("replay");
  }
  function toggle() {
    if (over) return start();
    paused = !paused;
    document.querySelector("#pause").textContent = paused ? "Resume" : "Pause";
  }
  function run(ms) {
    ball.visible = mark.visible = active;
    if (!active) return;
    let m = s.lastGame;
    if (!paused && previous) elapsed += Math.min(0.25, (ms - previous) / 1000);
    previous = ms;
    index = Math.min(m.moves.length - 1, Math.floor(elapsed / 5));
    part = clamp((elapsed - index * 5) / 5);
    event = m.moves[index];
    dir = event.home ? -1 : 1;
    side = event.side;
    let pass = clamp(part / 0.46),
      shot = clamp((part - 0.54) / 0.25);
    let z = dir * (21 + pass * 16 + shot * (event.goal ? 16.4 : 14.6));
    let x =
      side * (15 - 12 * pass - 3 * shot) +
      shot * side * (event.goal ? -2.87 : 0.43);
    ball.position.set(
      x,
      0.21 +
        Math.sin(Math.PI * pass) * 1.28 +
        Math.sin(Math.PI * shot) * 1.14 +
        shot * (event.goal ? 0.92 : 0.36),
      z,
    );
    mark.position.set(x, 0.044, z);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 61 : 32;
    camera.position.set(
      34 - part * 8,
      13 + 5 * (1 - part),
      dir * (25 + part * 11),
    );
    camera.lookAt(x * 0.56, 0.91, z * 0.72 + dir * 11);
    camera.updateProjectionMatrix();
    let h = 0,
      a = 0;
    m.moves.forEach((e, i) => {
      if (e.goal && (i < index || (i === index && part > 0.76))) {
        if (e.home) h++;
        else a++;
      }
    });
    let banner = document.querySelector("#broadcast b");
    banner.textContent = s.city + "  " + h + " – " + a + "  " + m.rival;
    document.querySelector("#broadcast span").textContent =
      event.minute +
      "′ · " +
      event.name +
      (part < 0.76 ? "  /  Attack" : event.goal ? "  /  GOAL" : "  /  Saved");
    if (part === 1) {
      over = paused = true;
      document.querySelector("#pause").textContent = "Replay";
      document.querySelector("#broadcast span").textContent = m.report;
    }
  }
  function pose(o, i) {
    const defending = i < 7 !== event.home,
      j = i % 7;
    let x, z;
    if (!j) {
      x = defending
        ? side * (event.goal ? 1.7 : 0.43) * clamp((part - 0.56) * 4)
        : 0;
      z = defending ? 51.3 : -48;
    } else if (!defending && j === 6) {
      x = 3.1 * side;
      z = 31 + 11 * part;
    } else if (!defending && j === 5) {
      x = side * (15 + 3 * part);
      z = 20 + 15 * part;
    } else {
      x =
        (defending ? [-1, -9, 7, 1, 16, -16, 10] : [0, -12, 12, 3, -9])[j] *
        side;
      z = (defending ? 30 : 15) + 15 * part + Math.cos(j * 7) * 5;
    }
    o.position.set(x, 0.055, dir * z);
    o.rotation.y = Math.atan2(x - ball.position.x, dir * z - ball.position.z);
    o.step(elapsed * 11, j === 0 ? 0.15 : 0.8);
    o.updateMatrixWorld(true);
  }
  return {
    start,
    end,
    toggle,
    camera,
    run,
    pose,
    get active() {
      return active;
    },
  };
}
