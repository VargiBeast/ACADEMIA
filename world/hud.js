const MENU = [
  ["inbox", "Inbox"],
  ["kits", "Kits"],
  ["league", "League"],
  ["upgrades", "Upgrades"],
  ["shop", "Shop"],
  ["trades", "Trades"],
  ["staff", "Staff"],
  ["scout", "Scout"],
  ["travel", "Travel"],
  ["quests", "Quests"],
  ["more", "More"],
];

export function mountTycoonHud(root, handlers = {}) {
  const hud = document.createElement("div");
  hud.id = "tycoonHud";
  hud.innerHTML = `
    <div class="tycoon-top">
      <div><span>Reputation</span><strong id="hudRep">22</strong></div>
      <div><span>Players</span><strong id="hudCap">11/18</strong></div>
      <div><span>Efficiency</span><strong id="hudEff">57%</strong></div>
      <div><span>Money</span><strong id="hudCash">€18,000</strong></div>
    </div>
    <nav class="tycoon-menu" aria-label="Academy menus">
      ${MENU.map(([id, label]) => `<button type="button" data-panel="${id}">${label}</button>`).join("")}
    </nav>
    <section id="tycoonPanel" class="tycoon-panel" hidden>
      <header><strong id="panelTitle">Inbox</strong><button type="button" id="panelClose">Close</button></header>
      <div id="panelBody"></div>
    </section>
    <div class="tycoon-quest">
      <strong id="questTitle">Train the first team</strong>
      <span id="questProgress">0/8 drills</span>
      <span id="questReward">Reward · gift box</span>
      <span id="questTimer">04:00</span>
    </div>
    <button type="button" id="buildToggle" class="build-toggle">Build</button>
    <button type="button" id="whistleBtn" class="whistle-btn" aria-label="Whistle training boost">WHISTLE</button>
    <div id="joystick" class="joystick" aria-label="Move coach">
      <div id="joystickKnob" class="joystick-knob"></div>
    </div>
    <p id="coachHint" class="coach-hint">WASD or arrows to walk · whistle near the pitch</p>
  `;
  root.appendChild(hud);

  const panel = hud.querySelector("#tycoonPanel");
  const body = hud.querySelector("#panelBody");
  hud.querySelectorAll("[data-panel]").forEach((button) => {
    button.addEventListener("click", () => {
      panel.hidden = false;
      hud.querySelector("#panelTitle").textContent = button.textContent;
      handlers.onPanel?.(button.dataset.panel, body);
    });
  });
  hud.querySelector("#panelClose").addEventListener("click", () => {
    panel.hidden = true;
  });
  hud.querySelector("#whistleBtn").addEventListener("click", () => handlers.onWhistle?.());
  hud.querySelector("#buildToggle").addEventListener("click", () => handlers.onBuildToggle?.());

  const stick = hud.querySelector("#joystick");
  const knob = hud.querySelector("#joystickKnob");
  const setStick = (clientX, clientY) => {
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let x = (clientX - cx) / (rect.width / 2);
    let z = (clientY - cy) / (rect.height / 2);
    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    knob.style.transform = `translate(${x * 28}px, ${z * 28}px)`;
    handlers.onStick?.({ x, z });
  };
  const clearStick = () => {
    knob.style.transform = "translate(0, 0)";
    handlers.onStick?.({ x: 0, z: 0 });
  };
  stick.addEventListener("pointerdown", (event) => {
    stick.setPointerCapture?.(event.pointerId);
    setStick(event.clientX, event.clientY);
  });
  stick.addEventListener("pointermove", (event) => {
    if (event.buttons) setStick(event.clientX, event.clientY);
  });
  stick.addEventListener("pointerup", clearStick);
  stick.addEventListener("pointercancel", clearStick);

  return {
    root: hud,
    setStats(stats = {}) {
      hud.querySelector("#hudRep").textContent = String(stats.reputation ?? 22);
      hud.querySelector("#hudCap").textContent = `${stats.players ?? 0}/${stats.capacity ?? 18}`;
      hud.querySelector("#hudEff").textContent = `${stats.efficiency ?? 50}%`;
      hud.querySelector("#hudCash").textContent = stats.moneyLabel || "€0";
    },
    setBuildLabel(building) {
      hud.querySelector("#buildToggle").textContent = building ? "Walk" : "Build";
    },
    setQuest(quest = {}) {
      hud.querySelector("#questTitle").textContent = quest.title || "Train the first team";
      hud.querySelector("#questProgress").textContent = quest.progress || "0/8 drills";
      hud.querySelector("#questReward").textContent = quest.reward || "Reward · gift box";
      hud.querySelector("#questTimer").textContent = quest.timer || "04:00";
    },
    destroy() {
      hud.remove();
    },
  };
}

