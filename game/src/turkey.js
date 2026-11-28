// Gobble Escape — the turkey. Built entirely from Three.js primitives:
// a plump brown body, a fanned tail, a red wattle, an orange beak, skinny
// legs and flapping wings. No textures, no external models.
import * as THREE from 'three';

const BROWN = 0x6b4423;
const DARK_BROWN = 0x4a2c14;
const TAN = 0x9c6b3f;
const CREAM = 0xe8d5b0;
const ORANGE = 0xe07b26;
const RED = 0xc1272d;

function mat(color, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, envMapIntensity: 0.4 });
}

// Build the turkey and return { group, wings, legs, head, tail }.
export function buildTurkey() {
  const group = new THREE.Group();

  // Body: a plump ellipsoid, tilted slightly forward.
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), mat(BROWN));
  body.scale.set(1, 0.92, 1.25);
  body.position.set(0, 0.78, 0);
  body.castShadow = true;
  group.add(body);

  // Cream breast patch on the front.
  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat(CREAM));
  breast.scale.set(0.85, 0.9, 0.6);
  breast.position.set(0, 0.72, 0.42);
  group.add(breast);

  // Tail fan: seven flattened feathers fanned out behind the body.
  const tail = new THREE.Group();
  tail.position.set(0, 0.95, -0.62);
  for (let i = -3; i <= 3; i++) {
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 6), mat(i % 2 === 0 ? DARK_BROWN : TAN));
    feather.scale.set(1, 1, 0.28);
    const angle = (i / 3) * 0.62;
    feather.position.set(Math.sin(angle) * 0.42, Math.cos(angle) * 0.34, 0);
    feather.rotation.z = -angle;
    feather.rotation.x = -0.5;
    feather.castShadow = true;
    tail.add(feather);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(CREAM));
    tip.scale.set(1, 1.4, 0.4);
    tip.position.set(Math.sin(angle) * 0.72, 0.62 + Math.cos(angle) * 0.55, -0.32);
    tail.add(tip);
  }
  group.add(tail);

  // Neck and head.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 10), mat(BROWN));
  neck.position.set(0, 1.32, 0.55);
  neck.rotation.x = 0.25;
  group.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.68);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat(0x8a5a2e));
  skull.castShadow = true;
  head.add(skull);
  // Beak: a cone pointing forward-down.
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 8), mat(ORANGE));
  beak.rotation.x = Math.PI / 2 + 0.35;
  beak.position.set(0, -0.02, 0.3);
  head.add(beak);
  // Wattle: the red dangling snood under the beak.
  const wattle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 8), mat(RED));
  wattle.rotation.x = Math.PI;
  wattle.position.set(0, -0.2, 0.22);
  head.add(wattle);
  // Eyes with a white glint.
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mat(0x14100c, 0.3));
    eye.position.set(side * 0.16, 0.07, 0.18);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), mat(0xffffff, 0.2));
    glint.position.set(side * 0.16, 0.09, 0.22);
    head.add(glint);
  }
  group.add(head);

  // Wings: flattened boxes that flap while running.
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.55, 0.95, 0.05);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.85), mat(DARK_BROWN));
    panel.position.set(side * 0.12, -0.12, -0.05);
    panel.castShadow = true;
    wing.add(panel);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.5), mat(TAN));
    tip.position.set(side * 0.14, -0.3, -0.12);
    wing.add(tip);
    group.add(wing);
    wings.push(wing);
  }

  // Skinny orange legs with three-toed feet.
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.22, 0.42, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.42, 8), mat(ORANGE));
    shin.position.y = -0.21;
    leg.add(shin);
    for (let toe = -1; toe <= 1; toe++) {
      const toeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.22), mat(ORANGE));
      toeMesh.position.set(toe * 0.07, -0.42, 0.08);
      toeMesh.rotation.y = toe * 0.4;
      leg.add(toeMesh);
    }
    group.add(leg);
    legs.push(leg);
  }

  return { group, wings, legs, head, tail };
}

// Animate the run cycle: bobbing body, flapping wings, stepping legs,
// a lean into turns and a stretch while airborne.
export function animateTurkey(parts, time, speedNorm, airborne, turnLean) {
  const runPhase = time * (6 + speedNorm * 8);
  parts.group.position.y = airborne ? 0 : Math.abs(Math.sin(runPhase)) * 0.07;
  parts.group.rotation.z = turnLean * 0.22;
  parts.group.rotation.x = airborne ? -0.12 : 0.04 + speedNorm * 0.05;
  parts.wings[0].rotation.z = 0.25 + Math.sin(runPhase) * (airborne ? 0.9 : 0.45);
  parts.wings[1].rotation.z = -0.25 - Math.sin(runPhase) * (airborne ? 0.9 : 0.45);
  parts.legs[0].rotation.x = Math.sin(runPhase) * 0.7;
  parts.legs[1].rotation.x = -Math.sin(runPhase) * 0.7;
  parts.tail.rotation.x = -0.1 + Math.sin(runPhase * 0.5) * 0.05;
  parts.head.rotation.y = Math.sin(time * 1.7) * 0.12;
}
