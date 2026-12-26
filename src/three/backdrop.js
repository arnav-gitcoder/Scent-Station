import * as THREE from 'three';
import { pen } from '../utils/helpers.js';

export const AIRS = ['rays', 'water', 'smoke', 'haze'];

const FULLSCREEN = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }';
const AIR_SCALE = 0.3; // the air is soft, so it is painted small and stretched

/** The air behind the bottle: light, rippling water, smoke or soft bokeh, plus an oversized word that the glass bends. */
export function createBackdrop(light) {
  const u = {
    glow: { value: new THREE.Color() }, rays: { value: 0 }, water: { value: 0 }, smoke: { value: 0 }, haze: { value: 0 },
    centre: { value: new THREE.Vector2(0.28, 0.5) }, aspect: { value: 1.6 }, time: { value: 0 }, level: { value: 1 }, size: { value: 1 },
    wordA: { value: null }, wordB: { value: null }, wordMix: { value: 0 }, wordBox: { value: new THREE.Vector4(0.28, 0.5, 0.6, 0.2) },
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const air = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false });
  u.air = { value: air.texture };
  const painter = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, depthWrite: false, depthTest: false, defines: { OCTAVES: light ? 3 : 4 }, vertexShader: FULLSCREEN,
    fragmentShader: `
      uniform vec3 glow; uniform float rays, water, smoke, haze, aspect, time, level, size; uniform vec2 centre; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
      float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < OCTAVES; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
      void main() {
        vec2 p = (vUv - centre) * vec2(aspect, 1.) / size; float d = length(p);
        float pool = exp(-d * d * 5.2), wide = exp(-d * d * 1.7);
        vec3 c = vec3(.0024, .0027, .0034) + glow * (pool * .15 + wide * .028);
        if (rays > .001) { // a low sun fanning out from behind the shoulder
          vec2 q = p - vec2(-.5, .62); float a = atan(q.y, q.x), r = length(q);
          float fan = noise(vec2(a * 7. + time * .03, 1.)) * .65 + noise(vec2(a * 19. - time * .04, 4.)) * .35;
          c += glow * rays * smoothstep(.08, .5, r) * exp(-r * 1.55) * fan * .2;
          c += glow * rays * exp(-r * r * 9.) * .1;
        }
        if (water > .001) { // light through moving water, strongest near the floor
          vec2 q = mod(p * vec2(4.6, 6.4), 6.2832) - 250., k = q; float s = 1.;
          for (int i = 0; i < 4; i++) { float t = time * .35 * (1. - 3.5 / float(i + 1)) + 23.; k = q + vec2(cos(t - k.x) + sin(t + k.y), sin(t - k.y) + cos(t + k.x)); s += 1. / length(vec2(q.x / (sin(k.x + t) / .005), q.y / (cos(k.y + t) / .005))); }
          float web = pow(abs(1.17 - pow(s / 4., 1.4)), 8.);
          c += glow * water * min(web, 1.) * .3 * exp(-d * d * 3.) * smoothstep(.7, -.35, p.y);
          c += glow * water * fbm(p * 2.2 + vec2(time * .05, 0.)) * .07 * wide;
        }
        if (smoke > .001) { // slow resin smoke
          vec2 q = p * vec2(1.7, .95) - vec2(0., time * .05); float w = fbm(q + fbm(q * 1.4 + time * .03) * 1.7);
          c += glow * smoke * pow(w, 2.8) * .55 * exp(-d * d * 1.8);
        }
        if (haze > .001) { // out-of-focus blossom light
          float s = 0.; for (int i = 0; i < 7; i++) { float f = float(i); vec2 o = vec2(sin(f * 2.4 + time * .05) * .8, cos(f * 1.7 + time * .04) * .52); float r = .1 + .09 * fract(f * .37); s += smoothstep(r, r * .72, length(p - o)) * (.03 + .035 * fract(f * .61)); }
          c += glow * haze * (s * exp(-d * d * 1.5) * .8 + .01 * wide);
        }
        gl_FragColor = vec4(max(c, 0.), 1.);
      }`,
  }));
  painter.frustumCulled = false;
  const studio = new THREE.Scene(), lens = new THREE.Camera();
  studio.add(painter);

  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, depthWrite: false, depthTest: false, vertexShader: FULLSCREEN,
    fragmentShader: `
      uniform vec3 glow; uniform float aspect, level, size, wordMix; uniform vec2 centre; uniform vec4 wordBox; uniform sampler2D air, wordA, wordB; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float word(sampler2D t, float shift) { vec2 p = (vUv - wordBox.xy) / wordBox.zw + .5; p.x += shift; return p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. ? 0. : texture2D(t, p).r; }
      void main() {
        float d = length((vUv - centre) * vec2(aspect, 1.) / size);
        vec3 c = texture2D(air, vUv).rgb;
        float w = word(wordA, wordMix * .5) * (1. - smoothstep(.0, .5, wordMix)) + word(wordB, (wordMix - 1.) * .5) * smoothstep(.5, 1., wordMix);
        c += (glow * .2 + .004) * w * .42;
        c *= mix(1., .3, smoothstep(.35, 1.15, d)); // corners fall away to black
        c *= level * mix(1., .55, smoothstep(.45, .8, vUv.x) * step(1., aspect)); // quieter behind the words
        c += (hash(gl_FragCoord.xy) - .5) / 420.; // breaks up banding in the dark gradients
        gl_FragColor = vec4(max(c, 0.), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh, u, scene: studio, lens, air,
    resize(w, h) { air.setSize(Math.max(8, Math.round(w * AIR_SCALE)), Math.max(8, Math.round(h * AIR_SCALE))); },
    paint(renderer) { renderer.setRenderTarget(air); renderer.render(studio, lens); renderer.setRenderTarget(null); },
    dispose() { air.dispose(); painter.material.dispose(); },
  };
}

/** One oversized word as a texture. Returns its width-to-height ratio with it. */
export function wordTexture(word) {
  const c = document.createElement('canvas'), g = pen(c);
  const font = '700 240px Sora, sans-serif';
  g.font = font; g.letterSpacing = '-13px';
  c.width = Math.ceil(g.measureText(word).width + 36); c.height = 276;
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.font = font; g.letterSpacing = '-13px'; g.fillStyle = '#fff';
  g.fillText(word, 12, 210);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return { t, ratio: c.width / c.height };
}
