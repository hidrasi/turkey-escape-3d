// Gobble Escape — the game itself: renderer, dusk lighting, the chase loop,
// physics, collisions, stages, camera and the farmer who never gives up.
import * as THREE from 'three';
import {
  BASE_SPEED, CORN_GAP_BONUS, GAP_CAUGHT, GAP_MAX, GAP_START, GRAVITY, HIT_GAP_PENALTY,
  JUMP_VELOCITY, LATERAL_SPEED, MAX_HEARTS, SEGMENT_LENGTH, SPRINT_GAP_GAIN, SPRINT_MULTIPLIER,
  STAMINA_DRAIN_PER_SECOND, STAMINA_MAX, STAMINA_REGEN_PER_SECOND,
  STAGES, TRACK_HALF_WIDTH, TURKEY_RADIUS, clamp, lerp, stageAt, totalEscapeDistance,
} from './config.js';
import { mulberry32 } from './random.js';
import {
  generateSegment, knifeBladeX, nearestObstacleAhead,
  testCornPickup, testObstacleCollision,
} from './obstacles.js';
import { crossedStageBoundary, hasEscaped, stageProgress } from './stages.js';
import { buildTurkey, animateTurkey } from './turkey.js';
import { buildFarmer, animateFarmer } from './farmer.js';
import {
  buildBarn, buildCorn, buildFence, buildForestGate, buildGround, buildHayBale,
  buildKnife, buildOven, buildPuddle, buildScarecrow, buildSideFences, buildSunAndClouds, buildTree,
} from './farmyard.js';
import { SoundBank } from './audio.js';
import { Input, clampToTrack } from './controls.js';
import { Hud } from './hud.js';
import { buildDuskEnvironment } from './environment.js';
// Post-processing, all vendored under game/vendor/jsm/ (official Three.js
// r160 examples, no CDN, no network): render -> depth of field -> bloom
// -> tone mapping + sRGB.
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { BokehPass } from '../vendor/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';

const ESCAPE_DISTANCE = totalEscapeDistance();

