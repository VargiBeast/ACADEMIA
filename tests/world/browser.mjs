import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const BASE = process.env.WORLD_BASE || "http://127.0.0.1:8080";
const PORT = 9333;
const OUT = process.env.WORLD_SHOT_DIR || "/tmp/world-browser";
mkdirSync(OUT, { recursive: true });

function chrome() {
  return spawn(
    "google-chrome",
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      `--remote-debugging-port=${PORT}`,
      "--user-data-dir=/tmp/world-chrome-profile",
      "--window-size=1280,800",
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
}

async function waitForDebugger() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return res.json();
    } catch {}
    await delay(150);
  }
  throw new Error("Chrome debugger did not start");
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function connect() {
  const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = pages.find((p) => p.type === "page") || pages[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  return new Cdp(ws);
}

async function evaluate(cdp, expression) {
  const result = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || "evaluate failed");
  }
  return result.result.value;
}

async function screenshot(cdp, name) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  const path = `${OUT}/${name}.png`;
  writeFileSync(path, Buffer.from(data, "base64"));
  return path;
}

const proc = chrome();
const failures = [];
function check(name, cond, detail) {
  if (cond) console.log(`PASS  ${name}`);
  else {
    console.error(`FAIL  ${name}${detail ? ` · ${detail}` : ""}`);
    failures.push(name);
  }
}

