import {
  entries,
  wings,
  penthousePrice,
  buyHome,
  host,
} from "../core/venue.js";
import * as G from "../core/game.js";
import * as L from "../core/land.js";
import { restore, save } from "../core/storage.js";
import { play } from "../scene/play.js";
import { icons } from "./icons.js";
const $ = (q) => document.querySelector(q),
  dlg = $("dialog");
let g = restore() || G.fresh(Date.now() >>> 0),
  s = g.sites[g.active],
  building = false,
  venue = g.venue !== false,
  b = null,
  idx = -1,
  world,
  timer,
  current = "",
  orbit = false,
  stick = { x: 0, z: 0 };
const svg = (n) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
  icons[n] +
  "</svg>";
const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const money = (n) => "€" + Math.round(n).toLocaleString("en");
const btn = (go, name, cls = "") =>
  '<button class="' + cls + '" data-go="' + go + '">' + name + "</button>";
const tile = (id, title, sub) =>
  btn(id, title + "<small>" + sub + "</small>", "tile");
const row = (a, c = "") =>
  '<div class="row"><div>' + a + "</div>" + c + "</div>";
const tiles = (x) => '<div class="tiles">' + x.join("") + "</div>";
const tabs = (...names) =>
  '<div class="tabs">' +
  names.map((n) => btn(n, n, n === current ? "on" : "")).join("") +
  "</div>";
