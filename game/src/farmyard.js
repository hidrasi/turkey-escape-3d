// Gobble Escape — the farm at dusk. Every prop is built from Three.js
// primitives: the red barn, fences, hay bales, autumn trees, the glowing
// oven, the swinging carving knife, corn pickups, a scarecrow and the
// forest gate the turkey is running toward. No textures, no external files.
import * as THREE from 'three';

function mat(color, roughness = 0.9, metalness = 0, emissive = 0x000000, emissiveIntensity = 1) {
  // envMapIntensity keeps the procedural dusk environment a soft sheen
  // rather than a wash: the sun and the sky lights still do the heavy work.
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity, envMapIntensity: 0.4 });
}

// A big low sun disc and a few drifting clouds against the dusk sky.
export function buildSunAndClouds(scene, sunColor) {
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(14, 32),
    // HDR-bright so the UnrealBloom pass makes the sun glow.
    new THREE.MeshBasicMaterial({ color: new THREE.Color(sunColor).multiplyScalar(2.2), fog: false }),
  );
  sun.position.set(-38, 26, -260);
  sun.lookAt(0, 10, 0);
  scene.add(sun);
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffd9b0, transparent: true, opacity: 0.55, fog: false });
  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let j = 0; j < puffs; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(3 + ((i + j) % 3), 8, 6), cloudMat);
      puff.position.set(j * 4 - puffs * 2, (j % 2) * 1.2, 0);
      puff.scale.y = 0.45;
      cloud.add(puff);
    }
    cloud.position.set(-70 + i * 26, 34 + (i % 3) * 5, -180 - (i % 2) * 40);
    scene.add(cloud);
    clouds.push(cloud);
  }
  return { sun, clouds };
}

// Ground: a wide autumn field with a dirt track down the middle, grass
// tufts and fallen leaves scattered beside it.
export function buildGround(scene, groundColor, trackColor, length) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, length + 200),
    mat(groundColor, 1),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -length / 2 + 40);
  ground.receiveShadow = true;
  scene.add(ground);

  const track = new THREE.Mesh(new THREE.PlaneGeometry(15, length + 200), mat(trackColor, 1));
  track.rotation.x = -Math.PI / 2;
  track.position.set(0, 0.02, -length / 2 + 40);
  track.receiveShadow = true;
  scene.add(track);

  // Grass tufts and fallen leaves, placed deterministically along the track.
  const tuftGeo = new THREE.ConeGeometry(0.22, 0.7, 5);
  const tuftMat = mat(0x7d8c2f, 1);
  const leafGeo = new THREE.CircleGeometry(0.22, 5);
  const leafColors = [0xc96a1e, 0xd9a41e, 0xa83c1e];
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, 320);
  const leaves = new THREE.InstancedMesh(leafGeo, mat(0xffffff, 1), 220);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 320; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    dummy.position.set(side * (8.5 + rand() * 30), 0.3, 30 - rand() * (length + 120));
    dummy.rotation.y = rand() * Math.PI;
    dummy.scale.setScalar(0.7 + rand() * 0.9);
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 220; i++) {
    const side = rand() > 0.5 ? 1 : -1;
    dummy.position.set(side * (3 + rand() * 34), 0.04, 30 - rand() * (length + 120));
    dummy.rotation.set(-Math.PI / 2, 0, rand() * Math.PI);
    dummy.scale.setScalar(0.7 + rand() * 1.1);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    leaves.setColorAt(i, color.setHex(leafColors[i % leafColors.length]));
  }
  tufts.receiveShadow = true;
  tufts.castShadow = true;
  scene.add(tufts);
  scene.add(leaves);
}

// Fences lining both sides of the whole track: two long rails per side and
// instanced posts, so the farmyard reads as a fenced run in every shot.
export function buildSideFences(scene, length) {
  const railMat = mat(0x7d5a30);
  for (const side of [-1, 1]) {
    for (const y of [0.5, 1.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, length + 200), railMat);
      rail.position.set(side * 8.5, y, -length / 2 + 40);
      rail.castShadow = true;
      scene.add(rail);
    }
  }
  const postGeo = new THREE.BoxGeometry(0.22, 1.3, 0.22);
  const postMat = mat(0x6b4a26);
  const count = Math.floor((length + 200) / 5);
  const posts = new THREE.InstancedMesh(postGeo, postMat, count * 2);
  const dummy = new THREE.Object3D();
  let i = 0;
  for (const side of [-1, 1]) {
    for (let k = 0; k < count; k++) {
      dummy.position.set(side * 8.5, 0.65, 40 - k * 5);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      posts.setMatrixAt(i++, dummy.matrix);
    }
  }
  posts.castShadow = true;
  scene.add(posts);
}

