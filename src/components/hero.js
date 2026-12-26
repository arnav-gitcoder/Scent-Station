import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SCENTS } from '../data/fragrances.js';
import { createStage } from '../three/scene.js';
import { $, $$, clamp, debugging, prefersCalm, press, rupees } from '../utils/helpers.js';
import { openProduct } from './product-modal.js';
import { drawCallouts } from './callouts.js';

gsap.registerPlugin(ScrollTrigger);

/** The 3D machine, its controls, and what it does at each point of the scroll story. */
export async function startHero({ lenis, onLost }) {
  const calm = prefersCalm(), root = document.documentElement, tinted = $$('.curtain, .foot, .how-pick i');
  const picks = $('#swatches');
  let touched = false, scene = -1, timers = [];
  picks.innerHTML = SCENTS.map((s, i) => `<button data-i="${i}" style="--c:${s.color}" aria-label="${s.name}" title="${s.name}" aria-pressed="false"></button>`).join('');
  const dots = $$('button', picks);

  const stage = await createStage($('#stage'), SCENTS, {
    calm,
    onPick: (i) => { touched = true; if (scene < 1) { stopTimers(); stage.machine.setMode('select'); } choose(i); },
    onSpray: spray,
    onHover: (i) => dots.forEach((b, j) => b.classList.toggle('over', i === j)),
  });
  const { machine, at } = stage;

  function choose(i) {
    const s = SCENTS[i];
    machine.setScent(i);
    tinted.forEach((el) => el.style.setProperty('--scent', s.color)); // only where it is used, so the rest of the page is left alone
    $('#picked-name').textContent = s.name;
    $('#picked-meta').textContent = `${s.families.join(', ')}. ${rupees(s.spray)} for 2 to 3 sprays.`;
    press(dots, dots[i]);
    $('#how-name').textContent = s.name;
    $('#how-price').textContent = `${rupees(s.spray)} for 2 to 3 sprays`;
  }
  const stopTimers = () => { timers.forEach((t) => t.kill()); timers = []; };
  const later = (s, f) => timers.push(gsap.delayedCall(s, f));
  function spray() {
    stopTimers();
    machine.setMode('spray');
    stage.fire();
    later(3.4, () => machine.setMode('done'));
    later(7.3, () => { if (scene < 0) machine.setMode(touched ? 'select' : 'idle'); });
  }
  picks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { touched = true; stopTimers(); choose(+b.dataset.i); machine.setMode('select'); } });
  $('#spray-btn').addEventListener('click', spray);
  $('#bottle-btn').addEventListener('click', () => openProduct(SCENTS[machine.state.active].id));
  $('#reset-view').addEventListener('click', () => stage.reset());
  $$('[data-turn]').forEach((b) => b.addEventListener('click', () => stage.nudge(+b.dataset.turn)));
  choose(0);

  /* Scroll progress for each handover between scenes */
  const steps = [...$('#steps').children], stepsList = $('#steps'), parts = [...$('#parts').children], tracks = [];
  const track = (trigger, start, end, fn) => tracks.push(ScrollTrigger.create({ trigger, start, end, onUpdate: (s) => fn(s.progress), onRefresh: (s) => fn(s.progress) }));
  track('#home', 'top top', 'bottom bottom', (p) => { at.hero = p; });
  track('#problem', 'top bottom', 'top top', (p) => { at.problem = p; });
  track('#how', 'top bottom', 'top top', (p) => { at.how = p; setScene(); });
  track('#how', 'top top', 'bottom bottom', (p) => {
    const s = p * 4;
    at.step = clamp(s - 0.25, 0, 3);
    at.index = Math.min(3, Math.floor(s));
    stepsList.style.setProperty('--p', clamp((s - 0.1) / 3.4));
    setScene();
  });
  track('#technology', 'top bottom', 'top top', (p) => { at.tech = p; setScene(); });
  track('#technology', 'top top', 'bottom bottom', (p) => { at.open = clamp((p - 0.04) / 0.5); at.part = Math.min(4, Math.floor(clamp((p - 0.2) / 0.78) * 5)); });
  track('#technology', 'bottom bottom', 'bottom top', (p) => { at.exit = p; });

  /* What the machine is doing, step by step */
  function setScene() {
    const next = at.how > 0.6 && at.tech < 0.35 ? at.index ?? 0 : -1;
    if (next === scene) return;
    scene = next;
    stopTimers();
    steps.forEach((li, i) => { li.classList.toggle('on', i === scene); li.classList.toggle('past', i < scene); li.toggleAttribute('aria-current', i === scene); });
    $('#how-pick').classList.toggle('on', scene > 0);
    if (scene === 0) {
      machine.setMode('idle');
      if (!calm) { const tour = () => { choose((machine.state.active + 1) % SCENTS.length); later(0.85, tour); }; later(0.7, tour); }
    } else if (scene === 1) machine.setMode('select');
    else if (scene === 2) machine.setMode('pay');
    else if (scene === 3) {
      const loop = () => { machine.setMode('spray'); stage.fire(); later(3.4, () => machine.setMode('done')); if (!calm) later(6.4, loop); };
      later(0.35, loop);
    } else machine.setMode(touched ? 'select' : 'idle');
  }

  const wires = $('.wires');
  stage.onFrame = () => drawCallouts(stage, { parts, wires });

  // Only draw while the story is on screen and the tab is in front
  let near = true;
  const wake = () => stage.setVisible(near && !document.hidden);
  const watch = new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); }, { rootMargin: '60px' });
  watch.observe($('#stage'));
  document.addEventListener('visibilitychange', wake);

  // Shaders compile in the background. Until they are ready, a still picture stands in.
  const ready = stage.prepare().then(() => {
    ScrollTrigger.refresh();
    stage.draw(0.016);
    root.classList.add('has-3d');
    wake();
  });
  // The displays are drawn with web fonts, so redraw them once those arrive
  Promise.all([document.fonts.load('600 40px Sora'), document.fonts.load('500 28px Manrope')]).then(() => { machine.refresh(); ScrollTrigger.refresh(); }).catch(() => {});

  // If the graphics driver gives up, free everything and show the still image instead
  function dispose() {
    stopTimers();
    watch.disconnect();
    document.removeEventListener('visibilitychange', wake);
    tracks.forEach((t) => t.kill());
    stage.dispose();
    root.classList.remove('has-3d');
  }
  stage.canvas.addEventListener('webglcontextlost', () => { dispose(); onLost(); }, { once: true });

  if (debugging) Object.assign(window, { __stage: stage, __lenis: lenis });
  return { ready, intro: () => { if (scrollY < innerHeight * 0.5) stage.intro(); } };
}
