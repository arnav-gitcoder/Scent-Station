import * as THREE from 'three';
import { pen, rupees } from '../utils/helpers.js';

// The machine's two displays are real 2D canvases, redrawn only when their state changes.
const GOLD = '#C6A15B', TEXT = '#F5F3EF', MUTE = '#A1A1AA', BG = '#0A0B0E';
const FONT = 'Sora, "Space Grotesk", sans-serif';
const BODY = 'Manrope, system-ui, sans-serif';

/** The brand mark: a machine outline holding one drop. 24 x 24 box. */
export const MARK = 'M8 1.5h8A3.5 3.5 0 0 1 19.500 5v14a3.500 3.500 0 0 1-3.500 3.500H8A3.500 3.500 0 0 1 4.500 19V5A3.500 3.500 0 0 1 8 1.500Z';
export const DROP = 'M12 6.200c2.100 2.700 3.600 4.700 3.600 6.800a3.600 3.600 0 0 1-7.200 0c0-2.100 1.500-4.100 3.600-6.800Z';

export function drawMark(g, x, y, size, line = TEXT, drop = GOLD) {
  g.save();
  g.translate(x, y);
  g.scale(size / 24, size / 24);
  g.lineWidth = 1.5;
  g.strokeStyle = line;
  g.stroke(new Path2D(MARK));
  g.fillStyle = drop;
  g.fill(new Path2D(DROP));
  g.restore();
}

function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { c, g: pen(c), t, w, h };
}

/** A QR-like pattern. It is decoration, so it deliberately does not encode a payment link. */
function qr(g, x, y, size, ink) {
  const n = 25, u = size / n;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = ink;
  const finder = (a, b) => (a < 8 && b < 8) || (a > n - 9 && b < 8) || (a < 8 && b > n - 9);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!finder(i, j) && rnd() > 0.52) g.fillRect(x + i * u, y + j * u, u + 0.4, u + 0.4);
  for (const [i, j] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    g.lineWidth = u;
    g.strokeStyle = ink;
    g.strokeRect(x + (i + 0.5) * u, y + (j + 0.5) * u, 6 * u, 6 * u);
    g.fillRect(x + (i + 2) * u, y + (j + 2) * u, 3 * u, 3 * u);
  }
}

function wrap(g, text, x, y, max, lh) {
  let line = '';
  for (const w of text.split(' ')) {
    if (line && g.measureText(line + ' ' + w).width > max) {
      g.fillText(line, x, y);
      y += lh;
      line = w;
    } else line = line ? line + ' ' + w : w;
  }
  g.fillText(line, x, y);
  return y + lh;
}

/** A standing figure with a glow at every place people like to spray. */
function body(g, x, y, color) {
  g.fillStyle = '#2C2E37';
  g.beginPath(); g.arc(x, y + 52, 46, 0, 7); g.fill();
  g.lineCap = g.lineJoin = 'round';
  const limb = (width, ...points) => { g.strokeStyle = '#2C2E37'; g.lineWidth = width; g.beginPath(); points.forEach(([px, py], i) => (i ? g.lineTo(x + px, y + py) : g.moveTo(x + px, y + py))); g.stroke(); };
  limb(34, [0, 90], [0, 130]);
  g.beginPath(); g.roundRect(x - 78, y + 118, 156, 208, 46); g.fill();
  limb(36, [-62, 146], [-112, 246], [-132, 330]); limb(36, [62, 146], [112, 246], [132, 330]);
  limb(50, [-36, 300], [-42, 452]); limb(50, [36, 300], [42, 452]);
  for (const [px, py] of [[34, 104], [-26, 196], [-133, 330], [133, 330]]) {
    const f = g.createRadialGradient(x + px, y + py, 0, x + px, y + py, 52);
    f.addColorStop(0, color); f.addColorStop(0.24, color); f.addColorStop(0.3, `${color}66`); f.addColorStop(1, `${color}00`);
    g.fillStyle = f; g.beginPath(); g.arc(x + px, y + py, 52, 0, 7); g.fill();
  }
}