export function panelHtml(kind, live, extras = {}) {
  const state = live?.state;
  const players = state?.players || live?.snapshot?.players || [];
  if (kind === "staff") {
    const staff = extras.staff || state?.staff || [];
    const candidates = extras.candidates || [];
    return `
      <p>Hired staff appear on the campus. Hire and fire requests go to the simulation.</p>
      <ul>${staff.map((member) => `<li>${member.name} · ${member.role} <button type="button" data-fire="${member.id}">Fire</button></li>`).join("")}</ul>
      <p>Candidates</p>
      <ul>${candidates.map((member) => `<li>${member.name} · ${member.role} · €${member.hiringFee || member.salaryWeekly || 0} <button type="button" data-hire="${member.id}">Hire</button></li>`).join("")}</ul>
    `;
  }
  if (kind === "travel") {
    const sites = extras.sites || [];
    return `
      <ul>${sites.map((site) => `<li><button type="button" data-site="${site.id}">${site.name}</button> · stage ${site.stage ?? 1}${site.isActive ? " · active" : ""}</li>`).join("")}</ul>
      <p>Open a new dirt-pitch academy</p>
      <ul>${(extras.openCountries || []).map((country) => `<li><button type="button" data-open="${country}">${country}</button></li>`).join("")}</ul>
    `;
  }
  if (kind === "scout") {
    const missions = extras.missions || [];
    return `
      <p><button type="button" data-scout-start="1">Send available scout</button></p>
      <ul>${missions.map((mission) => `<li>${mission.scoutName || mission.scoutId} · ${mission.countryName || mission.country} · ${mission.status} ${mission.status === "completed" ? `<button type="button" data-claim-mission="${mission.id}">Claim</button>` : ""}</li>`).join("")}</ul>
    `;
  }
  if (kind === "quests") {
    const quests = extras.quests || [];
    return `<ul>${quests.map((quest) => `<li>${quest.title} · ${quest.progress}/${quest.target} ${quest.completed && !quest.claimed ? `<button type="button" data-claim-quest="${quest.id}">Claim</button>` : quest.claimed ? "claimed" : ""}</li>`).join("")}</ul>`;
  }
  if (kind === "kits" || kind === "inbox") {
    return `<ul>${players
      .slice(0, 12)
      .map((player) => `<li>${player.name || player.id} · ${player.role || player.positions?.[0] || "MF"} · ${player.age || ""}</li>`)
      .join("")}</ul>`;
  }
  if (kind === "league") {
    const fixtures = state?.fixtures || [];
    return fixtures.length
      ? `<ul>${fixtures.slice(0, 8).map((fx) => `<li>${fx.homeName || "Home"} vs ${fx.awayName || "Away"}</li>`).join("")}</ul>`
      : "<p>No fixtures loaded yet. Load the live academy to read GROK 2 fixtures.</p>";
  }
  if (kind === "upgrades") {
    const stage = extras.stage || state?.academy?.stage || live?.snapshot?.academy?.stage || 1;
    const cost = extras.cost || 0;
    return `<p>Stage ${stage}. Next visual tier costs €${Number(cost).toLocaleString("en-GB")}.</p><button type="button" data-upgrade="1">Request upgrade</button><p>The simulation deducts the money. The campus only previews the new buildings.</p>`;
  }
  if (kind === "shop" || kind === "trades") {
    const offers = state?.transfers?.offers || [];
    return offers.length
      ? `<ul>${offers.slice(0, 8).map((offer) => `<li>${offer.playerName || offer.id} · €${offer.fee || 0}</li>`).join("")}</ul>`
      : "<p>No transfer offers in the current simulation week.</p>";
  }
  return "<p>Debug tools stay behind the stage browser toggle.</p>";
}
