import { SCENTS, FILTERS, FORMATS, matches, mentions, image, byId } from '../data/fragrances.js';
import { prefersCalm, press, rupees } from '../utils/helpers.js';
import { icon } from './icons.js';
import { toast } from './dialog.js';
import { shop } from '../utils/storage.js';
import { openProduct } from './product-modal.js';

const card = (s, big) => `
  <li class="card${big ? ' big' : ''}" data-id="${s.id}" style="--tone:${s.color}">
    <button class="card-open" data-view aria-label="Quick view, ${s.name}">
      <img src="${image(s)}" alt="${s.name} ${FORMATS[s.format].toLowerCase()} bottle" width="800" height="1000" loading="lazy" decoding="async">
      <span class="quick">Quick view</span>
    </button>
    <button class="icon-btn wish" data-wish aria-pressed="false" aria-label="Add ${s.name} to wishlist">${icon('heart')}</button>
    <div class="card-info">
      <h3>${s.name}</h3>
      <p class="card-price">${rupees(s.sizes[0][1])}</p>
      <p class="card-notes">${s.notes.top[0]}, ${s.notes.middle[0].toLowerCase()}, ${s.notes.base[0].toLowerCase()}</p>
      <p class="card-kind">${FORMATS[s.format]}, ${s.families[0].toLowerCase()}</p>
      <p class="card-rate" title="Sample rating">${icon('star')}${s.rating.toFixed(1)}<span class="sr"> out of 5, sample rating</span></p>
      <button class="btn small line add" data-add>${icon('bag')}Add to bag</button>
    </div>
  </li>`;

export function setupStore() {
  const grid = document.getElementById('grid'), filters = document.getElementById('filters'), count = document.getElementById('result-count'), search = document.getElementById('scent-search');
  let active = 'all';
  filters.innerHTML = FILTERS.map(([id, label]) => `<button data-filter="${id}" aria-pressed="${id === 'all'}">${label}</button>`).join('');

  function hearts() {
    grid.querySelectorAll('.card[data-id]').forEach((c) => {
      const on = shop.isSaved(c.dataset.id), b = c.querySelector('[data-wish]');
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${byId[c.dataset.id].name} ${on ? 'from' : 'to'} wishlist`);
    });
  }
  function render(animate) {
    const query = search.value.trim().toLowerCase();
    const list = SCENTS.filter((s) => matches(s, active) && mentions(s, query)), whole = active === 'all' && !query;
    grid.innerHTML = list.map((s, i) => card(s, whole && i === 0)).join('') + (whole ? `
      <li class="try"><p>Not sure yet?</p><p>Try two sprays at a station first, from ${rupees(20)}.</p><a class="btn small dark" href="#stations">Find a Station</a></li>` : '') + (list.length ? '' : `
      <li class="none"><p>No fragrance matches “<span></span>”. Try a note, such as rose or cedar, or a mood, such as summer.</p><button class="btn line" data-clear>Show all fragrances</button></li>`);
    if (!list.length) grid.querySelector('.none span').textContent = search.value.trim() || active;
    grid.querySelectorAll('.card img').forEach((img) => { if (img.complete) ready(img); });
    count.textContent = `${list.length} ${list.length === 1 ? 'fragrance' : 'fragrances'} shown`;
    hearts();
    if (animate && !prefersCalm()) {
      [...grid.children].forEach((el, i) => el.animate(
        [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }],
        { duration: 460, delay: i * 38, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' },
      ));
    }
  }
  function filterBy(id) {
    if (id === active) return;
    active = id;
    press(filters.querySelectorAll('button'), filters.querySelector(`[data-filter="${id}"]`));
    render(true);
  }
  filters.addEventListener('click', (e) => { const b = e.target.closest('[data-filter]'); if (b) filterBy(b.dataset.filter); });
  search.addEventListener('input', () => render(false));
  addEventListener('shop-filter', (e) => { if (search.value) { search.value = ''; render(false); } filterBy(e.detail); });
  // A card shimmers until its picture arrives. Load events do not bubble, so listen on the way down.
  const ready = (img) => img.closest('.card')?.classList.add('loaded');
  for (const ev of ['load', 'error']) grid.addEventListener(ev, (e) => { if (e.target.tagName === 'IMG') ready(e.target); }, true);
  grid.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) { search.value = ''; active = ''; filterBy('all'); search.focus(); return; }
    const id = e.target.closest('.card')?.dataset.id;
    if (!id) return;
    if (e.target.closest('[data-wish]')) toast(shop.toggleSaved(id) ? `${byId[id].name} added to wishlist` : `${byId[id].name} removed from wishlist`);
    else if (e.target.closest('[data-add]')) { shop.add(id); toast(`${byId[id].name}, ${byId[id].sizes[0][0]}, added to bag`); }
    else if (e.target.closest('[data-view]')) openProduct(id);
  });
  render(false);
  shop.onChange(hearts);
}
