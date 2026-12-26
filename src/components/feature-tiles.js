import { SCENTS } from '../data/fragrances.js';
import { icon } from './icons.js';

const LEVELS = [82, 64, 91, 38, 73, 55, 88, 47, 69, 94, 22, 60];

const network = () => {
  const c = [250, 100], pts = [[60, 46], [128, 152], [196, 34], [330, 160], [372, 52], [446, 118], [92, 104], [410, 172]];
  return `<svg class="net" viewBox="0 0 500 200" aria-hidden="true">${pts.map(([x, y], i) => `<path d="M${c} Q ${(c[0] + x) / 2} ${y} ${x} ${y}" style="--i:${i}"/>`).join('')}
    ${pts.map(([x, y]) => `<rect x="${x - 6}" y="${y - 10}" width="12" height="20" rx="3"/>`).join('')}<circle cx="${c[0]}" cy="${c[1]}" r="17"/><circle class="in" cx="${c[0]}" cy="${c[1]}" r="6"/></svg>`;
};
const FEATURES = [
  ['wide', 'iot', 'IoT-enabled vending infrastructure', 'Every machine on one network, so the whole fleet shows up on a single screen.', network],
  ['mid', 'hand', 'Handheld fragrance spray', 'Lift the hose and point it at your neck, wrists or clothes. Every press gives the same measured mist.',
    () => `<svg class="arcs" viewBox="0 0 300 160" aria-hidden="true"><path class="hose" d="M294 150C250 178 206 150 214 104c2-14 8-22 14-34"/><path class="grip" d="M229 68l10-22"/>${[30, 54, 78, 102].map((r, i) => `<path style="--i:${i}" d="M${206 - r * 0.86} ${34 - r * 0.42} A${r} ${r} 0 0 0 ${206 - r * 0.86} ${34 + r * 0.58}"/>`).join('')}<rect x="212" y="22" width="36" height="24" rx="8"/></svg>`],
  ['small', 'level', 'Smart inventory monitoring', 'Fill levels show which cartridge to swap before it runs dry.',
    () => `<div class="levels" aria-hidden="true">${SCENTS.map((s, i) => `<i style="--c:${s.color};--v:${LEVELS[i] / 100}"></i>`).join('')}</div>`],
  ['small', 'card', 'Digital payment integration', 'UPI, QR and wallets, priced in three simple tiers.',
    () => `<p class="tiers" aria-hidden="true"><b>₹20</b><b>₹30</b><b>₹50</b></p>`],
  ['small', 'pulse', 'Remote machine diagnostics', 'Pump, display and network report their own health, so faults get found early.',
    () => `<ul class="checks" aria-hidden="true">${['Pump', 'Display', 'Network'].map((x) => `<li>${icon('check')}${x}</li>`).join('')}</ul>`],
  ['full', 'layers', 'Curated fragrance collection', 'Twelve scents a machine across floral, woody, fresh and spicy, with a new line-up every quarter.',
    () => `<div class="spectrum" aria-hidden="true">${SCENTS.map((s) => `<i style="--c:${s.color}"><span>${s.name}</span></i>`).join('')}</div>`],
];

export function setup() {
  const bento = document.getElementById('bento');
  bento.innerHTML = FEATURES.map(([size, ic, title, text, visual]) => `
    <article class="feature ${size}"><div class="visual">${visual()}</div><div class="feature-text">${icon(ic)}<h3>${title}</h3><p>${text}</p></div></article>`).join('');
  new IntersectionObserver(([e]) => bento.classList.toggle('live', e.isIntersecting)).observe(bento);
}
