import { fillIcons } from './components/icons.js';
import { setupLoader } from './components/loader.js';
import { warmUp } from './components/warm-up.js';
import { setupNavbar } from './components/navbar.js';
import { setupStore } from './components/fragrance-store.js';
import { setupCart } from './components/cart.js';
import { setupProduct } from './components/product-modal.js';
import { setupEnquiry } from './components/enquiry.js';
import { setupFooter } from './components/footer.js';
import { setupFilm } from './components/film.js';
import { setupSpots } from './components/spots.js';
import { setupLazySections } from './components/lazy-sections.js';
import { $, retry, supportsWebGL } from './utils/helpers.js';

const loader = setupLoader();
warmUp();

// Everything a visitor can read or shop with works without the 3D layer.
fillIcons();
setupNavbar();
setupCart();
setupProduct();
setupStore();
setupEnquiry();
setupFooter();
setupFilm();
setupSpots();
const lazy = setupLazySections();
loader.step(0.2);

/** Swaps the 3D machine for a still picture of it. */
function showStill(reason) {
  console.info('3D is off, showing a still image instead.', reason);
  document.documentElement.classList.add('no-3d');
  $('.poster').hidden = false;
  dispatchEvent(new CustomEvent('section-ready', { detail: 'story' }));
}

// Motion and 3D load after the page is usable, so a slow connection never breaks it.
async function start() {
  const motion = retry(() => import('./animations/scroll.js')), links = retry(() => import('./animations/transitions.js'));
  const hero = supportsWebGL() ? retry(() => import('./components/hero.js')) : Promise.reject(new Error('This device has no WebGL 2.'));
  hero.catch(() => {}); // handled below, once motion has settled

  let lenis = null;
  try {
    lenis = (await motion).startScroll();
    loader.step(0.5);
    (await links).setupLinks(lenis);
  } catch (err) {
    console.warn('Smooth scrolling is off.', err);
  }

  let machine = null;
  try {
    const { startHero } = await hero;
    loader.step(0.75);
    machine = await startHero({ lenis, onLost: () => showStill('The graphics context was lost.') });
    $('.poster').hidden = false; // shown until the machine fades in over it
    await Promise.race([machine.ready, new Promise((r) => setTimeout(r, 3500))]);
  } catch (err) {
    showStill(err);
  }
  loader.done();
  await loader.finished;
  machine?.ready.then(() => machine.intro(), showStill);
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  lazy.loadWhenIdle();
}
start();