export function createScreens() {
  const main = surface(512, 1000);
  const pay = surface(320, 400);
  let last = '';

  function glow(g, w, h, color, cy, power) {
    const r = g.createRadialGradient(w / 2, cy, 0, w / 2, cy, w * 0.95);
    r.addColorStop(0, color + power);
    r.addColorStop(1, color + '00');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  }

  function drop(g, x, y, size, color) {
    g.save();
    g.translate(x - size / 2, y - size / 2);
    g.scale(size / 10, size / 10);
    g.translate(-7, -6);
    const l = g.createLinearGradient(8, 6, 16, 17);
    l.addColorStop(0, '#ffffff');
    l.addColorStop(0.3, color);
    l.addColorStop(1, color + '88');
    g.fillStyle = l;
    g.fill(new Path2D(DROP));
    g.restore();
  }

  function button(g, w, y, label, fill, ink) {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(44, y, w - 88, 92, 46);
    g.fill();
    g.fillStyle = ink;
    g.font = `600 30px ${BODY}`;
    g.textAlign = 'center';
    g.fillText(label, w / 2, y + 57);
  }

  function drawMain(mode, s) {
    const { g, w, h } = main;
    g.fillStyle = BG;
    g.fillRect(0, 0, w, h);
    glow(g, w, h, s.color, mode === 'idle' ? 430 : 330, mode === 'spray' ? 'cc' : '88');
    g.textAlign = 'left';
    drawMark(g, 40, 44, 44);
    g.fillStyle = TEXT;
    g.font = `600 26px ${FONT}`;
    g.fillText('Scent-Station', 96, 76);
    g.textAlign = 'center';

    if (mode === 'idle') {
      drop(g, w / 2, 400, 230, s.color);
      g.fillStyle = TEXT;
      g.font = `500 52px ${FONT}`;
      g.fillText('Your signature', w / 2, 680);
      g.fillText('scent, instantly.', w / 2, 742);
      button(g, w, 846, 'Tap to choose', GOLD, '#08090B');
    } else if (mode === 'select') {
      drop(g, w / 2, 300, 200, s.color);
      g.fillStyle = TEXT;
      g.font = `600 58px ${FONT}`;
      const [a, ...b] = s.name.split(' ');
      g.fillText(a, w / 2, 512);
      g.fillText(b.join(' '), w / 2, 576);
      g.fillStyle = MUTE;
      g.font = `500 28px ${BODY}`;
      g.fillText(s.families.join(', '), w / 2, 628);
      g.fillStyle = TEXT;
      g.font = `500 27px ${BODY}`;
      wrap(g, [s.notes.top[0], s.notes.middle[0], s.notes.base[0]].join(', '), w / 2, 700, w - 90, 38);
      button(g, w, 846, `Pay ${rupees(s.spray)}`, GOLD, '#08090B');
    } else if (mode === 'pay') {
      g.fillStyle = TEXT;
      g.font = `600 44px ${FONT}`;
      g.fillText('Scan to pay', w / 2, 196);
      g.beginPath();
      g.roundRect(66, 244, 380, 380, 34);
      g.fill();
      qr(g, 100, 278, 312, '#08090B');
      g.fillStyle = TEXT;
      g.font = `600 84px ${FONT}`;
      g.fillText(rupees(s.spray), w / 2, 742);
      g.fillStyle = MUTE;
      g.font = `500 28px ${BODY}`;
      g.fillText('Any UPI app, 2 to 3 sprays', w / 2, 798);
      g.fillStyle = TEXT;
      g.font = `600 28px ${BODY}`;
      g.fillText(s.name, w / 2, 906);
    } else if (mode === 'spray') {
      body(g, w / 2, 168, s.color);
      g.fillStyle = TEXT;
      g.font = `600 50px ${FONT}`;
      g.fillText('Lift the hose', w / 2, 712);
      g.fillText('and spray', w / 2, 772);
      g.fillStyle = MUTE;
      g.font = `500 28px ${BODY}`;
      g.fillText('Neck, wrists or clothes', w / 2, 836);
    } else {
      drop(g, w / 2, 320, 170, s.color);
      g.fillStyle = TEXT;
      g.font = `600 50px ${FONT}`;
      g.fillText('Love it?', w / 2, 540);
      g.fillText('Take it home.', w / 2, 602);
      g.fillStyle = MUTE;
      g.font = `500 28px ${BODY}`;
      g.fillText(`${s.name}, from ${rupees(s.sizes[0][1])}`, w / 2, 664);
      button(g, w, 846, 'See the bottle', TEXT, '#08090B');
    }
    main.t.needsUpdate = true;
  }

  function drawPay(mode, s) {
    const { g, w, h } = pay;
    g.fillStyle = mode === 'pay' ? TEXT : '#D9D6CF';
    g.fillRect(0, 0, w, h);
    qr(g, 40, 34, 240, '#08090B');
    g.fillStyle = '#08090B';
    g.textAlign = 'center';
    g.font = `700 34px ${BODY}`;
    g.fillText(mode === 'idle' ? 'UPI and QR' : `UPI ${rupees(s.spray)}`, w / 2, 340);
    pay.t.needsUpdate = true;
  }

  return {
    main: main.t,
    pay: pay.t,
    set(mode, scent, force) {
      const key = mode + scent.id;
      if (key === last && !force) return;
      last = key;
      drawMain(mode, scent);
      drawPay(mode, scent);
    },
  };
}

/** Small printed plate for a cartridge. */
export function plateTexture(scent) {
  const s = surface(256, 160), g = s.g;
  g.fillStyle = '#0B0C0F';
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = scent.color;
  g.fillRect(0, 0, 256, 7);
  g.fillStyle = TEXT;
  g.textAlign = 'center';
  g.font = `600 40px ${FONT}`;
  const [a, ...b] = scent.name.split(' ');
  g.fillText(a, 128, 66);
  g.fillText(b.join(' '), 128, 110);
  g.fillStyle = MUTE;
  g.font = `500 22px ${BODY}`;
  g.fillText(rupees(scent.spray), 128, 146);
  s.t.needsUpdate = true;
  return s.t;
}

/** The tick on the selected bottle. */
export function checkTexture() {
  const s = surface(128, 128), g = s.g;
  g.fillStyle = '#FFE2A6';
  g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
  g.strokeStyle = '#08090B'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(38, 66); g.lineTo(57, 85); g.lineTo(92, 46); g.stroke();
  s.t.needsUpdate = true;
  return s.t;
}

export function logoTexture() {
  const s = surface(1024, 160), g = s.g;
  drawMark(g, 160, 28, 104, '#E9D3A2', '#E9D3A2');
  g.fillStyle = '#E9D3A2';
  g.font = `600 82px ${FONT}`;
  g.textBaseline = 'middle';
  g.fillText('Scent-Station', 290, 84);
  s.t.needsUpdate = true;
  return s.t;
}
