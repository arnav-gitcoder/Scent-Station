import * as THREE from 'three';
import { gsap } from 'gsap';
import { createMachine } from './vending-machine.js';
import { createLighting } from './lighting.js';
import { createDust, createSpray } from './particles.js';
import { createInteractions } from './interactions.js';
import { createQuality } from './quality.js';
import { breathe, debugging } from '../utils/helpers.js';

const FOV = 24;
const clamp = THREE.MathUtils.clamp;
const ease = (x) => x * x * (3 - 2 * x);

/**
 * A pose is where the machine sits on screen and how it is seen.
 * fit: machine height as a share of the viewport height. cx, cy: its offset from the centre, as a share of the viewport.
 * look, lx: the height and sideways position on the machine, in metres, that sit at that point. yaw and pitch in radians. open: exploded view, 0 to 1.
 */
const WIDE = {
  hero: { fit: 0.8, cx: 0.155, cy: 0.035, look: 0.97, lx: 0, yaw: -0.34, pitch: 0.05, open: 0 },
  problem: { fit: 1.5, cx: -0.29, cy: 0.02, look: 1.2, lx: 0, yaw: 0.36, pitch: 0.03, open: 0 },
  steps: [
    { fit: 0.9, cx: 0.2, cy: -0.085, look: 1.2, lx: 0, yaw: -0.3, pitch: 0.04, open: 0 },
    { fit: 1.06, cx: 0.215, cy: -0.085, look: 1.185, lx: 0, yaw: -0.12, pitch: 0.02, open: 0 },
    { fit: 1.3, cx: 0.25, cy: -0.085, look: 1.24, lx: 0.2, yaw: 0.12, pitch: 0.02, open: 0 },
    { fit: 0.92, cx: 0.24, cy: -0.085, look: 0.98, lx: 0.1, yaw: -0.2, pitch: 0.06, open: 0 },
  ],
  closed: { fit: 0.6, cx: 0, cy: 0.09, look: 0.98, lx: 0, yaw: -0.7, pitch: 0.12, open: 0 },
  open: { fit: 0.52, cx: 0.075, cy: 0.065, look: 1.1, lx: 0, yaw: -0.72, pitch: 0.16, open: 1 },
  exit: { fit: 0.42, cx: 0, cy: 0.06, look: 1.0, lx: 0, yaw: 0.3, pitch: 0.1, open: 0 },
};
const TALL = {
  hero: { fit: 0.62, cx: 0, cy: 0.38, look: 1.24, lx: 0, yaw: -0.3, pitch: 0.04, open: 0 },
  lower: { fit: 0.5, cx: 0, cy: -0.11, look: 0.97, lx: 0, yaw: -0.4, pitch: 0.05, open: 0 },
  problem: { fit: 0.95, cx: 0.1, cy: -0.27, look: 1.25, lx: 0, yaw: 0.5, pitch: 0.03, open: 0 },
  steps: [
    { fit: 0.44, cx: 0, cy: -0.055, look: 1.1, lx: 0, yaw: -0.25, pitch: 0.04, open: 0 },
    { fit: 0.53, cx: 0, cy: -0.06, look: 1.16, lx: 0, yaw: -0.12, pitch: 0.02, open: 0 },
    { fit: 0.72, cx: 0, cy: -0.06, look: 1.28, lx: 0.16, yaw: 0.12, pitch: 0.02, open: 0 },
    { fit: 0.58, cx: 0, cy: -0.04, look: 1.0, lx: 0.12, yaw: -0.24, pitch: 0.06, open: 0 },
  ],
  closed: { fit: 0.42, cx: 0, cy: 0.0, look: 0.98, lx: 0, yaw: -0.6, pitch: 0.12, open: 0 },
  open: { fit: 0.25, cx: 0.06, cy: 0.0, look: 1.05, lx: 0, yaw: -0.8, pitch: 0.18, open: 1 },
  exit: { fit: 0.3, cx: 0, cy: 0, look: 1.0, lx: 0, yaw: 0.2, pitch: 0.1, open: 0 },
};
const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; };

