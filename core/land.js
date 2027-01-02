// Dimensions in two-metre cells. Centre coordinates use half cells for odd widths.
export const catalog = {
  dirt: ["Dirt pitch", 16, 10, 300, "train"],
  grass: ["Grass pitch", 16, 10, 1600, "train"],
  turf: ["Synthetic pitch", 14, 8, 3200, "train"],
  indoor: ["Indoor arena", 10, 8, 7800, "train"],
  shed: ["Equipment shed", 4, 3, 400, "train"],
  stadium: ["Stadium", 20, 14, 5500, "gate"],
  complex: ["Skyline complex", 22, 16, 75000, "gate"],
  school: ["Academy school", 6, 4, 2200, "capacity"],
  dorm: ["Residence", 5, 4, 3100, "capacity"],
  gym: ["Gym", 4, 4, 1400, "train"],
  clinic: ["Medical centre", 5, 4, 2400, "health"],
  analysis: ["Analysis lab", 4, 3, 3000, "skill"],
  reception: ["Reception", 4, 3, 850, "fans"],
  canteen: ["Canteen", 4, 3, 900, "health"],
  museum: ["Museum", 5, 4, 5100, "fans"],
  shop: ["Club store", 4, 3, 1700, "income"],
  parking: ["Car park", 5, 4, 700, "income"],
  plaza: ["Fan plaza", 6, 4, 1900, "fans"],
  statue: ["Bronze statue", 2, 2, 1200, "fans"],
  path: ["Walkway", 1, 1, 15, "fans"],
  tree: ["Oak", 1, 1, 65, "fans"],
  light: ["Floodlight", 1, 1, 240, "fans"],
  house: ["Coach villa", 5, 4, 9500, "fans"],
  helipad: ["Helipad", 5, 5, 12000, "fans"],
};
export const lot = 32;
export const piece = (type, x, z, r = 0, tier = 1) => ({ type, x, z, r, tier });
export function bounds(b) {
  let [, w, d] = catalog[b.type];
  if (b.r % 2) [w, d] = [d, w];
  return [b.x - w / 2, b.z - d / 2, b.x + w / 2, b.z + d / 2];
}
export function snap(b, x, z) {
  let [, w, d] = catalog[b.type];
  if (b.r % 2) [w, d] = [d, w];
  b.x = Math.round(x - w / 2) + w / 2;
  b.z = Math.round(z - d / 2) + d / 2;
  return b;
}
export const plot = (x, z) =>
  [Math.floor((x + 16) / lot), Math.floor((z + 16) / lot)].join(",");
export function valid(s, b, ignore = -1) {
  const [x, z, u, v] = bounds(b);
  if (![x, z, u, v].every(Number.isInteger)) return false;
  for (let i = x; i < u; i++)
    for (let j = z; j < v; j++) if (!s.land.includes(plot(i, j))) return false;
  return !s.pieces.some((p, i) => {
    if (i === ignore) return false;
    let [a, c, d, e] = bounds(p);
    return x < d && u > a && z < e && v > c;
  });
}
export function pro(luxury = false) {
  return [
    luxury ? piece("complex", 0, -7) : piece("stadium", 0, -7),
    piece("grass", -4, 9),
    piece("school", 9, 6),
    piece("gym", 9, 12),
    piece("reception", -13, -5.5),
    piece("clinic", 13.5, -6),
    piece("tree", -14.5, 12.5),
    piece("light", -13.5, 4.5),
    piece("light", 4.5, 4.5),
    ...Array.from({ length: 23 }, (_, i) => piece("path", i - 11.5, 2.5)),
  ];
}
export const price = (p) => (catalog[p.type][3] * p.tier * (p.tier + 1)) / 2;
export const refund = (p) => Math.floor(price(p) / 2);
export function quote(s, arr) {
  return (
    arr.reduce((t, p) => t + price(p), 0) -
    s.pieces.reduce((t, p) => t + refund(p), 0)
  );
}
export function edit(s, arr, cost) {
  const test = { land: s.land, pieces: [] };
  if (cost > s.cash || !arr.every((p) => valid(test, p) && test.pieces.push(p)))
    return false;
  s.undo = { pieces: s.pieces, cost };
  s.cash -= cost;
  s.pieces = arr;
  return true;
}
export function undo(s) {
  if (!s.undo || s.cash + s.undo.cost < 0) return false;
  s.cash += s.undo.cost;
  s.pieces = s.undo.pieces;
  s.undo = null;
  return true;
}
export function expand(s, key) {
  let [x, z] = key.split(",").map(Number);
  if (
    s.cash < 3500 ||
    s.land.includes(key) ||
    ![
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([i, j]) => s.land.includes([x + i, z + j].join(",")))
  )
    return false;
  s.cash -= 3500;
  s.land.push(key);
  return true;
}
export function starter() {
  return [
    piece("stadium", 0, -7),
    piece("dirt", -4, 9),
    piece("shed", -13, -4.5),
    piece("reception", 10, 7.5),
    piece("tree", 12.5, 10.5),
    piece("tree", 9.5, 10.5),
    ...Array.from({ length: 17 }, (_, i) => piece("path", i - 8.5, 2.5)),
  ];
}
