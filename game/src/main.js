// Gobble Escape — bootstrap: create the game, run the loop, wire the
// screenshot poses (?shot=title|play|hazard|end) and the autopilot
// (?autopilot=1) used by the headless play-test.
import { Game } from './game.js';
import { Bot } from './bot.js';
import { applyShot } from './shots.js';

const container = document.getElementById('game-container');
const game = new Game(container);

// Test and screenshot hooks. The game itself never reads these.
window.__turkeyGame = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const autopilot = params.get('autopilot') === '1';

if (shot) {
  applyShot(game, shot, Number(params.get('seed') || 7));
} else {
  if (autopilot) {
    game.bot = new Bot();
    game.start();
    window.__turkeyAutopilot = true;
  }
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.state === 'playing') game.step(dt);
    else if (game.state === 'title') game.step(dt);
    game.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

window.addEventListener('error', (event) => {
  window.__turkeyPageError = String(event.message || event.error || 'page error');
});

// Fast-forward the simulation with fixed steps (no wall-clock wait):
// used by the headless play-test to run a whole escape in seconds.
window.__turkeyFastForward = (seconds) => {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    if (game.state !== 'playing') break;
    game.step(1 / 60);
  }
  game.render();
  return {
    state: game.state,
    score: game.score,
    distance: Math.floor(game.distance),
    hearts: game.hearts,
    gap: Number(game.gap.toFixed(2)),
    corn: game.cornCollected,
    stage: game.lastStageIndex,
  };
};
