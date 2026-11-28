// Gobble Escape — deterministic seeded random numbers.
// The track layout is generated from a seed so a screenshot pose or an
// autopilot run can be replayed exactly. Pure: no THREE dependency.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// Pick a key from a weighted mix object like { fence: 0.45, hay: 0.3 }.
export function weightedPick(rng, mix) {
  let total = 0;
  for (const key of Object.keys(mix)) total += mix[key];
  let roll = rng() * total;
  for (const key of Object.keys(mix)) {
    roll -= mix[key];
    if (roll <= 0) return key;
  }
  return Object.keys(mix)[0];
}