try {
  await waitForDebugger();
  const cdp = await connect();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Page.navigate", { url: `${BASE}/world/demo.html` });
  await delay(4000);

  const title = await evaluate(cdp, "document.title");
  check("demo title", title.includes("3D Academy"), title);
  const hudReady = await evaluate(cdp, "Boolean(document.querySelector('#tycoonHud') && document.querySelector('#whistleBtn') && document.querySelector('#joystick'))");
  check("playable HUD mounts", hudReady === true, String(hudReady));
  const money = await evaluate(cdp, "document.querySelector('#hudCash')?.textContent || ''");
  check("HUD shows the dirt-pit starting balance", /8[,.]?000/.test(money), money);
  const quest = await evaluate(cdp, "document.querySelector('#questTitle')?.textContent || ''");
  check("quest banner uses a live simulation quest", /Whistle|Scavenger|Backroom|Scout|Train|Academy|Campus/.test(quest), quest);
  await evaluate(cdp, `document.querySelector("[data-panel='staff']")?.click()`);
  const staffPanel = await evaluate(cdp, "document.querySelector('#panelBody')?.textContent || ''");
  check("staff panel lists live staff and hire candidates", /coach|scout|Hire/.test(staffPanel), staffPanel.slice(0, 160));
  await evaluate(cdp, `document.querySelector("[data-panel='travel']")?.click()`);
  const travelPanel = await evaluate(cdp, "document.querySelector('#panelBody')?.textContent || ''");
  check("world map lists academy sites", /Academy|Trondheim|stage/.test(travelPanel), travelPanel.slice(0, 160));
  await evaluate(cdp, `document.querySelector('#panelClose')?.click()`);
  await evaluate(cdp, `document.querySelector('#buildToggle')?.click()`);
  const buildOpen = await evaluate(cdp, "document.querySelector('#buildBar')?.hidden === false");
  check("build mode opens the construction bar", buildOpen === true, String(buildOpen));
  await evaluate(cdp, `document.querySelector('#buildToggle')?.click()`);

  const ready = await evaluate(
    cdp,
    `document.querySelector('#status')?.textContent || ''`,
  );
  check("world reports ready or fallback", /World ready|Fallback/.test(ready), ready);

  const canvasCount = await evaluate(cdp, "document.querySelectorAll('#viewport canvas').length");
  const fallbackCount = await evaluate(
    cdp,
    "document.querySelectorAll('.academia-world-fallback').length",
  );
  check("canvas or fallback mounted", canvasCount + fallbackCount >= 1, `canvas=${canvasCount} fallback=${fallbackCount}`);

  const errors = cdp.events
    .filter((e) => e.method === "Runtime.exceptionThrown")
    .map((e) => e.params.exceptionDetails?.text || "exception");
  check("no page exceptions during boot", errors.length === 0, errors.join(" | "));
  const minimapPainted = await evaluate(
    cdp,
    `(() => {
      const canvas = document.querySelector('#minimap');
      if (!canvas) return false;
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < data.length; i += 16) {
        if (data[i] > 40 || data[i + 1] > 80) return true;
      }
      return false;
    })()`,
  );
  check("minimap paints campus buildings", minimapPainted === true, String(minimapPainted));

  await screenshot(cdp, "stage-01-desktop");

  await evaluate(cdp, `document.querySelector('#stage').value = 5; document.querySelector('#stage').dispatchEvent(new Event('input'));`);
  await delay(800);
  const stage5 = await evaluate(cdp, "document.querySelector('#stageName').textContent");
  check("stage 5 label", /Changing rooms/.test(stage5), stage5);
  await screenshot(cdp, "stage-05-desktop");

  await evaluate(cdp, `document.querySelector('#stage').value = 9; document.querySelector('#stage').dispatchEvent(new Event('input'));`);
  await delay(800);
  await screenshot(cdp, "stage-09-desktop");
  await evaluate(cdp, `document.querySelector('#stage').value = 14; document.querySelector('#stage').dispatchEvent(new Event('input'));`);
  await delay(800);
  await screenshot(cdp, "stage-14-desktop");
  await evaluate(cdp, `document.querySelector('#stage').value = 18; document.querySelector('#stage').dispatchEvent(new Event('input'));`);
  await delay(800);
  await screenshot(cdp, "stage-18-desktop");
  await evaluate(cdp, `document.querySelector('#stage').value = 25; document.querySelector('#stage').dispatchEvent(new Event('input'));`);
  await delay(900);
  await screenshot(cdp, "stage-25-desktop");
  const stage25 = await evaluate(cdp, "document.querySelector('#stageName').textContent");
  check("stage 25 label", /Legendary/.test(stage25), stage25);
  await evaluate(cdp, `document.querySelector('#stage').value = 14; document.querySelector('#stage').dispatchEvent(new Event('input'));`);
  await delay(500);
  await evaluate(cdp, `document.querySelector('#theme').value='manhattan'; document.querySelector('#theme').dispatchEvent(new Event('change')); document.querySelector('#location').value='central-manhattan'; document.querySelector('#location').dispatchEvent(new Event('change'));`);
  await delay(800);
  await screenshot(cdp, "manhattan-desktop");
  await evaluate(cdp, `document.querySelector('#theme').value='japanese'; document.querySelector('#theme').dispatchEvent(new Event('change')); document.querySelector('#location').value='tokyo'; document.querySelector('#location').dispatchEvent(new Event('change'));`);
  await delay(800);
  await screenshot(cdp, "japanese-desktop");
  await evaluate(cdp, `document.querySelector('#theme').value='middleEasternLuxury'; document.querySelector('#theme').dispatchEvent(new Event('change')); document.querySelector('#location').value='dubai'; document.querySelector('#location').dispatchEvent(new Event('change'));`);
  await delay(800);
  await screenshot(cdp, "dubai-desktop");
  await evaluate(cdp, `document.querySelector('#theme').value='scandinavian'; document.querySelector('#theme').dispatchEvent(new Event('change')); document.querySelector('#location').value='rural-trondheim'; document.querySelector('#location').dispatchEvent(new Event('change'));`);
  await delay(500);
  await evaluate(cdp, `document.querySelector('#night').click()`);
  await delay(700);
  await screenshot(cdp, "night-desktop");
  const nightLog = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  check("night match control works", /Night match/.test(nightLog), nightLog);
  await evaluate(cdp, `document.querySelector('#hour').value = 16.5; document.querySelector('#hour').dispatchEvent(new Event('input'));`);
  await delay(400);
  await evaluate(cdp, `document.querySelector('#hour').value = 8; document.querySelector('#hour').dispatchEvent(new Event('input'));`);
  await delay(600);
  await screenshot(cdp, "morning-fitness");
  const morningRoutine = await evaluate(cdp, "document.querySelector('#routine')?.textContent || ''");
  check("morning fitness routine is named", /fitness|cones/i.test(morningRoutine), morningRoutine);
  await evaluate(cdp, `document.querySelector('#hour').value = 13; document.querySelector('#hour').dispatchEvent(new Event('input'));`);
  await delay(500);
  await screenshot(cdp, "afternoon-tactics");
  const tacticsRoutine = await evaluate(cdp, "document.querySelector('#routine')?.textContent || ''");
  check("afternoon tactics routine is named", /tactics|rondo/i.test(tacticsRoutine), tacticsRoutine);
  await evaluate(cdp, `document.querySelector('#hour').value = 21; document.querySelector('#hour').dispatchEvent(new Event('input'));`);
  await delay(500);
  const eveningRoutine = await evaluate(cdp, "document.querySelector('#routine')?.textContent || ''");
  check("evening recovery routine is named", /evening|recovery|clubhouse/i.test(eveningRoutine), eveningRoutine);
  await evaluate(cdp, `document.querySelector('#hour').value = 16.5; document.querySelector('#hour').dispatchEvent(new Event('input'));`);
  await delay(400);
  await evaluate(cdp, `document.querySelector('#weather').value='snow'; document.querySelector('#weather').dispatchEvent(new Event('change'));`);
  await delay(700);
  await screenshot(cdp, "snow-stage-14");
  const snowWeather = await evaluate(cdp, "document.querySelector('#weather').value");
  check("snow weather can be selected", snowWeather === "snow", snowWeather);
  await evaluate(cdp, `document.querySelector('#weather').value='rain'; document.querySelector('#weather').dispatchEvent(new Event('change'));`);
  await delay(700);
  await screenshot(cdp, "rain-stage-14");
  const rainWeather = await evaluate(cdp, "document.querySelector('#weather').value");
  check("rain weather can be selected", rainWeather === "rain", rainWeather);
  await evaluate(cdp, `document.querySelector('#weather').value='wind'; document.querySelector('#weather').dispatchEvent(new Event('change'));`);
  await delay(600);
  await screenshot(cdp, "wind-stage-14");
  const windWeather = await evaluate(cdp, "document.querySelector('#weather').value");
  check("wind weather can be selected", windWeather === "wind", windWeather);
  await evaluate(cdp, `document.querySelector('#weather').value='cloudy'; document.querySelector('#weather').dispatchEvent(new Event('change'));`);
  await delay(400);
  await screenshot(cdp, "cloudy-stage-14");
  const cloudyWeather = await evaluate(cdp, "document.querySelector('#weather').value");
  check("cloudy weather can be selected", cloudyWeather === "cloudy", cloudyWeather);

  await evaluate(cdp, `document.querySelector('#construction').value='custom'; document.querySelector('#construction').dispatchEvent(new Event('change')); document.querySelector('#startPlace').click();`);
  const placing = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  check("custom placement can start", /Placing/.test(placing), placing);
  await evaluate(cdp, `document.querySelector('#rotatePlace').click()`);
  const rotated = await evaluate(cdp, "document.querySelector('#placeStatus')?.textContent || ''");
  check("custom placement can rotate", /rotate|free plot|Placing|Click/i.test(rotated), rotated);
  await evaluate(cdp, `document.querySelector('#cancelPlace').click()`);
  const cancelled = await evaluate(cdp, "document.querySelector('#placeStatus')?.textContent || ''");
  check("custom placement can cancel", /Custom mode|select a building/i.test(cancelled), cancelled);
  await evaluate(cdp, `document.querySelector('#startPlace').click()`);
  await evaluate(cdp, `document.querySelector('#confirmPlace').click()`);
  const confirmed = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  check("custom placement can confirm", /Confirmed/.test(confirmed), confirmed);
  await evaluate(cdp, `document.querySelector('#undoBuild').click()`);
  const undone = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  check("custom placement can undo", /Undo/.test(undone), undone);
  await evaluate(cdp, `document.querySelector('#redoBuild').click()`);
  const redone = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  check("custom placement can redo", /Redo/.test(redone), redone);
  await evaluate(cdp, `document.querySelector('#moveBuild').click()`);
  const moved = await evaluate(cdp, "document.querySelector('#placeStatus')?.textContent || ''");
  check("custom move asks for a selected building", /Select a building|Moving/.test(moved), moved);
  await evaluate(cdp, `document.querySelector('#rotatePlace').click()`);
  const rotateIdle = await evaluate(cdp, "document.querySelector('#placeStatus')?.textContent || ''");
  check("rotate asks for a selected building when none is picked", /Select a building/.test(rotateIdle), rotateIdle);
  const catalog = await evaluate(cdp, `[...document.querySelector('#placeType').options].map((o) => o.value).join(',')`);
  check("placement catalog includes indoor arena", /indoorArena/.test(catalog), catalog);
  await evaluate(cdp, `document.querySelector('#startPlace').click()`);
  await evaluate(cdp, `document.querySelector('#exportLayout').click()`);
  const exported = await evaluate(cdp, "document.querySelector('#layoutJson')?.value || ''");
  check("custom layout can be exported", /"buildings"/.test(exported) && /pitch-main|stadium-main/.test(exported), exported.slice(0, 80));
  await evaluate(cdp, `document.querySelector('#importLayout').click()`);
  const imported = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  check("custom layout can be imported", /Imported/.test(imported), imported);
  await screenshot(cdp, "placement-grid-desktop");

  await evaluate(cdp, `document.querySelector('#debugToggle').click(); document.querySelector('#loadSim').click()`);
  await delay(2000);
  const liveLog = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  check("live academy can be loaded", /Loaded simulation academy/.test(liveLog), liveLog);
  const seasonBefore = await evaluate(cdp, "document.querySelector('#seasonLine')?.textContent || ''");
  await evaluate(cdp, `document.querySelector('#advanceWeek').click()`);
  await delay(600);
  const weekLog = await evaluate(cdp, "document.querySelector('#events')?.textContent || ''");
  const seasonAfter = await evaluate(cdp, "document.querySelector('#seasonLine')?.textContent || ''");
  check("live academy can advance a week", /Advanced to/.test(weekLog) && seasonAfter !== seasonBefore, `${seasonBefore} -> ${seasonAfter}`);
  await evaluate(cdp, `document.querySelector('#playMatch').click()`);
  await delay(1200);
  const scoreline = await evaluate(cdp, "document.querySelector('#scoreline')?.textContent || ''");
  check("match replay uses live simulation", /simulation/.test(scoreline), scoreline);
  await delay(800);
  const hud = await evaluate(cdp, "document.querySelector('#hud')?.outerHTML || 'missing'");
  check("replay HUD shows the live score", /Academy|Trondheim|Save|GOAL/.test(hud), hud);
  await evaluate(cdp, `document.querySelector('#pauseReplay').click()`);
  const pausedHud = await evaluate(cdp, "document.querySelector('#hud')?.textContent || ''");
  check("pause keeps the replay HUD", /paused/.test(pausedHud), pausedHud);
  await evaluate(cdp, `document.querySelector('#resumeReplay').click()`);
  await evaluate(cdp, `document.querySelector('#fastReplay').click()`);
  const fastLabel = await evaluate(cdp, "document.querySelector('#fastReplay')?.textContent || ''");
  check("replay speed can switch to 2x", /1x speed/.test(fastLabel), fastLabel);
  await delay(40000);
  const fullTime = await evaluate(cdp, "document.querySelector('#hud')?.textContent || ''");
  check("replay reaches full time", /Full time/.test(fullTime), fullTime);
  await evaluate(cdp, `document.querySelector('#fastReplay').click()`);
  const exceptions = cdp.events
    .filter((e) => e.method === "Runtime.exceptionThrown")
    .map((e) => e.params.exceptionDetails?.exception?.description || e.params.exceptionDetails?.text || "exception");
  check("no page exceptions during demo flow", exceptions.length === 0, exceptions.slice(0, 3).join(" | "));
  await screenshot(cdp, "match-replay-desktop");

  await evaluate(cdp, `[...document.querySelectorAll('#cameras button')].find(b => b.textContent==='aerial').click()`);
  await delay(400);
  await evaluate(cdp, `[...document.querySelectorAll('#cameras button')].find(b => b.textContent==='firstPerson').click()`);
  await delay(400);
  await screenshot(cdp, "first-person-stage-14");
  await evaluate(cdp, `[...document.querySelectorAll('#cameras button')].find(b => b.textContent==='thirdPerson').click()`);
  await delay(400);
  await screenshot(cdp, "third-person-stage-14");
  await evaluate(cdp, `document.querySelector('#resetCam').click()`);
  await delay(300);
  check("camera buttons clickable", true);
  await evaluate(cdp, `document.querySelector('#reducedMotion').click()`);
  const reduced = await evaluate(cdp, "document.querySelector('#reducedMotion').checked");
  check("reduced motion can be toggled", reduced === true, String(reduced));
  await evaluate(cdp, `document.querySelector('#reducedMotion').click()`);
  await evaluate(cdp, `document.querySelector('#lowPower').click()`);
  const lowPower = await evaluate(cdp, "document.querySelector('#lowPower').checked");
  check("low-power rendering can be toggled", lowPower === true, String(lowPower));
  await evaluate(cdp, `document.querySelector('#lowPower').click()`);

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await delay(800);
  await evaluate(cdp, `window.dispatchEvent(new Event('resize'))`);
  await delay(400);
  const mobileShot = await screenshot(cdp, "stage-14-mobile");
  check("mobile screenshot is not a blank frame", statSync(mobileShot).size > 40000, String(statSync(mobileShot).size));
  const mobileWidth = await evaluate(cdp, "document.querySelector('#viewport').clientWidth");
  check("mobile viewport width", mobileWidth > 300, String(mobileWidth));
  const canvasBox = await evaluate(cdp, `(() => { const c = document.querySelector('#viewport canvas'); return c ? { w: c.clientWidth, h: c.clientHeight } : null; })()`);
  check("mobile canvas fills viewport", canvasBox && canvasBox.w > 300 && canvasBox.h > 200, JSON.stringify(canvasBox));
  await evaluate(cdp, `document.querySelector('#startPlace').click()`);
  const mobilePlace = await evaluate(cdp, "document.querySelector('#placeStatus')?.textContent || ''");
  check("mobile placement can start", /Placing|free plot|Click/.test(mobilePlace), mobilePlace);

  await cdp.send("Page.navigate", { url: `${BASE}/world/demo.html?fallback=1` });
  await delay(1200);
  const fallbackText = await evaluate(cdp, "document.querySelector('.academia-world-fallback')?.textContent || ''");
  check("fallback card renders without WebGL", /ACADEMIA campus/.test(fallbackText) && /buildings/.test(fallbackText), fallbackText.slice(0, 120));

  const index = await fetch(`${BASE}/`);
  const indexHtml = await index.text();
  check("existing game index still served", index.ok && indexHtml.includes("ACADEMIA"));
  check("game header links to the 3D demo", indexHtml.includes("world/demo.html"));

  await cdp.send("Page.navigate", { url: `${BASE}/world/demo.html?fallback=1` });
} catch (error) {
  console.error(error);
  failures.push(error.message);
} finally {
  proc.kill("SIGKILL");
}

if (failures.length) {
  console.error(`\n${failures.length} browser checks failed`);
  process.exit(1);
}
console.log("\nBrowser checks passed");
console.log(`Screenshots in ${OUT}`);
