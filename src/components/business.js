import { AUDIENCES, OPPORTUNITIES } from '../data/business.js';
import { SCENTS } from '../data/fragrances.js';
import { $, $$, prefersCalm, press } from '../utils/helpers.js';
import { icon } from './icons.js';
import { openEnquiry } from './enquiry.js';

/* A floor plan for each opportunity, and where the machines stand in it. Units are SVG pixels, 640 x 480. */
const grid = (cols, rows, x, y, dx, dy) => Array.from({ length: cols * rows }, (_, i) => [x + (i % cols) * dx, y + Math.floor(i / cols) * dy]);
const chairs = (x, y) => grid(5, 5, x, y, 22, 26).map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4"/>`).join('');
const PLANS = {
  mall: {
    at: [[320, 142], [176, 318], [466, 318]],
    art: `<rect x="60" y="50" width="520" height="380" rx="40"/><ellipse cx="320" cy="240" rx="118" ry="72"/><ellipse cx="320" cy="240" rx="92" ry="52"/><path d="M60 150h70v-100M60 250h70v-100M60 350h70v-100M580 150h-70v-100M580 250h-70v-100M580 350h-70v-100M250 50v44h140v-44"/><path class="gap" d="M280 430h80"/><text x="320" y="246">Atrium</text><text x="320" y="458">Entrance</text>`,
  },
  gym: {
    at: [[452, 150], [186, 342]],
    art: `<rect x="60" y="50" width="520" height="380" rx="14"/><path d="M380 50v210h200M380 430v-90"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${92 + i * 54}" y="82" width="34" height="78" rx="6"/>`).join('')}${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${398 + i * 28}" y="66" width="28" height="30"/>`).join('')}<circle cx="300" cy="300" r="34"/><circle cx="300" cy="300" r="12"/><path class="gap" d="M60 300v80"/><text x="482" y="216">Lockers</text><text x="222" y="214">Gym floor</text><text x="480" y="356">Showers</text>`,
  },
  campus: {
    at: [[250, 172], [428, 146], [214, 350], [392, 356]],
    art: `<path d="M70 60h150v60h-90v90h-60zM470 60h110v150h-60v-90h-50zM70 300h100v130h-100zM490 310h90v120h-150v-40h60z"/><path class="soft" d="M145 210q0 60 170 60t170-60M170 390q145 0 145-120t0-190M430 410q-115 0-115-140"/><circle cx="315" cy="270" r="44"/><text x="145" y="96">Library</text><text x="526" y="96">Labs</text><text x="120" y="372">Hostel</text><text x="512" y="376">Canteen</text>`,
  },
  event: {
    at: [[132, 128], [508, 128], [320, 398]],
    art: `<rect x="60" y="50" width="520" height="380" rx="90"/><path d="M220 50v70q100 44 200 0v-70"/><path class="soft" d="M296 154v190M344 154v190"/><g class="seats">${chairs(180, 196)}${chairs(372, 196)}</g><text x="320" y="96">Stage</text>`,
  },
  collab: {
    at: grid(3, 4, 252, 200, 68, 56),
    art: `<rect x="190" y="150" width="260" height="286" rx="34"/><rect x="276" y="112" width="88" height="38"/><rect x="262" y="44" width="116" height="68" rx="10"/><path class="soft" d="M190 172q130 26 260 0"/>`,
  },
  listing: {
    at: grid(3, 4, 224, 92, 96, 98), hot: 4,
    art: `<rect x="160" y="36" width="320" height="408" rx="18"/><path d="M160 138h320M160 236h320M160 334h320"/><rect class="pick" x="272" y="144" width="96" height="86" rx="14"/><path class="pick" d="M368 187h140"/><text x="566" y="193">Your scent</text>`,
  },
  ads: {
    at: [...Array.from({ length: 5 }, (_, i) => [320 + Math.sin((i - 2) * 0.4) * 190, 330 + Math.cos((i - 2) * 0.4) * 28]), ...Array.from({ length: 7 }, (_, i) => [320 + Math.sin((i - 3) * 0.34) * 260, 384 + Math.cos((i - 3) * 0.34) * 40])],
    art: `<rect x="196" y="40" width="248" height="216" rx="20"/><rect x="214" y="58" width="212" height="180" rx="8"/><path class="pick" d="M300 116v64l56-32z"/><path class="soft" d="M214 238l-150 70M426 238l150 70"/>`,
  },
};

