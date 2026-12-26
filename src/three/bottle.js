import * as THREE from 'three';
import { drawMark } from './screens.js';
import { pen } from '../utils/helpers.js';

/* One bottle, built from code: thick glass, a liquid that stays level, a metal cap and a small enamel label. */

const HALF = { x: 0.8, y: 0.84, z: 0.36 }; // half the glass body, in scene units
const POWER = 5; // cross-section: 2 is an ellipse, higher is closer to a rectangle
const WAIST = 0.035; // how far the sides curve in towards the top and base
export const BOTTLE_SIZE = { width: 1.6, height: 2.42 };
const BASE_Y = -1.21, CENTRE = BASE_Y + HALF.y; // the body sits below the bottle's centre because the cap is on top

const signed = (v, p) => Math.sign(v) * Math.abs(v) ** p;

/** Angles around the cross-section, packed closer together where it turns. */
function angles(count) {
  const N = 4000, at = [0], pt = (t) => [signed(Math.cos(t), 2 / POWER) * HALF.x, signed(Math.sin(t), 2 / POWER) * HALF.z];
  let [px, pz] = pt(0), pa = Math.PI / 2;
  for (let i = 1; i <= N; i++) {
    const [x, z] = pt((i / N) * Math.PI * 2), a = Math.atan2(z - pz, x - px);
    let turn = Math.abs(a - pa); if (turn > Math.PI) turn = Math.PI * 2 - turn;
    at.push(at[i - 1] + Math.hypot(x - px, z - pz) + turn * 0.5);
    [px, pz, pa] = [x, z, a];
  }
  const out = [];
  for (let i = 0, k = 0; i < count; i++) { while (at[k] < (i / count) * at[N]) k++; out.push((k / N) * Math.PI * 2); }
  return out;
}

/** Skins a stack of rings. Each ring is [y, half width, half depth, power]. */
function loft(rings, around) {
  const pos = [], idx = [], n = around.length;
  for (const [y, x, z, p = POWER] of rings) for (const t of around) pos.push(signed(Math.cos(t), 2 / p) * x, y, signed(Math.sin(t), 2 / p) * z);
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + ((i + 1) % n);
    idx.push(a, a + n, b, b, a + n, b + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Rings of a rounded slab. `wall` shrinks it, which is how the liquid fits inside the glass. */
function slab({ wall = 0, floor = 0, roof = 0, base = 0.07, shoulder = 0.17, neck = 0 }) {
  const X = HALF.x - wall, Z = HALF.z - wall, lo = -HALF.y + floor, hi = HALF.y - roof, rings = [];
  const inset = (y) => WAIST * (y / HALF.y) ** 2, ring = (y, d) => rings.push([y, Math.max(0.0005, X - d), Math.max(0.0005, Z - d)]);
  rings.push([lo, 0.0005, 0.0005], [lo, X * 0.5, Z * 0.5]);
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; ring(lo + base * (1 - Math.cos(a)), inset(lo) + base * (1 - Math.sin(a))); }
  for (let i = 1; i < 18; i++) { const y = lo + base + ((hi - shoulder - lo - base) * i) / 18; ring(y, inset(y)); }
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; ring(hi - shoulder * (1 - Math.sin(a)), inset(hi - shoulder) + shoulder * (1 - Math.cos(a))); }
  const [, x, z] = rings.at(-1);
  if (neck) {
    for (let i = 1; i <= 10; i++) { const t = i / 10; rings.push([hi + 0.012 * t, x + (neck - x) * t, z + (neck - z) * t, POWER + (2 - POWER) * t]); }
    rings.push([hi + 0.03, neck - 0.008, neck - 0.008, 2], [hi + 0.12, neck - 0.01, neck - 0.01, 2]);
  } else rings.push([hi, x * 0.5, z * 0.5], [hi, 0.0005, 0.0005]);
  return rings;
}