// The red barn the turkey escapes from, standing at the start of the track.
export function buildBarn() {
  const barn = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 7), mat(0x8e2f23));
  walls.position.y = 2.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  barn.add(walls);
  // Gabled roof: two sloped slabs.
  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.28, 7.6), mat(0x5d3a1e));
    slab.position.set(side * 2.35, 6.15, 0);
    slab.rotation.z = side * -0.62;
    slab.castShadow = true;
    barn.add(slab);
  }
  const gable = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.9, 7, 4, 1), mat(0x8e2f23));
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(1, 1, 0.9);
  gable.position.y = 5;
  barn.add(gable);
  // Big sliding door, slightly open, with a warm light inside.
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 0.15), mat(0x4a2410));
  door.position.set(-0.8, 1.8, 3.55);
  barn.add(door);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 3.4),
    // HDR-bright: the barn doorway glows in the bloom pass.
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb347).multiplyScalar(1.6) }),
  );
  glow.position.set(1.4, 1.7, 3.56);
  barn.add(glow);
  // Hayloft round window.
  const windowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 16),
    mat(0xffd9a0, 0.4, 0, 0xffc46b, 1.6),
  );
  windowMesh.position.set(0, 5.6, 3.56);
  barn.add(windowMesh);
  return barn;
}

// A wooden fence section the turkey must jump (or run around).
export function buildFence(width) {
  const fence = new THREE.Group();
  const postGeo = new THREE.BoxGeometry(0.22, 1.3, 0.22);
  const postMat = mat(0x6b4a26);
  const railGeo = new THREE.BoxGeometry(width, 0.14, 0.1);
  const railMat = mat(0x7d5a30);
  const posts = Math.max(2, Math.round(width / 1.6) + 1);
  for (let i = 0; i < posts; i++) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(-width / 2 + (i * width) / (posts - 1), 0.65, 0);
    post.castShadow = true;
    fence.add(post);
  }
  for (const y of [0.5, 1.05]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.y = y;
    rail.castShadow = true;
    fence.add(rail);
  }
  return fence;
}

// A golden hay bale lying across the track.
export function buildHayBale() {
  const bale = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.6, 14), mat(0xd9a441));
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.95;
  body.castShadow = true;
  body.receiveShadow = true;
  bale.add(body);
  for (const offset of [-0.5, 0.5]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.05, 8, 20), mat(0x8a6a1e));
    band.rotation.y = Math.PI / 2;
    band.position.set(offset, 0.95, 0);
    bale.add(band);
  }
  return bale;
}

// An autumn tree: brown trunk, orange-red-yellow foliage.
export function buildTree(scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.6, 8), mat(0x4a2c14));
  trunk.position.y = 1.3;
  trunk.castShadow = true;
  tree.add(trunk);
  const foliageColors = [0xc96a1e, 0xd9a41e, 0xa83c1e, 0x7d8c2f];
  const blobs = [
    [0, 3.4, 0, 1.9],
    [1.1, 2.8, 0.4, 1.2],
    [-1, 2.9, -0.3, 1.25],
    [0.2, 4.2, -0.2, 1.1],
  ];
  blobs.forEach(([x, y, z, r], i) => {
    const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(foliageColors[i % foliageColors.length]));
    blob.position.set(x, y, z);
    blob.castShadow = true;
    tree.add(blob);
  });
  tree.scale.setScalar(scale);
  return tree;
}

// The farmhouse oven: a black iron box with a glowing orange door.
// Standing in its heat slows the turkey and costs a heart on touch.
export function buildOven() {
  const oven = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.1, 1.6), mat(0x232323, 0.6, 0.4));
  body.position.y = 1.05;
  body.castShadow = true;
  body.receiveShadow = true;
  oven.add(body);
  const door = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.1),
    // HDR-bright: the oven mouth glows in the bloom pass.
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7b1c).multiplyScalar(1.8) }),
  );
  door.position.set(0, 0.95, 0.82);
  oven.add(door);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 0.08), mat(0x111111, 0.5, 0.6));
  doorFrame.position.set(0, 0.95, 0.78);
  oven.add(doorFrame);
  // Re-attach the glowing door in front of the frame.
  door.position.z = 0.83;
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.4, 10), mat(0x3a3a3a, 0.7, 0.3));
  chimney.position.set(0.8, 2.7, -0.2);
  chimney.castShadow = true;
  oven.add(chimney);
  // Heat shimmer: a transparent orange halo above the door.
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 20),
    new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.35 }),
  );
  halo.position.set(0, 1.0, 0.86);
  oven.add(halo);
  oven.userData.halo = halo;
  // Smoke puffs rising from the chimney.
  const smoke = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xcccccc, transparent: true, opacity: 0.35 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), smokeMat);
    puff.position.set(0.8, 3.5 + i * 0.7, -0.2);
    puff.scale.setScalar(1 + i * 0.35);
    oven.add(puff);
    smoke.push(puff);
  }
  oven.userData.smoke = smoke;
  return oven;
}

