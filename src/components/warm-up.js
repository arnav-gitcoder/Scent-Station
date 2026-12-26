import { SCENTS, image } from '../data/fragrances.js';
import { icon } from './icons.js';
import { $ } from '../utils/helpers.js';

/*
 * The first time a browser draws a new kind of gradient, clip or shadow, it stops for a moment to build a small program for the graphics chip.
 * Met while scrolling, those stops are felt as stutter. So samples of what is further down the page are drawn once behind the opening screen,
 * all but invisible, and leave together with it. They use the page's own classes: a new kind of block can be added here with a line of its markup.
 */
const photo = (cls = '') => `<img class="${cls}" src="${image(SCENTS[0])}" alt="" width="800" height="1000">`;
const button = (cls) => `<a class="btn ${cls}">Find a Station</a>`;
const SAMPLES = () => [
  `<dl class="stats"><div><dt>scents to choose from</dt><dd><b>0123456789</b></dd></div><div><dt>to fresh</dt><dd><i>₹</i><b>20</b><i>sec</i></dd></div></dl>`,
  `<ul class="pains"><li><b>Fragrance fades.</b> <span>The spray you put on at eight has gone by lunch.</span></li></ul>`,
  `<ol class="steps">${['on', 'past', ''].map((c) => `<li class="${c}">${icon('spray')}<div><h3>Spray</h3><p>Lift the hose.</p></div></li>`).join('')}</ol>`,
  `<div class="bento live"><article class="feature wide"><div class="visual"><svg class="net" viewBox="0 0 500 200"><path d="M250 100Q155 46 60 46"/><path d="M250 100Q189 152 128 152"/><rect x="54" y="36" width="12" height="20" rx="3"/><circle cx="250" cy="100" r="17"/><circle class="in" cx="250" cy="100" r="6"/></svg></div><div class="feature-text">${icon('iot')}<h3>One network</h3><p>Every machine.</p></div></article>
    <article class="feature mid"><div class="visual"><svg class="arcs" viewBox="0 0 300 160"><path class="hose" d="M294 150C250 178 206 150 214 104c2-14 8-22 14-34"/><path class="grip" d="M229 68l10-22"/><path d="M180 21A30 30 0 0 0 180 51"/><rect x="212" y="22" width="36" height="24" rx="8"/></svg></div></article>
    <article class="feature small"><div class="visual"><div class="levels"><i style="--c:#5B63D8;--v:.8"></i><i style="--c:#C6A15B;--v:.4"></i></div></div></article>
    <article class="feature small"><div class="visual"><ul class="checks"><li>${icon('check')}Pump</li></ul></div></article>
    <article class="feature full"><div class="visual"><div class="spectrum">${SCENTS.slice(0, 3).map((s) => `<i style="--c:${s.color}"><span>${s.name}</span></i>`).join('')}</div></div></article></div>`,
  `<div class="film-frame">${photo()}<div class="film-cover"><h2>Refresh.</h2><button class="film-play">${icon('play')}<span>Watch</span><small>32 seconds</small></button></div></div>`,
  `<ul class="grid"><li class="card big loaded"><button class="card-open">${photo()}</button><button class="icon-btn wish">${icon('heart')}</button><div class="card-info"><h3>Midnight Oud</h3><p class="card-rate">${icon('star')}4.8</p>${button('small line add')}</div></li><li class="card"><button class="card-open"></button></li><li class="card loaded"><button class="card-open">${photo()}</button></li><li class="try"><p>Not sure yet?</p><p>Try two sprays.</p>${button('small dark')}</li></ul>`,
  `<div class="filters"><button aria-pressed="true">All</button><button aria-pressed="false">Woody</button></div>`,
  `<label class="search">${icon('search')}<input placeholder="Search a city or area" tabindex="-1"></label>`,
  `<ul class="spots"><li class="on">${photo()}<button><span>Malls</span></button><div><p>Between the shops.</p>${button('light')}</div></li><li>${photo()}<button><span>Gyms</span></button></li></ul>`,
  `<div class="sky"><svg viewBox="0 0 560 700"><defs><radialGradient id="lamp"><stop offset="0" stop-color="#E9D3A2" stop-opacity=".85"/><stop offset=".25" stop-color="#C6A15B" stop-opacity=".32"/><stop offset="1" stop-color="#C6A15B" stop-opacity="0"/></radialGradient></defs><g class="dots"><circle cx="14" cy="14" r=".9"/><circle cx="42" cy="14" r=".9"/></g><g class="rings" transform="translate(200 200)"><circle r="26"/><circle r="84"/></g><g class="city on" transform="translate(200 200)"><circle class="lamp" r="40" fill="url(#lamp)"/><circle class="core" r="4"/><text x="14" y="5">Patiala</text></g><g class="city dim" transform="translate(300 300)"><circle class="lamp" r="30" fill="url(#lamp)"/><circle class="core" r="4"/><text x="14" y="5">Pune</text></g></svg><div class="sky-card"><p class="status open">Open<span>now</span></p>${button('gold')}</div></div>`,
  `<ul class="places"><li><button aria-pressed="true"><span class="place-name">Mall</span><span class="status low">Low</span></button></li><li><button aria-pressed="false"><span class="place-name">Gym</span><span class="status service">Service</span></button></li></ul>`,
  `<div class="plate"><div class="plate-pics">${photo()}${photo('dusk')}</div><div class="plate-text"><h2>Wear the Scent.</h2><p>Premium fragrance.</p>${button('light big')}</div></div>`,
  `<div class="explorer"><div class="opps"><button aria-pressed="true">Malls</button><button aria-pressed="false">Gyms</button></div><div class="opp-panel"><svg class="plan" viewBox="0 0 640 480"><defs><radialGradient id="mote"><stop offset="0" stop-color="#5B63D8" stop-opacity=".7"/><stop offset="1" stop-color="#5B63D8" stop-opacity="0"/></radialGradient></defs><g class="plan-art on"><rect x="60" y="50" width="520" height="380" rx="40"/><ellipse cx="320" cy="240" rx="118" ry="72"/><path d="M60 150h70v-100"/><path class="soft" d="M145 210q0 60 170 60"/><path class="gap" d="M280 430h80"/><text x="320" y="246">Atrium</text></g><g class="mote" style="--c:#5B63D8" transform="translate(300 200)"><circle class="mote-glow" r="30" fill="url(#mote)"/><rect x="-11" y="-17" width="22" height="34" rx="6"/><path d="M0-7c4 5 6.400 8.200 6.400 11.200a6.400 6.400 0 0 1-12.800 0c0-3 2.400-6.200 6.400-11.200Z"/></g></svg></div></div>`,
  `<div class="about">${photo('about-line')}</div>`,
  `<div class="foot">${button('gold big')}<p class="wordmark">Scent-Station</p></div>`,
];

export function warmUp() {
  const box = document.createElement('div'), root = box.attachShadow({ mode: 'closed' }); // apart from the page, so that nothing finds or animates the samples
  box.className = 'warm';
  box.setAttribute('aria-hidden', 'true');
  box.inert = true;
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => n.cloneNode(true));
  const styled = styles.filter((n) => n.matches('link')).map((n) => new Promise((done) => { n.onload = n.onerror = done; }));
  root.append(...styles);
  $('#loader').append(box);
  Promise.all([...styled, document.fonts.load('300 90px Sora', '₹'), document.fonts.load('600 90px Sora')]).then(() => {
    root.append(...SAMPLES().map((html) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:100vw'; d.innerHTML = html; return d; }));
  }).catch(() => {});
}
