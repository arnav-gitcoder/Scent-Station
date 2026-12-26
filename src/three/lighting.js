import * as THREE from 'three';
import { glowTexture } from './materials.js';
import { pen } from '../utils/helpers.js';

// Each light panel: colour, power, width, height, then where it stands.
const MACHINE_STUDIO = [
  ['#ffffff', 11, 0.7, 7, -5, 1.2, 2.4],
  ['#f3dcae', 9, 0.5, 7, 5.2, 0.8, 0.6],
  ['#ffffff', 3.2, 5, 1.6, 0, 6, 1.5],
  ['#cfd8ff', 2.2, 1.6, 5, -4, 0.5, -4.5],
  ['#f6e4c2', 1.1, 3, 0.5, 2.6, 2.6, 6],
  ['#ffffff', 0.8, 7, 5, 0, 0.5, 7.5],
  ['#fff3dc', 7, 0.35, 6, -2.6, 0.6, 6],
];

/**
 * A photo studio made of light panels, baked to an environment map.
 * The long strips are what draw the vertical highlights down the metal.
 */
export function studioEnvironment(renderer, panels = MACHINE_STUDIO) {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#050608');
  const panel = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panels.forEach((p) => panel(...p));
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.012);
  pm.dispose();
  return rt.texture;
}

export function createLighting({ renderer, scene, turntable, machine, shadow }) {
  scene.environment = studioEnvironment(renderer);
  const key = new THREE.SpotLight('#fff4e0', 46, 12, 0.42, 0.9, 2);
  key.position.set(-2.3, 3.9, 3.1);
  key.target.position.set(0, 0.9, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(shadow);
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 9;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  const rim = new THREE.SpotLight('#e8c98f', 60, 12, 0.5, 1, 2);
  rim.position.set(2.8, 2.9, -2.4);
  rim.target.position.set(0, 1, 0);
  const spill = new THREE.PointLight('#ffffff', 1.1, 2.6, 2);
  spill.position.set(-0.15, 1.15, 0.75);
  machine.root.add(spill);
  scene.add(key, key.target, rim, rim.target);

  // Floor, light pool and halo, all fading into the page colour
  const fade = glowTexture([[0, 1], [0.4, 0.62], [0.75, 0.14], [1, 0]]);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.MeshStandardMaterial({ color: '#1b1d23', roughness: 0.55, metalness: 0.1, transparent: true, alphaMap: fade, envMapIntensity: 0.12 }),
  );
  // alphaMap reads the green channel, so paint the falloff as greys
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = pen(c), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, 255], [0.35, 190], [0.7, 50], [1, 0]].forEach(([p, v]) => r.addColorStop(p, `rgb(${v},${v},${v})`));
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    floor.material.alphaMap = new THREE.CanvasTexture(c);
  }
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const additive = (opacity) => new THREE.MeshBasicMaterial({ map: fade, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.0), additive(0.2));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-0.08, 0.004, 0.85);
  turntable.add(pool);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: fade, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.scale.set(5.4, 5.4, 1);
  halo.position.set(0, 1.15, -1.9);
  halo.renderOrder = -1;
  scene.add(halo);

  return {
    /** level: 0 dark, 1 full. open: how far the machine has come apart. tint: the colour of the chosen scent. */
    update(level, open, tint) {
      for (const c of [pool.material.color, halo.material.color, spill.color]) c.copy(tint);
      key.intensity = (46 + open * 40) * level;
      rim.intensity = 60 * level;
      spill.intensity = 1.1 * level;
      scene.environmentIntensity = (0.62 + open * 0.5) * level + 0.02;
      pool.material.opacity = 0.2 * level * (1 - open * 0.7);
      halo.material.opacity = 0.16 * level;
    },
  };
}
