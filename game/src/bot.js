// Gobble Escape — the autopilot. It plays the game the way a careful
// player would: jump the fences, run around the hay and ovens, dodge the
// swinging knives, grab the corn and sprint when the farmer falls behind.
// The headless play-test runs it for a full escape.
import { TRACK_HALF_WIDTH, TURKEY_RADIUS, clamp } from './config.js';
import { knifeBladeX, nearestObstacleAhead } from './obstacles.js';

export class Bot {
  constructor() {
    this.jumpCooldown = 0;
  }

  decide(game) {
    const turkeyZ = -game.distance;
    const ahead = nearestObstacleAhead(game.obstacles, turkeyZ, 32);
    let targetX = 0;
    let jump = false;

    // Steer toward the nearest corn when the way is clear.
    let nearestCorn = null;
    let nearestCornDist = Infinity;
    for (const corn of game.pickups) {
      if (corn.taken) continue;
      const dist = turkeyZ - corn.z;
      if (dist > 0 && dist < 18 && dist < nearestCornDist) {
        nearestCorn = corn;
        nearestCornDist = dist;
      }
    }
    if (nearestCorn) targetX = nearestCorn.x;

    if (ahead) {
      const { obstacle, distance } = ahead;
      // A far obstacle does not override the corn run; only a near one does.
      if (distance < 16) {
        if (obstacle.type === 'fence') {
          // Stay on line and jump just before the fence: jumping too early
          // lands the turkey on the far side of the rails.
          targetX = obstacle.x;
          if (distance < 4.5 && !game.airborne && this.jumpCooldown <= 0) {
            jump = true;
            this.jumpCooldown = 0.8;
          }
        } else if (obstacle.type === 'knife') {
          // Run to the side the blade is swinging away from.
          const bladeX = knifeBladeX(obstacle, game.time);
          targetX = bladeX > 0 ? -4.5 : 4.5;
          if (distance < 10 && Math.abs(game.turkeyX - bladeX) < 2) {
            targetX = game.turkeyX > bladeX ? 5 : -5;
          }
        } else {
          // Hay, oven, puddle: go around the wide side.
          const half = obstacle.width / 2 + TURKEY_RADIUS + 0.9;
          const leftGap = obstacle.x - half - (-TRACK_HALF_WIDTH + 0.6);
          const rightGap = TRACK_HALF_WIDTH - 0.6 - (obstacle.x + half);
          targetX = leftGap > rightGap ? obstacle.x - half - 0.6 : obstacle.x + half + 0.6;
          targetX = clamp(targetX, -TRACK_HALF_WIDTH + 0.8, TRACK_HALF_WIDTH - 0.8);
        }
      }
    }

    this.jumpCooldown = Math.max(0, this.jumpCooldown - 1 / 60);
    const steer = clamp((targetX - game.turkeyX) * 0.6, -1, 1);
    const sprint = game.gap > 7 && game.stamina > 30 && (!ahead || ahead.distance > 12);
    return { steer, jump, sprint };
  }
}
