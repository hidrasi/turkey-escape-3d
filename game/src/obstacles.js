// Gobble Escape — track generation and collisions.
// Pure logic: obstacle layouts are plain data, and the collision tests are
// plain functions, so the Node logic tests can import this file directly.
// The 3D builders in farmyard.js turn these records into meshes.
import { SEGMENT_LENGTH, TRACK_HALF_WIDTH, TURKEY_RADIUS, stageAt } from './config.js';
import { mulberry32, randomRange, weightedPick } from './random.js';

// An obstacle record: { type, x, z, width, height, phase }.
//   fence  — jump it: safe while the turkey is airborne above 0.9 m.
//   hay    — a bale to run around: any overlap while on the ground is a hit.
//   oven   — a hot iron oven to run around, with a heat zone around it.
//   knife  — a blade swinging across the track; its x sweeps with time.
//   puddle — mud: no damage, but the turkey wades slowly through it.
export const OBSTACLE_WIDTHS = { fence: 3.4, hay: 2.2, oven: 3.0, knife: 1.2, puddle: 4.0 };
export const OBSTACLE_HEIGHTS = { fence: 1.15, hay: 1.9, oven: 2.2, knife: 3.3, puddle: 0.1 };

// Generate one 40 m segment of track starting at zStart (negative = forward).
// Returns { obstacles, pickups, decor } with decor entries { kind, x, z, scale }.
export function generateSegment(seed, segmentIndex, zStart) {
  const rng = mulberry32(seed + segmentIndex * 7919);
  const stageInfo = stageAt(-zStart);
  const stage = stageInfo.stage;
  const obstacles = [];
  const pickups = [];
  const decor = [];

  // Obstacles spaced by the stage's density, never in the first 30 m.
  const firstZ = zStart - 8;
  let z = firstZ;
  while (z > zStart - SEGMENT_LENGTH + 4) {
    if (-z > 30) {
      const type = weightedPick(rng, stage.mix);
      const width = OBSTACLE_WIDTHS[type];
      const x = randomRange(rng, -TRACK_HALF_WIDTH + width / 2 + 0.4, TRACK_HALF_WIDTH - width / 2 - 0.4);
      obstacles.push({
        type,
        x,
        z,
        width,
        height: OBSTACLE_HEIGHTS[type],
        phase: rng() * Math.PI * 2,
      });
    }
    z -= stage.obstacleSpacing * randomRange(rng, 0.8, 1.25);
  }

  // Corn pickups: short lines of three, placed where the track is clear.
  const cornCount = Math.max(1, Math.floor(SEGMENT_LENGTH / stage.cornEvery));
  for (let i = 0; i < cornCount; i++) {
    const cz = zStart - randomRange(rng, 6, SEGMENT_LENGTH - 6);
    const cx = randomRange(rng, -TRACK_HALF_WIDTH + 1.5, TRACK_HALF_WIDTH - 1.5);
    for (let k = 0; k < 3; k++) {
      pickups.push({ x: cx, z: cz - k * 2.2, taken: false });
    }
  }

  // Decoration at the track edges: trees, scarecrows, hay stacks.
  const decorCount = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < decorCount; i++) {
    const side = rng() > 0.5 ? 1 : -1;
    decor.push({
      kind: weightedPick(rng, { tree: 0.6, scarecrow: 0.2, haystack: 0.2 }),
      x: side * randomRange(rng, 9.5, 26),
      z: zStart - randomRange(rng, 2, SEGMENT_LENGTH - 2),
      scale: randomRange(rng, 0.8, 1.5),
    });
  }

  return { obstacles, pickups, decor };
}

// The knife blade sweeps across the track: its x at a given time.
export function knifeBladeX(obstacle, time) {
  return obstacle.x + Math.sin(time * 1.6 + obstacle.phase) * 2.6;
}

// Is the turkey (at x, z, height y) hitting this obstacle right now?
// Returns 'hit' | 'slow' | null.
export function testObstacleCollision(obstacle, turkeyX, turkeyZ, turkeyY, turkeyRadius, time) {
  const dz = Math.abs(turkeyZ - obstacle.z);
  if (dz > 0.9) return null;
  if (obstacle.type === 'fence') {
    // A fence is cleared by jumping over it.
    if (turkeyY > 0.95) return null;
    if (Math.abs(turkeyX - obstacle.x) < obstacle.width / 2 + turkeyRadius) return 'hit';
    return null;
  }
  if (obstacle.type === 'knife') {
    const bladeX = knifeBladeX(obstacle, time);
    if (Math.abs(turkeyX - bladeX) < 0.85 && turkeyY < 2.4) return 'hit';
    return null;
  }
  if (obstacle.type === 'puddle') {
    if (Math.abs(turkeyX - obstacle.x) < obstacle.width / 2 + turkeyRadius * 0.5) return 'slow';
    return null;
  }
  // hay and oven: solid blocks.
  if (Math.abs(turkeyX - obstacle.x) < obstacle.width / 2 + turkeyRadius) return 'hit';
  return null;
}

// Is the turkey close enough to grab this corn?
export function testCornPickup(corn, turkeyX, turkeyZ) {
  if (corn.taken) return false;
  return Math.abs(turkeyZ - corn.z) < 1.1 && Math.abs(turkeyX - corn.x) < 1.1;
}

// Find the nearest obstacle ahead of the turkey within lookAhead metres.
export function nearestObstacleAhead(obstacles, turkeyZ, lookAhead) {
  let best = null;
  let bestDist = Infinity;
  for (const obstacle of obstacles) {
    const dist = turkeyZ - obstacle.z; // z decreases forward, so ahead is positive
    if (dist > 0 && dist < lookAhead && dist < bestDist) {
      best = obstacle;
      bestDist = dist;
    }
  }
  return best ? { obstacle: best, distance: bestDist } : null;
}
