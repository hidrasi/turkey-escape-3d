// Gobble Escape — stage progression across the three-part escape.
// The turkey runs the Farmyard, then the Cornfield, then the Kitchen Run;
// reaching the forest gate at the end of the third stage is the escape.
import { STAGES, stageAt, totalEscapeDistance } from './config.js';

// Fraction of the current stage completed (0..1).
export function stageProgress(distance) {
  const info = stageAt(distance);
  return info.into / info.stage.length;
}

// Fraction of the whole escape completed (0..1).
export function escapeProgress(distance) {
  return Math.min(1, distance / totalEscapeDistance());
}

// Has the turkey just crossed into a new stage since lastDistance?
export function crossedStageBoundary(lastDistance, distance) {
  const before = stageAt(lastDistance).index;
  const after = stageAt(distance).index;
  return after > before ? after : -1;
}

// Has the turkey reached the forest gate?
export function hasEscaped(distance) {
  return distance >= totalEscapeDistance();
}

// The stage names in order, for the HUD and the end screen.
export function stageNames() {
  return STAGES.map((stage) => stage.name);
}
