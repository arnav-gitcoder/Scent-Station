import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, prefersCalm } from '../utils/helpers.js';
import { loadAll } from '../components/lazy-sections.js';

/* ---------- Scroll reveals ---------- */

/** Headline words rise out of their own line, once. */
function raiseHeadline(h) {
  h.innerHTML = h.textContent.trim().split(/\s+/).map((w) => `<span class="word"><span>${w}</span></span>`).join(' ');
  gsap.from(h.querySelectorAll('.word > span'), { yPercent: 115, duration: 1, stagger: 0.045, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 86%', once: true } });
}
/** Numbers count up once, when first seen. */
function countUp(el) {
  const end = +el.dataset.count, dec = +el.dataset.dec, o = { v: 0 };
  ScrollTrigger.create({
    trigger: el, start: 'top 88%', once: true,
    onEnter: () => gsap.to(o, { v: end, duration: 1.7, ease: 'power3.out', onUpdate: () => { el.textContent = o.v.toFixed(dec); } }),
  });
}

/** Reveals for sections whose content arrives late. */
export function revealSection(id) {
  // Features: tiles rise out of the floor as one group
  if (id === 'bento') gsap.from('.feature', { y: 90, scale: 0.94, transformOrigin: '50% 100%', stagger: 0.05, ease: 'power2.out', scrollTrigger: { trigger: '#bento', start: 'top 96%', end: 'top 45%', scrub: 0.6 } });
}

export function setupReveals(calm) {
  if (calm) return;
  $$('[data-count]').forEach(countUp);
  $$('[data-rise]').forEach(raiseHeadline);

  // Problem: each line lights up as it reaches reading height
  $$('#pains li').forEach((li) => gsap.fromTo(li, { opacity: 0.16 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 82%', end: 'top 58%', scrub: true } }));
  // Film: the frame opens out to the edges of the screen
  gsap.fromTo('.film-frame', { scale: 0.86 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.film', start: 'top bottom', end: 'top 12%', scrub: true } });

  // Store: cards arrive in a stagger, row by row, and the lead bottle settles from a closer crop
  const cards = $$('#grid > li');
  gsap.set(cards, { opacity: 0, y: 70 });
  ScrollTrigger.batch(cards, { start: 'top 94%', once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', clearProps: 'opacity,transform' }) });
  gsap.fromTo('.card.big img', { scale: 1.22 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#grid', start: 'top bottom', end: 'top 10%', scrub: true } });

  // Vision: the light on the bottle goes from morning to evening while it waits at home
  gsap.fromTo('.plate', { scale: 0.93, transformOrigin: '50% 0%' }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.plate', start: 'top bottom', end: 'top 25%', scrub: true } });
  gsap.fromTo('.plate .dusk', { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: '.plate', start: 'top 30%', end: 'bottom 62%', scrub: true } });
  // About: the statement is read out word by word
  const h = $('.about h2');
  h.innerHTML = h.textContent.split(' ').map((w) => `<span>${w}</span>`).join(' ');
  gsap.fromTo(h.children, { opacity: 0.42 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: h, start: 'top 82%', end: 'bottom 52%', scrub: true } });
  // Footer wordmark lifts into place
  gsap.from('.wordmark', { yPercent: 38, ease: 'none', scrollTrigger: { trigger: '.wordmark', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------- Magnetic buttons ---------- */

/** Large buttons lean towards a nearby mouse. Touch screens are left alone. */
export function setupMagnets() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.addEventListener('pointermove', (e) => {
    const b = e.target.closest?.('.btn.big, .nav-cta');
    if (!b) return;
    if (!b.dataset.magnet) {
      b.dataset.magnet = 'on';
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    }
    const r = b.getBoundingClientRect(), [ox, oy] = (b.style.translate || '0px 0px').split(' ').map(parseFloat);
    // measure from where the button rests, not from where it has moved to
    b.style.translate = `${((e.clientX - (r.left + r.width / 2 - ox)) * 0.18).toFixed(1)}px ${((e.clientY - (r.top + r.height / 2 - (oy || 0))) * 0.28).toFixed(1)}px`;
  }, { passive: true });
}

/* ---------- Moving between sections ---------- */

const wait = (a) => a.finished.catch(() => {});

/**
 * Short hops scroll. Long jumps pass behind a curtain, so nobody has to sit through every scene in between.
 */
export async function goTo(hash, lenis, remember = true) {
  const el = document.getElementById(hash.slice(1));
  if (!el) return;
  const far = () => Math.abs(el.getBoundingClientRect().top) > innerHeight * 2.2;
  const settle = () => {
    try { if (remember && location.hash !== hash) history.pushState(null, '', hash); } catch { /* sandboxed frame */ }
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    el.focus({ preventScroll: true });
  };
  const jump = () => (lenis ? lenis.scrollTo(el, { immediate: true, force: true }) : el.scrollIntoView({ behavior: 'instant' }));

  if (prefersCalm() || !lenis) { await loadAll(); jump(); return settle(); }
  if (!far()) { lenis.scrollTo(el, { duration: 1.1 }); return settle(); }

  const curtain = $('#curtain'), ease = 'cubic-bezier(.7, 0, .2, 1)';
  curtain.hidden = false;
  await Promise.all([wait(curtain.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: ease, fill: 'forwards' })), loadAll()]);
  ScrollTrigger.refresh();
  jump();
  await new Promise((r) => setTimeout(r, 90));
  settle();
  await wait(curtain.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: 520, easing: ease, fill: 'forwards' }));
  curtain.hidden = true;
}

export function setupLinks(lenis) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    goTo(a.getAttribute('href'), lenis);
  });
  addEventListener('popstate', () => goTo(location.hash || '#home', lenis, false));
}
