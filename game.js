const $ = (x) => document.querySelector(x),
  main = $("main"),
  modal = $("dialog");
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const money = (n) => "€" + n.toLocaleString("en-GB"),
  btn = (t, fn, c = "") =>
    '<button class="' + c + '" onclick="' + fn + '">' + t + "</button>",
  rand = (m) => Math.floor(Math.random() * m);
const sites = [
    "Dirt pitch",
    "Grass pitch",
    "Training center",
    "Elite campus",
    "Football city",
  ],
  cost = [450, 1800, 5600, 16000],
  licenses = ["Grassroots", "UEFA C", "UEFA B", "UEFA A", "UEFA Pro"];
let page = 0,
  s = JSON.parse(localStorage.getItem("academia.v1") || "null"),
  draft = null;
function player(i) {
  let first = [
      "Emil",
      "Noah",
      "Lars",
      "Adam",
      "Felix",
      "Jonas",
      "Isak",
      "Theo",
      "Oliver",
      "Lucas",
      "Elias",
      "Daniel",
      "Viktor",
      "Martin",
      "Erik",
    ],
    last = [
      "Nilsen",
      "Haugen",
      "Berg",
      "Dahl",
      "Sunde",
      "Olsen",
      "Rossi",
      "Lunde",
      "Costa",
      "Ali",
      "Eriksen",
      "Tran",
    ];
  return {
    name: first[rand(first.length)] + " " + last[rand(last.length)],
    role: ["GK", "DF", "DF", "MF", "MF", "FW", "FW"][i % 7],
    ovr: 35 + rand(17),
    pot: 62 + rand(37),
    age: 13 + rand(3),
    xp: 0,
  };
}
function fresh() {
  return {
    name: "Trondheim",
    season: 1,
    cash: 500,
    week: 0,
    points: 0,
    level: 0,
    license: 0,
    layout: 0,
    coach: null,
    mode: "Automatic",
    squad: Array.from({ length: 7 }, (_, i) => player(i)),
    history: [],
    legends: [],
    seasons: [],
    focus: 0,
    tactic: "Balanced",
    scout: null,
  };
}
if (!s) s = fresh();
function save() {
  localStorage.setItem("academia.v1", JSON.stringify(s));
}
function box(title, html) {
  modal.innerHTML =
    "<div class=row><h2>" +
    title +
    "</h2>" +
    btn("×", "modal.close()", "round") +
    "</div>" +
    html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
const rating = () =>
  Math.round(
    s.squad
      .map((p) => p.ovr)
      .sort((a, b) => b - a)
      .slice(0, 7)
      .reduce((a, b) => a + b, 0) / 7,
  );
function show(i = page) {
  initSeason();
  page = i;
  save();
  modal.close();
  $("nav").innerHTML = ["Home", "Squad", "Campus", "Career", "History"]
    .map((t, j) => btn(t, "show(" + j + ")", i === j ? "active" : ""))
    .join("");
  main.innerHTML =
    '<div class="row headline"><div><small class=label>Season ' +
    String(s.season).padStart(2, "0") +
    " &nbsp; / &nbsp; Week " +
    (s.week + 1) +
    " of 12</small><h1>" +
    esc(s.name) +
    " <span class=green>U16</span></h1></div>" +
    btn(
      currentCard() ? "Make a decision &nbsp; →" : "Play week &nbsp; →",
      "play()",
      "primary",
    ) +
    "</div>" +
    [home, squad, build, career, historyView][i]() +
    "<div class=notes>ACADEMIA &nbsp; / &nbsp; Football Dynasty · First playable edition<br>Simulated players and fixtures · Saved on this device</div>";
  window.scrollTo(0, 0);
}
function hero() {
  return (
    "<section class=hero>" +
    campus(s.level, s.layout) +
    '<div class="row caption"><div><small class=label>Campus &nbsp; 0' +
    (s.level + 1) +
    "</small><h2>" +
    sites[s.level] +
    "</h2></div>" +
    (s.level < 4 ? btn("Upgrade ↗", "preview()") : btn("Manage", "show(2)")) +
    "</div></section>"
  );
}
function stats() {
  return (
    "<section class=stats>" +
    [
      ["Balance", money(s.cash)],
      ["Squad rating", rating() + " / 100"],
      ["Cup points", s.points + " / 36"],
      ["Coaching", licenses[s.license]],
    ]
      .map(
        ([t, v]) =>
          "<div class=box><small>" + t + "</small><b>" + v + "</b></div>",
      )
      .join("") +
    "</section>"
  );
}
function home() {
  return (
    hero() +
    (currentCard()
      ? '<section class="box decision row"><div><small class=label>Manager decision</small><h3>' +
        esc(options()[0]) +
        "</h3><small>" +
        esc(options()[1]) +
        "</small></div>" +
        btn("Review options", "decision()", "mini") +
        "</section>"
      : "") +
    stats() +
    "<div class=actions>" +
    btn("Fixtures", "drawList()", "mini") +
    (currentCard()
      ? ""
      : btn("Sim to next decision", "fastForward()", "mini")) +
    "</div>" +
    targetText() +
    '<section class=grid><div class=box><div class=row><small class=label>Next fixture</small><span class=pill>Youth Cup</span></div><h2 style="margin-top:15px">' +
    esc(s.name) +
    " vs " +
    opp() +
    "</h2><p>Opponent rating " +
    oppPower() +
    " · " +
    s.tactic +
    " · " +
    styles[fixtureNow().style][0] +
    "</p><p>" +
    styles[fixtureNow().style][2] +
    "</p>" +
    buffs() +
    btn("Match tactics", "tactics()", "mini") +
    '</div><div class=box><small class=label>Development</small><h2 style="margin-top:15px">' +
    s.squad[s.focus].name +
    "</h2><p>Individual training · " +
    s.squad[s.focus].role +
    " · " +
    s.squad[s.focus].ovr +
    " rating</p>" +
    btn("Manage squad →", "show(1)", "mini") +
    "</div></section>"
  );
}
function squad() {
  return (
    "<div class=box><div class=row><h2>Players · " +
    s.squad.length +
    "/12</h2>" +
    btn("Scout · €120", "scout()", "mini") +
    "</div><p>Your seven highest ratings play. Select one player for double training XP each week.</p>" +
    s.squad
      .map(
        (p, i) =>
          '<div class="row entry"><div class=flex><b class=rating>' +
          p.ovr +
          "</b><div><b>" +
          p.name +
          "</b><small>" +
          p.role +
          " · Age " +
          p.age +
          " · " +
          (p.ovr >= p.pot ? "Peak" : p.xp + " / 100 XP") +
          (s.reveal ? " · Potential " + p.pot : "") +
          "</small></div></div>" +
          btn(
            i === s.focus ? "Training ✓" : "Train",
            "s.focus=" + i + ";show()",
            "mini " + (i === s.focus ? "green" : ""),
          ) +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
function scout() {
  if (s.squad.length >= 12)
    return message("Squad full", "A place opens when a player graduates.");
  if (!s.scout) {
    if (!pay(120)) return;
    s.scout = player(rand(7));
    show();
  }
  let p = s.scout;
  box(
    "Trial report",
    '<h3 style="margin-top:18px">' +
      p.name +
      "</h3><p>Age " +
      p.age +
      " · " +
      p.role +
      " · Rating " +
      p.ovr +
      " · " +
      (p.pot > 83 ? "Excellent upside" : "Developing prospect") +
      "</p>" +
      btn(
        "Sign on a scholarship",
        "s.squad.push(s.scout);s.scout=null;show()",
        "primary wide",
      ) +
      btn("Release", "s.scout=null;show()", "wide"),
  );
}
function build() {
  return (
    hero() +
    "<div class=grid><div class=box><h2>Construction</h2><p>" +
    money(s.cash) +
    " available · " +
    s.mode +
    " layout</p>" +
    btn("Automatic", 's.mode="Automatic";s.layout=0;show()', "mini") +
    " " +
    btn("Assisted", 's.mode="Assisted";show()', "mini") +
    "<p>Automatic places every building. Assisted lets you choose east or west for your training center from level 3.</p>" +
    (s.mode === "Assisted"
      ? btn("Switch layout", "s.layout=1-s.layout;show()", "wide")
      : "") +
    "</div><div class=box><h2>Campus plan</h2>" +
    sites
      .map(
        (t, i) =>
          '<div class="row entry">' +
          t +
          "<b class=green>" +
          (i <= s.level ? "Built" : money(cost[i - 1])) +
          "</b></div>",
      )
      .join("") +
    "</div></div>"
  );
}
function preview() {
  let l = s.level + 1;
  if (l > 4) return;
  box(
    sites[l],
    "<p>" +
      s.mode +
      " placement · " +
      money(s.cash) +
      " available</p><div class=hero>" +
      campus(l, s.layout) +
      "</div><p>All players earn 12 extra XP each week. Weekly sponsorship rises by €45.</p>" +
      btn("Build for " + money(cost[s.level]), "upgrade()", "primary wide"),
  );
}
function upgrade() {
  if (s.level < 4 && pay(cost[s.level])) {
    s.level++;
    show();
  }
}
function message(t, m) {
  box(t, "<p>" + m + "</p>" + btn("Continue", "modal.close()", "wide"));
}
function pay(n) {
  if (s.cash < n) {
    message(
      "Budget shortfall",
      "Earn " + money(n - s.cash) + " more through fixtures and sponsorship.",
    );
    return false;
  }
  s.cash -= n;
  return true;
}
function career() {
  let n = s.license + 1;
  return (
    "<div class=grid><div class=box><h2>Coaching license</h2><p>In-game progression · Each course adds 8 weekly XP to every player.</p>" +
    licenses
      .map(
        (l, i) =>
          '<div class="row entry">' +
          l +
          "<b>" +
          (i < n ? "✓" : money(i * 600)) +
          "</b></div>",
      )
      .join("") +
    (n < 5
      ? btn(
          "Earn " + licenses[n],
          "if(pay(" + 600 * n + ")){s.license++;show()}",
          "primary wide",
        )
      : "") +
    "</div><div class=box><h2>Academy alumni</h2><p>Graduates leave at 18. After five seasons away, they can return as coaches. Your active coach adds 15 weekly XP.</p>" +
    (s.legends
      .map(
        (p, i) =>
          '<div class="row entry"><div>' +
          p.name +
          "<small>Class of season " +
          p.year +
          " · " +
          p.ovr +
          " OVR</small></div>" +
          (s.season - p.year > 5
            ? btn(
                s.coach === i ? "Head coach" : "Hire",
                "s.coach=" + i + ";show()",
                "mini",
              )
            : "Playing") +
          "</div>",
      )
      .join("") || "<small>No graduates yet</small>") +
    "</div></div>"
  );
}
function tactics() {
  box(
    "Match tactics",
    "<p>Attack increases both sides’ chances. Defend slows the match down.</p>" +
      ["Attack", "Balanced", "Defend"]
        .map((t) =>
          btn(
            t + (s.tactic === t ? " ✓" : ""),
            "s.tactic='" + t + "';show()",
            "wide",
          ),
        )
        .join(""),
  );
}
function play(quick = false) {
  if (currentCard()) return decision();
  let matchBonus = s.tactic === styles[fixtureNow().style][1] ? 5 : 0;
  let diff = Math.max(
      -0.19,
      Math.min(
        0.19,
        (rating() +
          matchBonus +
          s.draw.boosts.reduce((n, v) => n + v.power, 0) -
          oppPower()) /
          105,
      ),
    ),
    tempo = { Attack: 0.12, Balanced: 0, Defend: -0.08 }[s.tactic],
    a = 0,
    b = 0;
  for (let i = 0; i < 7; i++) {
    a += Math.random() < 0.24 + diff + tempo;
    b += Math.random() < 0.24 - diff + tempo;
  }
  let pts = a > b ? 3 : a === b ? 1 : 0,
    earn = 115 + s.level * 45 + pts * 45,
    xp =
      36 +
      s.draw.boosts.reduce((n, v) => n + v.xp, 0) +
      s.level * 12 +
      s.license * 8 +
      (s.coach === null ? 0 : 15);
  let fixture = { team: opp(), season: s.season, week: s.week + 1, a, b };
  earn += settle(fixture, pts);
  fixture.tactic = s.tactic;
  fixture.style = styles[fixtureNow().style][0];
  if (matchBonus) fixture.notes.push("Tactical advantage +5");
  s.history.unshift(fixture);
  s.points += pts;
  s.cash += earn;
  s.week++;
  for (let [i, p] of s.squad.entries()) {
    p.xp += xp * (i === s.focus ? 2 : 1);
    while (p.xp >= 100) {
      p.xp -= 100;
      p.ovr = Math.min(p.pot, p.ovr + 1);
    }
  }
  let recap = "";
  if (s.week === 12) {
    let won = s.points >= 24,
      bonus = won ? 1200 : 400,
      grads = [];
    const [objective, need] = targets[s.draw.goal],
      achieved = targetProgress() >= need;
    if (achieved) bonus += 750;
    s.seasons.unshift({
      number: s.season,
      points: s.points,
      won,
      objective,
      achieved,
    });
    s.squad = s.squad.filter((p) => {
      p.age++;
      if (p.age < 18) return true;
      grads.push(p.name);
      s.legends.push({ ...p, year: s.season });
      bonus += p.ovr * 12;
      return false;
    });
    while (s.squad.length < 7) s.squad.push(player(s.squad.length));
    recap =
      "<h2>" +
      (won ? "Youth Cup champions!" : "Season complete") +
      "</h2><p>" +
      s.points +
      " points · " +
      objective +
      (achieved ? " achieved (+€750)" : " missed") +
      " · Total season payout " +
      money(bonus) +
      "<br>Graduates: " +
      (grads.join(", ") || "None") +
      "</p>";
    s.week = 0;
    s.points = 0;
    s.cash += bonus;
    s.season++;
    s.focus = 0;
    s.scout = null;
    initSeason();
  }
  fixture.recap = recap;
  if (quick) return;
  show();
  box(
    "Full time",
    "<div class=result>" +
      esc(s.name) +
      " · " +
      fixture.team +
      "<strong>" +
      a +
      " – " +
      b +
      "</strong>+" +
      pts +
      " points &nbsp; / &nbsp; +" +
      money(earn) +
      "<p>Training complete · +" +
      xp +
      " XP per player</p><small>" +
      fixture.notes.join(" · ") +
      "</small></div>" +
      recap +
      btn("Continue", "modal.close()", "primary wide"),
  );
}
function historyView() {
  return (
    "<div class=box><h2>Youth Cup</h2><p>12 fixtures · 24 points to lift the trophy</p>" +
    s.seasons
      .map(
        (v) =>
          "<p>Season " +
          v.number +
          " · " +
          v.points +
          " points " +
          (v.won ? "🏆" : "") +
          (v.objective
            ? " · " + v.objective + (v.achieved ? " ✓" : " ✕")
            : "") +
          "</p>",
      )
      .join("") +
    (s.history
      .map(
        (h) =>
          '<div class="row entry"><div>vs ' +
          h.team +
          "<small>Season " +
          h.season +
          " · Week " +
          h.week +
          "</small><small>" +
          esc([h.choice, ...(h.notes || [])].filter(Boolean).join(" · ")) +
          "</small></div><b class=score>" +
          h.a +
          " – " +
          h.b +
          "</b></div>",
      )
      .join("") || "Play your first week to record a result.") +
    "</div>"
  );
}
function settings() {
  box(
    "Academy settings",
    '<label>Academy name<input id=club maxlength=24 value="' +
      esc(s.name) +
      '"></label>' +
      btn(
        "Save name",
        's.name=$("#club").value.trim()||s.name;show()',
        "primary wide",
      ) +
      '<label>Cheat code<input id=code placeholder="Enter code"></label>' +
      btn("Activate", "cheat()", "wide") +
      "<small>BILLIONAIRE · WONDERKID · ALLLICENSES · CRYSTALBALL · MAXFACILITIES</small>" +
      btn("New career", "resetGame()", "wide"),
  );
}
function cheat() {
  let c = $("#code").value.trim().toUpperCase();
  if (c === "BILLIONAIRE") s.cash += 1e9;
  else if (c === "WONDERKID") {
    if (s.squad.length >= 12)
      return message("Squad full", "Wait until graduation.");
    s.squad.push({ ...player(6), age: 13, ovr: 76, pot: 99 });
  } else if (c === "ALLLICENSES") s.license = 4;
  else if (c === "CRYSTALBALL") s.reveal = !s.reveal;
  else if (c === "MAXFACILITIES") s.level = 4;
  else return message("Unknown code", "Check the spelling.");
  show();
  message("Cheat activated", c);
}
function resetGame() {
  if (confirm("Erase this career and start over?")) {
    s = fresh();
    show(0);
  }
}
show();
if (location.protocol !== "file:" && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
