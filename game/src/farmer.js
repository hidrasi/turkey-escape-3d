// Gobble Escape — Farmer Bram, the threat behind the turkey.
// A tall figure in blue overalls and a straw hat, running with a carving
// fork in one hand. Built entirely from Three.js primitives.
import * as THREE from 'three';

const OVERALL_BLUE = 0x2f4d7d;
const SHIRT_RED = 0x9e2b25;
const SKIN = 0xd9a066;
const STRAW = 0xd9b64a;
const BOOT_BROWN = 0x3a2415;
const STEEL = 0xb8bec6;

function mat(color, roughness = 0.85, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.4 });
}

// Build the farmer and return { group, arms, legs }.
export function buildFarmer() {
  const group = new THREE.Group();

  // Legs in blue overalls.
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.2, 0.95, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.85, 0.32), mat(OVERALL_BLUE));
    thigh.position.y = -0.45;
    thigh.castShadow = true;
    leg.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.55), mat(BOOT_BROWN));
    boot.position.set(0, -0.88, 0.1);
    leg.add(boot);
    group.add(leg);
    legs.push(leg);
  }

  // Torso: red plaid shirt under blue overall straps.
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.5), mat(SHIRT_RED));
  torso.position.y = 1.45;
  torso.castShadow = true;
  group.add(torso);
  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.06), mat(OVERALL_BLUE));
    strap.position.set(side * 0.26, 1.5, 0.26);
    group.add(strap);
  }
  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.06), mat(OVERALL_BLUE));
  bib.position.set(0, 1.45, 0.27);
  group.add(bib);

  // Arms: the right one grips the carving fork.
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.52, 1.85, 0);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.8, 8), mat(SHIRT_RED));
    limb.position.y = -0.4;
    limb.castShadow = true;
    arm.add(limb);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mat(SKIN));
    hand.position.y = -0.82;
    arm.add(hand);
    group.add(arm);
    arms.push(arm);
  }

  // Carving fork in the right hand: handle + three steel prongs.
  const fork = new THREE.Group();
  fork.position.set(0, -0.82, 0.05);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), mat(0x2b1a0e));
  handle.position.y = -0.35;
  fork.add(handle);
  for (let i = -1; i <= 1; i++) {
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.42, 6), mat(STEEL, 0.3, 0.8));
    prong.position.set(i * 0.07, -0.9, 0);
    fork.add(prong);
  }
  arms[1].add(fork);

  // Head with a big nose, a grey moustache and a straw hat.
  const head = new THREE.Group();
  head.position.y = 2.2;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(SKIN));
  skull.castShadow = true;
  head.add(skull);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mat(0xc98a52));
  nose.position.set(0, -0.02, 0.3);
  head.add(nose);
  const moustache = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.08), mat(0x8a8a8a));
  moustache.position.set(0, -0.14, 0.28);
  head.add(moustache);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(0x1a1210, 0.3));
    eye.position.set(side * 0.12, 0.08, 0.26);
    head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), mat(0x6e6e6e));
    brow.position.set(side * 0.12, 0.16, 0.27);
    brow.rotation.z = side * -0.25;
    head.add(brow);
  }
  // Straw hat: wide brim + dome.
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.55, 0.05, 16), mat(STRAW));
  brim.position.y = 0.24;
  head.add(brim);
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.22, 12), mat(STRAW));
  dome.position.y = 0.35;
  head.add(dome);
  group.add(head);

  return { group, arms, legs };
}

// Animate the farmer's run: pumping arms, long strides, a forward lean
// and a hat that bobs with every step.
export function animateFarmer(parts, time, speedNorm) {
  const phase = time * (5 + speedNorm * 7);
  parts.group.rotation.x = 0.12 + speedNorm * 0.06;
  parts.group.position.y = Math.abs(Math.sin(phase)) * 0.05;
  parts.arms[0].rotation.x = Math.sin(phase) * 0.85;
  parts.arms[1].rotation.x = -Math.sin(phase) * 0.85 - 0.5;
  parts.legs[0].rotation.x = Math.sin(phase) * 0.75;
  parts.legs[1].rotation.x = -Math.sin(phase) * 0.75;
}
