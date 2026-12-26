import { $, retry, whenIdle } from '../utils/helpers.js';

// Sections far below the fold. Their code is fetched when they come near, or when the browser is idle.
const SECTIONS = {
  showcase: () => import('./showcase.js'),
  bento: () => import('./feature-tiles.js'),
  finder: () => import('./station-locator.js'),
  explorer: () => import('./business.js'),
};
const pending = {};

function load(id) {
  return (pending[id] ??= retry(SECTIONS[id]).then((m) => {
    const el = $('#' + id);
    m.setup();
    el.classList.remove('skeleton');
    el.removeAttribute('aria-busy');
    dispatchEvent(new CustomEvent('section-ready', { detail: id }));
  }).catch((err) => { delete pending[id]; console.warn(`Could not load ${id}`, err); }));
}
/** Loads everything that is left, so a jump down the page lands in the right place. */
export const loadAll = () => Promise.all(Object.keys(SECTIONS).map(load));

export function setupLazySections() {
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { near.unobserve(e.target); load(e.target.id); }
  }, { rootMargin: '120% 0px' });
  Object.keys(SECTIONS).forEach((id) => near.observe($('#' + id)));
  return { loadWhenIdle: () => whenIdle(loadAll) };
}
