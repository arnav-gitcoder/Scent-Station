export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const rupees = (n) => '₹' + n.toLocaleString('en-IN');

/** True when the visitor's device asks for less motion. */
export const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** On while developing, or with ?debug in the address: exposes the 3D scenes and allows software rendering. */
export const debugging = import.meta.env.DEV || /[?&]debug/.test(location.search);

/**
 * Checked before any 3D code is downloaded, so unsupported devices never pay for it.
 * Browsers without a working graphics chip draw WebGL on the processor, a few frames a second. They get still pictures too.
 */
let webgl = null;
export function supportsWebGL() {
  if (webgl !== null) return webgl;
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !debugging });
    const info = gl?.getExtension('WEBGL_debug_renderer_info'), chip = gl ? String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    webgl = !!gl && (debugging || !/swiftshader|llvmpipe|basic render|software/i.test(chip));
  } catch {
    webgl = false;
  }
  return webgl;
}

/** A canvas that the processor paints. Pictures for the 3D scenes are small, and painting them on the graphics chip would hold up the page. */
export const pen = (canvas) => canvas.getContext('2d', { willReadFrequently: true });

/** Runs an import again if the connection drops it. */
export const retry = (load, times = 2) => load().catch((err) => {
  if (!times) throw err;
  return new Promise((r) => setTimeout(r, 700)).then(() => retry(load, times - 1));
});

/** Runs a task when the browser has a free moment. */
export const whenIdle = (task) => (window.requestIdleCallback ? requestIdleCallback(task, { timeout: 2500 }) : setTimeout(task, 600));

/** Lets the browser paint and answer input before the next piece of heavy work. */
export const breathe = () => new Promise((r) => setTimeout(r));

/** Marks one button of a group as pressed. */
export const press = (buttons, active) => buttons.forEach((b) => b.setAttribute('aria-pressed', b === active));
