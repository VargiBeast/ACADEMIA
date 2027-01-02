import { catalog, piece } from "./land.js";
export const roles = [
  "Coach",
  "Scout",
  "Medic",
  "Analyst",
  "Groundskeeper",
  "Receptionist",
];
export const climates = ["Nordic", "Coastal", "Desert", "Metro"];
export const towns = [
  ["Trondheim", "Norway", 0, 50, 19],
  ["New York", "USA", 3, 26, 34],
  ["Rio", "Brazil", 1, 37, 70],
  ["Tokyo", "Japan", 3, 87, 36],
  ["Dubai", "UAE", 2, 65, 42],
  ["Cape Town", "South Africa", 1, 55, 78],
  ["Manchester", "England", 0, 48, 26],
  ["Barcelona", "Spain", 1, 49, 35],
];
export const shop = {
  Kit: 300,
  Crest: 200,
  Seats: 650,
  Lighting: 550,
  Tracksuit: 180,
  Car: 4500,
  Helicopter: 35000,
  Jet: 160000,
  Equipment: 550,
  Physio: 300,
  Camp: 700,
  Tour: 1250,
  Advertising: 450,
  Sponsorship: 800,
  "Open day": 350,
  Exhibition: 900,
  Tournament: 1600,
  Partnership: 2500,
  Property: 8000,
  Takeover: 85000,
};
export const colors = [
  "#1966ec",
  "#ec3854",
  "#12b184",
  "#812dd9",
  "#ffab12",
  "#172742",
];
export function rand(s, n) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return Math.floor((s.rng / 4294967296) * n);
}
const pick = (s, a) => a[rand(s, a.length)];
const pool = [
  "Larsen Solberg Berg Nilsen Holm Strand Aas Lund Vik",
  "Silva Reyes Santos Lima Costa Diaz Sousa Cruz",
  "Hassan Noor Aziz Said Saleh Omar Ali Khan",
  "Ito Kim Tan Lee Sato Park Wu Chen",
];
function name(s, c = s.climate) {
  return (
    pick(
      s,
      "Alex Sami Leo Nico Kai Mika Ali Robin Rio Toni Jo Dani Ari Noa Finn Teo".split(
        " ",
      ),
    ) +
    " " +
    pick(s, pool[c].split(" "))
  );
}
export function player(s, c = s.climate) {
  let skill = 28 + rand(s, 30);
  return {
    id: ++s.serial,
    name: name(s, c),
    age: 13 + rand(s, 4),
    skill,
    max: skill + 10 + rand(s, 34),
    trait: pick(s, ["Driven", "Loyal", "Ambitious", "Calm"]),
    role: pick(s, ["GK", "DF", "MF", "FW"]),
    bonus: 0,
  };
}
export function site(
  seed,
  city = "Trondheim",
  country = "Norway",
  climate = 0,
  cash = 8000,
  difficulty = 1,
) {
  let s = {
    rng: seed,
    city,
    country,
    climate,
    cash,
    difficulty,
    serial: 0,
    season: 1,
    week: 1,
    rep: 1,
    division: 4,
    points: 0,
    cup: 0,
    trophies: 0,
    record: 0,
    wins: 0,
    form: "2-3-1",
    style: "Balanced",
    pieces: [piece("dirt", 0, 0), piece("shed", -11, -3.5)],
    land: ["0,0"],
    squad: [],
    alumni: [],
    staff: [],
    market: [],
    targets: [],
    news: [],
    offers: [],
    assets: { Kit: 0, Tracksuit: 5, Seats: 0, Lighting: 0, Crest: 0 },
    seconds: 0,
    training: 90,
    whistle: 0,
    pickups: [],
    missions: [],
    focus: 0,
    tip: true,
    history: [],
    contract: 0,
  };
  for (let i = 0; i < 7; i++) s.squad.push(player(s));
  refresh(s);
  log(
    s,
    "Welcome to " +
      city +
      ". Start a drill, build a stadium or take your team on tour.",
  );
  return s;
}
export const fresh = (...a) => ({
  version: 2,
  active: 0,
  sites: [site(...a)],
  low: false,
});
export function log(s, text) {
  s.read = false;
  s.news.unshift("S" + s.season + " W" + s.week + " · " + text);
  s.news.length = Math.min(s.news.length, 45);
}
function refresh(s) {
  s.market = roles.map((role) => {
    let ability = 30 + rand(s, 70);
    return {
      name: name(s),
      ability,
      role,
      wage: ability * 2,
      fee: ability * 8,
    };
  });
  s.targets = [player(s), player(s), player(s)];
}
export function stats(s) {
  let a = {
    train: 0,
    gate: 0,
    capacity: 0,
    health: 0,
    skill: 0,
    fans: 0,
    income: 0,
  };
  for (let p of s.pieces)
    a[catalog[p.type][4]] +=
      (p.type === "path" ? 0.03 : p.type === "complex" ? 4 : 1) * p.tier;
  for (let m of s.staff) {
    let k = ["train", "scout", "health", "skill", "grounds", "fans"][
      roles.indexOf(m.role)
    ];
    a[k] = (a[k] || 0) + m.ability / 35;
  }
  a.capacity = 12 + (s.places || 0) + a.capacity * 8;
  a.eff = Math.min(
    200,
    Math.floor(60 + a.train * 7 + a.health * 3 + (s.assets.Equipment ? 10 : 0)),
  );
  a.expenses = Math.floor(
    (s.staff.reduce((n, m) => n + m.wage, 0) +
      s.pieces.reduce(
        (n, p) => n + Math.ceil((catalog[p.type][3] * p.tier) / 220),
        0,
      ) /
        (1 + (a.grounds || 0) * 0.2) +
      s.squad.length * 12) *
      [0.75, 1, 1.45][s.difficulty],
  );
  a.revenue = Math.floor(
    360 +
      a.income * 160 +
      a.gate * 360 +
      a.fans * 18 +
      s.rep * 10 +
      (s.contract ? 350 : 0) +
      (s.assets.Penthouse ? 2000 : 0) +
      (s.assets.Takeover ? 3000 : 0),
  );
  return a;
}
export function pay(s, n) {
  if (n > s.cash) return false;
  s.cash -= n;
  return true;
}
export function hire(s, i) {
  let m = s.market[i];
  if (!m || !pay(s, m.fee)) return false;
  s.staff.push(...s.market.splice(i, 1));
  return true;
}
export function sign(s, i) {
  let p = s.targets[i];
  if (!p || s.squad.length >= stats(s).capacity || !pay(s, p.skill * 9))
    return false;
  s.squad.push(...s.targets.splice(i, 1));
  return true;
}
export function scout(s, i) {
  if (!towns[i] || !pay(s, 380)) return false;
  s.missions.push({ town: i, weeks: stats(s).scout ? 1 : 2 });
  return true;
}
export function train(s, n = 1) {
  let a = stats(s),
    list = s.squad.filter((p) => !p.loan && p.skill < p.max);
  if (!list.length) return;
  for (let i = 0; i < n; i++) {
    let p = list.find((p) => p.id === s.focus) || pick(s, list);
    p.skill = Math.min(
      p.max,
      p.skill + 1 + Math.floor(a.eff / 100) + (p.trait === "Driven" ? 1 : 0),
    );
  }
}
export function tick(s, near) {
  s.seconds++;
  if (s.whistle) s.whistle--;
  s.training--;
  let boost = near && s.seconds % 10 === 0;
  if (boost) s.training -= 30;
  if (s.training <= 0) {
    s.training = 90;
    train(s);
    s.cash += 100;
    return "Drill complete · +€100";
  }
  if (boost) return "−30s";
}
export function whistle(s) {
  if (s.whistle) return false;
  s.whistle = 30;
  s.training = Math.max(1, s.training - 45);
  return true;
}
export const value = (p) => Math.floor(p.skill * p.skill * (p.pro ? 1.6 : 1));
export function deal(s, id, action) {
  let p = s.squad.find((p) => p.id === id);
  if (!p || p.loan) return false;
  if (action === "focus") {
    s.focus = id;
    return true;
  }
  if (action === "contract") {
    if (!pay(s, 300)) return false;
    p.bonus = 12;
    return true;
  }
  if (action === "promote") {
    if (p.age < 16 || p.pro) return false;
    p.pro = true;
    s.rep += 2;
    return true;
  }
  if (action === "loan") {
    p.loan = 4;
    s.cash += 350;
    return true;
  }
  let offer = s.offers.find((o) => o.id === id);
  if (action === "accept" && !offer) return false;
  if (action === "sell" || action === "accept") {
    let fee = action === "accept" ? offer.fee : value(p);
    s.record = Math.max(s.record, fee);
    s.cash += fee;
    graduate(s, p);
    return true;
  }
  return false;
}
function graduate(s, p) {
  s.squad = s.squad.filter((q) => q.id !== p.id);
  s.offers = s.offers.filter((o) => o.id !== p.id);
  s.alumni.unshift({ ...p, year: s.season });
  s.alumni.length = Math.min(s.alumni.length, 600);
  log(s, p.name + " graduated at " + p.skill + " ability.");
  s.rep++;
}
function clubs(s) {
  return (s.table ??= [s.city, "Harbour", "United", "Athletic"].map(
    (name, id) => ({ id, name, pts: 0, gd: 0 }),
  ));
}
export function standings(s) {
  return [...clubs(s)].sort(
    (a, b) => b.pts - a.pts || b.gd - a.gd || a.id - b.id,
  );
}
function score(a, b, h, v) {
  a.gd += h - v;
  b.gd += v - h;
  if (h === v) {
    a.pts++;
    b.pts++;
  } else (h > v ? a : b).pts += 3;
}
export function match(s, cup = false) {
  let team = s.squad
    .filter((p) => !p.loan)
    .sort((a, b) => b.skill - a.skill)
    .slice(0, 7);
  let power = team.reduce((t, p) => t + p.skill, 0) / 7 + stats(s).skill * 2;
  let rival = pick(s, [
    "Harbour",
    "United",
    "Athletic",
    "Northern",
    "Sporting",
    "Dynamo",
  ]);
  let rivalIndex = ((s.week - 1) % 3) + 1;
  if (!cup) rival = clubs(s)[rivalIndex].name;
  let opp = 32 + 9 * (4 - s.division) + rand(s, 18);
  const attack =
    (s.style === "Attack" ? 10 : s.style === "Defend" ? -9 : 0) +
    (s.form === "2-2-2" ? 6 : s.form === "3-2-1" ? -6 : 0);
  let home = 0,
    away = 0;
  const moves = [];
  for (let p of team) p.appearances = (p.appearances || 0) + 1;
  for (let i = 0; i < 7; i++) {
    let minute = 3 + i * 12 + rand(s, 5),
      side = rand(s, 2) ? -1 : 1;
    let scored = team.length > 0 && rand(s, 100) < power - opp * 0.45 + attack;
    let player = team.length
      ? pick(
          s,
          team.filter((p) => p.role !== "GK").length
            ? team.filter((p) => p.role !== "GK")
            : team,
        )
      : null;
    if (scored) {
      home++;
      player.goals = (player.goals || 0) + 1;
    }
    if (scored || (i === 0 && player))
      moves.push({ minute, home: true, goal: scored, name: player.name, side });
    scored = rand(s, 100) < opp - power * 0.45 + attack * 0.65;
    if (scored) away++;
    if (scored || i === 4)
      moves.push({
        minute: minute + 4,
        home: false,
        goal: scored,
        name: rival,
        side: -side,
      });
  }
  s.lastGame = { moves, rival, home, away };

  let win = home > away || (cup && home === away && rand(s, 2) === 1);
  if (win) s.wins++;
  if (cup) {
    s.cup = win ? s.cup + 1 : 0;
    if (s.cup === 3) {
      s.trophies++;
      s.cup = 0;
      s.cash += 5000;
      s.rep += 5;
      log(s, "Cup winners! €5,000 prize.");
    }
  } else {
    const teams = clubs(s),
      [a, b] = teams.filter((t) => t.id && t.id !== rivalIndex);
    score(teams[0], teams[rivalIndex], home, away);
    score(a, b, rand(s, 5), rand(s, 5));
    s.points = teams[0].pts;
  }
  s.cash += (win ? 550 : 120) + Math.round(stats(s).gate * 130);
  let report =
    (cup ? "Cup" : "League") +
    " · " +
    s.city +
    " " +
    home +
    " – " +
    away +
    " " +
    rival +
    (cup && home === away ? (win ? " · won on pens" : " · lost on pens") : "");
  log(s, report);
  s.lastGame.report = report;
  s.result = report;
  s.crowdUntil = s.seconds + 35;
  return report;
}
function season(s) {
  let old = s.division;
  let rank = standings(s).findIndex((t) => !t.id) + 1;
  s.table = null;
  if (rank === 1) {
    s.division = Math.max(1, old - 1);
    s.trophies++;
    s.rep += 4;
    s.cash += 2200;
  } else if (rank === 4) s.division = Math.min(4, old + 1);
  s.history.unshift(
    "Year " +
      s.season +
      " · #" +
      rank +
      " · D" +
      old +
      " · " +
      s.points +
      " pts · €" +
      s.cash,
  );
  s.history.length = Math.min(s.history.length, 400);
  s.week = 1;
  s.season++;
  s.points = 0;
  for (let p of [...s.squad]) {
    p.age++;
    if (p.age >= (p.pro ? 33 : 19)) graduate(s, p);
  }
  for (let p of s.alumni) {
    let years = s.season - p.year;
    if (years === 15) {
      log(s, p.name + " retired and applied to coach.");
      s.market.unshift({
        name: p.name,
        role: "Coach",
        ability: p.skill,
        wage: p.skill,
        fee: 0,
      });
    }
    if (years === 18) {
      let child = player(s);
      child.name = child.name.split(" ")[0] + " " + p.name.split(" ").at(-1);
      child.parent = p.id;
      s.targets.unshift(child);
      log(s, p.name + " brought their child for trials.");
    }
  }
  while (s.squad.length < 7) s.squad.push(player(s));
  log(
    s,
    old > s.division
      ? "Promoted!"
      : old < s.division
        ? "Relegated."
        : "New season in division " + s.division,
  );
}
export function week(s) {
  const a = stats(s);
  s.cash += a.revenue - a.expenses;
  if (s.contract) s.contract--;
  for (let p of s.squad) {
    if (p.bonus) p.bonus--;
    if (p.loan && !--p.loan) p.skill = Math.min(p.max, p.skill + 4);
  }
  train(s, Math.ceil(a.eff / 35));
  let result = match(s);
  s.week++;
  if (s.week % 4 === 1) refresh(s);
  if (s.week > 12) season(s);
  for (let m of s.missions)
    if (!--m.weeks) {
      let t = towns[m.town],
        p = player(s, t[2]);
      p.skill = Math.min(p.max, p.skill + Math.floor((a.scout || 0) * 3));
      s.targets.unshift(p);
      log(s, "Scout returned from " + t[0] + " with " + p.name);
    }
  s.missions = s.missions.filter((m) => m.weeks);
  s.offers = [];
  let risk = s.squad.find((q) => q.id === s.demand && !q.bonus && !q.loan);
  if (
    risk &&
    risk.trait !== "Loyal" &&
    rand(s, 100) < (risk.trait === "Ambitious" ? 85 : 35)
  ) {
    log(s, "Rivals signed " + risk.name + " on a free.");
    graduate(s, risk);
  }
  let p = pick(
    s,
    s.squad.filter((p) => !p.loan),
  );
  if (p) {
    s.offers.push({ id: p.id, fee: Math.round(value(p) * 1.4) });
  }
  s.demand = 0;
  if (p && s.squad.includes(p) && !p.bonus && rand(s, 4) === 0) {
    s.demand = p.id;
    log(s, p.name + " wants a €300 renewal. Rivals are interested.");
  }
  if (rand(s, 6) === 0) {
    let delta = rand(s, 2) ? 450 : -Math.floor(280 / (1 + a.health));
    s.cash += delta;
    log(
      s,
      delta > 0
        ? "Local sponsor donated €450."
        : "Injury care cost €" + -delta + ".",
    );
  }
  if (s.cash < 0) {
    s.cash = 0;
    s.staff.pop();
    s.rep = Math.max(1, s.rep - 2);
    log(
      s,
      "Emergency relief. Lost reputation and released the newest employee if present.",
    );
  }
  invite(s);
  s.undo = null;
  return result;
}
export function buy(s, k) {
  if (!Object.hasOwn(shop, k) || !pay(s, shop[k])) return false;
  let a = s.assets;
  if (k in a && typeof a[k] === "number") a[k] = (a[k] + 1) % 6;
  else if (["Camp", "Physio", "Tour"].includes(k)) {
    train(s, k === "Tour" ? 12 : k === "Camp" ? 7 : 3);
    if (k === "Tour") s.rep += 3;
  } else if (k === "Sponsorship") s.contract = 6;
  else if (["Partnership", "Property", "Takeover"].includes(k)) {
    let win = rand(s, 10) < 6;
    if (win) s.cash += Math.round(shop[k] * 1.85);
    if (win && k === "Takeover") a.Takeover = true;
    log(s, k + (win ? " succeeded!" : " fell through."));
  } else if (
    ["Open day", "Advertising", "Exhibition", "Tournament"].includes(k)
  ) {
    s.rep += Math.ceil(shop[k] / 250);
    if (k === "Open day") s.targets.push(player(s));
    if (shop[k] >= 900) match(s, true);
  } else a[k] = true;
  return true;
}
export function openSite(g, city, country, climate) {
  let s = g.sites[g.active],
    cost = s.assets.Jet
      ? 10000
      : s.assets.Helicopter
        ? 13000
        : s.assets.Car
          ? 14500
          : 15000;
  if (!city || !country || !pay(s, cost)) return false;
  g.sites.push(site(rand(s, 1e9), city, country, climate, 3500, s.difficulty));
  for (let q of g.sites) q.network = true;
  g.active = g.sites.length - 1;
  return true;
}

