import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pen } from '../utils/helpers.js';

/* What floats around the bottle. Each kind is a few instanced meshes, so a whole set costs two to four draw calls. */

const canvas = (w, h, paint) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(pen(c), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
let seed = 11;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

/** A cut face: rind, pith, then segments full of juice. */
const sliceTexture = (rind, flesh, juice) => canvas(512, 512, (g) => {
  g.translate(256, 256);
  const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  disc(256, rind); disc(240, '#fff3cf');
  for (let i = 0; i < 10; i++) {
    g.save(); g.rotate((i / 10) * Math.PI * 2);
    const a = Math.PI / 10 - 0.035, path = new Path2D();
    path.moveTo(20, 0); path.lineTo(Math.cos(a) * 206, Math.sin(a) * 206); path.quadraticCurveTo(232, 0, Math.cos(a) * 206, -Math.sin(a) * 206); path.closePath();
    const f = g.createRadialGradient(0, 0, 10, 0, 0, 225); f.addColorStop(0, juice); f.addColorStop(0.6, flesh); f.addColorStop(1, juice);
    g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = f; g.stroke(path); g.fillStyle = f; g.fill(path);
    g.clip(path);
    for (let k = 0; k < 46; k++) { const r = rnd(30, 200), t = rnd(-a, a); g.strokeStyle = `rgba(255,255,255,${rnd(0.08, 0.34)})`; g.lineWidth = rnd(1, 4); g.beginPath(); g.moveTo(Math.cos(t) * r, Math.sin(t) * r); g.lineTo(Math.cos(t) * (r + rnd(16, 44)), Math.sin(t) * (r + 18)); g.stroke(); }
    g.restore();
  }
  disc(13, '#fff3cf');
});
const woodTexture = () => canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#6a3f20'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const y = rnd(0, h), a = rnd(2, 9); g.strokeStyle = rnd() > 0.45 ? `rgba(28,12,4,${rnd(0.2, 0.7)})` : `rgba(206,142,82,${rnd(0.1, 0.4)})`; g.lineWidth = rnd(0.6, 3.4); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + a, w * 0.6, y - a, w, y + a * 0.4); g.stroke(); }
});
/** Peel dimples, used as a bump map. */
const peelTexture = () => { const t = canvas(256, 256, (g) => { g.fillStyle = '#999'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20,20,20,${rnd(0.15, 0.5)})`; g.beginPath(); g.arc(rnd(0, 256), rnd(0, 256), rnd(1, 2.6), 0, 7); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; };

/** A petal or leaf: a cupped sheet that narrows at both ends. */
function blade({ length = 1, width = 0.8, cup = 0.3, curl = 0.35, tip = 0.7 }) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 14), p = g.attributes.position, shade = [];
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) * 2, t = p.getY(i) + 0.5, w = Math.sin(Math.PI * t ** tip) ** 0.58 * width * 0.5 + 0.012;
    p.setXYZ(i, s * w, (t - 0.5) * length, cup * s * s * w + curl * (t - 0.35) ** 2 + Math.sin(s * 4 + t * 5) * 0.008);
    const v = 0.32 + 0.68 * Math.min(1, t * 1.25) - 0.1 * (1 - Math.abs(s)); // deeper towards the stem and along the vein
    shade.push(v, v, v);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  g.computeVertexNormals();
  return g;
}
/** A five-petalled jasmine flower with a golden eye. */
function flower() {
  const parts = Array.from({ length: 5 }, (_, i) => {
    const g = blade({ length: 0.92, width: 0.6, cup: 0.42, curl: 0.5, tip: 1.15 });
    g.translate(0, 0.5, 0); g.rotateX(1.28 + (i % 2) * 0.1); g.rotateY((i / 5) * Math.PI * 2);
    return g;
  });
  const eye = new THREE.SphereGeometry(0.11, 14, 10), n = eye.attributes.position.count;
  eye.scale(1, 0.7, 1); eye.translate(0, 0.05, 0);
  eye.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [1, 0.62, 0.2]).flat(), 3));
  return mergeGeometries([...parts, eye]);
}
function starAnise() {
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const pod = new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0.35, Math.PI - 0.35); // open along the top, like a split pod
    pod.scale(0.26, 0.3, 1); pod.translate(0, 0, 0.55); pod.rotateY((i / 8) * Math.PI * 2 + rnd(-0.06, 0.06));
    const bead = new THREE.SphereGeometry(0.1, 10, 8); bead.scale(0.7, 0.6, 1.3); bead.translate(0, 0.07, 0.6); bead.rotateY((i / 8) * Math.PI * 2);
    parts.push(pod, bead);
  }
  return mergeGeometries(parts);
}
/** Flat faces with hard edges. */
const facets = (g) => { const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat; };
function chip() {
  const g = new THREE.BoxGeometry(1, 0.24, 0.4, 3, 1, 1), p = g.attributes.position, seen = {};
  for (let i = 0; i < p.count; i++) { // shift matching corners together so the splinters stay closed
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), o = (seen[k] ??= [rnd(-0.12, 0.12), rnd(-0.04, 0.04), rnd(-0.06, 0.06)]);
    p.setXYZ(i, p.getX(i) + o[0], p.getY(i) * (1 - Math.abs(p.getX(i)) * 0.9) + o[1], p.getZ(i) + o[2]);
  }
  return facets(g);
}
/** Half a fruit: a dome of peel closed by the cut face. */
function half() {
  const dome = new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), face = new THREE.CircleGeometry(1, 64);
  dome.scale(1, 0.92, 1); face.rotateX(-Math.PI / 2);
  return mergeGeometries([dome, face], true);
}
const thread = () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.5, 0, 0], [-0.2, 0.12, 0.05], [0.15, 0.02, -0.04], [0.5, 0.16, 0.03]].map((v) => new THREE.Vector3(...v))), 18, 0.022, 6);

const P = THREE.MeshPhysicalMaterial, M = P;
/* Each entry: geometry, material, then where every copy floats: [x, y, z, size]. One per set is the lead ingredient (marked LEAD): it is large, sits in front and travels right round the bottle. The bottle is about 1.6 wide and 2.4 tall, centred on 0. */
const LEAD = [1.16, 0.5, -0.28]; // how it is turned towards the viewer

/* Pieces that several fragrances share */
const slice = (rind, flesh, juice) => { const face = sliceTexture(rind, flesh, juice), f = new P({ map: face, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: '#fff', emissiveMap: face, emissiveIntensity: 0.16 }); return [new M({ color: rind, roughness: 0.45 }), f, f]; };
const disc = () => new THREE.CylinderGeometry(1, 1, 0.15, 56);
const peel = (color) => new P({ color, roughness: 0.42, bumpMap: peelTexture(), bumpScale: 1.4, clearcoat: 0.35, clearcoatRoughness: 0.4 });
const silk = (color, glow) => new P({ color, vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, sheen: 0.5, sheenColor: new THREE.Color('#ffd9e6'), sheenRoughness: 0.4, emissive: glow, emissiveIntensity: 0.3 });
const green = (color) => new P({ color, vertexColors: true, roughness: 0.42, side: THREE.DoubleSide, clearcoat: 0.3 });
const leaf = (width = 0.46) => blade({ length: 1, width, cup: 0.4, curl: 0.4, tip: 0.85 });
const petal = () => blade({ length: 1, width: 0.86, cup: 0.34, curl: 0.6, tip: 1.2 });
const water = () => new P({ color: '#ffffff', roughness: 0.01, transmission: 1, thickness: 0.5, ior: 1.33, envMapIntensity: 1.5 });
const wood = (color = '#ffffff') => new M({ map: woodTexture(), color, roughness: 0.72 });
/** Loose pieces in a ring around the bottle. */
const ring = (count, near, far, small, large) => Array.from({ length: count }, (_, i) => { const a = (i / count) * 6.28 + rnd(-0.25, 0.25), d = rnd(near, far); return [Math.cos(a) * d, Math.sin(a) * d * 0.95, rnd(-0.8, 0.45), rnd(small, large)]; });
const lathe = (points, around = 40) => new THREE.LatheGeometry(points.map((v) => new THREE.Vector2(...v)), around);
/** Several parts as one mesh, each with its own colour. */
const painted = (parts) => mergeGeometries(parts.map(([g, color]) => {
  const flat = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color), n = flat.attributes.position.count;
  flat.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return flat;
}));
/** A lavender stem: whorls of small buds that thin out towards the tip. */
function lavender() {
  const parts = [[new THREE.CylinderGeometry(0.014, 0.02, 1.7, 8).translate(0, -0.35, 0), '#6E8F55']];
  for (let row = 0; row < 11; row++) {
    const y = -0.28 + row * 0.108 + (row > 1 ? 0.1 : 0), size = 0.088 * (1 - row * 0.05), out = 0.082 * (1 - row * 0.055);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28 + row * 0.5, bud = new THREE.SphereGeometry(size, 8, 6);
      bud.scale(0.62, 1.15, 0.62); bud.rotateZ(-0.6); bud.translate(out, y, 0); bud.rotateY(a);
      parts.push([bud, ['#8E6BE0', '#A584F0', '#7A55CC'][(i + row) % 3]]);
    }
  }
  return painted(parts);
}
/** Three glossy leaves on one stem. */
function sprig() {
  const one = (angle, y, size) => { const g = blade({ length: 1, width: 0.5, cup: 0.35, curl: 0.5, tip: 0.85 }); g.translate(0, 0.5, 0); g.scale(size, size, size); g.rotateZ(angle); g.translate(0, y, 0); return g; };
  return mergeGeometries([one(0, 0.05, 1), one(0.95, -0.18, 0.8), one(-0.95, -0.3, 0.76)]);
}
/** A slab of trunk: bark round the side, growth rings on the cut. */
const logTexture = () => canvas(512, 512, (g) => {
  g.fillStyle = '#C98F58'; g.fillRect(0, 0, 512, 512); g.translate(262, 250);
  for (let i = 26; i > 0; i--) {
    g.beginPath();
    for (let a = 0; a <= 6.3; a += 0.12) { const d = i * 9.6 + Math.sin(a * 3 + 1) * i * 0.32 + Math.sin(a * 7) * i * 0.1; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    g.closePath(); g.fillStyle = `rgba(${i < 13 ? '150,74,34' : '205,146,92'},.2)`; g.fill();
    g.strokeStyle = `rgba(82,38,14,${rnd(0.3, 0.75)})`; g.lineWidth = rnd(1, 4); g.stroke();
  }
  for (let i = 0; i < 5; i++) { const a = rnd(0, 6.28); g.strokeStyle = 'rgba(50,22,8,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); g.lineTo(Math.cos(a + 0.05) * rnd(120, 230), Math.sin(a + 0.05) * rnd(120, 230)); g.stroke(); }
});
/** A lump of resin: a sphere pushed out of shape. */
function lump() {
  const g = new THREE.SphereGeometry(1, 56, 36), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(0.88 + 0.13 * Math.sin(v.x * 2.6 + 1) * Math.cos(v.y * 2.2) + 0.05 * Math.sin(v.z * 4 + v.x * 2)).multiply(new THREE.Vector3(1.1, 0.8, 0.92));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
/** A cinnamon quill: bark rolled in from both edges. */
function quill() {
  const roll = new THREE.Shape(), turn = (a) => { const d = 0.17 - a * 0.016; return [Math.cos(a) * d, Math.sin(a) * d]; }, pts = [];
  for (let a = 0; a <= 8.4; a += 0.24) pts.push([a, 0]);
  const outer = pts.map(([a]) => turn(a)), inner = pts.map(([a]) => { const [x, y] = turn(a), d = Math.hypot(x, y); return [x * (d - 0.022) / d, y * (d - 0.022) / d]; }).reverse();
  [...outer, ...inner].forEach(([x, y], i) => (i ? roll.lineTo(x, y) : roll.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(roll, { depth: 2, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -1).rotateY(Math.PI / 2);
}

const KINDS = {
  citrus: () => {
    const lemon = lathe([[0, -1.28], [0.1, -1.24], [0.2, -1.1], [0.46, -0.9], [0.76, -0.5], [0.86, 0], [0.76, 0.5], [0.46, 0.9], [0.18, 1.08], [0.08, 1.16], [0, 1.17]]);
    const orange = slice('#F07C12', '#FF9A2B', '#EE7A10');
    return [
      [half(), [peel('#F58A1A'), orange[1]], [[-0.92, -0.86, 0.72, 0.42, LEAD]]],
      [disc(), slice('#F2B211', '#FFD84A', '#F7BE1E'), [[-1.16, 0.78, -0.35, 0.27], [1.02, -0.98, 0.42, 0.22], [-0.62, 1.42, -0.9, 0.2]]],
      [disc(), orange, [[1.2, 0.5, -0.5, 0.25]]],
      [lemon, peel('#FFCB1F'), [[0.98, 1.2, -0.7, 0.2], [-1.42, 0.08, -0.8, 0.17]]],
      [leaf(), green('#5C9E34'), [[-0.86, 1.12, -0.2, 0.34], [1.28, -0.42, 0.1, 0.3], [-0.72, -1.22, 0.3, 0.28]]],
    ];
  },
  droplets: () => {
    const at = [[-1.14, 0.7, 0.1, 0.17], [1.12, 0.92, -0.4, 0.14], [-1.3, -0.35, -0.4, 0.12], [1.18, -0.62, 0.35, 0.18], [-0.95, -0.82, 0.7, 0.34, LEAD], [-0.7, 1.32, -0.6, 0.11]];
    for (let i = 0; i < 22; i++) { const a = rnd(0, 6.28), r = rnd(1.0, 1.5); at.push([Math.cos(a) * r, Math.sin(a) * r * 0.95, rnd(-0.9, 0.5), rnd(0.018, 0.06)]); }
    return [[new THREE.SphereGeometry(1, 32, 20), water(), at]];
  },
  spice: () => [
    [chip(), wood(), [[-1.14, 0.74, -0.2, 0.42], [1.14, -0.72, 0.35, 0.4], [1.12, 1.0, -0.6, 0.32], [-1.32, -0.3, -0.7, 0.3], [0.5, -1.3, 0.4, 0.22]]],
    [starAnise(), new P({ color: '#7A3A18', roughness: 0.48, side: THREE.DoubleSide, clearcoat: 0.3, clearcoatRoughness: 0.4 }), [[-0.92, -0.84, 0.7, 0.44, LEAD], [1.24, 0.22, -0.2, 0.18], [-0.66, 1.36, -0.6, 0.16]]],
    [thread(), new M({ color: '#C22A0C', roughness: 0.5, emissive: '#7a1400', emissiveIntensity: 0.5 }), Array.from({ length: 12 }, (_, i) => { const a = i * 0.52 + 0.2, r = rnd(1.05, 1.42); return [Math.cos(a) * r, Math.sin(a) * r, rnd(-0.7, 0.4), rnd(0.14, 0.24)]; })],
  ],
  petals: () => [
    [flower(), silk('#FFE3EC', '#5a2440'), [[-0.92, -0.84, 0.7, 0.5, LEAD], [-1.2, 0.72, -0.35, 0.24], [1.14, 0.98, -0.6, 0.2]]],
    [petal(), silk('#F48FB1', '#8a1d50'), [[1.24, 0.62, -0.4, 0.24], [1.16, -0.86, 0.35, 0.26], [-0.62, 1.38, -0.6, 0.2], [0.72, -1.3, 0.5, 0.2], [-1.36, -0.16, -0.6, 0.18]]],
    [petal(), silk('#FFD6E2', '#7a3a78'), [[1.32, 0.28, -0.1, 0.2], [0.62, 1.4, -0.9, 0.18], [-1.42, 1.12, -0.9, 0.2], [1.36, -0.28, -0.7, 0.16]]],
  ],
  oud: () => { // black plums, oud wood, a few threads of saffron
    const plum = lathe([[0, -0.94], [0.3, -0.92], [0.7, -0.66], [0.94, -0.1], [0.88, 0.42], [0.56, 0.8], [0.2, 0.9], [0.05, 0.8], [0, 0.78]], 48);
    return [
      [plum, new P({ color: '#2C1A4C', roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.3, sheen: 1, sheenColor: new THREE.Color('#8f8ce0'), sheenRoughness: 0.5 }), [[-0.94, -0.84, 0.7, 0.4, LEAD], [1.2, 0.66, -0.4, 0.22], [-1.24, 0.5, -0.5, 0.18]]],
      [chip(), wood('#8d7a86'), [[1.16, -0.74, 0.35, 0.42], [-0.84, 1.18, -0.3, 0.38], [1.0, 1.26, -0.7, 0.3], [-1.4, -0.24, -0.7, 0.3], [0.5, -1.32, 0.4, 0.22]]],
      [thread(), new M({ color: '#D9481C', roughness: 0.5, emissive: '#7a1400', emissiveIntensity: 0.5 }), ring(8, 1.1, 1.45, 0.13, 0.2)],
    ];
  },
  rose: () => [ // loose rose petals and pink peppercorns
    [petal(), silk('#E23A6C', '#7a0f34'), [[-0.92, -0.78, 0.74, 0.72, [-0.85, 0.5, 0.75]], [1.22, 0.56, -0.4, 0.34], [-1.2, 0.7, -0.4, 0.32], [1.12, -0.9, 0.35, 0.3], [-0.58, 1.38, -0.6, 0.26], [0.7, -1.32, 0.5, 0.24]]],
    [petal(), silk('#F78FB0', '#8a1d50'), [[1.34, -0.14, -0.3, 0.26], [0.72, 1.36, -0.8, 0.24], [-1.42, 0.06, -0.7, 0.24], [-0.56, -1.36, 0.3, 0.2]]],
    [new THREE.SphereGeometry(1, 20, 14), new P({ color: '#D8405A', roughness: 0.5, clearcoat: 0.3 }), ring(11, 1.05, 1.5, 0.028, 0.05)],
  ],
  resin: () => [ // amber, cinnamon, cardamom
    [lump(), new P({ color: '#9C4A08', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#A84400', emissiveIntensity: 0.32, envMapIntensity: 1.1 }), [[-0.94, -0.84, 0.7, 0.4, LEAD], [1.24, 0.56, -0.4, 0.17], [-1.32, 0.18, -0.6, 0.13], [0.62, -1.32, 0.45, 0.11], [0.96, 1.3, -0.7, 0.12]]],
    [quill(), wood('#e0a070'), [[1.14, -0.76, 0.35, 0.24], [-0.98, 1.0, -0.4, 0.24], [1.38, 0.06, -0.7, 0.18]]],
    [facets(lathe([[0, -1], [0.26, -0.84], [0.5, -0.3], [0.52, 0.15], [0.34, 0.7], [0.08, 0.96], [0.05, 1.12], [0, 1.12]], 6)), new M({ color: '#9DA06A', roughness: 0.62 }), [[-0.6, 1.42, -0.6, 0.12], [1.02, -1.18, 0.3, 0.1], [-1.42, -0.2, -0.4, 0.12], [1.42, 0.92, -0.8, 0.11]]],
  ],
  musk: () => { // pears, iris petals, pale sandalwood
    const pear = painted([
      [lathe([[0, -0.94], [0.12, -0.96], [0.5, -0.88], [0.76, -0.52], [0.76, -0.12], [0.54, 0.34], [0.36, 0.68], [0.27, 0.92], [0.1, 1.04], [0, 1.02]], 48), '#D9C25E'],
      [new THREE.CylinderGeometry(0.028, 0.04, 0.36, 10).rotateZ(-0.16).translate(0.03, 1.16, 0), '#5B3A1C'],
    ]);
    return [
      [pear, new P({ vertexColors: true, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.35 }), [[-0.94, -0.8, 0.7, 0.42, LEAD], [1.22, 0.62, -0.5, 0.2]]],
      [petal(), silk('#D9CCF2', '#4a3a7a'), [[-1.2, 0.72, -0.35, 0.3], [1.16, -0.84, 0.35, 0.28], [-0.6, 1.4, -0.6, 0.24], [1.36, -0.12, -0.6, 0.22]]],
      [chip(), wood('#ffe2b4'), [[0.98, 1.26, -0.6, 0.32], [-1.38, 0.02, -0.7, 0.3], [0.58, -1.32, 0.4, 0.22], [-0.5, -1.38, 0.2, 0.2]]],
    ];
  },
  lavender: () => [
    [lavender(), new P({ vertexColors: true, roughness: 0.62, sheen: 0.6, sheenColor: new THREE.Color('#d9c8ff'), emissive: '#2a1560', emissiveIntensity: 0.3 }), [[-0.86, -0.72, 0.78, 0.7, [0.1, 0.3, 0.5]], [1.24, 0.5, -0.4, 0.4], [-1.24, 0.72, -0.5, 0.36], [1.1, -0.92, 0.3, 0.32]]],
    [petal(), silk('#B99BF5', '#4a2a9a'), [[-0.6, 1.42, -0.6, 0.18], [1.4, -0.18, -0.6, 0.16], [0.9, 1.3, -0.7, 0.18], [-1.44, 0.06, -0.6, 0.16], [0.5, -1.36, 0.45, 0.15]]],
  ],
  tea: () => [ // green tea and basil leaves, grapefruit, cold water
    [sprig(), green('#4FA05A'), [[-0.92, -0.96, 0.72, 0.56, [-0.3, 0.35, 0.3]], [1.2, 0.62, -0.5, 0.3]]],
    [disc(), slice('#F29A5C', '#FF7F6E', '#F0604F'), [[-1.2, 0.68, -0.4, 0.26], [1.12, -0.88, 0.35, 0.24], [0.78, 1.36, -0.8, 0.18]]],
    [leaf(), green('#6DBB6A'), [[-0.62, 1.38, -0.5, 0.28], [1.4, -0.14, -0.5, 0.26], [0.5, -1.36, 0.4, 0.22]]],
    [new THREE.SphereGeometry(1, 24, 16), water(), ring(12, 1.05, 1.5, 0.025, 0.075)],
  ],
  vetiver: () => { // limes, blades of khus grass, fig leaves
    const lime = slice('#4E9A2C', '#C9E66A', '#A5D046');
    return [
      [half(), [peel('#5FAE34'), lime[1]], [[-0.92, -0.86, 0.72, 0.38, LEAD]]],
      [disc(), lime, [[1.2, 0.6, -0.5, 0.22], [-1.26, 0.5, -0.5, 0.18]]],
      [blade({ length: 1, width: 0.09, cup: 0.5, curl: 0.7, tip: 0.8 }), green('#8CCB62'), [[-0.98, 1.06, -0.3, 0.74], [1.2, -0.72, 0.3, 0.7], [1.0, 1.24, -0.7, 0.62], [-1.42, -0.16, -0.7, 0.6], [1.42, -0.06, -0.6, 0.56], [0.5, -1.34, 0.4, 0.46]]],
      [leaf(0.62), green('#2F8A4E'), [[-0.64, 1.4, -0.6, 0.28], [1.04, -1.14, 0.35, 0.26], [-1.24, -1.24, 0.1, 0.22]]],
    ];
  },
  jasmine: () => [
    [flower(), silk('#FFFFFF', '#3b5a50'), [[-0.92, -0.84, 0.7, 0.5, LEAD], [1.2, 0.64, -0.45, 0.28], [-1.22, 0.68, -0.4, 0.24], [1.1, -0.92, 0.35, 0.22], [0.66, 1.4, -0.8, 0.18]]],
    [leaf(0.52), green('#4F9A6A'), [[-0.66, 1.34, -0.5, 0.26], [1.42, -0.16, -0.6, 0.24]]],
    [new THREE.SphereGeometry(1, 28, 18), water(), [[-1.42, -0.1, -0.4, 0.09], [0.6, -1.34, 0.4, 0.08], ...ring(16, 1.0, 1.5, 0.018, 0.055)]],
  ],
  ember: () => [ // saffron, star anise, pepper, sparks
    [starAnise(), new P({ color: '#8A3A18', roughness: 0.48, side: THREE.DoubleSide, clearcoat: 0.3, clearcoatRoughness: 0.4 }), [[-0.92, -0.84, 0.7, 0.44, LEAD], [1.22, 0.6, -0.4, 0.2]]],
    [thread(), new M({ color: '#E0381A', roughness: 0.45, emissive: '#9a1c00', emissiveIntensity: 0.6 }), ring(20, 1.0, 1.34, 0.17, 0.28)],
    [new THREE.IcosahedronGeometry(1, 2), new M({ color: '#2B1A14', roughness: 0.8, bumpMap: peelTexture(), bumpScale: 3 }), ring(9, 1.05, 1.38, 0.04, 0.062)],
    [new THREE.SphereGeometry(1, 10, 8), new M({ color: '#000', roughness: 1, emissive: '#FF9A4A' }), ring(12, 1.0, 1.4, 0.008, 0.02)],
  ],
  cedar: () => { // a slab of cedar, splinters, juniper berries
    const cut = logTexture(), face = new M({ map: cut, roughness: 0.7, emissive: '#fff', emissiveMap: cut, emissiveIntensity: 0.07 });
    return [
      [new THREE.CylinderGeometry(1, 1.02, 0.3, 40), [new M({ color: '#4A2C1A', roughness: 0.95, bumpMap: woodTexture(), bumpScale: 5 }), face, face], [[-0.92, -0.84, 0.7, 0.42, LEAD], [1.22, 0.62, -0.5, 0.2]]],
      [chip(), wood('#ffd0a4'), [[1.14, -0.76, 0.35, 0.4], [-1.18, 0.66, -0.3, 0.36], [0.9, 1.3, -0.7, 0.28], [-1.4, -0.1, -0.7, 0.28], [0.5, -1.34, 0.4, 0.2]]],
      [new THREE.SphereGeometry(1, 20, 14), new P({ color: '#33406E', roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#aab8f0'), sheenRoughness: 0.6 }), [[-0.62, 1.38, -0.5, 0.08], [-0.44, 1.48, -0.5, 0.065], [1.4, -0.1, -0.5, 0.075], [1.0, -1.16, 0.3, 0.07], [-1.36, 0.2, -0.4, 0.06]]],
    ];
  },
};

/*
 * Compiling a shader can hold the page up for a good part of a second, so everything solid shares a single one:
 * each material gets every feature, and those it does not use are fed a plain white picture or next to nothing.
 */
const plain = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
plain.needsUpdate = true;
function unify(geometry, material) {
  const solids = [material].flat().filter((m) => !m.transmission);
  for (const m of solids) {
    for (const slot of ['map', 'emissiveMap', 'bumpMap']) m[slot] ??= plain;
    m.vertexColors = true;
    m.side = THREE.DoubleSide;
    m.clearcoat ||= 1e-4;
    m.sheen ||= 1e-4;
  }
  if (solids.length && !geometry.attributes.color) geometry.setAttribute('color', new THREE.Uint8BufferAttribute(new Uint8Array(geometry.attributes.position.count * 3).fill(255), 3, true));
}

export function createIngredients(kind) {
  const group = new THREE.Group(), sets = [];
  for (const [geometry, material, at] of KINDS[kind]()) {
    unify(geometry, material);
    const mesh = new THREE.InstancedMesh(geometry, material, at.length);
    mesh.frustumCulled = false;
    group.add(mesh);
    sets.push({ mesh, items: at.map(([x, y, z, s, lead]) => ({ x, y, z, s, lead, rx: rnd(-0.8, 0.8) + 1.1, ry: rnd(0, 6.28), rz: rnd(-0.6, 0.6), delay: rnd(0, 0.35), pace: rnd(0.5, 1) * (rnd() > 0.5 ? 1 : -1), phase: rnd(0, 6.28) })) });
  }
  const o = new THREE.Object3D(), ease = (x) => x * x * (3 - 2 * x);
  return {
    group,
    /** offset: 0 while this fragrance is showing, below 0 before it arrives, above 0 once it has gone. size: 0 to 1. */
    update(offset, time, size) {
      const away = Math.min(1, Math.abs(offset));
      group.visible = away < 0.98;
      if (!group.visible) return;
      for (const { mesh, items } of sets) {
        items.forEach((it, i) => {
          const here = ease(Math.max(0, Math.min(1, (1 - away * 1.35 - it.delay * away) / 1)));
          const swing = offset * (it.lead ? 3.6 : 1.5), c = Math.cos(swing), s = Math.sin(swing); // swept round with the bottle as it turns
          o.position.set(it.x * c + it.z * s, it.y + Math.sign(offset) * (1 - here) * (it.lead ? 0.5 : 1.7) + Math.sin(time * 0.5 * Math.abs(it.pace) + it.phase) * 0.035, it.z * c - it.x * s);
          if (it.lead) o.rotation.set(it.lead[0] + Math.sin(time * 0.4) * 0.07, it.lead[1] + offset * 2.4, it.lead[2] + Math.sin(time * 0.33) * 0.05);
          else o.rotation.set(it.rx + Math.sin(time * 0.3 + it.phase) * 0.16 + offset * 1.4, it.ry + time * 0.07 * it.pace + offset * 2 * it.pace, it.rz);
          o.scale.setScalar(Math.max(0.0001, it.s * here * size));
          o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
