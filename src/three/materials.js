import * as THREE from 'three';
import { pen } from '../utils/helpers.js';

/** Fine value noise, used for the brushed and bead-blasted metal. */
function noiseTexture(size, stretch, low, high) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = pen(c);
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    let v = Math.random();
    for (let x = 0; x < size; x++) {
      if (x % stretch === 0) v = Math.random();
      const n = low + (high - low) * v;
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = n * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Soft radial falloff for glows, contact light and particles. */
export function glowTexture(stops = [[0, 1], [0.35, 0.42], [0.7, 0.09], [1, 0]]) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = pen(c);
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([p, a]) => r.addColorStop(p, `rgba(255,255,255,${a})`));
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Light passing through liquid: bright in the middle, dark at the walls and the base. */
export function liquidTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = pen(c);
  g.fillStyle = '#1c1c1c';
  g.fillRect(0, 0, 128, 128);
  const r = g.createRadialGradient(64, 46, 4, 64, 62, 74);
  r.addColorStop(0, '#ffffff');
  r.addColorStop(0.45, '#a8a8a8');
  r.addColorStop(1, 'rgba(28,28,28,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createMaterials() {
  const blast = noiseTexture(256, 1, 0.55, 1);
  blast.repeat.set(5, 5);
  const brush = noiseTexture(256, 48, 0.45, 1);
  brush.repeat.set(3, 3);
  const M = THREE.MeshStandardMaterial;
  const P = THREE.MeshPhysicalMaterial;
  return {
    body: new P({ color: '#14161b', metalness: 0.82, roughness: 0.5, roughnessMap: blast, clearcoat: 0.25, clearcoatRoughness: 0.42, envMapIntensity: 1.15 }),
    flute: new P({ color: '#1a1c22', metalness: 0.9, roughness: 0.3, envMapIntensity: 1.5 }),
    inner: new M({ color: '#0a0b0e', metalness: 0.35, roughness: 0.75 }),
    frame: new P({ color: '#0b0c0f', metalness: 0.5, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    gold: new M({ color: '#c6a15b', metalness: 1, roughness: 0.3, roughnessMap: brush, envMapIntensity: 1.5 }),
    bronze: new M({ color: '#8b6f47', metalness: 1, roughness: 0.42, roughnessMap: brush, envMapIntensity: 1.2 }),
    steel: new M({ color: '#a9adb8', metalness: 1, roughness: 0.32, envMapIntensity: 1.1 }),
    rubber: new M({ color: '#08080a', metalness: 0, roughness: 0.7 }),
    glass: new P({ color: '#ffffff', metalness: 0, roughness: 0.03, transparent: true, opacity: 0.075, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.7, depthWrite: false }),
    vial: new P({ color: '#ffffff', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, depthWrite: false }),
    pcb: new M({ color: '#0d2a20', metalness: 0.2, roughness: 0.55 }),
    chip: new M({ color: '#0b0b0d', metalness: 0.3, roughness: 0.4 }),
    tube: new P({ color: '#e9d7b0', metalness: 0, roughness: 0.15, transparent: true, opacity: 0.5, clearcoat: 1 }),
  };
}
