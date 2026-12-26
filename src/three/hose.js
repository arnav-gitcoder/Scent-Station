import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pen } from '../utils/helpers.js';

/* The dispenser: a flexible hose with a spray head that lifts out of its holster and can be pointed anywhere. Metres. */

const RINGS = 72, SIDES = 12, RADIUS = 0.0105;
const LIFT = 0.85, SPRAY_END = 3.1, HOME = 3.4; // seconds after it leaves the holster
const NECK = 0.145; // from the hose end of the handle to the middle of the head
const clamp01 = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };

/** Where the head is held and where it points while it sprays: neck, clothes, wrist. */
const AIMS = [
  { at: [-0.44, 1.3, 0.74], to: [-0.9, 0.24, 0.34] },
  { at: [-0.5, 1.08, 0.8], to: [-0.95, -0.08, 0.28] },
  { at: [-0.42, 0.88, 0.78], to: [-0.86, -0.4, 0.34] },
].map(({ at, to }) => ({ at: new THREE.Vector3(...at), turn: facing(new THREE.Vector3(...to)) }));

/** Turns the head's front (+z) towards a direction while the handle hangs down. */
function facing(dir) {
  const z = dir.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
}

function ribs() {
  const c = document.createElement('canvas'), g = pen(c);
  c.width = 32; c.height = 16;
  const f = g.createLinearGradient(0, 0, 32, 0);
  f.addColorStop(0, '#000'); f.addColorStop(0.5, '#fff'); f.addColorStop(1, '#000');
  g.fillStyle = f; g.fillRect(0, 0, 32, 16);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(110, 1);
  t.anisotropy = 8;
  return t;
}

export function createHose({ mats, glow, port, dock }) {
  const group = new THREE.Group(), head = new THREE.Group(), tip = new THREE.Object3D();

  /* Spray head: handle along +y, nozzle towards +z, hose joins at the origin */
  const add = (mat, ...list) => head.add(new THREE.Mesh(mergeGeometries(list.map((g) => { const f = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'uv'].includes(k)) f.deleteAttribute(k); return f; })), mat));
  const tube = (r1, r2, len, y) => new THREE.CylinderGeometry(r1, r2, len, 32).translate(0, y, 0);
  const barrel = (r1, r2, len, z) => new THREE.CylinderGeometry(r1, r2, len, 40).rotateX(Math.PI / 2).translate(0, NECK, z);
  add(mats.frame, tube(0.0165, 0.0145, 0.108, 0.07), barrel(0.031, 0.021, 0.05, 0.002), new THREE.SphereGeometry(0.0212, 28, 16).translate(0, NECK, -0.022));
  add(mats.gold, tube(0.0162, 0.0135, 0.022, 0.008), tube(0.0174, 0.0172, 0.005, 0.124), barrel(0.0325, 0.0325, 0.006, 0.026), new RoundedBoxGeometry(0.013, 0.036, 0.012, 2, 0.004).translate(0, 0.1, 0.0165));
  add(mats.steel, barrel(0.011, 0.013, 0.01, 0.031));
  head.add(new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0024, 10, 48).translate(0, NECK, 0.0285), glow));
  tip.position.set(0, NECK, 0.04);
  head.add(tip);

  /* Hose: one tube whose rings are placed along a curve every time the head moves */
  const pos = new Float32Array((RINGS + 1) * (SIDES + 1) * 3), nor = new Float32Array(pos.length), uv = [], idx = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SIDES; j++) {
    uv.push(i / RINGS, j / SIDES);
    if (i < RINGS && j < SIDES) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  skin.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  skin.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  skin.setIndex(idx);
  const hose = new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ color: '#B8935A', metalness: 0.9, roughness: 0.36, bumpMap: ribs(), bumpScale: 2.2, side: THREE.DoubleSide }));
  hose.frustumCulled = false;
  group.add(hose, head);
  group.traverse((o) => { if (o.isMesh && o.material !== glow) o.castShadow = true; });

  const curve = new THREE.CubicBezierCurve3(port.at.clone(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const down = new THREE.Vector3(), here = new THREE.Vector3(), along = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), n = new THREE.Vector3();
  function lay(out, sway) {
    const tail = head.position, gap = tail.distanceTo(port.at), length = THREE.MathUtils.lerp(0.66, 1.42 - api.near * 0.7, out); // it reels out as you pull
    const slack = Math.sqrt(Math.max(0.02, length * length - gap * gap)) * THREE.MathUtils.lerp(0.62, 0.5, out);
    curve.v1.copy(port.at).addScaledVector(port.out, 0.085 + out * 0.1).add(down.set(sway * 0.05, -slack, 0));
    curve.v2.copy(tail).add(down.set(0, -0.12, 0).applyQuaternion(head.quaternion)).add(down.set(sway * 0.08, -slack * 0.86, 0.02));
    curve.v3.copy(tail);
    side.set(1, 0, 0);
    for (let i = 0, v = 0; i <= RINGS; i++) {
      const t = i / RINGS;
      curve.getPoint(t, here); curve.getTangent(t, along);
      if (i === 0 && Math.abs(along.x) > 0.9) side.set(0, 1, 0);
      side.addScaledVector(along, -side.dot(along)).normalize(); // carry the frame along the curve so the tube never twists
      up.crossVectors(along, side);
      for (let j = 0; j <= SIDES; j++, v += 3) {
        const a = (j / SIDES) * Math.PI * 2;
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        nor[v] = n.x; nor[v + 1] = n.y; nor[v + 2] = n.z;
        pos[v] = here.x + n.x * RADIUS; pos[v + 1] = here.y + n.y * RADIUS; pos[v + 2] = here.z + n.z * RADIUS;
      }
    }
    skin.attributes.position.needsUpdate = skin.attributes.normal.needsUpdate = true;
  }

  const held = new THREE.Vector3(), turn = new THREE.Quaternion();
  let clock = Infinity, out = 0, resting = false;
  const api = {
    group, tip, near: 0, // metres to hold it closer to the machine, where the screen has less room
   
    get spraying() { return clock > LIFT && clock < SPRAY_END; },
    get busy() { return clock < HOME || out > 0; },
    /** Takes the head out of its holster, sprays, and puts it back. */
    lift() { clock = out > 0.5 ? LIFT : 0; resting = false; },
    update(dt, calm) {
      if (resting) return;
      clock += dt;
      const goal = clock < HOME ? 1 : 0;
      out = calm ? goal : clamp01(out + Math.sign(goal - out) * (dt / LIFT));
      if (Math.abs(goal - out) < 1e-3) out = goal;
      // sweep from the neck down to the wrist while it sprays
      const sweep = calm ? 1 : clamp01((clock - LIFT) / (SPRAY_END - LIFT)) * (AIMS.length - 1), i = Math.min(AIMS.length - 2, Math.floor(sweep)), f = ease(sweep - i);
      held.lerpVectors(AIMS[i].at, AIMS[i + 1].at, f);
      held.x += api.near;
      turn.slerpQuaternions(AIMS[i].turn, AIMS[i + 1].turn, f);
      const clear = ease(out * 1.7), move = ease((out - 0.18) / 0.82); // forwards first, so it leaves the holster cleanly
      head.position.set(THREE.MathUtils.lerp(dock.at.x, held.x, move), THREE.MathUtils.lerp(dock.at.y, held.y, move), THREE.MathUtils.lerp(dock.at.z, held.z, clear));
      head.quaternion.slerpQuaternions(dock.turn, turn, move);
      lay(move, calm ? 0 : Math.sin(clock * 2.4) * move);
      resting = goal === 0 && out === 0;
    },
  };
  api.update(0, true);
  return api;
}
