import { SHOWCASE, FINALE, FINALE_AT, PACE, STEPS, stopOf } from '../data/showcase.js';
import { openProduct } from './product-modal.js';
import { $, $$, clamp, debugging, prefersCalm, retry, supportsWebGL } from '../utils/helpers.js';

const two = (n) => String(n).padStart(2, '0');
const row = (label, value) => `<div data-line><dt>${label}</dt><dd>${value}</dd></div>`;
const list = (items) => items.map((x) => `<span>${x}</span>`).join('<span class="sr">, </span>');

const panel = (s, i) => `
  <article class="scent" data-scent="${i}" style="--accent:${s.look.accent}" aria-labelledby="scent-${s.id}">
    <p class="scent-no" data-line><b>${two(i + 1)}</b> / ${two(SHOWCASE.length)}</p>
    <h3 id="scent-${s.id}">${s.name.split(' ').map((w) => `<span class="word"><span data-word>${w}</span></span>`).join(' ')}</h3>
    <p class="scent-tag" data-line>${s.tagline}</p>
    <dl class="scent-notes">${row('Top notes', list(s.notes.top))}${row('Heart notes', list(s.notes.heart))}${row('Base notes', list(s.notes.base))}</dl>
    <dl class="scent-facts">${row('Scent family', s.family)}${row('Mood', s.mood)}${row('Best suited for', s.suited)}</dl>
    <p class="scent-go" data-line>${s.product ? `<button class="btn line" data-product="${s.product}">` : `<a class="btn line" href="#store" data-explore="${s.shopFilter}">`}Explore fragrance<span class="sr">, ${s.name}</span></${s.product ? 'button' : 'a'}></p>
  </article>`;

/** Waits until the opening scene has settled, or until the visitor is a couple of screens away. Getting ready takes a while, so it starts early and works slowly. */
const comingNear = (el) => new Promise((done) => {
  const go = () => { io.disconnect(); clearTimeout(timer); done(); };
  const timer = setTimeout(go, 2000);
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) go(); }, { rootMargin: '200% 0px' });
  io.observe(el);
});

/**
 * One bottle, several fragrances. With motion on, scrolling drives everything and a click on a name scrolls to it.
 * With reduced motion, or if the animation library cannot load, the section is one screen tall and the names switch it directly.
 */
export async function setup() {
  const section = $('#discover'), pin = $('#showcase');
  const state = { blend: 0, turn: -0.62, enter: 1, finale: 0 };
  section.style.setProperty('--steps', STEPS);
  pin.insertAdjacentHTML('beforeend', `
    <div class="show-stage" aria-hidden="true"><canvas></canvas></div>
    <div class="scents">${SHOWCASE.map(panel).join('')}
      <div class="finale"><h3>${FINALE.title.split(' ').map((w) => `<span class="word"><span data-word>${w}</span></span>`).join(' ')}</h3><p data-line>${FINALE.text}</p><p data-line><a class="btn gold big" href="#store" data-explore="all">${FINALE.button}</a></p></div>
    </div>
    <nav class="show-nav" aria-label="Showcase fragrances">${SHOWCASE.map((s, i) => `<button data-go="${i}" style="--accent:${s.look.accent}"><i><b></b></i><span>${s.name}</span></button>`).join('')}</nav>`);
  const panels = $$('.scent', pin), buttons = $$('[data-go]', pin), host = $('.show-stage', pin), finale = $('.finale', pin), nav = $('.show-nav', pin), END = SHOWCASE.length;
  let active = -1, stage = null, story = null;

  function mark(i) {
    if (i === active) return;
    active = i;
    panels.forEach((p, k) => p.classList.toggle('on', k === i));
    finale.classList.toggle('on', i === END);
    buttons.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    const b = buttons[Math.min(i, SHOWCASE.length - 1)]; // narrow screens: keep the current name in the middle of the strip
    nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: prefersCalm() ? 'auto' : 'smooth' });
    pin.style.setProperty('--now', SHOWCASE[Math.min(i, SHOWCASE.length - 1)].look.accent);
    $$('.show-stage img', pin).forEach((img, k) => img.classList.toggle('on', k === Math.min(i, SHOWCASE.length - 1)));
  }
  function go(i) {
    if (story) {
      const y = section.getBoundingClientRect().top + scrollY + ((i === END ? FINALE_AT + PACE.finale : stopOf(i)) / STEPS) * (section.offsetHeight - innerHeight);
      dispatchEvent(new CustomEvent('scroll-to', { detail: { y, duration: Math.min(3.2, 1.2 + Math.abs(i - active) * 0.3) } }));
      return;
    }
    Object.assign(state, { blend: i, turn: i * Math.PI - 0.42 });
    mark(i);
    stage?.draw(0);
  }
  mark(0);
  pin.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'), item = e.target.closest('[data-product]'), link = e.target.closest('[data-explore]');
    if (b) go(+b.dataset.go);
    if (item) openProduct(item.dataset.product);
    if (link) dispatchEvent(new CustomEvent('shop-filter', { detail: link.dataset.explore })); // the link itself then moves to the store
  });
  // Tabbing into a fragrance that is not showing brings it into view
  pin.addEventListener('focusin', (e) => { const p = e.target.closest('.scent, .finale'), i = +(p?.dataset.scent ?? END); if (p && i !== active && e.target.matches(':focus-visible')) go(i); });

  /* Motion */
  const flat = () => { section.classList.add('flat'); go(0); };
  if (prefersCalm()) flat();
  else {
    retry(() => import('../animations/showcase-timeline.js')).then(({ playShowcase }) => {
      story = playShowcase({ section, state, panels, finale, bars: $$('.show-nav b', pin), onChange: () => mark(state.finale > 0.5 ? END : Math.round(state.blend)) });
      if (debugging) window.__story = story;
    }).catch((err) => { console.warn('The showcase will not follow the scroll.', err); flat(); });
  }

  /* 3D, or still pictures of the same bottle */
  function showStills() {
    section.classList.add('stills');
    host.innerHTML = SHOWCASE.map((s, i) => `<img src="${import.meta.env.BASE_URL}images/showcase/${s.id}.webp" alt="" width="792" height="900" class="${i === clamp(active, 0, SHOWCASE.length - 1) ? 'on' : ''}">`).join('');
  }
  if (!supportsWebGL()) return showStills();
  await comingNear(pin);
  try {
    const { createShowcase } = await retry(() => import('../three/showcase-scene.js'));
    await Promise.all([document.fonts.load('600 40px Sora'), document.fonts.load('700 40px Sora'), document.fonts.load('500 28px Manrope')]).catch(() => {}); // the label is drawn with these
    stage = await createShowcase(host, SHOWCASE.map((s) => s.look), SHOWCASE.map((s) => s.name), { calm: prefersCalm(), state, wordsTop: () => $('.show-head', pin).offsetTop });
    await stage.ready;
  } catch (err) {
    console.warn('The showcase is using still pictures.', err);
    return showStills();
  }
  let near = false;
  const wake = () => stage?.setVisible(near && !document.hidden);
  const watch = new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); }, { rootMargin: '80px' });
  watch.observe(pin);
  document.addEventListener('visibilitychange', wake);
  stage.canvas.addEventListener('webglcontextlost', () => { watch.disconnect(); document.removeEventListener('visibilitychange', wake); stage.dispose(); stage = null; showStills(); }, { once: true });
  host.classList.add('ready');
  if (debugging) Object.assign(window, { __show: stage, __showState: state });
}