/** Built in pieces with a pause after each, so the opening screen keeps moving. */
export async function createStage(host, scents, { calm, onPick, onSpray, onHover }) {
  const canvas = host.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.debug.checkShaderErrors = debugging; // asking for shader logs makes the page wait for the graphics driver
  renderer.setClearColor('#08090B', 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only when something that casts a shadow has moved
  const quality = createQuality(renderer, () => apply());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.3, 40);

  await breathe();
  const machine = createMachine(scents);
  await breathe();
  const turntable = new THREE.Group();
  turntable.add(machine.root);
  scene.add(turntable);

  if (!quality.settings.clearcoat) machine.root.traverse((o) => { if (o.material?.clearcoat) o.material.clearcoat = 0; });
  const lights = createLighting({ renderer, scene, turntable, machine, shadow: quality.settings.shadow });
  await breathe();
  const dust = createDust(coarse ? 130 : 260);
  scene.add(dust.points);
  const spray = createSpray(coarse ? 260 : 520);
  machine.dispenser.add(spray.points);

  /* State driven from outside: scroll progress per transition, 0 to 1 */
  const at = { hero: 0, problem: 0, how: 0, step: 0, tech: 0, open: 0, exit: 0 };
  let set = WIDE, pose = { ...WIDE.hero }, w = 1, h = 1, dpr = 1, visible = false, ready = false, raf = 0, last = 0, drawn = 0, time = 0, awake = 0;
  const intro = { spin: calm ? 0 : 2.6, light: calm ? 1 : 0 };
  const off = new AbortController(); // removes every listener at once in dispose()

  const controls = createInteractions({
    host, camera, machine, calm, onPick, onSpray, onHover, signal: off.signal,
    view: () => ({ w, h, pose, at, visible }),
  });
  const { user, mouse } = controls;

  function target() {
    let p = set.hero;
    if (set.lower) p = mix(p, set.lower, ease(at.hero));
    p = mix(p, set.problem, ease(at.problem));
    if (at.how > 0) {
      const i = Math.min(2, Math.floor(at.step)), f = ease(clamp((at.step - i - 0.45) / 0.55, 0, 1));
      p = mix(p, mix(set.steps[i], set.steps[i + 1], f), ease(at.how));
    }
    if (at.tech > 0) p = mix(p, set.closed, ease(at.tech));
    if (at.open > 0) p = mix(p, set.open, ease(at.open));
    if (at.exit > 0) p = mix(p, set.exit, ease(at.exit));
    if (set === TALL && w >= 600) { // upright tablets have room for a larger machine above the steps
      const more = ease(at.how) * (1 - ease(at.tech));
      p = { ...p, fit: p.fit * (1 + 0.2 * more), cy: p.cy + 0.03 * more };
    }
    // squarer screens, such as a tablet on its side, leave less room beside the text
    const room = set === WIDE ? clamp(w / h / 1.55, 0.7, 1) : 1;
    return room < 1 ? { ...p, fit: p.fit * room, cx: p.cx - (1 - room) * 0.14 * (1 - ease(at.problem)) } : p;
  }

  function resize() {
    w = host.clientWidth; h = host.clientHeight;
    set = w / h < 0.95 ? TALL : WIDE;
    apply();
  }
  function apply() {
    dpr = quality.ratio(w, h);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    dust.u.px.value = spray.u.px.value = dpr * h / 900 * 2.2;
  }

  /** Full frame rate while something is going on, half of it while the machine only drifts. */
  const stir = () => { awake = performance.now() + 900; };
  for (const type of ['scroll', 'pointermove', 'pointerdown', 'keydown']) addEventListener(type, stir, { passive: true, signal: off.signal });

  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const gap = now - last;
    last = now;
    const busy = now < awake || user.down || intro.light < 1 || intro.spin > 0.01 || machine.hose.busy;
    if (!busy && now - drawn < 25) return;
    if (busy) quality.frame(gap); else quality.rest();
    const dt = (now - drawn) / 1000;
    drawn = now;
    draw(clamp(dt, 0, 0.05)); // the first frame's timestamp can be earlier than the moment it was requested
  }

  // Shadows: remember how things stood when they were last drawn
  const cast = { yaw: 9, open: -1, x: 9 };
  let first = true;
  function shadows() {
    if (first) { first = false; return; } // the opening frame has enough to do, so they join on the next one
    const yaw = turntable.rotation.y, { x } = machine.root.position;
    if (!machine.hose.busy && !cast.hose && Math.abs(yaw - cast.yaw) < 0.012 && Math.abs(pose.open - cast.open) < 0.002 && Math.abs(x - cast.x) < 0.002) return;
    Object.assign(cast, { yaw, open: pose.open, x, hose: machine.hose.busy });
    renderer.shadowMap.needsUpdate = true;
  }

  function draw(dt) {
    time += dt;
    const k = calm ? 1 : 1 - Math.exp(-dt * 5.5), goal = target();
    for (const key of Object.keys(pose)) pose[key] += (goal[key] - pose[key]) * k;

    const free = 1 - clamp(at.problem * 4, 0, 1);
    controls.update(k, free);
    const drift = calm ? 0 : Math.sin(time * 0.32) * (0.16 * free + 0.04);
    turntable.rotation.y = pose.yaw + user.yaw + drift + intro.spin + (calm ? 0 : mouse.sx * 0.07);
    const pitch = clamp(pose.pitch + user.pitch + (calm ? 0 : mouse.sy * 0.035), -0.03, 0.6);

    const dist = 1.92 / pose.fit / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.position.set((calm ? 0 : mouse.sx * 0.12), pose.look + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    camera.lookAt(0, pose.look, 0);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -pose.cx * w, -pose.cy * h, w, h);

    machine.root.position.x = -pose.lx;
    machine.setExplode(pose.open);
    machine.update(time, calm ? 1 : 1 - Math.exp(-dt * 7), calm);
    lights.update(intro.light, pose.open, machine.tint);
    dust.u.tint.value.copy(machine.tint);
    spray.u.tint.value.copy(machine.tint);
    if (!calm) dust.u.t.value = time;
    if (!calm) { machine.dispenser.updateWorldMatrix(true, true); spray.update(dt, machine.hose.tip, machine.hose.spraying); }
    else if (spray.points.visible && !machine.hose.busy) spray.clear();

    dust.u.power.value = intro.light * (calm ? 0.5 : 1);
    shadows();
    renderer.render(scene, camera);
    api.onFrame?.();
  }

  const v = new THREE.Vector3();
  const api = {
    machine, at, canvas, renderer,
    onFrame: null,
    get tall() { return set === TALL; },
    get openness() { return pose.open; },
    /** Screen position of a 3D point, in pixels inside the stage. */
    project(obj) { obj.getWorldPosition(v).project(camera); return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h]; },
    /** Lifts the hose out and sprays. */
    fire() {
      stir();
      machine.hose.near = set === TALL ? 0.42 : at.how > 0.5 ? 0 : 0.16;
      machine.hose.lift();
      if (!calm) return;
      machine.hose.update(0, true);
      machine.dispenser.updateWorldMatrix(true, true);
      spray.still(machine.hose.tip);
    },
    reset: () => controls.reset(),
    nudge: (d) => controls.nudge(d),
    /** Lights come up shelf by shelf while the machine turns to face the visitor. */
    intro() {
      if (calm) return;
      machine.slots.forEach((s) => { s.power = 0; });
      gsap.timeline()
        .to(intro, { light: 1, duration: 2.2, ease: 'power2.inOut' }, 0.1)
        .to(intro, { spin: 0, duration: 3.6, ease: 'power3.out' }, 0)
        .to(machine.slots, { power: 1.5, duration: 0.22, stagger: 0.09, ease: 'power2.out' }, 0.7)
        .to(machine.slots, { power: 1, duration: 0.8, stagger: 0.09 }, 1);
    },
    setVisible(on) {
      visible = on;
      if (on && ready && !raf) { last = drawn = performance.now(); quality.rest(); raf = requestAnimationFrame(frame); }
    },
    /** Compiles every shader in the background, so the first frame does not freeze the page. */
    async prepare() {
      pose = { ...target() };
      machine.root.updateMatrixWorld(true);
      await renderer.compileAsync(scene, camera);
      ready = true;
    },
    draw,
    stop() { visible = false; cancelAnimationFrame(raf); raf = 0; },
    /** Frees the GPU, the frame loop and every listener. */
    dispose() {
      api.stop();
      off.abort();
      sizes.disconnect();
      gsap.killTweensOf([user, intro, ...machine.slots]);
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
      });
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  resize();
  pose = { ...target() };
  return api;
}
