import * as THREE from 'three';

const pointMaterial = (vertex, fragment, uniforms) => new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vertex, fragmentShader: fragment,
});

/** Scent drifting in the air around the machine. All motion happens on the GPU. */
export function createDust(count) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    pos.set([(Math.random() - 0.5) * 5.2, Math.random() * 2.8, (Math.random() - 0.5) * 3.4], i * 3);
    seed.set([Math.random(), Math.random() ** 3], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
  const u = { t: { value: 0 }, px: { value: 1 }, tint: { value: new THREE.Color() }, power: { value: 1 } };
  const m = pointMaterial(`
    attribute vec2 seed; uniform float t, px; varying float a; varying float k;
    void main() {
      vec3 p = position;
      p.y = mod(p.y + t * (.018 + seed.x * .03), 2.8);
      p.x += sin(t * .21 + seed.x * 40.) * .16; p.z += cos(t * .17 + seed.x * 31.) * .16;
      vec4 v = modelViewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * v;
      gl_PointSize = px * (5. + seed.y * 46.) / -v.z;
      k = seed.x; a = smoothstep(0., .4, p.y) * smoothstep(2.8, 2., p.y) * mix(.6, .1, seed.y) * (.55 + .45 * sin(t * .7 + seed.x * 60.));
    }`, `
    uniform vec3 tint; uniform float power; varying float a; varying float k;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.;
      gl_FragColor = vec4(mix(tint, vec3(1., .86, .62), step(.45, k)), a * power * smoothstep(1., .1, d));
    }`, u);
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  return { points, u };
}

/** The spray: mist that leaves the head wherever it points, then hangs in the air while the head moves on. */
export function createSpray(count) {
  const make = (size) => new THREE.BufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage);
  const from = make(3), way = make(3), seed = make(4); // seed: birth time, life in seconds, size, phase
  for (let i = 0; i < count; i++) seed.setXYZW(i, -99, 1, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', from);
  g.setAttribute('way', way);
  g.setAttribute('seed', seed);
  const u = { t: { value: 0 }, px: { value: 1 }, tint: { value: new THREE.Color() } };
  const m = pointMaterial(`
    attribute vec3 way; attribute vec4 seed; uniform float t, px; varying float a;
    void main() {
      float age = (t - seed.x) / seed.y, on = step(0., age) * step(age, 1.), c = clamp(age, 0., 1.), e = 1. - pow(1. - c, 2.6);
      vec3 p = position + way * e + vec3(sin(t * 2. + seed.w), cos(t * 1.6 + seed.w * 1.7) * .6 - c * 1.4, sin(t + seed.w * 2.)) * .025 * c;
      vec4 v = modelViewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * v;
      gl_PointSize = px * mix(9., 100., e) * seed.z / -v.z;
      a = on * (1. - c) * (1. - c) * mix(.12, .016, e);
    }`, `
    uniform vec3 tint; varying float a;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.;
      gl_FragColor = vec4(mix(tint, vec3(1.), .4), a * smoothstep(1., 0., d));
    }`, u);
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 9;

  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), dir = new THREE.Vector3(), spin = new THREE.Matrix4();
  let next = 0, owed = 0, ends = 0;
  function put(born) {
    const a = Math.random() * 6.2832, wide = Math.sqrt(Math.random()) * 0.32, life = 1 + Math.random() * 1.1;
    dir.set(Math.cos(a) * wide, Math.sin(a) * wide, 1).applyQuaternion(turn).multiplyScalar(0.26 + Math.random() * 0.24);
    from.setXYZ(next, at.x, at.y, at.z);
    way.setXYZ(next, dir.x, dir.y, dir.z);
    seed.setXYZW(next, born, life, 0.5 + Math.random(), Math.random() * 20);
    next = (next + 1) % count;
    ends = Math.max(ends, born + life);
  }
  const aim = (tip) => { // the head's position and direction, in the space the mist lives in
    spin.copy(points.parent.matrixWorld).invert().multiply(tip.matrixWorld);
    at.setFromMatrixPosition(spin);
    turn.setFromRotationMatrix(spin);
  };
  const sent = () => { from.needsUpdate = way.needsUpdate = seed.needsUpdate = true; points.visible = true; };
  return {
    points, u,
    update(dt, tip, on) {
      u.t.value += dt;
      if (on) {
        aim(tip);
        owed += dt * count * 0.6;
        for (; owed >= 1; owed--) put(u.t.value - Math.random() * dt);
        sent();
      } else if (u.t.value > ends) points.visible = false;
    },
    /** One still cloud, for visitors who prefer less motion. */
    still(tip) { aim(tip); for (let i = 0; i < count; i++) put(u.t.value - Math.random() * 0.9); sent(); },
    clear() { points.visible = false; ends = 0; },
  };
}
