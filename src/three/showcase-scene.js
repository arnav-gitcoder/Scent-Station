import * as THREE from 'three';
import { createBottle, BOTTLE_SIZE } from './bottle.js';
import { AIRS, createBackdrop, wordTexture } from './backdrop.js';
import { createIngredients } from './ingredients.js';
import { studioEnvironment } from './lighting.js';
import { createQuality } from './quality.js';
import { debugging } from '../utils/helpers.js';

const FOV = 26, LEAN = THREE.MathUtils.degToRad(-12);
const { clamp, lerp } = THREE.MathUtils;
const ease = (x) => x * x * (3 - 2 * x);

/** Where the bottle sits. fit: its height as a share of the screen. cx, cy: offset from the middle, as a share of the screen. */
const NAV = 88; // the site's navigation bar, in pixels
const WIDE = { fit: 0.77, cx: -0.225, cy: 0.005 };
/** Small camera moves, one per fragrance: side, height and distance. */
const SHOTS = [[-0.35, 0.3, 1], [0.3, 0.52, 1.03], [-0.2, 0.02, 0.98], [0.25, 0.34, 1]];

const STUDIO = [
  ['#ffffff', 13, 0.5, 6, -4.6, 0.8, 3.2], ['#ffffff', 7, 0.3, 6, 4.4, 0.6, 3], ['#fff1d8', 5, 0.9, 6, 5, 0.4, -2.4],
  ['#ffffff', 5, 1, 6, -4.6, 0.4, -2.6], ['#ffffff', 4.5, 5, 1.4, 0, 6, 1], ['#ffffff', 1.3, 1.4, 5, -1.9, 0.5, 7.2], ['#ffffff', 0.3, 3, 5, 1.6, 0.5, 7.2], ['#ffffff', 6, 5, 0.35, 0, -4.6, 3.4], ['#ffffff', 3, 4, 0.5, 0, -5, -2],
];

const free = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 300 }) : setTimeout(r, 30)));

