// Gobble Escape — posed scenes for the screenshots.
// ?shot=title | play | hazard | end (with an optional &seed= number).
// Each pose is built from the game's own code and its own builders, then
// frozen so a headless screenshot captures exactly that moment.
import { totalEscapeDistance } from './config.js';
import { Bot } from './bot.js';
import { buildFence, buildKnife, buildOven } from './farmyard.js';

export function applyShot(game, name, seed = 7) {
  const bot = new Bot();
  game.bot = bot;

  if (name === 'title') {
    game.reset(seed);
    game.state = 'title';
    // The title panel covers the middle of the frame, so the turkey poses
    // on the left and the farmer on the right, both turned toward the viewer.
    game.turkeyParts.group.position.set(-6.8, 0, 2.5);
    game.turkeyParts.group.rotation.y = 0.45;
    game.farmerParts.group.position.set(3.6, 0, 2.5);
    game.farmerParts.group.rotation.y = -0.5;
    game.camera.position.set(-2.4, 4.6, 10);
    game.camera.lookAt(0.5, 1.2, -12);
    game.hud.showTitle(true);
    game.hud.showHud(false);
    game.step(0.016);
    game.render();
    return;
  }

  // The other poses all start a real run and drive it with the bot.
  game.reset(seed);
  game.state = 'playing';
  game.hud.showTitle(false);
  game.hud.hideEnd();
  game.hud.showHud(true);
  game.generateAhead();

  if (name === 'play') {
    // Six seconds of bot play: mid-farmyard, corn ahead, farmer closing.
    for (let i = 0; i < 360; i++) game.step(1 / 60);
    game.gap = 6;
    game.updateFarmer(0.016);
    game.updateCamera(0.016);
    game.updateHud();
    game.state = 'paused';
    game.render();
    return;
  }

  if (name === 'hazard') {
    // Run into the Cornfield, then pose the turkey mid-jump over a fence
    // with the oven glowing and a knife swinging beside it, farmer close.
    for (let i = 0; i < 1500; i++) game.step(1 / 60);
    const turkeyZ = -game.distance;
    const fence = buildFence(3.4);
    fence.position.set(game.turkeyX, 0, turkeyZ - 3.5);
    game.scene.add(fence);
    const oven = buildOven();
    oven.position.set(game.turkeyX + 3.4, 0, turkeyZ - 9);
    oven.rotation.y = -0.4;
    game.scene.add(oven);
    const knife = buildKnife();
    knife.position.set(game.turkeyX - 3.6, 0, turkeyZ - 7);
    game.scene.add(knife);
    if (knife.userData.pivot) knife.userData.pivot.rotation.z = 0.7;
    game.turkeyY = 1.3;
    game.airborne = true;
    game.turkeyParts.group.position.set(game.turkeyX, 1.3, turkeyZ);
    game.gap = 4.5;
    game.updateFarmer(0.016);
    game.hud.showBanner('The carving knife nearly got you!', 60000);
    game.updateCamera(0.016);
    game.updateHud();
    game.state = 'paused';
    game.render();
    return;
  }

  if (name === 'end') {
    // The escape: the turkey at the forest gate, end screen up.
    for (let i = 0; i < 600; i++) game.step(1 / 60);
    game.distance = totalEscapeDistance();
    game.score = Math.floor(game.distance) + game.cornCollected * 50 + 1000;
    game.turkeyParts.group.position.set(-5.2, 0, -totalEscapeDistance());
    game.camera.position.set(-2.5, 4.5, -totalEscapeDistance() + 9);
    game.camera.lookAt(0, 1.2, -totalEscapeDistance() - 10);
    game.state = 'escaped';
    game.updateHud();
    game.hud.showEnd('escaped', game.score, game.distance, game.cornCollected);
    game.render();
    return;
  }

  game.render();
}