function toast(t) {
  clearTimeout(timer);
  $("output").textContent = t;
  $("output").style.display = "block";
  timer = setTimeout(() => ($("output").style.display = "none"), 2500);
}
function store() {
  try {
    save(g);
  } catch {
    toast("Storage full. This change could not be saved.");
  }
}
const menu = [
  ["Inbox", "mail", "#1187ef"],
  ["Kits", "shirt", "#8146e9"],
  ["League", "trophy", "#f1990a"],
  ["Upgrades", "hammer", "#e95d38"],
  ["Shop", "shopping-bag", "#ee4387"],
  ["Staff", "users-round", "#099f80"],
  ["Scouts", "radar", "#069be3"],
  ["World", "globe", "#4277e5"],
  ["More", "menu", "#233f60"],
];
function hud() {
  const a = G.stats(s);
  $("#stats").innerHTML = [
    ["star", "Reputation", "Lv. " + s.rep, "#ffcd34"],
    ["users-round", "Players", s.squad.length + "/" + a.capacity, "#69cfff"],
    ["zap", "Efficiency", a.eff + "%", "#60edac"],
    [
      "coins",
      "Balance",
      s.cash >= 100000
        ? "€" + Intl.NumberFormat("en", { notation: "compact" }).format(s.cash)
        : money(s.cash),
      "#ffcf46",
    ],
  ]
    .map(
      ([i, l, n, c]) =>
        '<div class="stat" style="--c:' +
        c +
        '">' +
        svg(i) +
        "<div><small>" +
        l +
        "</small>" +
        n +
        "</div></div>",
    )
    .join("");
  $("#place").textContent = s.city + " · S" + s.season + " / W" + s.week;
  $("#brand img").style.filter = "hue-rotate(" + s.assets.Crest * 60 + "deg)";
  $("nav").innerHTML = menu
    .map(([n, i, c]) =>
      btn(
        n,
        '<i style="--c:' +
          c +
          '">' +
          svg(i) +
          "</i>" +
          n +
          (n === "Inbox" && !s.read ? "<em></em>" : ""),
      ),
    )
    .join("");
  $("aside").innerHTML = building
    ? btn("exit", svg("check") + " Done", "gold") +
      btn("Build", "Blueprints") +
      btn("Land", "Land") +
      (world.flat ? "" : btn("drone", orbit ? "Grid" : "Drone"))
    : btn("Build", svg("hammer") + " Build", "gold") +
      btn("week", "Next week " + svg("chevrons-right"));
  document.body.classList.toggle("build", building);
  if (!building && !world.flat)
    $("aside").insertAdjacentHTML(
      "afterbegin",
      btn("Campus", svg("compass") + " Campus") +
        btn("Penthouse", svg("star") + " Penthouse"),
    );
  document.body.classList.toggle("venue", venue);
  locationBar();
  tools();
  clock();
}
function clock() {
  $("#whistle span").textContent = s.whistle ? s.whistle + "s" : "Whistle";
  $("footer").innerHTML = s.tip
    ? svg("zap") +
      "<div>" +
      (world?.near()
        ? "Coaching · −30s / 10s"
        : s.whistle
          ? "Walk onto the pitch"
          : "Whistle to boost training") +
      "<small>Drill · " +
      s.training +
      "s left · +€100</small></div>" +
      btn("hide", svg("x"))
    : "";
}
function tools() {
  $("#tools").innerHTML = !building
    ? ""
    : b
      ? "<b>" +
        L.catalog[b.type][0] +
        "</b>" +
        btn("rotate", svg("rotate-cw") + " Rotate") +
        btn("place", idx >= 0 ? "Move" : "Place " + money(L.price(b)), "gold") +
        (idx >= 0
          ? btn("upgrade:" + idx, "Upgrade") + btn("sell:" + idx, "Sell")
          : "") +
        btn("cancel", svg("x"))
      : btn("Custom", "Custom Build") +
        btn("Auto", "Auto Pro") +
        btn("undo", svg("undo-2") + " Undo") +
        btn("in", "+") +
        btn("out", "−");
}
function click(x, z) {
  if (!building) return;
  if (b) L.snap(b, x, z);
  else {
    idx = s.pieces.findIndex((p) => {
      let [a, b, c, d] = L.bounds(p);
      return x >= a && x < c && z >= b && z < d;
    });
    if (idx >= 0) b = { ...s.pieces[idx] };
  }
  tools();
}
world = play($("canvas"), {
  completed() {
    store();
    hud();
  },
  site: () => s,
  venue: () => venue,
  orbit: () => orbit,
  building: () => building,
  selected: () => idx,
  pending: () => b,
  click,
  stick,
  low: () => g.low,
  collect: (n) => {
    s.cash += n;
    toast("Collected " + money(n));
    hud();
    store();
  },
});
if (world.flat) venue = false;
function locationBar() {
  let el = $("#where"),
    room = !venue && !building && world.room?.();
  document.body.classList.toggle("inRoom", !!room);
  if (room) {
    if (el.dataset.name === room.type && el.innerHTML) return;
    el.dataset.name = room.type;
    el.innerHTML =
      "<small>" +
      L.catalog[room.type][0] +
      "</small>" +
      btn(entries[room.type], "Open " + entries[room.type]);
    return;
  }
  if (!venue || building) {
    el.innerHTML = "";
    return;
  }
  let [name, action, text] = world.zone();
  if (el.dataset.name !== name || !el.innerHTML) {
    el.dataset.name = name;
    el.innerHTML =
      "<small>" +
      name +
      "</small>" +
      btn(action, text + svg("chevron-right")) +
      (name === "Main atrium" ? btn("Penthouse", "Penthouse lift") : "");
  }
}
function changeVenue(on) {
  if (world.flat) return;
  if (on !== venue) {
    g.venue = venue = on;
    world.reset(true);
  }
}
const loc = (town = "Trondheim", country = "Norway") =>
  '<label>City<input name="city" maxlength="24" value="' +
  town +
  '" required></label><label>Country<input name="country" value="' +
  country +
  '" maxlength="24" required></label><label>Region<select name="climate">' +
  G.climates
    .map((n, i) => '<option value="' + i + '">' + n + "</option>")
    .join("") +
  "</select></label>";