const liquidShader = {
  vertexShader: `
    varying vec3 vP, vN, vW;
    void main() { vP = position; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform vec3 liquidA, liquidB, deepA, deepB, light, eye, surfaceN, surfaceP, box; uniform float blend, time, level;
    varying vec3 vP, vN, vW;
    float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void main() {
      // The surface stays level while the bottle leans, so cut the liquid along a world plane
      if (dot(vW - surfaceP, surfaceN) > 0.) discard;
      vec3 rd = normalize(vP - eye), n = normalize(vN);
      bool top = !gl_FrontFacing; // seeing the inside of the far wall means looking down through the surface
      vec3 r = top ? rd : refract(rd, n, .78);
      // Follow the ray to the far wall: longer paths soak up more light
      vec3 inv = 1. / (r + sign(r) * 1e-4), far = (sign(r) * box - vP) * inv;
      float len = clamp(min(far.x, min(far.y, far.z)), 0., 1.8);
      vec3 q = vP + r * len;
      // The new fragrance rises through the old one
      float swirl = noise(q * 3.2 + vec3(0., -time * .25, 0.)) * .55 + noise(q * 7. + time * .2) * .2;
      float m = smoothstep(-.2, .2, blend * 2.7 - .85 - (q.y / box.y * .5 + .5) * .95 - swirl);
      vec3 body = mix(liquidA, liquidB, m), deep = mix(deepA, deepB, m);
      // Light stands behind the bottle, low and slightly left. The core glows, corners and long paths go deep.
      vec2 at = q.xy / box.xy;
      float core = exp(-dot((at - vec2(-.12, -.25)) * vec2(1.05, .85), (at - vec2(-.12, -.25)) * vec2(1.05, .85)) * 1.55);
      float soak = clamp(1. - exp(-len * 1.05) * (.5 + core * .8), 0., 1.);
      vec3 c = mix(body, deep, soak * .95) * (.16 + core * 1.12);
      c += light * body * pow(core, 5.) * .34;
      // Bent images of the studio strips, sliding across the far wall as the bottle turns
      float strips = smoothstep(.1, .0, abs(at.x - .62)) * .5 + smoothstep(.05, .0, abs(at.x + .8)) * .8 + smoothstep(.03, .0, abs(at.x + .93));
      c += body * light * strips * (.35 + .4 * core);
      c += light * body * smoothstep(-.82, -.98, at.y) * (.25 + .6 * core); // caustic along the base
      float edge = pow(1. - abs(dot(rd, n)), 2.5);
      c = mix(c, deep * .3, edge * .75);
      // Dip tube, found by crossing the ray with a thin upright cylinder
      vec2 d = r.xz, o = vP.xz; float A = dot(d, d), B = dot(o, d), t = -B / A, miss = length(o + d * t);
      if (t > 0. && t < len && vP.y + r.y * t > -box.y * .93) { float e = miss / .03; c = mix(c, c * .62 + light * .24 * smoothstep(.45, 1., e), smoothstep(1., .9, e) * .8); }
      if (top) c = mix(body, light, .3) * (.3 + .6 * core) + light * .06;
      else { float rim = smoothstep(.022, .0, -dot(vW - surfaceP, surfaceN)); c += light * rim * .4; }
      gl_FragColor = vec4(c * level, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/** The label: near-black enamel with one gold line. Redrawn once per fragrance, then kept. */
function labelTexture(name) {
  const c = document.createElement('canvas'), g = pen(c);
  c.width = 768; c.height = 540;
  g.scale(0.75, 0.75);
  g.fillStyle = '#0B0B0D'; g.fillRect(0, 0, 1024, 720);
  g.strokeStyle = '#C6A15B'; g.lineWidth = 5; g.strokeRect(34, 34, 956, 652);
  drawMark(g, 467, 84, 90, '#F5F3EF', '#C6A15B');
  g.fillStyle = '#F5F3EF'; g.textAlign = 'center';
  const words = name.split(' ');
  let size = 146;
  g.letterSpacing = '-6px';
  do g.font = `600 ${--size}px Sora, sans-serif`; while (Math.max(...words.map((w) => g.measureText(w).width)) > 820); // long names shrink to fit
  words.forEach((w, i) => g.fillText(w, 512, (words.length > 1 ? 340 : 430) + i * 146));
  g.fillStyle = '#D9BC80'; g.font = '500 42px Manrope, sans-serif'; g.letterSpacing = '0px';
  g.fillText(name === 'Scent-Station' ? 'Fragrance that moves with you' : 'Scent-Station', 512, 616);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** A patch that follows the curve of the glass. */
function labelGeometry(w, h, y0) {
  const g = new THREE.PlaneGeometry(w, h, 28, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + y0, d = WAIST * (y / HALF.y) ** 2;
    p.setXYZ(i, x, y, (HALF.z - d) * (1 - Math.abs(x / (HALF.x - d)) ** POWER) ** (1 / POWER) + 0.004);
  }
  g.computeVertexNormals();
  return g;
}

export function createBottle({ names, light, dispersion }) {
  const root = new THREE.Group(), body = new THREE.Group();
  body.position.y = CENTRE;
  root.add(body);
  const around = angles(light ? 96 : 144);

  const glass = new THREE.Mesh(loft(slab({ neck: 0.17 }), around), new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.05, metalness: 0, transmission: 1, thickness: 0.34, ior: 1.46, dispersion,
    attenuationColor: '#eaf2f4', attenuationDistance: 4, specularIntensity: 1, envMapIntensity: 1.15,
  }));

  // The solid heel of glass under the liquid carries its colour, brightest where the glass turns a corner
  const heel = { value: new THREE.Color() };
  glass.material.onBeforeCompile = (shader) => {
    shader.uniforms.heel = heel;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 heel; varying float vY;').replace('#include <opaque_fragment>', `
      { float turnAway = 1. - abs(dot(normalize(normal), normalize(vViewPosition)));
        float low = smoothstep(-.6, -.7, vY); outgoingLight += heel * low * (.035 + .5 * pow(turnAway, 1.6) + .16 * smoothstep(-.76, -.835, vY));
        outgoingLight += heel * (1. - low) * pow(turnAway, 3.) * .12; }
      #include <opaque_fragment>`);
  };

  const u = Object.fromEntries(['liquidA', 'liquidB', 'deepA', 'deepB', 'light'].map((k) => [k, { value: new THREE.Color() }]));
  Object.assign(u, { eye: { value: new THREE.Vector3() }, surfaceN: { value: new THREE.Vector3(0, 1, 0) }, surfaceP: { value: new THREE.Vector3() },
    heel, box: { value: new THREE.Vector3(HALF.x - 0.085, HALF.y - 0.14, HALF.z - 0.085) }, blend: { value: 0 }, time: { value: 0 }, level: { value: 1 } });
  const liquid = new THREE.Mesh(loft(slab({ wall: 0.075, floor: 0.19, roof: 0.07, base: 0.09, shoulder: 0.15 }), around), new THREE.ShaderMaterial({ ...liquidShader, uniforms: u, side: THREE.DoubleSide }));
  body.add(liquid, glass);

  const gold = new THREE.MeshPhysicalMaterial({ color: '#CDA962', metalness: 1, roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.1, envMapIntensity: 1.25 });
  const satin = new THREE.MeshStandardMaterial({ color: '#A98649', metalness: 1, roughness: 0.38, envMapIntensity: 1.1 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.13, 64), satin);
  collar.position.y = HALF.y + 0.06;
  const capRings = [], CAP = { x: 0.33, z: 0.25, h: 0.6, r: 0.035 };
  capRings.push([0, 0.0005, 0.0005], [0, CAP.x - 0.02, CAP.z - 0.02]);
  for (const [top, from] of [[0, 0], [1, 0]]) for (let i = from; i <= 6; i++) {
    const a = (i / 6) * Math.PI / 2, s = top ? 1 - Math.cos(a) : 1 - Math.sin(a), y = top ? CAP.h - CAP.r * (1 - Math.sin(a)) : CAP.r * (1 - Math.cos(a));
    capRings.push([y, CAP.x - CAP.r * s, CAP.z - CAP.r * s]);
  }
  capRings.push([CAP.h, CAP.x * 0.5, CAP.z * 0.5], [CAP.h, 0.0005, 0.0005]);
  const cap = new THREE.Mesh(loft(capRings, around), gold);
  cap.position.y = HALF.y + 0.115;
  const band = new THREE.Mesh(loft([[0, CAP.x + 0.004, CAP.z + 0.004], [0.022, CAP.x + 0.004, CAP.z + 0.004]], around), new THREE.MeshStandardMaterial({ color: '#17130b', metalness: 0.9, roughness: 0.35 }));
  band.position.y = cap.position.y + 0.1;
  body.add(collar, cap, band);

  // `transparent` keeps the labels out of the pass that the glass refracts, so they never ghost around their own edges
  const labels = [], label = (i) => (labels[i] ??= labelTexture(names[i]));
  const enamel = (map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.34, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.22, transparent: true, envMapIntensity: 0.55 });
  const front = new THREE.Mesh(labelGeometry(0.74, 0.52, -0.12), enamel(label(0)));
  const back = new THREE.Mesh(front.geometry, enamel(label(Math.min(1, names.length - 1))));
  back.rotation.y = Math.PI;
  body.add(front, back);

  const inverse = new THREE.Matrix4(), fill = new THREE.Vector3();
  return {
    root, u,
    setLabels(a, b) { [[front, a], [back, b]].forEach(([side, i]) => { side.material.map = side.material.emissiveMap = label(Math.min(i, names.length - 1)); }); },
    prepare(renderer, i) { renderer.initTexture(label(i)); },
    /** Redraws the labels once the web fonts are in. */
    redraw() { labels.forEach((t, i) => { t.image = labelTexture(names[i]).image; t.needsUpdate = true; }); },
    update(camera) {
      root.updateMatrixWorld(true);
      u.eye.value.copy(camera.position).applyMatrix4(inverse.copy(liquid.matrixWorld).invert());
      u.surfaceP.value.copy(fill.set(0, HALF.y * 0.56, 0)).applyMatrix4(liquid.matrixWorld);
    },
    dispose() { labels.forEach((t) => t.dispose()); },
  };
}
