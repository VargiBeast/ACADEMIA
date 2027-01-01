// State contains plain data only. Closing a dialog or refreshing never redraws a choice.
const clubs = [
  "Fjord FC",
  "Viking Bay",
  "Northside",
  "Polar Athletic",
  "Harbor Town",
  "Forest United",
  "Sundvik",
  "Glacier 04",
  "Ironbridge",
  "Vale Juniors",
  "Seabird Athletic",
  "Aurora FC",
  "Westport",
  "Bergstrand",
  "Coastal Stars",
  "Granit",
  "Royal Pines",
  "Frostheim",
  "Alta Heights",
  "Midnight Sun",
  "Linden",
  "Storm FK",
  "Blue Peak",
  "Old Quay",
];
const styles = [
  ["High press", "Defend", "Sit deep and break behind their press."],
  ["Low block", "Attack", "Push forward to stretch their back line."],
  ["Counterattack", "Balanced", "Keep cover behind the ball."],
];
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    let j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const targets = [
  ["Keep three clean sheets", 3, (h) => h.b === 0],
  ["Score 18 goals", 18, (h) => h.a],
  ["Win five matches", 5, (h) => h.a > h.b],
  ["Go unbeaten eight times", 8, (h) => h.a >= h.b],
  ["Win three times by two or more goals", 3, (h) => h.a - h.b >= 2],
];
function initSeason() {
  if (s.draw?.year === s.season) return;
  s.rival ??= clubs[rand(clubs.length)];
  const played = s.history
    .filter((h) => h.season === s.season)
    .map((h) => h.team);
  const pool = shuffle(
    clubs.filter((k) => !played.includes(k) && k !== s.rival),
  );
  if (!played.includes(s.rival))
    pool.splice(rand(12 - played.length), 0, s.rival);
  const base =
    43 +
    Math.min(24, Math.round((s.season - 1) * 2)) +
    Math.min(12, s.seasons.filter((v) => v.won).length * 2);
  const fixtures = [...played.reverse(), ...pool]
    .slice(0, 12)
    .map((team) => ({ team, style: rand(3), power: base + rand(15) - 7 }));
  const goal = shuffle(
    targets.map((_, i) => i).filter((i) => i !== s.draw?.goal),
  )[0];
  const available = shuffle(
    Object.keys(events).filter((k) => !s.recentEvents?.includes(k)),
  );
  let weeks = [rand(2), 3 + rand(2), 6 + rand(2), 9 + rand(2)].filter(
    (w) => w >= s.week,
  );
  if (s.week === 0 && s.season === 1) weeks[0] = 0;
  const cards = {};
  for (const w of weeks) cards[w] = available.pop();
  s.recentEvents = [...Object.values(cards), ...(s.recentEvents || [])].slice(
    0,
    8,
  );
  s.draw = {
    year: s.season,
    fixtures,
    goal,
    cards,
    boosts: [],
    contract: null,
  };
}
const fixtureNow = () => s.draw.fixtures[s.week],
  opp = () => fixtureNow().team,
  oppPower = () => fixtureNow().power;
