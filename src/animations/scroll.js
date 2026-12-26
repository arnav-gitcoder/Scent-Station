import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { prefersCalm } from '../utils/helpers.js';
import { setupMagnets, setupReveals, revealSection } from './transitions.js';

gsap.registerPlugin(ScrollTrigger);

/** Smooth scrolling, driven by GSAP's clock so ScrollTrigger and Lenis agree. Lenis stays off when the visitor prefers less motion. */
export function startScroll() {
  const calm = prefersCalm();
  let lenis = null;
  if (!calm) {
    lenis = new Lenis({ lerp: 0.11, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    addEventListener('scroll-lock', (e) => (e.detail ? lenis.stop() : lenis.start()));
    addEventListener('scroll-to', (e) => lenis.scrollTo(e.detail.y, { duration: e.detail.duration, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2) }));
    setupMagnets();
  }
  setupReveals(calm);

  // Sections that load late change the page height, so measure again once they are in
  let measuring;
  addEventListener('section-ready', (e) => {
    if (!calm) revealSection(e.detail);
    clearTimeout(measuring);
    measuring = setTimeout(() => ScrollTrigger.refresh(), 60);
  });
  return lenis;
}
