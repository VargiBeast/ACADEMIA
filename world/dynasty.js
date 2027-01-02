import {
  plans,
  start,
  build,
  next,
  fixture,
  chapter,
  decide,
  cheat,
  codes,
  charge,
  record,
  recruit,
} from "./career.js";
import { hireStaff, COACHING_LICENSES } from "../simulation/index.js";
const $ = (q) => document.querySelector(q),
  key = "academia.park.v1",
  modal = $("dialog"),
  sheet = $("#sheet");
let g = JSON.parse(localStorage.getItem(key)) || start(),
  park,
  timer,
  lastLevel = -1;
const icon = (n) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${n}"/></svg>`;
const btn = (act, label, cls = "") =>
  `<button class="${cls}" data-act="${act}">${label}</button>`;
const cash = (n) => "€" + n.toLocaleString("en", { maximumFractionDigits: 0 }),
  stat = (i, label, n, color) =>
    `<div class="stat" style="--color:${color}">${icon(i)}<div><small>${label}</small>${n}</div></div>`;
const choice = (act, name, info) =>
  btn(act, name + "<small>" + info + "</small>", "choice");
const row = (name, n) =>
  `<div class="row"><div>${name}</div><strong>${n}</strong></div>`;
function toast(text) {
  let el = $("output");
  el.textContent = text;
  el.className = "show";
  clearTimeout(timer);
  timer = setTimeout(() => (el.className = ""), 3000);
}
function ready() {
  return g.level && chapter(g) && g.week >= chapter(g)[0];
}
function draw() {
  try {
    localStorage.setItem(key, JSON.stringify(g));
  } catch {
    toast("Storage full. Progress could not be saved.");
  }
  if (park && lastLevel !== g.level) {
    park.build(g.level || 1, lastLevel >= 0);
    lastLevel = g.level;
  }
  let s = g.s,
    story = chapter(g),
    p = plans[g.level - 1],
    a = ready();
  let menu = [
    ["Campus", "construction", "#6af6b8"],
    ["Squad", "shirt", "#64caff"],
    ["Staff", "users", "#d0a1ff"],
    ["Match", "trophy", "#ffcf61"],
    ["Story", "book-open", "#ff997f"],
    ["More", "settings", "#c1d1e5"],
  ];
  $("main").innerHTML = `<header>
 ${btn("More", '<img src="../icon.png" alt=""><div><b>ACADEMIA</b><small>Trondheim · Week ' + (g.week + 1) + "</small></div>", "brand glass")}
 <div class="stats glass">${stat("wallet", "Balance", g.flags.OILMONEY ? "∞" : s.finances.balance > 999999 ? Intl.NumberFormat("en", { notation: "compact", style: "currency", currency: "EUR" }).format(s.finances.balance) : cash(s.finances.balance), "#72ffbd")}${stat("users", "Players", s.players.length + " / " + s.academy.capacity, "#6ccaff")}${stat("star", "Trust", g.trust, "#ffd270")}${stat("calendar-days", "Season " + s.season, new Date(s.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), "#bdacff")}</div>
 ${btn("Cheats", icon("sparkles") + " Cheats", "cheats glass")}</header>
 <div class="glass tools">${btn("zoom", icon("plus"))}${btn("out", icon("minus"))}${btn("reset", icon("scan"))}</div>
 <section class="glass quest"><div class="tag">${icon("flag")}${!p ? "Campus preview" : a ? "Chapter " + (g.chapter + 1) : "Campus level " + g.level}</div>
 <h2>${!p ? "Founders Park" : a ? story[1] : p.name}</h2><p>${!p ? "Your founding grant covers a 2,500-seat stadium and all six support facilities." : a ? "A decision is waiting in your story." : p.seats.toLocaleString("en") + " seats · " + cash(p.gate) + " weekly gate"}</p>
 ${!p ? btn("build", icon("hammer") + " Auto Build · Free", "primary") : a ? btn("Story", "Decide " + icon("chevron-right"), "primary") : btn("Campus", g.level < 5 ? "Upgrade" : "View campus")}</section>
 <footer><nav class="glass">${menu.map(([name, i, c]) => `<button style="--color:${c}" data-act="${name}">${icon(i)}${name}${a && name === "Story" ? "<i></i>" : ""}</button>`).join("")}</nav>
 ${btn(!p ? "Story" : "week", !p ? icon("book-open") + " The beginning" : "Next week " + icon("fast-forward"), p ? "primary next" : "glass next")}</footer>`;
  document
    .querySelectorAll(".tools button")
    .forEach(
      (b, i) => (b.ariaLabel = ["Zoom in", "Zoom out", "Reset camera"][i]),
    );
}
function open(title, html) {
  sheet.innerHTML =
    '<div class="title"><h2>' +
    title +
    "</h2>" +
    btn("close", icon("x")) +
    "</div>" +
    html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function panel(name, msg = "") {
  let s = g.s,
    p = plans[g.level - 1],
    q = plans[g.level],
    a = chapter(g),
    license = COACHING_LICENSES[s.manager.licenseLevel + 1];
  let notice = msg ? '<p style="color:var(--gold)">' + msg + "</p>" : "";
  if (name === "Cheats")
    open(
      name,
      notice +
        '<p>Tap a code or type one. Changes save immediately. A backup is made before your first cheat.</p><form><input aria-label="Cheat code" placeholder="Enter code" required><button class="primary">Apply</button></form>' +
        Object.entries(codes)
          .map(([k, v]) =>
            choice("code:" + k, k + (g.flags[k] ? " ✓ ON" : ""), v),
          )
          .join("") +
        (localStorage.getItem(key + ".backup")
          ? btn("restore", "Restore pre-cheat save")
          : ""),
    );
  if (name === "Campus")
    open(
      "Campus",
      notice +
        row(
          p?.name || "Founders Park · Preview",
          p ? p.seats.toLocaleString("en") + " seats" : "Grant funded",
        ) +
        "<p>Auto Build places the entire grounds, including paths, lights and parking.</p>" +
        (q
          ? btn(
              "build",
              icon("hammer") +
                " Auto Build · " +
                (g.level ? cash(q.cost) : "Free"),
              "primary",
            ) +
            row("Next · " + q.name, q.seats.toLocaleString("en") + " seats") +
            row(
              "Weekly gate / maintenance",
              cash(q.gate) + " / " + cash(315 * (g.level + 1)),
            ) +
            row(
              "Training quality / capacity",
              (g.level + 1) * 20 + "% / " + (28 + 12 * g.level),
            )
          : "<p>All facilities fully upgraded.</p>") +
        (p
          ? s.buildings.map((b) => row(b.name, "Level " + b.level)).join("")
          : "") +
        '<a href="studio.html">Manual workshop ↗<small>Independent layout sandbox</small></a>',
    );
  if (name === "Squad")
    open(
      "First team",
      notice +
        row(
          "Players · ability out of 200",
          s.players.length + " / " + s.academy.capacity,
        ) +
        choice(
          "trial",
          "Invite a trialist · €350",
          "A new player joins immediately",
        ) +
        s.players
          .map((p) =>
            row(
              p.name +
                "<small>" +
                p.position +
                " · " +
                p.nationality +
                " · Age " +
                p.age +
                "</small>",
              p.currentAbility +
                (g.flags.CRYSTALBALL ? " / " + p.hidden.potentialAbility : ""),
            ),
          )
          .join(""),
    );
  if (name === "Staff")
    open(
      "Coaching staff",
      notice +
        row(
          s.manager.name + "<small>" + s.manager.licenseName + "</small>",
          "Skill " + s.manager.coachingAbility,
        ) +
        (license
          ? choice("license", "Study for " + license.name, cash(license.cost))
          : "") +
        s.staff.map((m) => row(m.name, m.role)).join("") +
        "<h3>Available to hire</h3>" +
        s.staffMarket
          .map((m) =>
            choice(
              "hire:" + m.id,
              m.name + " · " + m.role,
              cash(m.hiringFee) + " fee · " + cash(m.salaryWeekly) + " / week",
            ),
          )
          .join(""),
    );
  if (name === "Story")
    open(
      "The founding season",
      !p
        ? '<div class="tag">Prologue · Trondheim</div><h2>Eleven names in a notebook</h2><p>It started with two cones, €500 and a dirt pitch by the fjord. This morning the council approved your grant. You get a stadium, a school and one shot at turning eleven local kids into a team.</p>' +
            btn("build", "Auto Build · Free", "primary")
        : (ready()
            ? '<div class="tag">Chapter ' +
              (g.chapter + 1) +
              " / 7</div><h2>" +
              a[1] +
              "</h2><p>" +
              a[2] +
              "</p>" +
              a
                .slice(3)
                .map((c, i) => choice("decide:" + i, c.label, c.effect))
                .join("")
            : a
              ? row("Next chapter", "Week " + (a[0] + 1))
              : row("Legacy", g.legacy)) +
            "<h3>Club journal</h3>" +
            g.log
              .map((l) => "<p><small>" + l.date + "</small>" + l.text + "</p>")
              .join(""),
    );
  if (name === "Match")
    open(
      "Matchday",
      !p
        ? btn("Campus", "Build your ground first")
        : g.played === g.week
          ? '<div class="score">' +
            g.result.home +
            " – " +
            g.result.away +
            "</div><h3>Academia vs " +
            g.result.opponent +
            "</h3><p>Another fixture opens next week.</p>"
          : ready() && g.chapter === 2
            ? btn("Story", "Choose your showcase tactics")
            : "<p>Seven-a-side friendly · Choose a game plan. One match per week.</p>" +
              ["attack", "balanced", "defend"]
                .map((t) => btn("play:" + t, "Play · " + t))
                .join(""),
    );
  if (name === "More")
    open(
      "Academia",
      row("Trondheim · Norway", s.date) +
        row("Club balance", cash(s.finances.balance)) +
        btn("Story", "Club journal") +
        btn("Cheats", "Cheat console") +
        '<a href="studio.html">3D workshop ↗<small>Separate sandbox for manual building and walking</small></a><a href="../index.html?classic">Classic career ↗<small>Separate save</small></a>' +
        btn("new", "Restart dynasty"),
    );
}
document.onsubmit = (e) => {
  e.preventDefault();
  act("code:" + sheet.querySelector("input").value.trim().toUpperCase());
};
document.onclick = (e) => {
  let b = e.target.closest("[data-act]");
  if (b) act(b.dataset.act);
  else if (e.target === modal) modal.close();
};
function act(id) {
  let [action, k] = id.split(":"),
    s = g.s;
  if (action === "zoom" || action === "out")
    return park?.scale(action === "zoom" ? 1.25 : 0.8);
  if (action === "reset") return park?.reset();
  if (action === "close") return modal.close();
  let target = action,
    msg = "";
  switch (action) {
    case "build":
      if (!build(g))
        return panel(
          "Campus",
          "Save up for this upgrade. You have " +
            cash(s.finances.balance) +
            ".",
        );
      modal.close();
      target = null;
      toast(plans[g.level - 1].name + " built · 7 facilities");
      break;
    case "decide": {
      let match = g.chapter === 2;
      decide(g, +k);
      target = match ? "Match" : "Story";
      break;
    }
    case "week":
      if (ready()) return panel("Story");
      {
        let old = s.finances.balance;
        next(g);
        toast("Weekly net · " + cash(g.s.finances.balance - old));
        target = null;
      }
      break;
    case "code":
      if (!Object.hasOwn(codes, k)) return panel("Cheats", "Unknown code");
      if (!localStorage.getItem(key + ".backup"))
        localStorage.setItem(key + ".backup", JSON.stringify(g));
      cheat(g, k);
      target = "Cheats";
      msg = g.log[0].text;
      break;
    case "play":
      s.settings.tactics.mentality = k;
      fixture(g);
      target = "Match";
      break;
    case "hire": {
      let res = hireStaff(s, k);
      msg = res.ok ? "Hired" : "Cannot hire · " + res.reason;
      target = "Staff";
      break;
    }
    case "trial":
      target = "Squad";
      msg =
        s.players.length >= s.academy.capacity
          ? "Upgrade for more space"
          : charge(g, 350)
            ? recruit(g, 60 + g.level * 5).name + " joined"
            : "Insufficient funds";
      break;
    case "license": {
      target = "Staff";
      let l = COACHING_LICENSES[s.manager.licenseLevel + 1];
      if (charge(g, l.cost)) {
        s.manager.licenseLevel = l.level;
        s.manager.licenseName = l.name;
        s.manager.coachingAbility = Math.min(
          100,
          s.manager.coachingAbility + l.bonus,
        );
        msg = "License awarded";
      } else msg = "Insufficient funds";
      break;
    }
    case "restore":
    case "new":
      if (!confirm("Replace this dynasty save?")) return;
      g =
        action === "new"
          ? start()
          : JSON.parse(localStorage.getItem(key + ".backup"));
      localStorage.removeItem(key + ".backup");
      target = null;
      modal.close();
      break;
  }
  draw();
  if (target) panel(target, msg);
}
draw();
import("./park.js")
  .then((m) => {
    park = m.park($("canvas"));
    draw();
  })
  .catch((e) => {
    console.warn(e);
    toast("3D unavailable · management mode");
  });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("../sw.js");