export class Game {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, container.clientWidth / container.clientHeight, 0.1, 500);

    // Procedural dusk environment map: metals and glossy surfaces reflect
    // a warm low sun instead of going flat black.
    this.scene.environment = buildDuskEnvironment(this.renderer);

    // Dusk lighting: a low warm sun with maximum-quality soft shadows, plus
    // a warm sky fill and a cool violet fill from the east so shadowed faces
    // keep their shape and colour.
    this.hemi = new THREE.HemisphereLight(0xffd9b0, 0x4a3520, 0.95);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffb347, 1.9);
    this.sun.castShadow = true;
    // Maximum shadow quality: 4096 px map, tight frustum around the turkey
    // so texels stay small, normal bias to kill acne without peter-panning.
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.camera.left = -30;
    this.sun.shadow.camera.right = 30;
    this.sun.shadow.camera.top = 30;
    this.sun.shadow.camera.bottom = -30;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 120;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight(0x9a86ff, 0.5);
    this.scene.add(this.fill);
    this.scene.add(this.fill.target);

    // Maximum-quality post-processing, all offline and vendored:
    // render -> depth of field (focus tracks the turkey) -> bloom/glow
    // -> tone mapping + sRGB. The HUD is DOM, so it stays perfectly sharp.
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bokehPass = new BokehPass(this.scene, this.camera, {
      focus: 10,
      aperture: 0.0006,
      maxblur: 0.011,
    });
    this.composer.addPass(this.bokehPass);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.55, // strength
      0.45, // radius
      0.85, // threshold: only the sun, oven glow and corn rings bloom
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.sound = new SoundBank();
    this.input = new Input(this.renderer.domElement);
    this.hud = new Hud();
    this.bot = null; // set by bot.js for the autopilot

    this.turkeyParts = buildTurkey();
    this.scene.add(this.turkeyParts.group);
    this.farmerParts = buildFarmer();
    this.scene.add(this.farmerParts.group);

    this.reset(7);
    this.buildStaticWorld();
    this.wireUi();
    this.applyStageLook(0, true);
    this.hud.showTitle(true);
    this.hud.showHud(false);
  }

  // Static scenery that never moves: ground, sun, clouds, barn, forest gate.
  buildStaticWorld() {
    const stage = STAGES[0];
    buildGround(this.scene, stage.ground, stage.track, ESCAPE_DISTANCE + 120);
    buildSideFences(this.scene, ESCAPE_DISTANCE + 120);
    this.sky = buildSunAndClouds(this.scene, stage.sun);
    const barn = buildBarn();
    barn.position.set(-12, 0, 14);
    barn.rotation.y = 0.5;
    this.scene.add(barn);
    const gate = buildForestGate();
    gate.position.set(0, 0, -ESCAPE_DISTANCE - 6);
    this.scene.add(gate);
    this.gate = gate;
    // A couple of trees framing the start.
    for (const [x, z, s] of [[-10, -14, 1.2], [11, -20, 1.4], [-12, -34, 1.0], [12, -44, 1.1]]) {
      const tree = buildTree(s);
      tree.position.set(x, 0, z);
      this.scene.add(tree);
    }
  }

  wireUi() {
    document.getElementById('start-button').addEventListener('click', () => this.start());
    document.getElementById('restart-button').addEventListener('click', () => this.start());
    document.getElementById('mute-button').addEventListener('click', () => this.toggleMute());
    document.getElementById('camera-button').addEventListener('click', () => this.toggleCamera());
    this.input.onConfirm = () => {
      if (this.state === 'title' || this.state === 'caught' || this.state === 'escaped') this.start();
    };
    this.input.onToggleCamera = () => this.toggleCamera();
    this.input.onToggleMute = () => this.toggleMute();
    this.input.onTogglePause = () => this.togglePause();
    this.input.onJump = () => {
      this.sound.ensure();
      if (this.state === 'playing') this.tryJump();
    };
    window.addEventListener('resize', () => this.resize());
  }

  reset(seed) {
    this.seed = seed;
    this.state = 'title';
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.cornCollected = 0;
    this.hearts = MAX_HEARTS;
    this.gap = GAP_START;
    this.stamina = STAMINA_MAX;
    this.turkeyX = 0;
    this.turkeyY = 0;
    this.turkeyVy = 0;
    this.airborne = false;
    this.invulnerableUntil = 0;
    this.inPuddle = false;
    this.sprinting = false;
    this.cameraMode = 'chase';
    this.shake = 0;
    this.lastStageIndex = 0;
    this.segments = new Map();
    this.generatedUpTo = -1;
    this.obstacles = [];
    this.pickups = [];
    this.knives = [];
    this.ovens = [];
    this.cornMeshes = [];
    this.turkeyParts.group.position.set(0, 0, 0);
    // The turkey runs toward -Z, so it faces away from the chase camera.
    this.turkeyParts.group.rotation.set(0, Math.PI, 0);
    this.farmerParts.group.position.set(3, 0, 5);
    this.farmerParts.group.rotation.y = Math.PI;
    this.camera.position.set(-2, 4.4, 9);
  }

  start() {
    this.sound.ensure();
    this.reset((Math.random() * 1e9) | 0);
    this.state = 'playing';
    this.hud.showTitle(false);
    this.hud.hideEnd();
    this.hud.showHud(true);
    this.hud.showBanner('RUN, TOM! Thanksgiving is coming!', 3000);
    this.sound.gobble();
    this.generateAhead();
    this.updateHud();
  }

  toggleMute() {
    this.sound.ensure();
    this.sound.setMuted(!this.sound.muted);
    document.getElementById('mute-button').textContent = this.sound.muted ? '🔇 Muted' : '🔊 Sound';
  }

  toggleCamera() {
    this.cameraMode = this.cameraMode === 'chase' ? 'close' : 'chase';
    this.hud.showBanner(this.cameraMode === 'close' ? 'Close camera' : 'Chase camera', 1200);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.hud.showBanner('Paused — press P to run on', 2000);
    } else if (this.state === 'paused') {
      this.state = 'playing';
    }
  }

  tryJump() {
    if (!this.airborne) {
      this.turkeyVy = JUMP_VELOCITY;
      this.airborne = true;
      this.sound.jump();
    }
  }

  // Generate track segments ahead of the turkey, drop the ones behind.
  generateAhead() {
    const turkeyZ = -this.distance;
    // Build the track until it stretches 240 m ahead of the turkey.
    while (-(this.generatedUpTo + 1) * SEGMENT_LENGTH > turkeyZ - 240) {
      const index = this.generatedUpTo + 1;
      this.generateSegment(index);
      this.generatedUpTo = index;
    }
    for (const [index, group] of this.segments) {
      const zStart = -index * SEGMENT_LENGTH;
      if (zStart > turkeyZ + 80) {
        this.scene.remove(group);
        group.traverse((child) => {
          if (child.geometry) child.geometry.dispose();
        });
        this.segments.delete(index);
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.z < turkeyZ + 40 && !o.passed);
    this.pickups = this.pickups.filter((p) => p.z < turkeyZ + 40 && !p.taken);
    this.knives = this.knives.filter((k) => k.obstacle.z < turkeyZ + 40);
    this.ovens = this.ovens.filter((o) => o.position.z < turkeyZ + 40);
  }

  generateSegment(index) {
    const zStart = -index * SEGMENT_LENGTH;
    const data = generateSegment(this.seed, index, zStart);
    const group = new THREE.Group();
    for (const obstacle of data.obstacles) {
      let mesh = null;
      if (obstacle.type === 'fence') mesh = buildFence(obstacle.width);
      else if (obstacle.type === 'hay') mesh = buildHayBale();
      else if (obstacle.type === 'oven') {
        mesh = buildOven();
        this.ovens.push(mesh);
      } else if (obstacle.type === 'knife') {
        mesh = buildKnife();
        this.knives.push({ mesh, obstacle });
      } else if (obstacle.type === 'puddle') mesh = buildPuddle(obstacle.width);
      if (mesh) {
        mesh.position.set(obstacle.x, 0, obstacle.z);
        group.add(mesh);
        obstacle.mesh = mesh;
        this.obstacles.push(obstacle);
      }
    }
    for (const corn of data.pickups) {
      const mesh = buildCorn();
      mesh.position.set(corn.x, 0, corn.z);
      group.add(mesh);
      corn.mesh = mesh;
      this.pickups.push(corn);
      this.cornMeshes.push(mesh);
    }
    for (const decor of data.decor) {
      let mesh = null;
      if (decor.kind === 'tree') mesh = buildTree(decor.scale);
      else if (decor.kind === 'scarecrow') mesh = buildScarecrow();
      else mesh = buildHayBale();
      if (mesh) {
        mesh.position.set(decor.x, 0, decor.z);
        group.add(mesh);
      }
    }
    this.scene.add(group);
    this.segments.set(index, group);
  }

  // One fixed simulation step. Rendering is separate so screenshots and
  // the autopilot can drive the game deterministically.
  step(dt) {
    this.time += dt;
    if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'title') {
      // Idle scene: the turkey looks around, the farmer waits behind.
      animateTurkey(this.turkeyParts, this.time, 0, false, 0);
      animateFarmer(this.farmerParts, this.time, 0);
      this.updateCamera(dt);
    }
    this.animateWorld(dt);
    this.updateSunAndLights();
  }

  updatePlaying(dt) {
    const lastDistance = this.distance;
    const input = this.bot ? this.bot.decide(this) : null;

    // Steering: bot, keyboard or mouse drag.
    let steer = 0;
    if (input) steer = input.steer;
    else steer = this.input.steerDirection();
    this.turkeyX = clampToTrack(this.turkeyX + steer * LATERAL_SPEED * dt);

    // Jump from the bot or the player.
    if ((input && input.jump) || this.input.consumeJump()) this.tryJump();

    // Sprinting drains stamina; standing still of it regens.
    this.sprinting = (input ? input.sprint : this.input.sprint) && this.stamina > 5;
    if (this.sprinting) this.stamina -= STAMINA_DRAIN_PER_SECOND * dt;
    else this.stamina += STAMINA_REGEN_PER_SECOND * dt;
    this.stamina = clamp(this.stamina, 0, STAMINA_MAX);

    // Forward speed, slowed while wading through mud.
    let speed = BASE_SPEED * (this.sprinting ? SPRINT_MULTIPLIER : 1);
    if (this.inPuddle) speed *= 0.55;
    this.distance += speed * dt;

    // Jump physics.
    if (this.airborne) {
      this.turkeyVy -= GRAVITY * dt;
      this.turkeyY += this.turkeyVy * dt;
      if (this.turkeyY <= 0) {
        this.turkeyY = 0;
        this.airborne = false;
        this.sound.footstep();
      }
    }

    const turkeyZ = -this.distance;
    this.turkeyParts.group.position.set(this.turkeyX, this.turkeyY, turkeyZ);

    // The farmer closes in; sprinting and corn buy distance back.
    const stageInfo = stageAt(this.distance);
    this.gap -= stageInfo.stage.farmerClosing * dt;
    if (this.sprinting) this.gap += SPRINT_GAP_GAIN * dt;
    this.gap = clamp(this.gap, GAP_CAUGHT, GAP_MAX);

    // Collisions with the nearest obstacles.
    this.inPuddle = false;
    const vulnerable = this.time > this.invulnerableUntil;
    for (const obstacle of this.obstacles) {
      if (Math.abs(obstacle.z - turkeyZ) > 1.2) continue;
      const result = testObstacleCollision(obstacle, this.turkeyX, turkeyZ, this.turkeyY, TURKEY_RADIUS, this.time);
      if (result === 'slow') {
        this.inPuddle = true;
      } else if (result === 'hit' && vulnerable) {
        this.onHit(obstacle);
      }
    }
    // Corn pickups.
    for (const corn of this.pickups) {
      if (testCornPickup(corn, this.turkeyX, turkeyZ)) {
        corn.taken = true;
        corn.mesh.visible = false;
        this.cornCollected += 1;
        this.score += 50;
        this.gap = clamp(this.gap + CORN_GAP_BONUS, GAP_CAUGHT, GAP_MAX);
        this.sound.pickup();
      }
    }

    // Score is distance plus corn; stage clears pay a bonus.
    this.score = Math.floor(this.distance) + this.cornCollected * 50 + this.lastStageIndex * 500;
    const crossed = crossedStageBoundary(lastDistance, this.distance);
    if (crossed > 0) {
      this.lastStageIndex = crossed;
      this.applyStageLook(crossed, false);
      this.hud.showBanner(STAGES[crossed].intro, 3200);
      this.sound.stageClear();
      this.score += 500;
    }

    // The farmer shouts when he gets close.
    if (this.gap < 5 && Math.random() < dt * 0.5) this.sound.farmerShout();
    if (Math.random() < dt * 0.25) this.sound.footstep();

    // Caught or escaped?
    if (this.gap <= GAP_CAUGHT || this.hearts <= 0) return this.endRun('caught');
    if (hasEscaped(this.distance)) return this.endRun('escaped');

    this.generateAhead();
    this.updateFarmer(dt);
    animateTurkey(this.turkeyParts, this.time, this.sprinting ? 1 : 0.6, this.airborne, steer * 0.5);
    this.updateCamera(dt);
    this.updateHud();
    this.sound.setWindLevel(this.sprinting ? 1 : 0.5);
  }

  onHit(obstacle) {
    this.hearts -= 1;
    this.gap = clamp(this.gap - HIT_GAP_PENALTY, GAP_CAUGHT, GAP_MAX);
    this.invulnerableUntil = this.time + 1.2;
    this.shake = 0.5;
    this.sound.crash();
    const label = obstacle.type === 'oven' ? 'TOO HOT! The oven singed your feathers!'
      : obstacle.type === 'knife' ? 'The carving knife nearly got you!'
      : obstacle.type === 'fence' ? 'Ouch! That fence was not for jumping over… it was!'
      : 'Thud! Right into the hay!';
    this.hud.showBanner(label, 1800);
  }

  endRun(result) {
    this.state = result;
    this.hud.showHud(true);
    this.hud.showEnd(result, this.score, this.distance, this.cornCollected);
    if (result === 'escaped') this.sound.escapedFanfare();
    else this.sound.caughtSting();
  }

  updateFarmer(dt) {
    // The farmer runs a little to the turkey's right, gap metres behind,
    // so the chase reads in the frame as well as on the gap meter.
    const farmerZ = -this.distance + 2 + this.gap * 0.28;
    const targetX = this.turkeyX + 3.1;
    const farmer = this.farmerParts.group;
    farmer.position.x = lerp(farmer.position.x, targetX, Math.min(1, dt * 3));
    farmer.position.z = farmerZ;
    farmer.rotation.y = Math.PI; // chasing toward -Z, back to the camera
    animateFarmer(this.farmerParts, this.time, 0.7 + (1 - this.gap / GAP_MAX) * 0.3);
  }

  updateCamera(dt) {
    const turkeyZ = -this.distance;
    const turkeyX = this.turkeyX;
    let target;
    let look;
    if (this.cameraMode === 'close') {
      target = new THREE.Vector3(turkeyX * 0.6 - 1.2, 2.4, turkeyZ + 5.2);
      look = new THREE.Vector3(turkeyX * 0.8, 1.1, turkeyZ - 8);
    } else {
      target = new THREE.Vector3(turkeyX * 0.55 - 1.8, 4.4, turkeyZ + 9.2);
      look = new THREE.Vector3(turkeyX * 0.75, 1.1, turkeyZ - 10);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      target.x += (Math.random() - 0.5) * this.shake * 0.5;
      target.y += (Math.random() - 0.5) * this.shake * 0.4;
    }
    this.camera.position.lerp(target, Math.min(1, dt * 5));
    this.camera.lookAt(look);
  }

  animateWorld(dt) {
    for (const { mesh, obstacle } of this.knives) {
      if (mesh.userData.pivot) mesh.userData.pivot.rotation.z = Math.sin(this.time * 1.6 + obstacle.phase) * 0.9;
    }
    for (const oven of this.ovens) {
      if (oven.userData.halo) oven.userData.halo.material.opacity = 0.25 + Math.sin(this.time * 3) * 0.12;
      if (oven.userData.smoke) {
        oven.userData.smoke.forEach((puff, i) => {
          puff.position.y = 3.5 + i * 0.7 + ((this.time * 0.4 + i * 0.25) % 1) * 1.2;
          puff.material.opacity = 0.35 * (1 - ((this.time * 0.4 + i * 0.25) % 1));
        });
      }
    }
    for (const corn of this.cornMeshes) {
      if (!corn.visible) continue;
      corn.position.y = Math.sin(this.time * 2 + corn.position.z) * 0.12;
      if (corn.userData.ring) corn.userData.ring.rotation.z = this.time * 1.5;
    }
    if (this.sky) {
      this.sky.clouds.forEach((cloud, i) => {
        cloud.position.x += dt * (0.4 + (i % 3) * 0.2);
        if (cloud.position.x > 90) cloud.position.x = -90;
      });
      this.sky.sun.position.z = -this.distance - 260;
    }
  }

  updateSunAndLights() {
    const turkeyZ = -this.distance;
    this.sun.position.set(this.turkeyX - 22, 32, turkeyZ + 18);
    this.sun.target.position.set(this.turkeyX, 0, turkeyZ - 10);
    this.sun.target.updateMatrixWorld();
    this.fill.position.set(this.turkeyX + 20, 24, turkeyZ - 24);
    this.fill.target.position.set(this.turkeyX, 0, turkeyZ - 10);
    this.fill.target.updateMatrixWorld();
  }

  applyStageLook(index, instant) {
    const stage = STAGES[index];
    const skyColor = new THREE.Color(stage.sky);
    const horizonColor = new THREE.Color(stage.horizon);
    if (instant) {
      this.scene.background = skyColor;
      this.scene.fog = new THREE.Fog(horizonColor, 45, 170);
      this.sun.color.setHex(stage.sun);
    } else {
      // Crossfade the dusk palette over about a second.
      const fromBg = this.scene.background ? this.scene.background.clone() : skyColor.clone();
      const fromFog = this.scene.fog ? this.scene.fog.color.clone() : horizonColor.clone();
      const fromSun = this.sun.color.clone();
      const start = this.time;
      const fade = () => {
        const t = Math.min(1, (this.time - start) / 1.2);
        this.scene.background = fromBg.clone().lerp(skyColor, t);
        this.scene.fog.color.copy(fromFog.clone().lerp(horizonColor, t));
        this.sun.color.copy(fromSun.clone().lerp(new THREE.Color(stage.sun), t));
        if (t < 1 && this.state === 'playing') requestAnimationFrame(fade);
      };
      fade();
    }
  }

  updateHud() {
    const info = stageAt(this.distance);
    this.hud.update({
      score: this.score,
      distance: this.distance,
      stageName: info.stage.name,
      stageProgress: stageProgress(this.distance),
      hearts: this.hearts,
      stamina: this.stamina,
      gap: this.gap,
    });
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  render() {
    // Depth of field tracks the turkey: Tom stays sharp, the farm behind
    // him melts into a soft blur. The HUD is DOM, so it is never blurred.
    this.bokehPass.uniforms.focus.value =
      this.camera.position.distanceTo(this.turkeyParts.group.position);
    this.composer.render();
  }
}