const currentCard = () => s.draw.cards[s.week];
function targetProgress() {
  return s.history
    .filter((h) => h.season === s.season)
    .reduce((sum, h) => sum + Number(targets[s.draw.goal][2](h)), 0);
}
function targetText() {
  const [label, goal] = targets[s.draw.goal],
    done = targetProgress();
  return (
    '<div class="box goal"><div class=row><b>' +
    label +
    "</b><span class=green>" +
    Math.min(done, goal) +
    " / " +
    goal +
    '</span></div><progress max="' +
    goal +
    '" value="' +
    done +
    '"></progress><small>Season objective · €750 at season end</small></div>'
  );
}
function drawList() {
  box(
    "Season calendar",
    s.draw.fixtures
      .map((f, i) => {
        const played = s.history.find(
          (h) => h.week === i + 1 && h.season === s.season,
        );
        return (
          '<div class="row entry"><div><b class="' +
          (i === s.week ? "green" : "") +
          '">' +
          (i + 1) +
          " · " +
          f.team +
          (f.team === s.rival ? " ★" : "") +
          "</b><small>" +
          styles[f.style][0] +
          " · " +
          f.power +
          "</small></div>" +
          (played ? played.a + " – " + played.b : i === s.week ? "Next" : "") +
          "</div>"
        );
      })
      .join("") + "<p>★ Rival · Beat them for a €250 derby bonus.</p>",
  );
}
function boost(label, weeks, power = 0, xp = 0, income = 0) {
  s.draw.boosts.push({ label, weeks, power, xp, income });
}
function buffs() {
  return (
    s.draw.boosts
      .map(
        (v) =>
          '<div class="row perk"><span>' +
          esc(v.label) +
          "</span><small>" +
          v.weeks +
          " left</small></div>",
      )
      .join("") +
    (s.draw.contract
      ? "<p>" +
        s.draw.contract.title +
        " · " +
        s.draw.contract.progress +
        " / " +
        s.draw.contract.need +
        " · " +
        s.draw.contract.weeks +
        " games left</p>"
      : "")
  );
}
function deal(title, stat, need, reward) {
  s.draw.contract = { title, stat, progress: 0, weeks: 2, need, reward };
}
function improve(p, n) {
  p.ovr = Math.min(p.pot, p.ovr + n);
}
const events = {
  sponsor: () => [
    "The first shirt deal",
    "A local shop wants its name on your shirts. Take their guaranteed fee or back the team to score.",
    ["Sign now", "€180 today", () => (s.cash += 180)],
    [
      "Negotiate a bonus",
      "€530 if you score 4 goals over two games",
      () => deal("Shirt sponsor", "goals", 4, 530),
    ],
  ],
  scout: () => [
    "A player without a club",
    "A young keeper arrives after training. You can fund a trial or invite the team to work on finishing.",
    [
      "Offer a scholarship",
      "€100 · Add a 13-year-old keeper rated 49 with high potential",
      () => {
        s.cash -= 100;
        s.squad.push({ ...player(0), age: 13, ovr: 49, pot: 85 + rand(12) });
      },
      s.cash < 100 || s.squad.length >= 12,
    ],
    [
      "Run a finishing clinic",
      "+4 match rating for two games",
      () => boost("Finishing clinic", 2, 4),
    ],
  ],
  storm: () => [
    "The pitch is flooded",
    "Rain has washed out the training session. The local school has one indoor slot left.",
    [
      "Rent the hall",
      "€90 · +45 squad XP per week for two weeks",
      () => {
        s.cash -= 90;
        boost("Indoor sessions", 2, 0, 45);
      },
      s.cash < 90,
    ],
    [
      "Give everyone a break",
      "+6 match rating and −20 training XP this week",
      () => boost("Fresh legs", 1, 6, -20),
    ],
  ],
  captain: (p) => [
    "The armband",
    p.name + " wants to lead the team out against " + opp() + ".",
    [
      "Trust the youngster",
      "+2 player rating up to potential · −3 team rating this week",
      () => {
        improve(p, 2);
        boost("Captain debut", 1, -3);
      },
    ],
    [
      "Stick with experience",
      "+3 team rating for two games",
      () => boost("Senior leadership", 2, 3),
    ],
  ],
  derby: () => [
    "The scout in the stands",
    "A visiting coach offers to exchange analysis before the " +
      opp() +
      " match.",
    [
      "Exchange reports",
      "+8 match rating today",
      () => boost("Video analysis", 1, 8),
    ],
    [
      "Study academy methods",
      "+23 squad XP over each of three weeks",
      () => boost("Coaching exchange", 3, 0, 23),
    ],
  ],
  festival: () => [
    "Community day",
    "The city wants to host a football festival on your grounds.",
    [
      "Invite the whole town",
      "€330 today · −5 match rating this week",
      () => {
        s.cash += 330;
        boost("Festival fatigue", 1, -5);
      },
    ],
    [
      "Run small workshops",
      "+25 weekly squad XP for two weeks",
      () => boost("Skills festival", 2, 0, 25),
    ],
  ],
  defence: () => [
    "Protect the net",
    "A former goalkeeper offers a challenge. Can the team shut out an opponent?",
    [
      "Take the challenge",
      "€360 for one clean sheet in the next two games",
      () => deal("Clean sheet challenge", "clean", 1, 360),
    ],
    [
      "Take the coaching",
      "+5 match rating this week",
      () => boost("Keeper coaching", 1, 5),
    ],
  ],
  study: (p) => [
    "Exam week",
    p.name +
      " has a school deadline. Choose how the staff will support the squad.",
    [
      "Hire a tutor",
      "€80 · Raise this player’s potential ceiling by 3, up to 100",
      () => {
        s.cash -= 80;
        p.pot = Math.min(100, p.pot + 3);
      },
      s.cash < 80,
    ],
    [
      "Offer study leave",
      "−15 XP and +4 match rating this week",
      () => boost("Study leave", 1, 4, -15),
    ],
  ],
  shop: () => [
    "A new kit line",
    "Parents want replica shirts. A supplier offers two payment plans.",
    [
      "Weekly royalties",
      "€105 per game for two games",
      () => boost("Kit royalties", 2, 0, 0, 105),
    ],
    [
      "Results bonus",
      "€450 for 4 points over two games",
      () => deal("Kit bonus", "points", 4, 450),
    ],
  ],
  press: () => [
    "The local paper",
    "A reporter asks for a prediction before you play " + opp() + ".",
    [
      "Promise a win",
      "Win either of the next two games for €290",
      () => deal("Victory pledge", "wins", 1, 290),
    ],
    [
      "Talk up the team",
      "+3 match rating and +12 XP this week",
      () => boost("Positive press", 1, 3, 12),
    ],
  ],
  mentor: (p) => [
    "A specialist calls",
    (s.coach !== null ? s.legends[s.coach].name : "A visiting coach") +
      " offers a private lesson to " +
      p.name +
      ".",
    [
      "One-to-one lesson",
      "+3 player rating up to potential",
      () => improve(p, 3),
    ],
    [
      "Share the session",
      "+35 squad XP this week",
      () => boost("Shared lesson", 1, 0, 35),
    ],
  ],
  bus: () => [
    "A long away trip",
    "The team is heading to " +
      opp() +
      ". There is a faster train, but the tickets cost extra.",
    [
      "Book the express",
      "€75 · +9 match rating today",
      () => {
        s.cash -= 75;
        boost("Express train", 1, 9);
      },
      s.cash < 75,
    ],
    ["Take the bus", "€60 travel rebate today", () => (s.cash += 60)],
  ],
  alumni: () => [
    "The old guard",
    "A veteran side offers a friendly before the cup fixture.",
    [
      "Play the veterans",
      "+65 squad XP · −4 match rating today",
      () => boost("Veterans friendly", 1, -4, 65),
    ],
    [
      "Invite a speaker",
      "+4 match rating for two weeks",
      () => boost("Guest speaker", 2, 4),
    ],
  ],
  boots: (p) => [
    "Equipment grant",
    "A sports charity has sent a voucher. " +
      p.name +
      " needs boots, but the team could also use new training equipment.",
    [
      "Fit new boots",
      "Raise player potential by 2 and rating by 1, capped at 100",
      () => {
        p.pot = Math.min(100, p.pot + 2);
        improve(p, 1);
      },
    ],
    [
      "Buy equipment",
      "+18 squad XP per week for two weeks",
      () => boost("New equipment", 2, 0, 18),
    ],
  ],
};
function options() {
  return events[currentCard()](s.squad[s.focus]);
}
function decision() {
  const [title, intro, ...items] = options();
  box(
    title,
    "<p>" +
      esc(intro) +
      "</p>" +
      items
        .map(
          ([name, detail, , locked], i) =>
            '<button class="wide option" ' +
            (locked ? "disabled" : "") +
            ' onclick="chooseEvent(' +
            i +
            ')">' +
            name +
            "<small>" +
            detail +
            "</small></button>",
        )
        .join(""),
  );
}
function chooseEvent(i) {
  if (!currentCard()) return;
  let [title, , ...items] = options();
  if (items[i][3]) return;
  items[i][2]();
  s.draw.lastChoice = title + " · " + items[i][0];
  delete s.draw.cards[s.week];
  show(0);
}
function settle(h, pts) {
  let extra = 0,
    notes = [];
  if (h.team === s.rival && pts === 3) {
    extra += 250;
    notes.push("Derby win +€250");
  }
  const c = s.draw.contract;
  if (c) {
    c.progress += {
      wins: Number(pts === 3),
      clean: Number(!h.b),
      goals: h.a,
      points: pts,
    }[c.stat];
    c.weeks--;
    if (c.progress >= c.need) {
      extra += c.reward;
      notes.push(c.title + " +" + money(c.reward));
      s.draw.contract = null;
    } else if (!c.weeks) {
      notes.push(c.title + " missed");
      s.draw.contract = null;
    }
  }
  for (let v of s.draw.boosts) {
    extra += v.income;
    v.weeks--;
  }
  s.draw.boosts = s.draw.boosts.filter((v) => v.weeks > 0);
  h.notes = notes;
  h.choice = s.draw.lastChoice;
  delete s.draw.lastChoice;
  return extra;
}
function fastForward() {
  if (currentCard()) return decision();
  let start = s.season,
    results = [];
  do {
    play(true);
    results.push(s.history[0]);
  } while (s.season === start && !currentCard() && s.week < 11);
  show(0);
  box(
    "Match roundup",
    results
      .map(
        (h) =>
          '<div class="row entry"><b>' +
          h.team +
          "</b><b class=green>" +
          h.a +
          " – " +
          h.b +
          "</b></div><small>" +
          h.notes.join(" · ") +
          "</small>",
      )
      .join("") +
      (results.at(-1).recap || "") +
      (currentCard()
        ? btn("Next decision", "decision()", "primary wide")
        : btn("Continue", "modal.close()", "primary wide")),
  );
}
