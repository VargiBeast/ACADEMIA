import { catalog } from "./land.js";
export const entries = {
  shed: "Shop",
  school: "Squad",
  gym: "Shop",
  clinic: "Shop",
  analysis: "Tactics",
  dorm: "Squad",
  reception: "Inbox",
  museum: "History",
  canteen: "Shop",
  shop: "Shop",
  house: "Finance",
  indoor: "League",
};
export function houseWalls(p) {
  const [, w, d] = catalog[p.type];
  return [
    [-w + 0.22, 0, 0.4, d * 2],
    [w - 0.22, 0, 0.4, d * 2],
    [0, -d + 0.2, w * 2, 0.4],
    [-(w + 1.4) / 2, d - 0.2, w - 1.4, 0.4],
    [(w + 1.4) / 2, d - 0.2, w - 1.4, 0.4],
    [-w + 1, 0, 1.2, 2.8],
    [w - 1, 0, 1.2, 2.8],
  ].map(([x, z, u, v]) => {
    const a = (p.r * Math.PI) / 2;
    const X = 2 * p.x + x * Math.cos(a) + z * Math.sin(a),
      Z = 2 * p.z - x * Math.sin(a) + z * Math.cos(a);
    if (p.r % 2) [u, v] = [v, u];
    return [X - u / 2, Z - v / 2, X + u / 2, Z + v / 2];
  });
}
// All dimensions are metres. Each wing uses a local x axis along its facade
// and z pointing away from the centre spot.
export const turn = (2 * Math.PI) / 5,
  slope = Math.tan(turn / 2);
export const wings = [
  ["Main atrium", "Inbox", "Reception"],
  ["Dressing room", "Squad", "Manage squad"],
  ["Performance lab", "Shop", "Training programmes"],
  ["Tactics suite", "Tactics", "Set tactics"],
  ["Trophy gallery", "History", "Records hall"],
];
export function local(x, z, i) {
  let a = turn * i;
  return [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
}
export function gate(i, d = 80) {
  return [Math.sin(turn * i) * d, Math.cos(turn * i) * d];
}
export function zone(x, z) {
  let wing = 0,
    depth = z,
    across = x;
  for (let i = 1; i < 5; i++) {
    let [u, v] = local(x, z, i);
    if (v > depth) {
      wing = i;
      depth = v;
      across = u;
    }
  }
  return { wing, depth, across: Math.abs(across) };
}
export function venueWalls(x, z, r = 0.32) {
  const { depth: d, across: u, wing } = zone(x, z);
  if (d > 149 - r) return true;
  if (d < 64 - r || d > 90 + r) return false;
  // A continuous tunnel through each wing, broadening into a staffed lobby.
  if (u > 3.8 - r && (d > 89 - r || d < 73 + r)) return true;
  if (u > 14 - r) return true;
  if (u > 10.6 - r && d > 74 - r && d < 88 + r) return true;
  if (wing === 0 && u > 5 - r && u < 9 + r && d > 79 - r && d < 81 + r)
    return true;
  if (wing > 0 && u > 5 - r && u < 9 + r && d > 76 - r && d < 86 + r)
    return true;
  return false;
}
export function location(x, z) {
  const { wing, depth, across } = zone(x, z);
  if (depth > 90) return ["Founders plaza", "Campus", "Campus map"];
  if (depth >= 73 && across < 14) return wings[wing];
  if (depth >= 64) return ["Players’ tunnel", "League", "Match centre"];
  if (Math.abs(x) < 34 && Math.abs(z) < 52.5)
    return ["First team pitch", "shoot", "Penalty practice"];
  return ["Touchline", "League", "Match centre"];
}
export function suiteWall(x, z, r = 0.32) {
  const a = Math.abs(x);
  return (
    a > 17.35 - r ||
    z < 64.3 + r ||
    z > 88 - r ||
    (a > 3.5 - r && a < 12.6 + r && z > 78 - r && z < 85.45 + r) ||
    (x < -3.5 + r && x > -14.65 - r && z > 67.5 - r && z < 74.5 + r) ||
    (x > 5 - r && x < 14 + r && z > 70 - r && z < 74.3 + r) ||
    (a > 14.5 - r && (Math.abs(z - 67) < 1 + r || Math.abs(z - 76) < 1 + r))
  );
}
export const penthousePrice = 250000;
export function buyHome(s) {
  if (s.assets.Penthouse || s.cash < penthousePrice) return false;
  s.cash -= penthousePrice;
  s.assets.Penthouse = true;
  return true;
}
// The residence can host one event each fixture week.
export function host(s, kind) {
  const key = s.season + "-" + s.week;
  if (
    !s.assets.Penthouse ||
    s.hostWeek === key ||
    !["sponsor", "mentor", "scout"].includes(kind)
  )
    return false;
  if (kind === "sponsor") s.cash += 1000 + 250 * s.trophies;
  if (kind === "mentor")
    for (let p of s.squad) if (!p.loan) p.skill = Math.min(p.max, p.skill + 1);
  if (kind === "scout") {
    if (!s.missions.length) return false;
    for (let m of s.missions) m.weeks = 1;
  }
  s.hostWeek = key;
  return true;
}
