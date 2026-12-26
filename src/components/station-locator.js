import { STATIONS, CITIES, KINDS, STATUS } from '../data/stations.js';
import { icon } from './icons.js';

const W = 560, H = 700;
const place = ([lat, lon]) => [((lon - 69.6) / 11.4) * W, ((33.2 - lat) / 22.6) * H];
const LEFT = new Set(['Patiala', 'Mumbai', 'Ahmedabad']); // labels that sit left of their point
const directions = (s) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.area)}`;

export function setup() {
  const input = document.getElementById('city'), kinds = document.getElementById('kinds'), list = document.getElementById('places'), sky = document.getElementById('sky');
  let kind = 'all', chosen = STATIONS[0].id;
  kinds.innerHTML = [['all', 'All places'], ...Object.entries(KINDS)].map(([id, l]) => `<button data-kind="${id}" aria-pressed="${id === 'all'}">${l}</button>`).join('');

  // City lights, placed by latitude and longitude
  let dots = '';
  for (let y = 14; y < H; y += 28) for (let x = 14; x < W; x += 28) dots += `<circle cx="${x}" cy="${y}" r=".9"/>`;
  sky.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Cities with sample stations">
      <defs><radialGradient id="lamp"><stop offset="0" stop-color="#E9D3A2" stop-opacity=".85"/><stop offset=".25" stop-color="#C6A15B" stop-opacity=".32"/><stop offset="1" stop-color="#C6A15B" stop-opacity="0"/></radialGradient></defs>
      <g class="dots">${dots}</g>
      <g class="rings"><circle r="26"/><circle r="52"/><circle r="84"/></g>
      ${Object.entries(CITIES).map(([name, c]) => {
        const [x, y] = place(c), n = STATIONS.filter((s) => s.city === name).length, left = LEFT.has(name);
        return `<g class="city" data-city="${name}" tabindex="0" role="button" aria-label="${name}, ${n} sample stations" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
          <circle class="lamp" r="${22 + n * 8}" fill="url(#lamp)"/><circle class="core" r="4"/><circle class="hit" r="24"/>
          <text x="${left ? -14 : 14}" y="5" text-anchor="${left ? 'end' : 'start'}">${name}</text></g>`;
      }).join('')}
    </svg><div class="sky-card" id="sky-card" aria-live="polite"></div>`;
  const rings = sky.querySelector('.rings');

  const found = () => {
    const q = input.value.trim().toLowerCase();
    return STATIONS.filter((s) => (kind === 'all' || s.kind === kind) && (!q || `${s.city} ${s.area} ${s.name} ${KINDS[s.kind]}`.toLowerCase().includes(q)));
  };
  function render() {
    const hits = found();
    if (hits.length && !hits.some((s) => s.id === chosen)) chosen = hits[0].id;
    list.innerHTML = hits.length
      ? hits.map((s) => `<li><button data-id="${s.id}" aria-pressed="${s.id === chosen}"><span class="place-name">${s.name}</span><span class="place-area">${s.area}</span><span class="status ${s.status}">${STATUS[s.status][0]}</span></button></li>`).join('')
      : `<li class="none">No sample stations match. Try Delhi, Mumbai, Bengaluru, Pune, Chandigarh, Patiala or Ahmedabad.</li>`;
    const lit = new Set(hits.map((s) => s.city)), s = STATIONS.find((x) => x.id === chosen), card = sky.querySelector('#sky-card');
    sky.querySelectorAll('.city').forEach((c) => {
      c.classList.toggle('dim', !lit.has(c.dataset.city));
      c.classList.toggle('on', hits.length > 0 && c.dataset.city === s.city);
    });
    rings.style.opacity = card.hidden = 0;
    if (!hits.length) { rings.style.opacity = 0; card.hidden = true; return; }
    card.hidden = false;
    rings.style.opacity = 1;
    const [x, y] = place(CITIES[s.city]);
    rings.setAttribute('transform', `translate(${x} ${y})`);
    card.innerHTML = `<div><h3>${s.name}</h3><p>${s.area}. ${s.hours}.</p><p class="status ${s.status}">${STATUS[s.status][0]}<span>${STATUS[s.status][1]}</span></p></div>
      <a class="btn gold" href="${directions(s)}" target="_blank" rel="noopener" aria-label="Get directions to ${s.area}">${icon('go')}Get Directions</a>`;
  }
  function pickKind(id) {
    kind = id;
    kinds.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.kind === id));
    render();
  }
  input.addEventListener('input', render);
  kinds.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kind]');
    if (!b) return;
    pickKind(b.dataset.kind);
  });
  // The pictures above the map filter it by the kind of place they show
  addEventListener('show-kind', (e) => { input.value = ''; pickKind(e.detail); });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    chosen = b.dataset.id;
    const top = list.scrollTop;
    render();
    list.scrollTop = top;
    list.querySelector(`[data-id="${chosen}"]`).focus({ preventScroll: true });
  });
  const pickCity = (c) => { input.value = input.value === c ? '' : c; render(); };
  sky.addEventListener('click', (e) => { const c = e.target.closest('.city'); if (c) pickCity(c.dataset.city); });
  sky.addEventListener('keydown', (e) => {
    const c = e.target.closest('.city');
    if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickCity(c.dataset.city); }
  });
  render();
}
