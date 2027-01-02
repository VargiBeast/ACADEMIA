export const key = "academia.free";
export function migrate(g) {
  if (g.version === 1) {
    g.low = false;
    g.version = 2;
  }
  if (g.version !== 2 || !g.sites?.[g.active])
    throw Error("Unknown save format");
  return g;
}
export function restore() {
  let data = localStorage.getItem(key);
  return data ? migrate(JSON.parse(data)) : null;
}
export function save(g) {
  localStorage.setItem(key, JSON.stringify(g));
}