// A carving knife on a post, swinging back and forth across the track.
export function buildKnife() {
  const rig = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.4, 8), mat(0x3a2415));
  post.position.y = 1.7;
  post.castShadow = true;
  rig.add(post);
  const pivot = new THREE.Group();
  pivot.position.y = 3.3;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 0.55), mat(0xd7dde6, 0.25, 0.9));
  blade.position.y = -1.3;
  blade.castShadow = true;
  pivot.add(blade);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.6, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.3) }));
  edge.position.set(0, -1.3, 0.28);
  pivot.add(edge);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 8), mat(0x1c1210));
  handle.position.y = 0.25;
  pivot.add(handle);
  rig.add(pivot);
  rig.userData.pivot = pivot;
  return rig;
}

// A glowing ear of corn to collect: +50 points and a little more gap.
export function buildCorn() {
  const corn = new THREE.Group();
  const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 10), mat(0xf2c230, 0.6));
  cob.rotation.z = Math.PI / 2;
  cob.position.y = 0.85;
  corn.add(cob);
  for (const side of [-1, 1]) {
    const husk = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), mat(0x4f7a2e));
    husk.rotation.z = side * 1.1;
    husk.position.set(side * 0.35, 0.8, 0);
    corn.add(husk);
  }
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 8, 24),
    // HDR-bright: corn pickups glow in the bloom pass so they read at a glance.
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd94a).multiplyScalar(1.5), transparent: true, opacity: 0.8 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.85;
  corn.add(ring);
  corn.userData.ring = ring;
  corn.userData.cob = cob;
  return corn;
}

// A muddy puddle: slows the turkey while it wades through.
export function buildPuddle(width) {
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(width / 2, 18),
    new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: 0.15, metalness: 0.4, envMapIntensity: 0.9 }),
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.y = 0.6;
  puddle.position.y = 0.03;
  puddle.receiveShadow = true;
  return puddle;
}

// A scarecrow standing guard at the edge of the cornfield.
export function buildScarecrow() {
  const scarecrow = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 8), mat(0x5d3a1e));
  pole.position.y = 1.3;
  pole.castShadow = true;
  scarecrow.add(pole);
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 8), mat(0x5d3a1e));
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.y = 2.0;
  scarecrow.add(crossbar);
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.3), mat(0x3a5a8c));
  shirt.position.y = 1.85;
  shirt.castShadow = true;
  scarecrow.add(shirt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat(0xe8a34a));
  head.position.y = 2.55;
  head.castShadow = true;
  scarecrow.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.06, 12), mat(0xd9b64a));
  hat.position.y = 2.82;
  scarecrow.add(hat);
  return scarecrow;
}

// The forest gate at the end of the run: two pines and a wooden sign.
// Reaching it means the turkey escaped Thanksgiving dinner.
export function buildForestGate() {
  const gate = new THREE.Group();
  for (const side of [-1, 1]) {
    const pine = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2, 8), mat(0x4a2c14));
    trunk.position.y = 1;
    pine.add(trunk);
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 - i * 0.55, 2.4, 8), mat(0x2e5d23));
      cone.position.y = 2.4 + i * 1.7;
      cone.castShadow = true;
      pine.add(cone);
    }
    pine.position.set(side * 6.5, 0, 0);
    gate.add(pine);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.3, 0.18), mat(0x6b4a26));
  board.position.y = 5.2;
  board.castShadow = true;
  gate.add(board);
  // Painted sign text via a runtime canvas texture (no file, no network).
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SAFE FOREST', 256, 66);
  const texture = new THREE.CanvasTexture(canvas);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.2),
    new THREE.MeshBasicMaterial({ map: texture }),
  );
  sign.position.set(0, 5.2, 0.1);
  gate.add(sign);
  return gate;
}
