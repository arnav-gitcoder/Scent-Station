/*
 * How much the 3D may cost on this device. Both 3D scenes ask here, so what one learns about the device helps the other.
 * It starts from the graphics chip, limits the number of pixels drawn, then steps down quickly if frames still arrive late,
 * and back up again once they have been on time for a while.
 */

const TIERS = [
  { pixels: 0.6e6, cap: 1, shadow: 1024, glass: 0.35, dispersion: 0, clearcoat: false },
  { pixels: 1.35e6, cap: 1.6, shadow: 1024, glass: 0.5, dispersion: 0, clearcoat: true }, // integrated graphics and phones
  { pixels: 2.8e6, cap: 1.75, shadow: 2048, glass: 0.75, dispersion: 1.2, clearcoat: true }, // dedicated and Apple graphics
];
const STRONG = /nvidia|geforce|quadro|rtx|gtx|radeon (rx|pro)|apple (m\d|gpu)|arc\(tm\) [ab]/i, WEAK = /swiftshader|llvmpipe|basic render|software|mali-[4t]|adreno.{0,6} [345]\d\d|(^|[^u])hd graphics/i;
const FLOOR = 0.5, SAMPLE = 16, LATE = 21, GOOD = 18; // smallest scale, frames per check, and the median frame time in ms that counts as late or on time
const SETTLE = 1500; // ms after a scene starts drawing in which frames say more about loading than about the device

let tier = null, scale = 1, ceiling = 1, streak = 0; // ceiling: the largest scale that has not proved too much

function detect(renderer) {
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return WEAK.test(name) ? 0 : STRONG.test(name) && !matchMedia('(pointer: coarse)').matches ? 2 : 1;
}

/** onChange runs when the resolution should be applied again. */
export function createQuality(renderer, onChange) {
  tier ??= detect(renderer);
  const times = [];
  let since = 0;
  return {
    get tier() { return tier; },
    get settings() { return TIERS[tier]; },
    /** Device pixels per CSS pixel for a canvas of this size. */
    ratio(w, h) {
      const { cap, pixels } = TIERS[tier];
      return Math.max(0.5, Math.min(devicePixelRatio || 1, cap, Math.sqrt(pixels / (w * h))) * scale);
    },
    /** Call once per drawn frame with the time since the one before. The median ignores single hiccups. */
    frame(ms) {
      const now = performance.now();
      since ||= now;
      if (ms <= 0 || ms > 400 || now - since < SETTLE) return;
      times.push(ms);
      if (times.length < SAMPLE) return;
      const middle = times.sort((a, b) => a - b)[SAMPLE / 2];
      times.length = 0;
      if (middle < LATE) {
        streak = middle < GOOD ? streak + 1 : 0;
        if (streak < 6 || scale >= ceiling) return;
        streak = 0;
        scale = Math.min(ceiling, scale * 1.2);
        return onChange();
      }
      streak = 0;
      if (scale <= FLOOR && tier === 0) return;
      ceiling = Math.max(FLOOR, scale * 0.95);
      if (scale > FLOOR) scale = Math.max(FLOOR, scale * (middle > 34 ? 0.68 : 0.84));
      else tier--; // the smallest picture was not enough, so give up some finish as well
      onChange();
    },
    /** The scene paused or slowed down on purpose, so the next gap means nothing. */
    rest() { times.length = 0; },
  };
}
