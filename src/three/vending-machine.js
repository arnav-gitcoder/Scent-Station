import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMaterials, glowTexture, liquidTexture } from './materials.js';
import { createHose } from './hose.js';
import { checkTexture, createScreens, logoTexture, plateTexture } from './screens.js';

// Metres. Origin on the floor under the machine, front face towards +z.
export const SIZE = { w: 0.92, h: 1.92, d: 0.62 };
const { w: W, h: H, d: D } = SIZE;
const FRONT = D / 2;
const WINDOW = { x: -0.155, y: 1.16, w: 0.5, h: 1.0 };
const NICHE = { x: 0.275, y: 0.79, w: 0.24, h: 0.26 };
const COLS = 3, ROWS = 4;

const outline = (w, h, r, Kind = THREE.Shape) => {
  const s = new Kind(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};
const hole = (w, h, r, x, y) => {
  const p = outline(w, h, r, THREE.Path);
  return new THREE.Path(p.getPoints(10).map((v) => new THREE.Vector2(v.x + x, v.y + y)));
};
const extrude = (shape, depth, bevel = 0.004) => new THREE.ExtrudeGeometry(shape, {
  depth, curveSegments: 10, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3,
});
const cyl = (r1, r2, h, seg = 32) => new THREE.CylinderGeometry(r1, r2, h, seg);

/** Collects static parts and merges them per material, so the machine stays at a few dozen draw calls. */
class Batch {
  constructor(group) { this.group = group; this.map = new Map(); }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
    return this;
  }
  flush(shadow = true) {
    for (const [mat, list] of this.map) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = shadow && !mat.transparent;
      m.receiveShadow = !mat.transparent;
      if (mat.transparent) m.renderOrder = 4;
      this.group.add(m);
    }
  }
}