function panel(n, msg = "", keep = false) {
  let scroll = keep ? dlg.scrollTop : 0;
  current = n;
  let a = G.stats(s),
    html = "",
    shop = Object.keys(G.shop),
    staff = (t) =>
      esc(t.name) +
      "<small>" +
      t.role +
      " · " +
      t.ability +
      " ability · " +
      money(t.wage) +
      "/wk</small>";
  if (["Build", "Custom", "Auto", "Land", "Upgrades"].includes(n)) {
    orbit = false;
    changeVenue(false);
    building = true;
    hud();
    html = tabs("Auto", "Custom", "Upgrades", "Land");
    if (n === "Build" || n === "Auto")
      html +=
        "<p>Auto Pro replaces the current campus. Prices include 50% resale credit. You keep your land, squad and staff.</p>" +
        [L.starter(), L.pro(), L.pro(true)]
          .map((arr, i) =>
            tile(
              "auto:" + i,
              ["Local grounds", "Training campus", "Skyline city"][i] +
                " · " +
                money(L.quote(s, arr)),
              [
                "Stadium, dirt pitch, reception, shed and promenade",
                "Stadium, school, gym, clinic, grass pitch and lights",
                "Integrated stadium, academy, terrace pitch and fan statue",
              ][i],
            ),
          )
          .join("");
    if (n === "Custom")
      html +=
        "<p>Choose a blueprint, tap the grid and confirm green placements. Tap any existing structure to move or rotate it. Drag to pan and pinch to zoom.</p>" +
        tiles(
          Object.entries(L.catalog).map(([k, [title, w, d, c, e]]) =>
            tile(
              "pick:" + k,
              title + " · " + money(c),
              w + " × " + d + " · " + e,
            ),
          ),
        );
    if (n === "Upgrades")
      html +=
        "<p>Upgrades increase the building’s effect. Undo is available until the next week.</p>" +
        s.pieces
          .map((p, i) =>
            row(
              L.catalog[p.type][0] +
                " · Tier " +
                p.tier +
                "<small>" +
                L.catalog[p.type][4] +
                " · " +
                p.x +
                ", " +
                p.z +
                "</small>",
              (p.tier < 3
                ? btn(
                    "upgrade:" + i,
                    money(L.catalog[p.type][3] * (p.tier + 1)),
                  )
                : "Max") + btn("sell:" + i, "Sell " + money(L.refund(p))),
            ),
          )
          .join("");
    if (n === "Land") {
      let avail = new Set();
      for (let k of s.land) {
        let [x, z] = k.split(",").map(Number);
        for (let [i, j] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          let l = [x + i, z + j].join(",");
          if (!s.land.includes(l)) avail.add(l);
        }
      }
      html +=
        "<p>Each plot adds 64 × 64 metres. East is +X and south is +Z. Owned plots: " +
        s.land.join(" · ") +
        "</p>" +
        tiles(
          [...avail].map((k) => tile("expand:" + k, "Plot " + k, "€3,500")),
        );
    }
  }
  if (["Inbox", "Squad", "History"].includes(n)) {
    html = tabs("Inbox", "Squad", "History");
    if (n === "Inbox") {
      s.read = true;
      const inv = G.invitation(s);
      if (inv)
        html +=
          "<h3>" +
          inv[0] +
          "</h3><p>" +
          inv[1] +
          "</p>" +
          btn("choice:0", inv[2]) +
          btn("choice:1", inv[3]);
      html +=
        row(
          "Weekly forecast · " + money(a.revenue - a.expenses),
          btn("Finance", "Details"),
        ) +
        s.offers
          .map((o) =>
            row(
              "Offer for " + esc(s.squad.find((p) => p.id === o.id)?.name),
              btn("accept:" + o.id, "Accept " + money(o.fee)),
            ),
          )
          .join("") +
        s.news.map((l) => row(esc(l))).join("");
    }
    if (n === "Squad")
      html +=
        "<p>Select a player for training, contracts, promotion, loans and sales.</p>" +
        s.squad
          .map((p) =>
            tile(
              "player:" + p.id,
              esc(p.name) + " · " + p.skill + " / " + p.max,
              p.role +
                " · Age " +
                p.age +
                " · " +
                p.trait +
                (p.pro ? " · Senior" : "") +
                (p.loan ? " · Loan " + p.loan + "w" : "") +
                (p.id === s.focus ? " · Focus" : "") +
                (p.id === s.demand ? " · Renewal requested" : ""),
            ),
          )
          .join("") +
        btn("Scouts", "Recruit players");
    if (n === "History")
      html +=
        row(
          "Best sale · " + money(s.record),
          "Wins " + s.wins + " · Cups & titles " + s.trophies,
        ) +
        s.history.map((h) => row(h)).join("") +
        "<h3>Alumni</h3>" +
        s.alumni
          .map((p) => row(esc(p.name) + " · " + p.skill, "Year " + p.year))
          .join("");
  }
  if (n.startsWith("player:")) {
    let p = s.squad.find((q) => q.id === +n.split(":")[1]);
    html =
      row(esc(p.name), p.trait + " · " + p.skill) +
      row(
        "Career",
        (p.appearances || 0) + " games · " + (p.goals || 0) + " goals",
      ) +
      (p.loan
        ? "Away for " + p.loan + " weeks"
        : tiles(
            [
              ["focus", "Train", "Priority in drills"],
              ["contract", "Renew · €300", "Protection for 12 weeks"],
              ["promote", "Promote to senior", "Age 16+ · retain until 33"],
              ["loan", "Loan · +€350", "4 weeks · +4 growth"],
              ["graduate", "Graduate & sell", money(G.value(p))],
            ].map(([k, l, v]) => tile(k + ":" + p.id, l, v)),
          )) +
      btn("Squad", "Back to squad");
  }
  if (["League", "Tactics"].includes(n)) {
    html = tabs("League", "Tactics", "Squad");
    if (n === "League")
      html +=
        row(
          "Division " + s.division + " · Week " + s.week + "/12",
          "<strong>" + s.points + " pts</strong>",
        ) +
        "<p>First earns promotion, last risks relegation. Goal difference breaks ties. Your strongest seven available players start.</p>" +
        G.standings(s)
          .map((team, i) =>
            row(
              i + 1 + ". " + esc(team.name) + (team.id ? "" : " ★"),
              team.gd + " GD · " + team.pts + " pts",
            ),
          )
          .join("") +
        row(s.result ? esc(s.result) : "Ready for kick-off") +
        (s.lastGame && !world.flat ? btn("watch", "Watch 3D highlights") : "") +
        btn("week", "Play league fixture · Next week", "gold") +
        tile(
          "cup",
          "Knockout cup · €250 entry",
          "Win three consecutive rounds · " + s.cup + "/3 · €5,000 final prize",
        );
    else
      html +=
        "<p>Attacking setups create more chances for both sides. Defensive plans close the game down.</p>" +
        ["Attack", "Balanced", "Defend", "2-3-1", "2-2-2", "3-2-1"]
          .map((k) =>
            btn("tactic:" + k, k, k === s.form || k === s.style ? "gold" : ""),
          )
          .join("");
  }
  if (["Staff", "Hire", "Scouts", "Trials"].includes(n)) {
    html = tabs("Staff", "Hire", "Scouts", "Trials");
    if (n === "Staff")
      html +=
        "<p>Coaches boost training, medics reduce injury costs, analysts improve match strength, groundskeepers reduce maintenance and receptionists attract fans.</p>" +
        s.staff
          .map((t, i) => row(staff(t), btn("fire:" + i, "Release")))
          .join("") +
        btn("Hire", "Hire staff");
    if (n === "Hire")
      html += s.market
        .map((t, i) => row(staff(t), btn("hire:" + i, "Hire " + money(t.fee))))
        .join("");
    if (n === "Scouts")
      html +=
        "<p>Missions cost €380. A staff scout cuts the trip from two weeks to one and improves reports. Check Trials when they return.</p>" +
        s.missions
          .map((m) => row(G.towns[m.town][0], m.weeks + " weeks left"))
          .join("") +
        tiles(G.towns.map(([city, c], i) => tile("scout:" + i, c, city)));
    if (n === "Trials")
      html +=
        "<p>Trials refresh every four weeks. Fees include the signing bonus.</p>" +
        s.targets
          .map((p, i) =>
            row(
              esc(p.name) +
                " · " +
                p.skill +
                "<small>" +
                p.role +
                " · " +
                p.age +
                " · " +
                p.trait +
                (p.parent ? " · Alumni family" : "") +
                "</small>",
              btn("sign:" + i, money(p.skill * 9)),
            ),
          )
          .join("");
  }
  if (["Shop", "Kits", "Finance"].includes(n)) {
    html = tabs("Shop", "Kits", "Finance");
    if (n === "Finance")
      html +=
        row("Balance", money(s.cash)) +
        row("Weekly receipts", money(a.revenue)) +
        row("Weekly wages & upkeep", money(-a.expenses)) +
        row("Sponsor deal", s.contract + " weeks") +
        "<p>Match rewards and drill income are additional. In a deficit you lose reputation and release your newest employee.</p>";
    else {
      let labels = [
        "Team colours",
        "Change shield",
        "Stadium seats",
        "Stadium trim",
        "Coach colours",
        "€500 site discount",
        "€2,000 site discount",
        "€5,000 site discount",
        "+10% efficiency",
        "3 drills",
        "7 drills",
        "12 drills · +3 rep",
        "Local reputation",
        "€350/wk for 6 weeks",
        "New trial and reputation",
        "Cup game · +4 rep",
        "Cup game · +7 rep",
        "60% chance of 1.85×",
        "60% chance of 1.85×",
        "60% chance of 1.85× and weekly income",
      ];
      html += tiles(
        shop
          .map((k, i) => [k, i])
          .filter(([k, i]) => i < 5 === (n === "Kits"))
          .map(([k, i]) =>
            tile(
              "buy:" + k,
              k + " · " + (s.assets[k] === true ? "Owned" : money(G.shop[k])),
              labels[i],
            ),
          )
          .map((x) => x),
      );
    }
  }
  if (["World", "Open"].includes(n)) {
    let cost = s.assets.Jet
      ? 10000
      : s.assets.Helicopter
        ? 13000
        : s.assets.Car
          ? 14500
          : 15000;
    html =
      tabs("World", "Open") +
      "<p>Open a new academy for " +
      money(cost) +
      " with €3,500 in local funds. Time advances at the active site only.</p>";
    if (n === "World")
      html +=
        '<div class="map">' +
        G.towns
          .map(
            ([city, c, t, x, y], i) =>
              '<button title="' +
              city +
              '" style="left:' +
              x +
              "%;top:" +
              y +
              '%" data-go="town:' +
              i +
              '">' +
              svg("map-pin") +
              "</button>",
          )
          .join("") +
        "</div>" +
        g.sites
          .map((q, i) =>
            row(
              esc(q.city) +
                " · " +
                esc(q.country) +
                "<small>" +
                money(q.cash) +
                " · " +
                q.squad.length +
                " players</small>",
              i === g.active ? "Active" : btn("switch:" + i, "Visit"),
            ),
          )
          .join("") +
        btn("Open", "Choose any city");
    else
      html +=
        '<form id="site">' +
        loc("", "") +
        '<button class="gold">Open academy</button></form>';
  }
  if (n.startsWith("town:")) {
    let [city, c] = G.towns[n.split(":")[1]];
    html =
      btn("found:" + n.split(":")[1], "Open in " + city + ", " + c, "gold") +
      btn("World", "Back to map");
  }
  if (n === "Cheats")
    html =
      "<p>Optional sandbox tools. Effects apply immediately to this site.</p>" +
      tiles(
        [
          "BILLIONAIRE",
          "GENERATIONAL",
          "GOLDENGENERATION",
          "SUPERCOACH",
          "MAXFACILITIES",
        ].map((k, i) =>
          tile(
            "code:" + i,
            k,
            [
              "+€1 billion",
              "One elite prospect",
              "Five elite prospects",
              "Free 100-skill coach",
              "Upgrade existing buildings",
            ][i],
          ),
        ),
      );
  if (n === "Campus")
    html =
      "<p>THE PENTAGON &nbsp; / &nbsp; 105 × 68 M</p>" +
      btn("travel:7", "Aerial view", "gold") +
      tiles(
        [...wings.map((w) => w[0]), "First team pitch", "Founders plaza"].map(
          (x, i) =>
            tile("travel:" + i, x, i < 5 ? "Wing 0" + (i + 1) : "Go there"),
        ),
      ) +
      btn("Penthouse", "Sky penthouse") +
      (venue
        ? btn("shoot", "Penalty practice · Best " + (s.bestDrill || 0) + "/5")
        : "") +
      btn("grounds", "Your training grounds");
  if (n === "Penthouse")
    html =
      "<p>Private terrace · Office · Trophy display</p>" +
      row(
        s.assets.Penthouse
          ? "Owned · €2,000 weekly hospitality"
          : money(penthousePrice),
        s.assets.Penthouse ? "" : btn("purchase", "Buy"),
      ) +
      btn(
        "travel:8",
        s.assets.Penthouse ? "Take the lift" : "Tour for free",
        "gold",
      ) +
      btn("travel:0", "Return to reception") +
      (s.assets.Penthouse
        ? btn("Finance", "Manage finances") + btn("World", "Global network")
        : "");

  if (n === "More")
    html =
      row(esc(s.city) + " · Season " + s.season, "Week " + s.week) +
      btn("Squad", "Squad") +
      btn("History", "Records hall") +
      btn("power", "Low power · " + (g.low ? "On" : "Off")) +
      btn("tip", "Optional tips · " + (s.tip ? "On" : "Off")) +
      btn("Cheats", "Cheats") +
      btn("New", "New game") +
      "<p>Move with WASD, arrows or the joystick. Drag to turn and scroll or pinch to zoom. Collect coins and gifts on foot. Progress saves on this device.</p>";
  if (n === "New")
    html =
      '<p>Starting a new game replaces the current local career.</p><form id="new">' +
      loc() +
      '<label>Starting budget<input type="number" min="0" max="1000000000" name="money" value="8000" required></label><label>Difficulty<select name="difficulty"><option value="0">Easy</option><option value="1" selected>Standard</option><option value="2">Hard</option></select></label><button class="gold">Replace career</button></form>';
  dlg.innerHTML =
    '<div class="title">' +
    (n.includes(":") ? "Details" : n === "Build" ? "Auto Pro Build" : n) +
    btn("close", svg("x")) +
    "</div><section>" +
    (msg ? "<strong>" + esc(msg) + "</strong>" : "") +
    html +
    "</section>";
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = scroll;
}
function switchSite(i) {
  g.active = i;
  s = g.sites[i];
  building = false;
  b = null;
  idx = -1;
  world.reset(true);
  hud();
  store();
  dlg.close();
}
function act(id) {
  let [k, v] = id.split(":"),
    i = +v,
    ok = true,
    msg = "",
    rebuild = false,
    target = dlg.open ? current : "";
  let arr = [...s.pieces],
    p = arr[i];
  switch (k) {
    case "host":
      ok = host(s, v);
      if (ok)
        G.log(
          s,
          "Penthouse event · " +
            {
              mentor: "Team dinner",
              sponsor: "Sponsor reception",
              scout: "Scouting summit",
            }[v],
        );
      break;
    case "watch":
      changeVenue(true);
      world.replay().start();
      target = "";
      break;
    case "pause":
      world.replay().toggle();
      return;
    case "endReplay":
      world.replay().end();
      break;
    case "shoot":
      world.practice().begin();
      target = "";
      break;
    case "endPractice":
      world.practice().end();
      target = "";
      break;
    case "travel":
      building = false;
      orbit = false;
      b = null;
      idx = -1;
      changeVenue(true);
      world.travel(i);
      target = "";
      break;
    case "grounds":
      changeVenue(false);
      building = false;
      target = "";
      break;
    case "purchase":
      ok = buyHome(s);
      msg = "Sky penthouse acquired";
      break;
    case "close":
      dlg.close();
      return;
    case "drone":
      orbit = !orbit;
      b = null;
      idx = -1;
      break;
    case "exit":
      orbit = false;
      building = false;
      b = null;
      idx = -1;
      break;
    case "hide":
    case "tip":
      s.tip = !s.tip;
      break;
    case "code":
      if (i === 0) s.cash += 1e9;
      if (i === 1 || i === 2)
        for (let j = 0; j < (i === 1 ? 1 : 5); j++) {
          let p = G.player(s);
          p.skill = 85;
          p.max = 100;
          s.targets.unshift(p);
        }
      if (i === 3)
        s.staff.push({
          name: "Master coach",
          role: "Coach",
          ability: 100,
          wage: 0,
        });
      if (i === 4) {
        s.pieces = s.pieces.map((p) => ({ ...p, tier: 3 }));
        s.undo = null;
      }
      rebuild = true;
      msg = i === 1 || i === 2 ? "Prospects added to Trials" : "Cheat applied";
      break;
    case "power":
      g.low = !g.low;
      rebuild = true;
      break;
    case "whistle":
      if (!G.whistle(s)) return;
      toast("Training boosted");
      break;
    case "week":
      let count = s.squad.length + s.staff.length;
      msg = G.week(s);
      s.read = false;
      rebuild = count !== s.squad.length + s.staff.length;
      break;
    case "cup":
      ok = G.pay(s, 250);
      if (ok) msg = G.match(s, true);
      break;
    case "tactic":
      if (v.includes("-")) s.form = v;
      else s.style = v;
      break;
    case "choice":
      ok = G.respond(s, i);
      rebuild = true;
      break;
    case "scout":
      ok = G.scout(s, i);
      msg = "Mission booked";
      break;
    case "sign":
      ok = G.sign(s, i);
      rebuild = true;
      msg = "Signed";
      break;
    case "hire":
      ok = G.hire(s, i);
      rebuild = true;
      break;
    case "fire":
      s.staff.splice(i, 1);
      rebuild = true;
      break;
    case "graduate": {
      ok = G.deal(s, i, "sell");
      target = "Squad";
      rebuild = true;
      break;
    }
    case "sell":
      if (!p) return;
      arr.splice(i, 1);
      ok = L.edit(s, arr, -L.refund(p));
      rebuild = true;
      break;
    case "accept":
    case "focus":
    case "promote":
    case "loan":
    case "contract":
      ok = G.deal(s, i, k);
      target = "Squad";
      rebuild = true;
      break;
    case "buy":
      ok = s.assets[v] !== true && G.buy(s, v);
      rebuild = true;
      msg = s.news[0]?.includes(v) ? s.news[0] : "Purchased " + v;
      break;
    case "switch":
      return switchSite(i);
    case "found": {
      let [city, c, t] = G.towns[i];
      if (G.openSite(g, city, c, t)) return switchSite(g.active);
      ok = false;
      break;
    }
    case "auto":
      arr = [L.starter(), L.pro(), L.pro(true)][i];
      ok = L.edit(s, arr, L.quote(s, arr));
      if (ok) {
        target = "";
        world.home?.();
        orbit = !world.flat;
        msg = "Campus built · Drag to orbit";
      }
      rebuild = true;
      break;
    case "expand":
      ok = L.expand(s, v);
      rebuild = true;
      break;
    case "pick":
      orbit = false;
      idx = -1;
      b = L.snap(L.piece(v, 0, 0), ...world.center());
      target = "";
      toast("Tap the plot to position");
      break;
    case "rotate":
      if (b) {
        b.r = (b.r + 1) % 4;
        L.snap(b, b.x, b.z);
      }
      break;
    case "cancel":
      b = null;
      idx = -1;
      break;
    case "place":
      if (!b) return;
      if (idx < 0) arr.push(b);
      else arr[idx] = b;
      ok = L.edit(s, arr, idx < 0 ? L.price(b) : 0);
      rebuild = true;
      break;
    case "upgrade":
      if (!p || p.tier === 3) {
        ok = false;
        break;
      }
      arr[i] = { ...p, tier: p.tier + 1 };
      ok = L.edit(s, arr, L.catalog[p.type][3] * (p.tier + 1));
      rebuild = true;
      break;
    case "undo":
      ok = L.undo(s);
      rebuild = true;
      break;
    case "in":
    case "out":
      return world.scale(k === "in" ? 0.8 : 1.25);
    default:
      return panel(id);
  }
  if (!ok) msg = "Unavailable. Check funds, space and requirements.";
  if (ok && rebuild) {
    b = null;
    idx = -1;
    world.reset();
  }
  hud();
  store();
  if (target) panel(target, msg, !msg);
  else {
    dlg.close();
    if (msg) toast(msg);
  }
}
document.onclick = (e) => {
  let el = e.target.closest("[data-go]");
  if (el) act(el.dataset.go);
  else if (e.target === dlg) dlg.close();
};
document.onsubmit = (e) => {
  e.preventDefault();
  let d = Object.fromEntries(new FormData(e.target)),
    city = d.city.trim(),
    country = d.country.trim();
  if (!city || !country) return;
  if (e.target.id === "new") {
    if (!confirm("Replace this career?")) return;
    g = G.fresh(
      Date.now() >>> 0,
      city,
      country,
      +d.climate,
      +d.money,
      +d.difficulty,
    );
  } else if (!G.openSite(g, city, country, +d.climate))
    return panel("Open", "Insufficient funds");
  switchSite(g.active);
};
const pad = $("#stick");
function move(e) {
  let r = pad.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2,
    m = Math.max(r.width * 0.32, Math.hypot(x, z));
  stick.x = x / m;
  stick.z = z / m;
  $("#stick i").style.transform =
    "translate(" + stick.x * 64 + "%," + stick.z * 64 + "%)";
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  move(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) move(e);
};
pad.onlostpointercapture = () => {
  stick.x = stick.z = 0;
  $("#stick i").style.transform = "";
};
hud();
store();
setInterval(locationBar, 200);
setInterval(() => {
  if (document.hidden) return;
  let m = G.tick(s, world.near());
  if (m) {
    toast(m);
    hud();
  } else clock();
  if (s.seconds % 5 === 0) store();
}, 1000);
addEventListener("pagehide", store);
if (world.flat) toast("3D unavailable · overhead mode");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
