const NS = 'http://www.w3.org/2000/svg';
let lines = null, shown = true;

function make(svg, n) {
  return Array.from({ length: n }, () => {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = '<path pathLength="1"/><circle r="7" class="ring"/><circle r="2.500"/>';
    svg.append(g);
    return { g, path: g.children[0], dots: [g.children[1], g.children[2]] };
  });
}
function draw(l, [x, y], tx, ty, amount, elbow) {
  l.g.style.opacity = amount;
  if (amount <= 0.01) return;
  l.path.setAttribute('d', elbow === 'down' ? `M${x} ${y}L${x} ${ty}` : `M${x} ${y}L${x + (tx - x) * 0.42} ${ty}L${tx} ${ty}`);
  l.path.style.strokeDashoffset = 1 - amount;
  l.dots.forEach((d) => { d.setAttribute('cx', x); d.setAttribute('cy', y); });
}
const clamp = (v) => Math.max(0, Math.min(1, v));

/** Thin connector lines between points on the machine and the labels beside it. */
export function drawCallouts(stage, { parts, wires }) {
  lines ??= make(wires, parts.length);
  const { machine, at } = stage, open = stage.openness, tall = stage.tall;
  if (open < 0.29 && !shown) return; // nothing to draw, so leave the page's layout alone
  shown = open >= 0.29;
  const box = stage.canvas.getBoundingClientRect();

  parts.forEach((li, i) => {
    const show = at.exit > 0.02 ? 1 - clamp(at.exit * 5) : 1;
    const amount = tall ? (at.part === i ? clamp((open - 0.3) * 2.5) : 0) * show : clamp((open - 0.3 - i * 0.09) * 4) * show;
    li.style.opacity = amount;
    li.classList.toggle('on', amount > 0.5);
    if (amount <= 0.01) { lines[i].g.style.opacity = 0; return; }
    const r = li.getBoundingClientRect(), p = stage.project(machine.anchors[li.dataset.part]);
    if (tall) draw(lines[i], p, p[0], r.top - box.top - 10, amount, 'down');
    else draw(lines[i], p, (li.dataset.side === 'l' ? r.right + 14 : r.left - 14) - box.left, r.top - box.top + 14, amount);
  });
}
