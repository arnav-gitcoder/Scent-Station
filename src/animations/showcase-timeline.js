import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SHOWCASE, PACE, STEPS, startOf } from '../data/showcase.js';

gsap.registerPlugin(ScrollTrigger);

const FACE = -0.6, SWAY = 0.36, HALF = Math.PI; // three-quarter angle on arrival, how far it drifts while you read, and half a turn: the next label is on the other side

/**
 * The whole showcase as one scrubbed timeline. Its length is counted in steps, so one step is always the same amount of scroll.
 * The section is held in place by `position: sticky`, so nothing is re-measured or jumps when it lets go.
 */
export function playShowcase({ section, state, panels, finale, bars, onChange }) {
  const lines = (el) => el.querySelectorAll('[data-line]'), words = (el) => el.querySelectorAll('[data-word]');
  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: onChange, scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });

  const enter = (el, at, span) => {
    tl.set(el, { opacity: 1 }, at)
      .fromTo(words(el), { yPercent: 118 }, { yPercent: 0, duration: span * 0.62, stagger: span * 0.09, ease: 'power3.out' }, at)
      .fromTo(lines(el), { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: span * 0.5, stagger: span * 0.055, ease: 'power2.out' }, at + span * 0.12);
  };
  const leave = (el, at, span) => {
    tl.to(words(el), { yPercent: -118, duration: span * 0.8, stagger: span * 0.08, ease: 'power2.in' }, at)
      .to(lines(el), { opacity: 0, y: -26, duration: span * 0.6, stagger: span * 0.04, ease: 'power1.in' }, at)
      .set(el, { opacity: 0 }, at + span * 1.15);
  };

  state.turn = FACE;
  gsap.set([...panels].slice(1), { opacity: 0 });
  gsap.set(finale, { opacity: 0 });
  SHOWCASE.forEach((_, i) => {
    const at = startOf(i), last = i === SHOWCASE.length - 1, move = last ? PACE.finale : PACE.turn, go = at + PACE.hold;
    tl.fromTo(state, { turn: i * HALF + FACE }, { turn: i * HALF + FACE + SWAY, duration: PACE.hold, immediateRender: false }, at)
      .fromTo(state, { turn: i * HALF + FACE + SWAY }, { turn: (i + 1) * HALF + (last ? 0 : FACE), duration: move, ease: 'sine.inOut', immediateRender: false }, go)
      .fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: PACE.hold + move }, at);
    leave(panels[i], go, move * 0.36);
    if (last) {
      tl.to(state, { finale: 1, duration: move * 0.8, ease: 'sine.inOut' }, go + move * 0.1);
      enter(finale, go + move * 0.46, move * 0.54);
    } else {
      tl.fromTo(state, { blend: i }, { blend: i + 1, duration: move * 0.84, immediateRender: false }, go + move * 0.08);
      enter(panels[i + 1], go + move * 0.5, move * 0.5);
    }
  });
  // The first fragrance: its name is there on arrival, its properties follow
  const rest = [...lines(panels[0])].slice(2);
  tl.fromTo(rest, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: PACE.hold * 0.32, stagger: PACE.hold * 0.035, ease: 'power2.out' }, 0);
  tl.set({}, {}, STEPS);

  // The bottle turns into place as the section arrives
  const arrive = gsap.fromTo(state, { enter: 0 }, { enter: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top 85%', end: 'top top', scrub: 0.4 } });
  return { tl, arrive };
}
