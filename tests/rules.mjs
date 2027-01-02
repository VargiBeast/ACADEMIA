import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../core/game.js";
import * as L from "../core/land.js";
test("estate boundaries, plans and reversible charges", () => {
  let s = G.site(10);
  assert(!L.valid(s, L.piece("gym", 0, 0)));
  assert(!L.valid(s, L.piece("gym", 22, 0)));
  assert(L.expand(s, "1,0"));
  assert(L.valid(s, L.piece("gym", 22, 0)));
  for (let luxury of [false, true]) {
    s.cash = 1e6;
    let arr = L.pro(luxury);
    assert(L.edit(s, arr, L.quote(s, arr)));
    assert(L.undo(s));
    assert.equal(s.cash, 1e6);
  }
});
test("100 seasons with deterministic replay", () => {
  let a = G.site(12),
    b = G.site(12);
  for (let i = 0; i < 1200; i++) {
    G.week(a);
    G.week(b);
  }
  assert.deepEqual(a, b);
  assert.equal(a.season, 101);
  assert(a.alumni.length > 50);
  assert(Number.isFinite(a.cash));
});
test("separate sites and scouting", () => {
  let g = G.fresh(22),
    s = g.sites[0];
  assert(G.scout(s, 2));
  G.week(s);
  G.week(s);
  assert.equal(s.targets.length, 4);
  s.cash = 16000;
  assert(G.openSite(g, "Oslo", "Norway", 0));
  assert.equal(s.cash, 1000);
  assert.equal(g.sites[1].cash, 3500);
});
test("starter includes affordable stadium", () => {
  let s = G.site(1);
  assert(L.edit(s, L.starter(), L.quote(s, L.starter())));
});