export function createMachine(scents) {
  const root = new THREE.Group();
  const mats = createMaterials();
  const screens = createScreens();
  const part = () => { const g = new THREE.Group(); root.add(g); return g; };
  const shell = part(), door = part(), rack = part(), nozzle = part(), screen = part(), payment = part(), iot = part();
  const halo = glowTexture(), backlit = liquidTexture();
  const led = new THREE.MeshBasicMaterial({ color: '#ffe9bf', toneMapped: false });
  const ring = new THREE.MeshBasicMaterial({ color: scents[0].color, toneMapped: false });
  const soft = (color, opacity) => new THREE.MeshBasicMaterial({ map: halo, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

  /* Shell: a rounded tube open at the front, closed at the back */
  {
    const b = new Batch(shell);
    const tube = outline(W, H - 0.07, 0.055);
    tube.holes.push(hole(W - 0.05, H - 0.12, 0.034, 0, 0));
    b.add(extrude(tube, D - 0.06), mats.body, 0, H / 2 + 0.035, -D / 2);
    b.add(extrude(outline(W - 0.04, H - 0.11, 0.034), 0.014, 0), mats.inner, 0, H / 2 + 0.035, -D / 2 + 0.004);
    b.add(new RoundedBoxGeometry(W - 0.09, 0.09, D - 0.08, 3, 0.012), mats.rubber, 0, 0.045, 0);
    // ventilation slats and a gold pinstripe on both sides
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) b.add(new RoundedBoxGeometry(0.006, 0.008, 0.3, 1, 0.003), mats.rubber, s * (W / 2), 0.26 + i * 0.026, -0.03);
      b.add(new THREE.BoxGeometry(0.004, H - 0.24, 0.004), mats.gold, s * (W / 2), H / 2 + 0.035, FRONT - 0.1);
    }
    b.flush();
    const under = new THREE.Mesh(new THREE.BoxGeometry(W - 0.084, 0.005, D - 0.074), led);
    under.position.y = 0.066;
    shell.add(under);
  }

  /* Door: the front plate with a window and a niche cut out of it */
  {
    const b = new Batch(door);
    const face = outline(W, H - 0.07, 0.055);
    face.holes.push(hole(WINDOW.w, WINDOW.h, 0.022, WINDOW.x, WINDOW.y - H / 2 - 0.035));
    face.holes.push(hole(NICHE.w, NICHE.h, 0.022, NICHE.x, NICHE.y - H / 2 - 0.035));
    b.add(extrude(face, 0.034, 0.007), mats.body, 0, H / 2 + 0.035, FRONT - 0.045);
    const trim = (w, h, r, x, y) => {
      const s = outline(w + 0.012, h + 0.012, r + 0.006);
      s.holes.push(hole(w, h, r, 0, 0));
      b.add(extrude(s, 0.006, 0.0015), mats.gold, x, y, FRONT - 0.005);
    };
    trim(WINDOW.w, WINDOW.h, 0.022, WINDOW.x, WINDOW.y);
    trim(NICHE.w, NICHE.h, 0.022, NICHE.x, NICHE.y);
    // fluted lower panel
    const n = 34, pitch = (W - 0.09) / n;
    for (let i = 0; i < n; i++) b.add(cyl(pitch * 0.46, pitch * 0.46, 0.4, 14), mats.flute, -W / 2 + 0.045 + pitch * (i + 0.5), 0.335, FRONT - 0.006);
    b.add(new THREE.BoxGeometry(W - 0.08, 0.005, 0.012), mats.gold, 0, 0.547, FRONT - 0.002);
    b.add(new THREE.BoxGeometry(W - 0.08, 0.005, 0.012), mats.gold, 0, 0.124, FRONT - 0.002);
    b.flush();
    const glass = new THREE.Mesh(new RoundedBoxGeometry(WINDOW.w, WINDOW.h, 0.008, 2, 0.003), mats.glass);
    glass.position.set(WINDOW.x, WINDOW.y, FRONT - 0.014);
    glass.renderOrder = 8;
    door.add(glass);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.078), new THREE.MeshBasicMaterial({ map: logoTexture(), transparent: true, toneMapped: false }));
    logo.position.set(-0.1, 1.775, FRONT - 0.003);
    logo.renderOrder = 5;
    door.add(logo);
  }

  /* Rack: four lit shelves and twelve cartridges */
  const slots = [];
  let seat, cursor, badge; // seat: places one cartridge. cursor and badge: mark the selected one
  {
    const b = new Batch(rack);
    const cw = 0.152, ch = WINDOW.h / ROWS, top = WINDOW.y + WINDOW.h / 2, left = WINDOW.x - cw * 1.5;
    b.add(new THREE.BoxGeometry(WINDOW.w + 0.03, WINDOW.h + 0.05, 0.012), mats.inner, WINDOW.x, WINDOW.y, 0.02);
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.01, WINDOW.h + 0.05, 0.25), mats.inner, WINDOW.x + s * (WINDOW.w / 2 + 0.012), WINDOW.y, 0.14);
    for (let r = 0; r < ROWS; r++) {
      const y = top - ch * (r + 1);
      b.add(new RoundedBoxGeometry(WINDOW.w + 0.02, 0.014, 0.25, 2, 0.004), mats.frame, WINDOW.x, y + 0.007, 0.15);
      b.add(new THREE.BoxGeometry(WINDOW.w + 0.01, 0.003, 0.004), mats.gold, WINDOW.x, y + 0.012, 0.277);
    }
    b.flush();
    const strips = new Batch(rack);
    for (let r = 0; r < ROWS; r++) strips.add(new THREE.BoxGeometry(WINDOW.w + 0.004, 0.004, 0.008), led, WINDOW.x, top - ch * r - 0.004, 0.265);
    strips.flush(false);

    const vialG = new RoundedBoxGeometry(0.098, 0.138, 0.07, 4, 0.014), liquidG = new RoundedBoxGeometry(0.084, 0.104, 0.056, 3, 0.009);
    const collarG = cyl(0.021, 0.021, 0.014), capG = cyl(0.026, 0.026, 0.036), plateG = new THREE.PlaneGeometry(0.084, 0.0525), glowG = new THREE.PlaneGeometry(0.27, 0.32);
    const baseG = new RoundedBoxGeometry(0.108, 0.012, 0.08, 2, 0.004), hitG = new THREE.BoxGeometry(cw * 0.96, ch * 0.94, 0.12);
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    // the parts every cartridge shares are drawn once for all twelve, as instances
    const shared = [[vialG, mats.vial, 0.081], [collarG, mats.gold, 0.156], [capG, mats.frame, 0.18], [baseG, mats.gold, 0.006]].map(([geo, mat, y]) => {
      const m = new THREE.InstancedMesh(geo, mat, scents.length);
      m.userData.y = y;
      m.renderOrder = mat.transparent ? 4 : 0;
      m.frustumCulled = false;
      rack.add(m);
      return m;
    });
    const spot = new THREE.Matrix4();
    seat = (i, z, size) => {
      const { x, y } = slots[i].home;
      for (const m of shared) { m.setMatrixAt(i, spot.makeScale(size, size, size).setPosition(x, y + m.userData.y * size, z)); m.instanceMatrix.needsUpdate = true; }
    };
    scents.forEach((s, i) => {
      const g = new THREE.Group(), c = i % COLS, r = Math.floor(i / COLS);
      const home = new THREE.Vector3(left + cw * (c + 0.5), top - ch * (r + 1) + 0.014, 0.215);
      g.position.copy(home);
      const color = new THREE.Color(s.color), hsl = color.getHSL({});
      // tone mapping washes bright colours out, so the liquid is lit with a richer version of the scent's colour
      const deep = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.25), Math.min(0.5, hsl.l * 0.8));
      const liquid = new THREE.Mesh(liquidG, new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.22), emissive: deep, emissiveMap: backlit, emissiveIntensity: 0.5, roughness: 0.12, metalness: 0, envMapIntensity: 0.7 }));
      liquid.position.y = 0.071;
      const plate = new THREE.Mesh(plateG, new THREE.MeshBasicMaterial({ map: plateTexture(s) }));
      plate.position.set(0, 0.06, 0.0365);
      plate.renderOrder = 5;
      const back = new THREE.Mesh(glowG, soft(color, 0.5));
      back.position.set(home.x, home.y + 0.1, 0.032);
      rack.add(back);
      g.add(liquid, plate);
      rack.add(g);
      const hit = new THREE.Mesh(hitG, hidden);
      hit.position.set(home.x, home.y + 0.1, 0.23);
      hit.userData = { type: 'slot', index: i };
      rack.add(hit);
      slots.push({ scent: s, group: g, home, liquid: liquid.material, glow: back.material, plate: plate.material, hit, hot: 0, power: 1 });
      seat(i, home.z, 1);
    });

    // A lit frame slides to the selected bottle, with a tick once it has been chosen
    const rim = outline(cw * 0.97, ch * 0.93, 0.014);
    rim.holes.push(hole(cw * 0.97 - 0.008, ch * 0.93 - 0.008, 0.011, 0, 0));
    cursor = new THREE.Mesh(extrude(rim, 0.004, 0), new THREE.MeshBasicMaterial({ color: '#FFE2A6', toneMapped: false }));
    badge = new THREE.Mesh(new THREE.CircleGeometry(0.0165, 32), new THREE.MeshBasicMaterial({ map: checkTexture(), transparent: true, toneMapped: false }));
    badge.position.set(cw * 0.36, ch * 0.345, 0.016);
    badge.renderOrder = 7;
    cursor.add(badge);
    cursor.position.set(slots[0].home.x, slots[0].home.y + ch * 0.44, 0.272);
    rack.add(cursor);
  }

  /* Dispenser: lit holster, hose with a spray head, pump and lines */
  let nicheLight, hitNiche, hose;
  {
    const b = new Batch(nozzle), { x, y, w, h } = NICHE, z = FRONT - 0.13;
    const wall = mats.inner, dz = 0.19;
    b.add(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.01), wall, x, y, z - dz / 2 + 0.01);
    b.add(new THREE.BoxGeometry(0.01, h + 0.02, dz), wall, x - w / 2 - 0.005, y, z);
    b.add(new THREE.BoxGeometry(0.01, h + 0.02, dz), wall, x + w / 2 + 0.005, y, z);
    b.add(new THREE.BoxGeometry(w + 0.02, 0.01, dz), wall, x, y + h / 2 + 0.005, z);
    b.add(new THREE.BoxGeometry(w + 0.02, 0.01, dz), mats.frame, x, y - h / 2 - 0.005, z);
    for (let i = 0; i < 7; i++) b.add(new RoundedBoxGeometry(w - 0.06, 0.005, 0.007, 1, 0.002), mats.bronze, x, y - h / 2 + 0.003, z - 0.05 + i * 0.018);
    // holster: an arm from the back wall that ends in an open fork around the handle
    const ty = y + h / 2, rest = { x: x - 0.03, y: y + 0.0 };
    b.add(new RoundedBoxGeometry(0.03, 0.022, 0.13, 2, 0.006), mats.frame, rest.x, rest.y, z - 0.02);
    b.add(new THREE.TorusGeometry(0.0225, 0.005, 12, 36, Math.PI * 1.35), mats.gold, rest.x, rest.y, z + 0.0665, Math.PI / 2 + 0.42, 0, Math.PI * 0.825);
    // where the hose comes out of the door
    const port = { at: new THREE.Vector3(x + 0.078, 0.602, FRONT + 0.012), out: new THREE.Vector3(0, 0, 1) };
    b.add(cyl(0.027, 0.029, 0.01, 40), mats.gold, port.at.x, port.at.y, FRONT + 0.001, Math.PI / 2);
    b.add(cyl(0.0145, 0.018, 0.022), mats.frame, port.at.x, port.at.y, FRONT + 0.011, Math.PI / 2);
    b.add(cyl(0.011, 0.011, 0.2), mats.tube, port.at.x, port.at.y, FRONT - 0.1, Math.PI / 2);
    // pump body and feed lines, seen when the machine opens up
    b.add(new RoundedBoxGeometry(0.17, 0.09, 0.12, 3, 0.012), mats.steel, x, ty + 0.062, z - 0.01);
    b.add(cyl(0.034, 0.034, 0.1), mats.bronze, x - 0.035, ty + 0.15, z - 0.02);
    b.add(cyl(0.026, 0.026, 0.07), mats.gold, x + 0.045, ty + 0.14, z - 0.02);
    b.add(cyl(0.038, 0.038, 0.012), mats.frame, x - 0.035, ty + 0.2, z - 0.02);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x - 0.05 + i * 0.014, ty + 0.1, z - 0.07), new THREE.Vector3(x - 0.12, ty + 0.13 + i * 0.03, z - 0.12),
        new THREE.Vector3(x - 0.15, ty + 0.25 + i * 0.09, z - 0.13), new THREE.Vector3(x - 0.17, ty + 0.36 + i * 0.12, z - 0.1),
      ]);
      b.add(new THREE.TubeGeometry(p, 24, 0.0045, 8), mats.tube);
    }
    b.flush();
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0285, 0.0024, 10, 48), ring);
    collar.position.set(port.at.x, port.at.y, FRONT + 0.007);
    nozzle.add(collar);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.004, 0.006), led);
    strip.position.set(x, ty - 0.004, z + dz / 2 - 0.02);
    nozzle.add(strip);
    nicheLight = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, h * 1.6), soft(scents[0].color, 0.6));
    nicheLight.position.set(x, y + 0.02, z - dz / 2 + 0.018);
    nozzle.add(nicheLight);
    const lean = -0.42;
    hose = createHose({ mats, glow: ring, port, dock: { at: new THREE.Vector3(rest.x, rest.y - 0.09, z + 0.0665 + 0.09 * Math.tan(-lean)), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, 0, 0)) } });
    nozzle.add(hose.group);
    hitNiche = new THREE.Mesh(new THREE.BoxGeometry(w, h + 0.3, 0.05), new THREE.MeshBasicMaterial({ visible: false }));
    hitNiche.position.set(x, y - 0.15, FRONT + 0.02);
    hitNiche.userData = { type: 'spray' };
    nozzle.add(hitNiche);
  }

  /* Touchscreen */
  let hitScreen;
  {
    const b = new Batch(screen);
    b.add(new RoundedBoxGeometry(0.262, 0.492, 0.026, 4, 0.012), mats.frame, 0.275, 1.415, FRONT - 0.002);
    b.add(new RoundedBoxGeometry(0.21, 0.4, 0.05, 2, 0.01), mats.steel, 0.275, 1.415, FRONT - 0.04);
    b.flush();
    hitScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.469), new THREE.MeshBasicMaterial({ map: screens.main, toneMapped: false }));
    hitScreen.position.set(0.275, 1.415, FRONT + 0.0117);
    hitScreen.userData = { type: 'screen' };
    screen.add(hitScreen);
  }

  /* Payment display */
  {
    const b = new Batch(payment);
    b.add(new RoundedBoxGeometry(0.166, 0.204, 0.022, 4, 0.01), mats.frame, 0.275, 1.045, FRONT - 0.002);
    b.add(new RoundedBoxGeometry(0.12, 0.14, 0.06, 2, 0.008), mats.chip, 0.275, 1.045, FRONT - 0.045);
    b.add(cyl(0.01, 0.01, 0.004, 24), mats.gold, 0.385, 1.045, FRONT - 0.002, Math.PI / 2);
    b.flush();
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.146, 0.1825), new THREE.MeshBasicMaterial({ map: screens.pay }));
    face.position.set(0.275, 1.045, FRONT + 0.0097);
    payment.add(face);
  }

  /* Monitoring board, tucked behind the header */
  {
    const b = new Batch(iot), y = 1.76, z = 0.04;
    b.add(new RoundedBoxGeometry(0.46, 0.012, 0.26, 2, 0.004), mats.pcb, 0, y, z);
    b.add(new RoundedBoxGeometry(0.09, 0.016, 0.09, 2, 0.003), mats.chip, -0.05, y + 0.013, z);
    b.add(new RoundedBoxGeometry(0.05, 0.014, 0.07, 2, 0.003), mats.chip, 0.07, y + 0.012, z + 0.05);
    b.add(new RoundedBoxGeometry(0.11, 0.022, 0.05, 2, 0.004), mats.steel, 0.13, y + 0.017, z - 0.07);
    for (let i = 0; i < 6; i++) b.add(new THREE.BoxGeometry(0.004, 0.026, 0.08), mats.steel, -0.19 + i * 0.012, y + 0.019, z + 0.02);
    for (let i = 0; i < 8; i++) b.add(cyl(0.006, 0.006, 0.02, 12), mats.gold, -0.2 + i * 0.022, y + 0.016, z - 0.09);
    for (const s of [-1, 1]) {
      b.add(cyl(0.004, 0.004, 0.16, 10), mats.frame, s * 0.19, y + 0.085, z - 0.1);
      b.add(cyl(0.007, 0.007, 0.03, 12), mats.gold, s * 0.19, y + 0.02, z - 0.1);
    }
    b.flush();
    const dots = new Batch(iot);
    for (let i = 0; i < 3; i++) dots.add(new THREE.SphereGeometry(0.004, 10, 8), led, 0.17 + i * 0.018, y + 0.012, z + 0.1);
    dots.flush(false);
  }

  /* Exploded view: where each part travels to */
  const travel = [
    [shell, 0, 0, -0.6], [rack, -0.04, 0, 0.34], [nozzle, 0.34, -0.04, 0.62], [door, 0, 0, 1.32],
    [screen, 0.06, 0.05, 2.06], [payment, 0.1, -0.04, 1.82], [iot, 0, 0.3, -0.44],
  ].map(([g, x, y, z]) => ({ g, v: new THREE.Vector3(x, y, z) }));

  const mark = (g, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); return o; };
  const anchors = {
    cartridges: mark(rack, 0.0, 1.3, 0.27),
    dispenser: mark(nozzle, 0.33, 0.99, 0.2),
    screen: mark(screen, 0.17, 1.56, FRONT + 0.01),
    payment: mark(payment, 0.21, 1.0, FRONT + 0.01),
    iot: mark(iot, 0.2, 1.78, 0.0),
  };

  const state = { active: 0, hover: -1, mode: 'idle', explode: -1, focus: 0 };
  let clock = 0;
  const tint = new THREE.Color(scents[0].color), goal = tint.clone();
  screens.set('idle', scents[0], true);

  return {
    root, slots, screens, anchors, hose, dispenser: nozzle, state, tint,
    targets: [...slots.map((s) => s.hit), hitNiche, hitScreen],
    setScent(i) { state.active = i; goal.set(scents[i].color); screens.set(state.mode, scents[i]); },
    setMode(m) { state.mode = m; screens.set(m, scents[state.active]); },
    refresh() {
      screens.set(state.mode, scents[state.active], true);
      slots.forEach((s) => { s.plate.map.dispose(); s.plate.map = plateTexture(s.scent); });
    },
    /** e: 0 closed, 1 fully open. Parts leave in order, front first. */
    setExplode(e) {
      if (Math.abs(e - state.explode) < 1e-4) return;
      state.explode = e;
      for (const { g, v } of travel) g.position.copy(v).multiplyScalar(e);
    },
    update(t, k, calm) {
      hose.update(t - clock, calm);
      clock = t;
      tint.lerp(goal, k);
      ring.color.copy(tint).multiplyScalar(1.25);
      nicheLight.material.color.copy(tint);
      // once something is chosen, the other eleven step back
      state.focus += ((state.mode === 'idle' ? 0 : 1) - state.focus) * k;
      const { x, y } = slots[state.active].home;
      cursor.position.x += (x - cursor.position.x) * k;
      cursor.position.y += (y + 0.11 - cursor.position.y) * k;
      badge.scale.setScalar(Math.max(0.001, state.focus));
      slots.forEach((s, i) => {
        const on = i === state.active ? 1 : 0, over = i === state.hover ? 1 : 0;
        s.hot += (Math.max(on, over * 0.8) - s.hot) * k;
        const breathe = calm ? 0 : Math.sin(t * 0.9 + i * 1.7) * 0.04, back = 1 - state.focus * 0.7 * (1 - s.hot);
        s.liquid.emissiveIntensity = s.power * back * (1.05 + breathe * 2 + s.hot * 1.5);
        s.glow.opacity = s.power * back * (0.36 + breathe + s.hot * 0.62);
        s.plate.color.setScalar(1 - state.focus * 0.4 * (1 - s.hot));
        const z = s.home.z + s.hot * 0.03;
        if (Math.abs(z - s.group.position.z) > 1e-5) { const size = 1 + s.hot * 0.1; s.group.position.z = z; s.group.scale.setScalar(size); seat(i, z, size); }
      });
    },
  };
}
