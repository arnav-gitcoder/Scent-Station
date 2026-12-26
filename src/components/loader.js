import { $, prefersCalm } from '../utils/helpers.js';

/**
 * The opening screen. The drop in the logo fills as real work finishes: scroll engine, 3D code, first frame.
 * It never waits longer than `limit`, and people who prefer less motion skip it (see animations.css).
 */
export function setupLoader(limit = 6000) {
  const el = $('#loader'), started = performance.now();
  let finish, closing = false;
  const finished = new Promise((r) => { finish = r; });
  const step = (v) => el.style.setProperty('--fill', v);
  async function done() {
    if (closing) return;
    closing = true;
    clearTimeout(timer);
    step(1);
    // let the drop be seen filling, even on a fast connection
    if (!prefersCalm()) await new Promise((r) => setTimeout(r, Math.max(300, 900 - (performance.now() - started))));
    el.classList.add('gone');
    setTimeout(() => el.remove(), 900);
    finish();
  }
  const timer = setTimeout(done, limit);
  return { step, finished, done };
}
