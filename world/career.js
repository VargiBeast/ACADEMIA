import {
  createSimulation,
  advanceTime,
  createPlayer,
  simulateMatch,
  COACHING_LICENSES,
} from "../simulation/index.js";
export const plans = [
  { name: "Founders Park", seats: 2500, cost: 0, gate: 1800 },
  { name: "Regional Centre", seats: 8000, cost: 12000, gate: 4200 },
  { name: "Nordic Arena", seats: 20000, cost: 45000, gate: 12000 },
  { name: "International Campus", seats: 45000, cost: 165000, gate: 36000 },
  { name: "Dynasty Stadium", seats: 80000, cost: 600000, gate: 90000 },
];
export function start() {
  let s = createSimulation({
    startingBalance: 500,
    seed: Math.floor(Math.random() * 1e8),
  });
  return {
    s,
    level: 0,
    week: 0,
    chapter: 0,
    trust: 0,
    log: [],
    flags: {},
    hero: s.players[0].name,
    serial: 0,
  };
}
export function record(g, text) {
  g.log.unshift({ date: g.s.date, text });
  g.log.length = Math.min(g.log.length, 120);
}
export function charge(g, n) {
  if (g.flags.OILMONEY) return true;
  if (n > g.s.finances.balance) return false;
  g.s.finances.balance -= n;
  return true;
}
export function build(g, level = g.level + 1, free = false) {
  let p = plans[level - 1];
  if (!p || level <= g.level || (!free && !charge(g, p.cost))) return false;
  g.level = level;
  let s = g.s,
    site = s.sites[0];
  s.buildings = [
    "Stadium",
    "Training pitch",
    "Medical centre",
    "Residence",
    "Academy",
    "Performance gym",
    "Parking",
  ].map((name, i) => ({
    id: "park_" + i,
    type: [
      "stadium",
      "grass_pitch",
      "medical",
      "dormitory",
      "school",
      "gym",
      "parking",
    ][i],
    name,
    level,
    maintenanceWeekly: 45 * level,
    condition: 100,
  }));
  for (let k in s.facilities) s.facilities[k] = level * 20;
  Object.assign(s.academy, { stage: level * 5, capacity: 16 + level * 12 });
  Object.assign(site, {
    ...s.academy,
    buildings: s.buildings,
    facilities: s.facilities,
  });
  record(
    g,
    p.name + " opened with " + p.seats.toLocaleString("en") + " seats.",
  );
  return true;
}
export function recruit(g, ability = 60, potential = 160) {
  let p = createPlayer({
    seed: g.s.seed + ++g.serial * 1741,
    id: "trial_" + g.serial,
    age: 14,
  });
  p.siteId = g.s.activeSiteId;
  p.currentAbility = ability;
  p.hidden.potentialAbility = potential;
  g.s.players.push(p);
  return p;
}
export function fixture(g) {
  if (g.played === g.week) return;
  let m = simulateMatch(g.s, {
    teamSize: 7,
    seed: g.s.seed + g.week * 1081,
    detailed: true,
  });
  let { home, away } = m.score;
  g.played = g.week;
  g.result = { home, away, opponent: m.awayTeam.name };
  let reward = home > away ? 2500 : home === away ? 900 : 250;
  g.s.finances.balance += reward;
  record(
    g,
    "Academia " +
      home +
      " – " +
      away +
      " " +
      m.awayTeam.name +
      " · €" +
      reward +
      " match fees",
  );
  return g.result;
}
export function next(g) {
  if (!g.level) return;
  let s = advanceTime(g.s, "week");
  g.s = s;
  g.week++;
  let gate = plans[g.level - 1].gate + (g.sponsor || 0) + g.trust * 120;
  s.finances.balance += gate;
  if (g.flags.OILMONEY) s.finances.balance = Math.max(s.finances.balance, 1e9);
  for (let p of s.players) {
    if (g.flags.NOINJURIES) p.status.injuredDays = 0;
    if (g.flags.FASTLEARNER)
      p.currentAbility = Math.min(
        p.hidden.potentialAbility,
        p.currentAbility + 4,
      );
  }
  if (g.legacy === "Community" && g.week % 52 === 0) recruit(g, 120, 195);
  if (g.week % 4 === 0 && s.players.length < s.academy.capacity) {
    let p = recruit(
      g,
      55 + g.level * 6,
      Math.min(200, 135 + g.trust * 6 + g.level * 6),
    );
    record(g, p.name + " joined from the local trials.");
  }
  return gate;
}
export function chapter(g) {
  let hero = g.hero;
  function choice(label, effect, act) {
    return { label, effect, act };
  }
  let trust = () => g.trust++,
    cash = (n) => (g.s.finances.balance += n);
  const arcs = [
    [
      0,
      "The spare key",
      hero +
        " is still outside the gate at dusk. “The kids from my street used to play here. Can they still come on Fridays?” The council wants that slot for a paying tenant.",
      choice("Give the team a key", "+1 trust · €120 more each week", trust),
      choice("Rent the pitch", "€2,500 now", () => cash(2500)),
    ],
    [
      1,
      "A name above the gate",
      g.trust
        ? "Friday training drew a crowd. A shipping company wants its logo above the entrance."
        : "The council tenant brought a sponsor. They want exclusive naming rights for the ground.",
      choice("Sign the deal", "+€850 every week", () => (g.sponsor = 850)),
      choice("Let the kids name it", "+1 trust · a new local prospect", () => {
        trust();
        g.prodigy = recruit(g, 88, 180).name;
      }),
    ],
    [
      2,
      "The captain’s note",
      (g.prodigy || hero) +
        " has slipped a note under your office door. “Their scouts are coming. Can we press high for once?” The next result will decide who funds your tour.",
      choice("Back the players", "Attack · play the showcase", () =>
        showcase("attack"),
      ),
      choice("Protect the back line", "Defend · play the showcase", () =>
        showcase("defend"),
      ),
    ],
    [
      3,
      "The morning paper",
      g.cupWin
        ? "“Trondheim stuns the visitors.” The prize cheque is on your desk. Your captain wants the squad to decide how to spend it."
        : "After a tough showcase, " +
          hero +
          " stayed to collect the cones. A supporter has offered to fund a second chance.",
      choice("Set up a scholarship", "+1 trust · sign an elite youth", () => {
        trust();
        recruit(g, 106, 191);
      }),
      choice(
        "Save for expansion",
        g.cupWin ? "€8,000 grant" : "€3,000 grant",
        () => cash(g.cupWin ? 8000 : 3000),
      ),
    ],
    [
      5,
      "The ferry ticket",
      hero +
        " has an invitation to train overseas. The ferry leaves tomorrow. “If I go, will there still be a place here for me?”",
      choice("Guarantee a return", "+1 trust · future mentor", () => {
        trust();
        g.promise = true;
      }),
      choice("Ask for a scouting deal", "Two new prospects", () => {
        recruit(g, 84);
        recruit(g, 78);
      }),
    ],
    [
      8,
      "Homecoming",
      g.promise
        ? hero +
          " walks out of the arrivals hall with a folder full of drills. You kept your word. Now the whole squad can learn them."
        : "Two young trialists are waiting at the ferry terminal with a letter from " +
          hero +
          ". “Give them the chance you gave me.”",
      choice("Open a summer school", "+1 trust · squad gains ability", () => {
        trust();
        for (let p of g.s.players)
          p.currentAbility = Math.min(
            p.hidden.potentialAbility,
            p.currentAbility + (g.promise ? 8 : 4),
          );
      }),
      choice("Host a benefit match", "€1,000 per trust point plus €4,000", () =>
        cash(4000 + 1000 * g.trust),
      ),
    ],
    [
      10,
      "Under the floodlights",
      (g.trust >= 3
        ? "The terraces are full of families from Friday football."
        : "The new investors take their seats in the directors’ box.") +
        " Years from now, what should people remember about this first team?",
      choice(
        "A home for everyone",
        "Found a yearly youth intake",
        () => (g.legacy = "Community"),
      ),
      choice("A place to win", "Secure +€1,500 weekly backing", () => {
        g.legacy = "Champions";
        g.sponsor = (g.sponsor || 0) + 1500;
      }),
    ],
  ];
  function showcase(mentality) {
    g.s.settings.tactics.mentality = mentality;
    let m = fixture(g);
    g.cupWin = m.home > m.away;
  }
  return arcs[g.chapter];
}
export function decide(g, i) {
  let a = chapter(g);
  if (!g.level || !a || g.week < a[0]) return;
  let c = a[3 + i];
  c.act();
  record(g, a[1] + " — " + c.label + " · " + c.effect);
  g.chapter++;
}
export const codes = {
  BILLIONAIRE: "Add €1 billion",
  OILMONEY: "Unlimited budget",
  WONDERKID: "Recruit an elite prospect",
  GENERATIONAL: "Recruit a 200 potential player",
  GOLDENGENERATION: "Sign five elite players",
  CRYSTALBALL: "See hidden potential",
  MAXFACILITIES: "Build the final campus",
  INSTANTBUILD: "Free next campus",
  SUPERCOACH: "Max coaching skill",
  ALLLICENSES: "Earn the Pro License",
  NOINJURIES: "Heal the squad each week",
  FASTLEARNER: "Extra weekly growth",
  WORLDCLASS: "Max first squad player",
  GODMODE: "Max campus, funds, coaching and growth",
};
export function cheat(g, key) {
  if (!Object.hasOwn(codes, key)) return false;
  let s = g.s;
  switch (key) {
    case "BILLIONAIRE":
      s.finances.balance += 1e9;
      break;
    case "MAXFACILITIES":
      build(g, plans.length, true);
      break;
    case "INSTANTBUILD":
      build(g, g.level + 1, true);
      break;
    case "SUPERCOACH":
      s.manager.coachingAbility = 100;
      break;
    case "ALLLICENSES":
      s.manager.licenseLevel = COACHING_LICENSES.at(-1).level;
      s.manager.licenseName = COACHING_LICENSES.at(-1).name;
      break;
    case "GENERATIONAL":
      recruit(g, 155, 200);
      break;
    case "WONDERKID":
      recruit(g, 132, 191);
      break;
    case "GOLDENGENERATION":
      for (let i = 0; i < 5; i++) recruit(g, 126 + i, 189 + i);
      break;
    case "WORLDCLASS": {
      let p = s.players[0] || recruit(g);
      p.currentAbility = p.hidden.potentialAbility = 200;
      break;
    }
    case "GODMODE":
      for (let c of [
        "MAXFACILITIES",
        "SUPERCOACH",
        "ALLLICENSES",
        "OILMONEY",
        "CRYSTALBALL",
        "FASTLEARNER",
        "NOINJURIES",
      ])
        if (!g.flags[c]) cheat(g, c);
      break;
    default:
      g.flags[key] = !g.flags[key];
      if (key === "OILMONEY" && g.flags[key])
        s.finances.balance = Math.max(1e9, s.finances.balance);
  }
  record(
    g,
    key +
      (key in g.flags ? (g.flags[key] ? " enabled" : " disabled") : " applied"),
  );
  return true;
}
