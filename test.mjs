import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const source = ["season.js", "game.js"]
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
let data = null;
function load() {
  const el = { open: false, close() {}, showModal() {} };
  const sandbox = vm.createContext({
    document: { querySelector: () => el },
    window: { scrollTo() {} },
    localStorage: { getItem: () => data, setItem: (k, v) => (data = v) },
    location: { protocol: "file:" },
    campus: () => "",
  });
  vm.runInContext(source, sandbox);
  return (text) => vm.runInContext(text, sandbox);
}
let run = load();
let initial = run("currentCard()");
run = load();
assert.equal(run("currentCard()"), initial);
run("chooseEvent(1);fastForward()");
assert.ok(run("currentCard()"));
const previous = [];
for (let n = 0; n < 100; n++) {
  const year = run("s.season");
  assert.equal(run("new Set(s.draw.fixtures.map(f=>f.team)).size"), 12);
  if (n > 0) {
    const cards = run("Object.values(s.draw.cards)");
    assert.equal(cards.length, 4);
    assert.equal(new Set(cards).size, 4);
    for (let card of cards) assert(!previous.flat().includes(card));
    previous.unshift(cards);
    previous.splice(2);
  }
  while (run("s.season") === year) {
    if (run("currentCard()"))
      run("chooseEvent(options()[2][3]?1:Math.floor(Math.random()*2))");
    run("play(true)");
    assert.ok(run("s.cash>=0&&s.squad.length>=7&&s.squad.length<=12"));
  }
}
assert.equal(run("s.history.length"), 1200);
assert.ok(run("s.legends.length>0"));
run('s=fresh();initSeason();s.draw.cards={};deal("Test","goals",4,530)');
assert.equal(run('settle({team:"external",a:2,b:0},3)'), 0);
assert.equal(run('settle({team:"external",a:2,b:0},3)'), 530);
assert.equal(run("s.draw.contract"), null);
console.log(
  "100 seasons, 1200 matches, event cooldowns, persistence, fast-forward and contract payout passed",
);
