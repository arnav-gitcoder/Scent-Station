import { $, $$, press } from '../utils/helpers.js';
import { loadAll } from './lazy-sections.js';

/** Four kinds of place. Choosing one opens its picture, and its button shows that kind on the map below. */
export function setupSpots() {
  const spots = $$('#spots > li'), buttons = spots.map((li) => $('button', li));
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    press(buttons, b);
    spots.forEach((li, n) => li.classList.toggle('on', n === i));
  }));
  $('#spots').addEventListener('click', (e) => {
    const a = e.target.closest('[data-see]');
    if (a) loadAll().then(() => dispatchEvent(new CustomEvent('show-kind', { detail: a.dataset.see })));
  });
}