const machine = (s, i) => `<g class="mote" style="--c:${s.color};--i:${i}"><circle class="mote-glow" r="30" fill="url(#mote-${i})"/><rect x="-11" y="-17" width="22" height="34" rx="6"/><path d="M0-7c4 5 6.400 8.200 6.400 11.200a6.400 6.400 0 0 1-12.800 0c0-3 2.400-6.200 6.400-11.200Z"/></g>`;

export function setup() {
  const root = $('#explorer');
  let audience = null, chosen = OPPORTUNITIES[0];
  root.innerHTML = `
    <div class="aud">
      <div class="filters" id="audiences" role="group" aria-label="Who you are">${Object.entries(AUDIENCES).map(([id, [l]]) => `<button data-audience="${id}" aria-pressed="false">${l}</button>`).join('')}</div>
      <p id="audience-line" aria-live="polite">Say who you are, or look through all seven.</p>
    </div>
    <div class="opps" role="group" aria-label="Opportunities">${OPPORTUNITIES.map((o) => `<button data-opp="${o.id}" aria-pressed="false" aria-controls="opp-panel">${o.title}</button>`).join('')}</div>
    <div class="opp-panel" id="opp-panel">
      <svg class="plan" viewBox="0 0 640 480" aria-hidden="true">
        <defs>${SCENTS.map((s, i) => `<radialGradient id="mote-${i}"><stop offset="0" stop-color="${s.color}" stop-opacity=".7"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></radialGradient>`).join('')}</defs>
        ${Object.entries(PLANS).map(([id, p]) => `<g class="plan-art" data-plan="${id}">${p.art}</g>`).join('')}
        <g>${SCENTS.map(machine).join('')}</g>
      </svg>
      <div class="opp-text" aria-live="polite"></div>
    </div>`;
  const list = $$('[data-opp]', root), motes = $$('.mote', root), text = $('.opp-text', root);

  function show(o) {
    chosen = o;
    press(list, list.find((b) => b.dataset.opp === o.id));
    const plan = PLANS[o.id];
    $$('.plan-art', root).forEach((g) => g.classList.toggle('on', g.dataset.plan === o.id));
    motes.forEach((m, i) => {
      const [x, y] = plan.at[i % plan.at.length];
      m.style.transform = `translate(${x}px, ${y}px)`;
      m.classList.toggle('off', i >= plan.at.length);
      m.classList.toggle('faint', plan.hot !== undefined && i !== plan.hot);
    });
    text.innerHTML = `<h3>${o.title}</h3><p>${o.text}</p><p class="opp-when"><span>Planned for</span> ${o.when}</p><button class="btn small light" data-ask>Ask about this${icon('go')}</button>`;
  }
  function pickAudience(id) {
    audience = audience === id ? null : id;
    press($$('[data-audience]', root), $(`[data-audience="${audience}"]`, root));
    $('#audience-line').textContent = audience ? AUDIENCES[audience][1] : 'Say who you are, or look through all seven.';
    list.forEach((b, i) => b.classList.toggle('other', !!audience && !OPPORTUNITIES[i].for.includes(audience)));
    if (audience && !chosen.for.includes(audience)) show(OPPORTUNITIES.find((o) => o.for.includes(audience)));
  }
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-audience]'), b = e.target.closest('[data-opp]');
    if (a) pickAudience(a.dataset.audience);
    else if (b) {
      show(OPPORTUNITIES.find((o) => o.id === b.dataset.opp));
      // stacked layout: the drawing is below the list, so bring it into view
      if (matchMedia('(max-width: 1080px)').matches) $('#opp-panel').scrollIntoView({ behavior: prefersCalm() ? 'instant' : 'smooth', block: 'center' });
    }
    else if (e.target.closest('[data-ask]')) openEnquiry('partner', { audience, interests: [chosen.id] });
  });
  // Footer links open one opportunity directly
  addEventListener('show-opportunity', (e) => show(OPPORTUNITIES.find((o) => o.id === e.detail) ?? chosen));
  show(chosen);
}
