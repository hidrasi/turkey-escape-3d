// Gobble Escape — a procedural dusk environment map for the PBR materials.
// A small canvas equirect sky (deep purple dusk, orange horizon, one hot low
// sun) is blurred through a PMREM so metals and glossy surfaces get
// believable warm speculars instead of going black — the knife blade and the
// oven iron were flat black with no environment to reflect. No file, no
// network: the canvas is painted at runtime and the PMREM is generated once.
import * as THREE from 'three';

export function buildDuskEnvironment(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Dusk sky: dark purple overhead, orange band at the horizon, dark ground.
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0.0, '#160d2e');
  gradient.addColorStop(0.38, '#3d2358');
  gradient.addColorStop(0.5, '#e8734a');
  gradient.addColorStop(0.56, '#7a3a1e');
  gradient.addColorStop(1.0, '#241608');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);

  // The low sun: a hot blob on the horizon, the warm specular source.
  const sun = ctx.createRadialGradient(128, 132, 2, 128, 132, 42);
  sun.addColorStop(0, 'rgba(255, 236, 180, 1)');
  sun.addColorStop(0.35, 'rgba(255, 179, 71, 0.9)');
  sun.addColorStop(1, 'rgba(255, 140, 66, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(64, 68, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  // Note: fromEquirectangular takes only the texture here (r160) — its
  // optional second argument is a render target to reuse, not a blur sigma.
  const envMap = pmrem.fromEquirectangular(texture).texture;
  texture.dispose();
  pmrem.dispose();
  return envMap;
}
