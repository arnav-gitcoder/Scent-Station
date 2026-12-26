import * as THREE from 'three';
import { gsap } from 'gsap';

const clamp = THREE.MathUtils.clamp;

/** Pointer control: hover and pick cartridges, press the nozzle, drag to turn. It never takes over scrolling. */
export function createInteractions({ host, camera, machine, calm, view, onPick, onSpray, onHover, signal }) {
  const user = { yaw: 0, pitch: 0, vy: 0, down: false, x: 0, y: 0, moved: 0 };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const story = host.parentElement, page = document.documentElement;

  const inert = (e) => e.target.closest('a, button, input, dialog, [data-solid]');
  function hitAt(e) {
    const r = host.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(machine.targets, false)[0]?.object.userData ?? null;
  }
  function onMachine(e) {
    const { w, h, pose } = view(), r = host.getBoundingClientRect();
    return Math.abs(e.clientX - (r.left + w * (0.5 + pose.cx))) < h * pose.fit * 0.34;
  }

  story.addEventListener('pointerdown', (e) => {
    if (e.button || inert(e) || view().pose.open > 0.4) return;
    Object.assign(user, { moved: 0, x: e.clientX, y: e.clientY, down: onMachine(e), vy: 0 });
  }, { signal });

  addEventListener('pointermove', (e) => {
    const { visible, pose, at } = view();
    if (!visible) return;
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
    if (user.down) {
      const dx = e.clientX - user.x, dy = e.clientY - user.y;
      user.moved += Math.abs(dx) + Math.abs(dy);
      if (user.moved > 6) {
        user.vy = dx * 0.0042;
        user.yaw += user.vy;
        if (e.pointerType === 'mouse') user.pitch = clamp(user.pitch + dy * 0.002, -0.1, 0.45);
        page.classList.add('is-turning');
      }
      user.x = e.clientX;
      user.y = e.clientY;
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const hit = story.contains(e.target) && !inert(e) && pose.open < 0.4 ? hitAt(e) : null;
    machine.state.hover = hit?.type === 'slot' ? hit.index : -1;
    story.style.cursor = hit ? 'pointer' : onMachine(e) && at.problem < 0.4 ? 'grab' : '';
    onHover?.(machine.state.hover);
  }, { passive: true, signal });

  const release = (e) => {
    page.classList.remove('is-turning');
    const tap = e.type === 'pointerup' && user.moved < 7 && story.contains(e.target) && !inert(e) && view().pose.open < 0.4;
    user.down = false;
    if (!tap) return;
    const hit = hitAt(e);
    if (hit?.type === 'slot') onPick(hit.index);
    else if (hit?.type === 'spray') onSpray();
    else if (hit?.type === 'screen') onPick((machine.state.active + 1) % machine.slots.length);
  };
  addEventListener('pointerup', release, { signal });
  addEventListener('pointercancel', release, { signal });

  return {
    user, mouse,
    /** k: smoothing for this frame. free: 1 in the hero, 0 once the story takes over the camera. */
    update(k, free) {
      if (!user.down) {
        user.yaw += user.vy;
        user.vy *= 0.94;
        if (free < 1) { user.yaw -= user.yaw * 0.08; user.pitch -= user.pitch * 0.08; }
      }
      mouse.sx += (mouse.x - mouse.sx) * k * 0.6;
      mouse.sy += (mouse.y - mouse.sy) * k * 0.6;
    },
    reset() { user.vy = 0; gsap.to(user, { yaw: 0, pitch: 0, duration: calm ? 0 : 1.1, ease: 'power3.inOut' }); },
    nudge(d) { gsap.to(user, { yaw: `+=${d}`, duration: calm ? 0 : 0.7, ease: 'power3.out' }); },
  };
}