// Optional opportunities expire after three fixtures. No required objectives.
const opportunities = [
  [
    "Street football night",
    "A local organiser needs your pitch this Friday.",
    "Take the €600 rental",
    "Host free trials · +2 rep and one applicant",
  ],
  [
    "Boot sponsor",
    "A supplier offers a deal for your youth teams.",
    "Sell the naming rights · €950, −1 rep",
    "Reserve the boots for players · 5 extra drills",
  ],
  [
    "Alumni foundation",
    "Your graduates want to support the next generation.",
    "Fund a scholarship · −€600, +1 permanent place",
    "Invite a former player to coach for a wage",
  ],
  [
    "Television rights",
    "A broadcaster wants access to your stands.",
    "Sell a package · €1,800",
    "Keep cheap seats · +4 rep",
  ],
  [
    "Exchange programme",
    "Your other academies propose a player exchange.",
    "Invite a new prospect",
    "Run joint training · +8 drills",
  ],
  [
    "Cup parade",
    "The city is ready to celebrate your trophies.",
    "Sell merchandise · €1,500",
    "Pay for a parade · −€400, +5 rep",
  ],
  [
    "Outdoor classrooms",
    "A teacher offers to run summer classes at the academy.",
    "Pay €500 for 9 drills",
    "Rent the classroom · €700",
  ],
];
export function invitation(s) {
  return opportunities[s.invite];
}
function invite(s) {
  if (s.week % 3 !== 2) return;
  let options = [0, 1];
  if (s.alumni.some((p) => s.season - p.year >= 15)) options.push(2);
  if (stats(s).gate) options.push(3);
  if (s.network) options.push(4);
  if (s.trophies) options.push(5);
  if (s.pieces.some((p) => p.type === "school")) options.push(6);
  s.invite = pick(
    s,
    options.filter((id) => id !== s.invite),
  );
  log(s, invitation(s)[0] + " · Offer open for three weeks.");
}
export function respond(s, option) {
  const details = invitation(s);
  if (!details || ![0, 1].includes(option)) return false;
  switch (s.invite) {
    case 0:
      if (!option) s.cash += 600;
      else {
        s.rep += 2;
        s.targets.push(player(s));
      }
      break;
    case 1:
      if (!option) {
        s.rep = Math.max(1, s.rep - 1);
        s.cash += 950;
      } else train(s, 5);
      break;
    case 2:
      if (!option) {
        if (!pay(s, 600)) return false;
        s.places = (s.places || 0) + 1;
      } else {
        let p = s.alumni.find(
          (p) =>
            s.season - p.year >= 15 && !s.staff.some((m) => m.name === p.name),
        );
        if (!p) return false;
        s.staff.push({
          role: "Coach",
          fee: 0,
          name: p.name,
          ability: p.skill,
          wage: p.skill,
        });
      }
      break;
    case 3:
      if (option) s.rep += 4;
      else s.cash += 1800;
      break;
    case 4:
      if (option) train(s, 8);
      else s.targets.push(player(s, (s.climate + 1) % 4));
      break;
    case 5:
      if (!option) s.cash += 1500;
      else {
        if (!pay(s, 400)) return false;
        s.rep += 5;
      }
      break;
    case 6:
      if (!option) {
        if (!pay(s, 500)) return false;
        train(s, 9);
      } else s.cash += 700;
      break;
  }
  log(s, details[0] + " · " + details[option + 2]);
  delete s.invite;
  return true;
}
