// /simulation/rng.js
// Deterministic seeded PRNG (Mulberry32) with serializable state.
// Never uses Math.random() or wall-clock time.

export function normalizeSeed(seed) {
  if (typeof seed === "number" && Number.isFinite(seed)) {
    return (Math.imul(Math.floor(seed) | 0, 1) >>> 0) || 0x9e3779b9;
  }
  if (typeof seed === "string" && seed.length > 0) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h || 0x9e3779b9;
  }
  return 133742069;
}

export function createRng(seedOrState) {
  let state;
  let calls = 0;
  let rootSeed;

  if (seedOrState && typeof seedOrState === "object" && typeof seedOrState.state === "number") {
    rootSeed = normalizeSeed(seedOrState.seed ?? seedOrState.state);
    state = seedOrState.state >>> 0;
    calls = Number.isInteger(seedOrState.calls) ? seedOrState.calls : 0;
  } else {
    rootSeed = normalizeSeed(seedOrState);
    state = rootSeed >>> 0;
  }

  function next() {
    calls += 1;
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function float(min = 0, max = 1) {
    return min + next() * (max - min);
  }

  function int(min, max) {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    if (hi <= lo) return lo;
    return lo + Math.floor(next() * (hi - lo + 1));
  }

  function chance(prob) {
    if (prob <= 0) return false;
    if (prob >= 1) return true;
    return next() < prob;
  }

  function pick(list) {
    if (!list || list.length === 0) return undefined;
    return list[Math.floor(next() * list.length)];
  }

  function weightedPick(items, weightFn = (x) => x.weight) {
    if (!items || items.length === 0) return undefined;
    let total = 0;
    for (let i = 0; i < items.length; i++) total += Math.max(0, weightFn(items[i]));
    if (total <= 0) return items[0];
    let r = next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= Math.max(0, weightFn(items[i]));
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // Deterministic Box-Muller normal distribution
  function normal(mean = 0, std = 1) {
    const u1 = Math.max(1e-9, next());
    const u2 = next();
    const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z * std;
  }

  function snapshot() {
    return { seed: rootSeed, state: state >>> 0, calls };
  }

  function fork(salt = 1) {
    const mixed = (state ^ Math.imul(normalizeSeed(salt), 0x85ebca6b)) >>> 0;
    return createRng(mixed);
  }

  return {
    next,
    float,
    int,
    chance,
    pick,
    weightedPick,
    shuffle,
    normal,
    snapshot,
    fork,
  };
}

export function clamp(val, min, max) {
  const out = val < min ? min : val > max ? max : val;
  return Object.is(out, -0) ? 0 : out;
}

export function nextStableId(state, prefix) {
  if (!state._idCounters) state._idCounters = {};
  const n = (state._idCounters[prefix] || 0) + 1;
  state._idCounters[prefix] = n;
  return `${prefix}_${String(n).padStart(6, "0")}`;
}