/** The single bottle, its light and its surroundings. Everything is a function of `state`, which the scroll timeline drives. */
export async function createShowcase(host, looks, names, { calm, state, wordsTop }) {
  const canvas = host.querySelector('canvas'), coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.debug.checkShaderErrors = debugging; // asking for shader logs makes the page wait for the graphics driver
  const quality = createQuality(renderer, () => apply());
  renderer.setClearColor('#08090B', 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 30);
  // Built in pieces with a pause after each, so the page keeps scrolling meanwhile
  await free();
  scene.environment = studioEnvironment(renderer, STUDIO);
  await free();

  const backdrop = createBackdrop(coarse), rig = new THREE.Group();
  const bottle = createBottle({ names: [...names, 'Scent-Station'], light: coarse, dispersion: quality.settings.dispersion });
  rig.add(bottle.root);
  await free();
  const key = new THREE.DirectionalLight('#ffffff', 2.4), fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.4), rim = new THREE.PointLight('#ffffff', 16, 9, 2);
  key.position.set(-3, 3.4, 4); rim.position.set(2, 1.5, -2.2);
  scene.add(backdrop.mesh, rig, key, fill, rim);

  // Soft contact shadow with the liquid's colour spilling into it
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tint: { value: new THREE.Color() }, time: { value: 0 }, ripple: { value: 0 }, level: { value: 1 }, turn: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 tint; uniform float time, ripple, level, turn; varying vec2 vP;
      void main() {
        float c = cos(turn), s = sin(turn); vec2 q = mat2(c, -s, s, c) * vP; float body = length(q / vec2(.86, .46)), d = length(vP);
        float shade = smoothstep(1.7, .3, body) * .9, spill = exp(-pow(length((vP - vec2(.35, .1)) / vec2(1.25, .8)), 2.) * 1.6);
        float rings = ripple * (.5 + .5 * sin(d * 17. - time * 1.6)) * smoothstep(2.3, .5, d) * smoothstep(.4, .9, d);
        vec3 col = tint * (spill * .2 * (1. - shade * .8) + rings * .07) * level * smoothstep(2.4, 1.2, d);
        gl_FragColor = vec4(col, shade * smoothstep(2.4, 1., d)); // premultiplied: alpha darkens, colour adds
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.5;
  scene.add(floor);

  const tone = looks.map((l) => Object.fromEntries(['liquid', 'deep', 'glow', 'light'].map((k) => [k, new THREE.Color(l[k])])));
  const words = [], word = (i) => (words[i] ??= wordTexture(names[i].split(' ')[0])); // built when a fragrance first comes near
  const sets = looks.map(() => null), grown = looks.map(() => -1); // grown: -1 until a set may be drawn, then 0 to 1 as it appears

  const mixed = new THREE.Color();
  let w = 1, h = 1, tall = false, pose = WIDE, visible = false, ready = false, raf = 0, last = 0, drawn = 0, awake = 0, time = 0, lastTurn = state.turn, slosh = 0, sloshV = 0;
  function resize() {
    w = host.clientWidth || 1; h = host.clientHeight || 1; tall = w / h < 0.95;
    const room = wordsTop() - NAV; // upright screens: the bottle gets what is left between the navigation and the words
    pose = tall ? { fit: (room * 0.96) / h, cx: 0, cy: (NAV + room / 2) / h - 0.5 } : WIDE;
    apply();
    if (!raf && ready) draw(0);
  }
  function apply() {
    const dpr = quality.ratio(w, h);
    renderer.transmissionResolutionScale = quality.settings.glass;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    backdrop.resize(w * dpr, h * dpr);
  }

  function draw(dt) {
    time += dt;
    const last = looks.length - 1, at = clamp(state.blend, 0, last), i = Math.min(Math.floor(at), Math.max(0, last - 1)), j = Math.min(i + 1, last), f = at - i, s = ease(f);
    const A = tone[i], B = tone[j], enter = ease(state.enter), idle = calm ? 0 : 1;

    // Bottle: the scroll turns it, and a slow breath keeps it alive in between
    const turn = state.turn - (1 - enter) * 1.5;
    bottle.root.rotation.y = turn + Math.sin(time * 0.45) * 0.035 * idle;
    rig.rotation.z = LEAN * (1 - state.finale * 0.35) + Math.sin(time * 0.6) * 0.008 * idle;
    rig.position.y = Math.sin(time * 0.8) * 0.018 * idle - (1 - enter) * 0.7;
    // Liquid leans against the turn, then settles
    if (dt > 0 && !calm) {
      const push = clamp((state.turn - lastTurn) / dt, -9, 9);
      sloshV += (-slosh * 60 - sloshV * 5 - push * 0.9) * dt;
      slosh = clamp(slosh + sloshV * dt, -0.2, 0.2);
    }
    lastTurn = state.turn;
    const u = bottle.u;
    u.surfaceN.value.set(slosh, 1, slosh * 0.4 + Math.sin(time * 1.3) * 0.006 * idle).normalize();
    u.liquidA.value.copy(A.liquid); u.liquidB.value.copy(B.liquid); u.deepA.value.copy(A.deep); u.deepB.value.copy(B.deep);
    u.light.value.lerpColors(A.light, B.light, s);
    u.blend.value = i === j ? 0 : f; u.time.value = time; u.level.value = 0.25 + 0.75 * enter;
    // Neighbouring scents sit on opposite sides of the bottle, so each label is swapped while it faces away
    bottle.setLabels(2 * Math.round(at / 2), 2 * Math.round((at - 1) / 2) + 1);

    // Camera
    const a = SHOTS[i % SHOTS.length], b = SHOTS[j % SHOTS.length], shot = a.map((v, k) => lerp(v, b[k], s)), pull = 1 + Math.sin(f * Math.PI) * 0.05;
    const room = tall ? 1 : clamp(w / h / 1.6, 0.56, 1);
    const dist = ((BOTTLE_SIZE.height + 0.3) / (pose.fit * room) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))) * shot[2] * pull;
    camera.position.set(shot[0] * (tall ? 0.4 : 1), shot[1], dist);
    camera.lookAt(0, 0, 0);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -pose.cx * w, -pose.cy * h, w, h);

    // Light and air
    u.heel.value.lerpColors(A.liquid, B.liquid, s);
    const bu = backdrop.u;
    // Cross-fade through the dark rather than through grey
    const outgo = (1 - s) ** 1.7, income = s ** 1.7;
    bu.glow.value.copy(A.glow).multiplyScalar(outgo).add(mixed.copy(B.glow).multiplyScalar(income));
    for (const air of AIRS) bu[air].value = 0;
    bu[looks[i].air].value += 1 - s; if (j !== i) bu[looks[j].air].value += s;
    bu.centre.value.set(0.5 + pose.cx, 0.5 - pose.cy); bu.aspect.value = w / h; bu.size.value = tall ? 0.62 : 1; bu.time.value = calm ? 6 : time; bu.level.value = 0.2 + 0.8 * enter;
    bu.wordA.value = word(i).t; bu.wordB.value = word(j).t; bu.wordMix.value = i === j ? 0 : f;
    const ratio = lerp(word(i).ratio, word(j).ratio, f > 0.5 ? 1 : 0), wide = tall ? 0.98 : 0.56;
    bu.wordBox.value.set(0.5 + pose.cx, 0.5 - pose.cy + (tall ? 0.02 : 0.03), wide, (wide * w) / h / ratio);
    key.color.lerpColors(A.light, B.light, s); fill.groundColor.copy(bu.glow.value).multiplyScalar(1.6); rim.color.copy(u.light.value);
    scene.environmentIntensity = 0.15 + 0.85 * enter; key.intensity = 2.4 * enter; rim.intensity = 16 * enter; fill.intensity = 1.1 * enter;
    const fu = floor.material.uniforms;
    fu.tint.value.copy(A.liquid).multiplyScalar(outgo).add(mixed.copy(B.liquid).multiplyScalar(income)); fu.time.value = time; fu.turn.value = turn; fu.ripple.value = bu.water.value; fu.level.value = enter;

    // Ingredients that are not ready yet are left out, and grow in once they are, so nobody waits for them
    looks.forEach((_, k) => {
      if (grown[k] < 0) return;
      const near = Math.abs(at - k) < 1;
      grown[k] = calm || !near ? 1 : Math.min(1, grown[k] + dt * 1.6);
      if (near) sets[k].update(at - k + (k === 0 ? -(1 - enter) * 0.8 : 0), time * idle, ease(grown[k]));
      else sets[k].group.visible = false;
    });
    camera.updateMatrixWorld();
    rig.updateMatrixWorld(true);
    bottle.update(camera);
    backdrop.paint(renderer);
    renderer.render(scene, camera);
  }

  // Full frame rate while the scroll is moving the bottle, half of it while it only breathes
  const off = new AbortController();
  addEventListener('scroll', () => { awake = performance.now() + 1200; }, { passive: true, signal: off.signal });
  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    const gap = now - last, busy = now < awake;
    last = now;
    if (!busy && now - drawn < 25) return;
    if (busy) quality.frame(gap); else quality.rest();
    const dt = (now - drawn) / 1000;
    drawn = now;
    draw(clamp(dt, 0, 0.05));
  }

  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  resize();
  /**
   * Shaders compile in the background, but a batch of them keeps every processor core busy and the page stutters.
   * So they go one at a time. `behind` prepares them for the picture that the glass bends instead of for the screen.
   */
  async function compile(root, view, behind = false) {
    const seen = new Set();
    root.traverse((o) => { if (o.isMesh && ![...seen].some((x) => x.material === o.material)) seen.add(o); });
    for (const o of seen) {
      const m = o.material;
      if (behind && [m].flat().every((x) => x.transparent || x.transmission > 0)) continue; // three.js leaves these out of that picture
      const tone = renderer.toneMapping;
      if (behind) { renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(backdrop.air); }
      const done = renderer.compileAsync(o, view, root === backdrop.scene ? root : scene);
      if (behind) { renderer.setRenderTarget(null); renderer.toneMapping = tone; }
      await done;
      await free();
      if (gone) return;
    }
  }
  // Build, compile and upload each fragrance in idle moments, the nearest one first, so nothing stutters on arrival
  let gone = false;
  async function prepare(i) {
    sets[i] = createIngredients(looks[i].ingredients);
    const { group } = sets[i], what = grown.some((g) => g >= 0) ? group : scene; // the first one brings the bottle and the floor along
    group.visible = false;
    scene.add(group);
    await free();
    await compile(what, camera);
    if (gone) return;
    await compile(what, camera, true);
    if (gone) return;
    const pictures = new Set([word(i).t]);
    group.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture) pictures.add(v); });
    for (const t of pictures) { await free(); if (gone) return; renderer.initTexture(t); }
    await free();
    if (gone) return;
    bottle.prepare(renderer, i);
    await free();
    if (gone) return;
    grown[i] = visible ? 0 : 1;
    if (ready) rehearse(i);
  }
  /** Draws a fragrance once ahead of time, then puts the current picture back before the browser shows anything. */
  function rehearse(i) {
    const { blend } = state, near = Math.abs(blend - i) < 1;
    if (visible && (near || performance.now() < awake)) return; // the next frame shows it, or the visitor is scrolling
    if (!near) { state.blend = i; draw(0); state.blend = blend; }
    draw(0);
  }
  const first = (async () => {
    await compile(backdrop.scene, backdrop.lens, true);
    const waiting = looks.map((_, i) => i), nearest = () => waiting.splice(waiting.reduce((a, k, n) => (Math.abs(k - state.blend) < Math.abs(waiting[a] - state.blend) ? n : a), 0), 1)[0];
    await prepare(nearest());
    if (gone) return;
    ready = true;
    draw(0);
    (async () => { while (waiting.length && !gone) { await free(); if (!gone) await prepare(nearest()); } })().catch((err) => console.warn('A fragrance will load when it is reached.', err));
  })();

  return {
    canvas, renderer, draw, ready: first,
    redraw() { bottle.redraw(); words.forEach((x, i) => { const fresh = wordTexture(names[i].split(' ')[0]); x.t.dispose(); Object.assign(x, fresh); }); draw(0); },
    /** Runs the frame loop only while the section is on screen. With reduced motion it draws single frames instead. */
    setVisible(on) {
      visible = on && !calm;
      if (visible && ready && !raf) { last = drawn = performance.now(); quality.rest(); raf = requestAnimationFrame(frame); }
      if (on && calm && ready) draw(0);
    },
    dispose() {
      gone = true; visible = false; cancelAnimationFrame(raf); raf = 0; sizes.disconnect(); off.abort(); backdrop.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } o.isInstancedMesh && o.dispose(); });
      words.forEach((x) => x.t.dispose()); bottle.dispose(); scene.environment?.dispose(); renderer.dispose();
    },
  };
}
