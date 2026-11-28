// Gobble Escape — tuning constants and stage definitions.
// Pure data: no THREE dependency, so the logic tests can import this file in Node.
export const GAME_NAME = 'Gobble Escape';
export const GAME_SUBTITLE = 'A Thanksgiving Turkey Run';

// The track the turkey runs down. Forward is -Z; the turkey starts at z = 0.
export const TRACK_HALF_WIDTH = 7;
export const TURKEY_RADIUS = 0.55; // collision half-width of the turkey
export const GRAVITY = 26;
export const JUMP_VELOCITY = 10.5;
export const BASE_SPEED = 10; // metres per second
export const SPRINT_MULTIPLIER = 1.45;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN_PER_SECOND = 28;
export const STAMINA_REGEN_PER_SECOND = 30;
export const LATERAL_SPEED = 11; // metres per second across the track
export const MAX_HEARTS = 3;
export const GAP_START = 14; // metres between turkey and farmer at the start
export const GAP_MAX = 22;
export const GAP_CAUGHT = 0;
export const CORN_SCORE = 50;
export const CORN_GAP_BONUS = 1.2;
export const SPRINT_GAP_GAIN = 0.8; // metres of gap won per second of sprinting
export const HIT_GAP_PENALTY = 3.5;
export const STAGE_CLEAR_BONUS = 500;
export const SEGMENT_LENGTH = 40; // metres of track generated at a time

// Three stages, farmyard -> cornfield -> kitchen run. Each stage is harder:
// obstacles come closer together, the farmer closes the gap faster, and the
// mix shifts from jumpable fences toward ovens and swinging knives.
export const STAGES = [
  {
    name: 'Farmyard',
    length: 500,
    obstacleSpacing: 26,
    farmerClosing: 0.18, // metres of gap lost per second
    mix: { fence: 0.45, hay: 0.3, knife: 0.15, oven: 0.0, puddle: 0.1 },
    cornEvery: 34,
    sky: 0x2e1a4d,
    horizon: 0xe8734a,
    sun: 0xffb347,
    ground: 0x5d7a35,
    track: 0x9c7a4d,
    intro: 'Stage 1 — Farmyard: jump the fences, dodge the hay!',
  },
  {
    name: 'Cornfield',
    length: 600,
    obstacleSpacing: 21,
    farmerClosing: 0.26,
    mix: { fence: 0.3, hay: 0.3, knife: 0.25, oven: 0.05, puddle: 0.1 },
    cornEvery: 30,
    sky: 0x33182e,
    horizon: 0xd95f43,
    sun: 0xff8c42,
    ground: 0x6b7a2e,
    track: 0x8f6f42,
    intro: 'Stage 2 — Cornfield: the knives are out. Stay low, stay fast!',
  },
  {
    name: 'Kitchen Run',
    length: 700,
    obstacleSpacing: 17,
    farmerClosing: 0.34,
    mix: { fence: 0.2, hay: 0.25, knife: 0.3, oven: 0.2, puddle: 0.05 },
    cornEvery: 28,
    sky: 0x1f1426,
    horizon: 0xc94f38,
    sun: 0xff6b35,
    ground: 0x4f6128,
    track: 0x7d5f38,
    intro: 'Final Stage — Kitchen Run: ovens ahead! Reach the forest gate!',
  },
];

export function totalEscapeDistance() {
  return STAGES.reduce((sum, stage) => sum + stage.length, 0);
}

// Which stage a distance belongs to, and how far into it the turkey is.
export function stageAt(distance) {
  let start = 0;
  for (let i = 0; i < STAGES.length; i++) {
    const end = start + STAGES[i].length;
    if (distance < end || i === STAGES.length - 1) {
      return { index: i, stage: STAGES[i], start, end, into: distance - start };
    }
    start = end;
  }
  return { index: 0, stage: STAGES[0], start: 0, end: STAGES[0].length, into: 0 };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
