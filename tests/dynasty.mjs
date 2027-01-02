import assert from "node:assert/strict";
import * as c from "../world/career.js";
let g = c.start();
assert(c.build(g));
assert.equal(g.s.buildings.length, 7);
assert.equal(g.s.finances.balance, 500);
assert(!c.build(g));
for (let i = 0; i < 12; i++) {
  if (c.chapter(g)) c.decide(g, 0);
  c.next(g);
  g = JSON.parse(JSON.stringify(g));
}
assert.equal(g.legacy, "Community");
assert.equal(g.chapter, 7);
assert.equal(g.s.buildings[0].type, "stadium");
assert.equal(g.s.sites[0].stage, 5);
assert(g.result);
assert(c.build(g));
assert(!c.cheat(g, "unknown"));
for (let code of Object.keys(c.codes)) assert(c.cheat(g, code));
assert.equal(g.level, 5);
assert.equal(g.s.players[0].currentAbility, 200);
assert.equal(g.s.manager.licenseName, "Pro License");
c.next(g);
assert.equal(g.s.academy.capacity, 76);
let alt = c.start();
c.build(alt);
for (let i = 0; i < 12; i++) {
  if (c.chapter(alt)) c.decide(alt, 1);
  c.next(alt);
}
assert.equal(alt.legacy, "Champions");
assert.equal(alt.sponsor, 1500);
console.log(
  "Dynasty campus, story branches, weekly save roundtrip and cheats passed",
);
