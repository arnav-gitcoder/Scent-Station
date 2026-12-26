import { FILTERS } from '../data/fragrances.js';
import { OPPORTUNITIES } from '../data/business.js';
import { $, $$ } from '../utils/helpers.js';
import { icon } from './icons.js';
import { loadAll } from './lazy-sections.js';
import { openDialog, setupDialog, toast } from './dialog.js';

// Sharing links. They need no account, and each opens in a new tab with the site's address filled in.
const page = () => `${location.origin}${location.pathname}`, LINE = 'Scent-Station: premium fragrance, anytime, anywhere.';
const SHARE = {
  WhatsApp: ['<path d="M3.500 20.500l1.300-4.300A8.500 8.500 0 1 1 8 19.300z"/><path d="M9 8.500c0 3.500 3 6.500 6.500 6.500l.7-1.700-2.200-1.100-.9.900a5 5 0 0 1-2.200-2.200l.9-.9L10.700 7.800z"/>', () => `https://wa.me/?text=${encodeURIComponent(`${LINE} ${page()}`)}`],
  LinkedIn: ['<rect x="3.500" y="3.500" width="17" height="17" rx="3"/><path d="M8 11v5.500M8 7.500v.01M12 16.500V11M12 13.500c0-3.200 4.500-3.500 4.500 0v3"/>', () => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(page())}`],
  X: ['<path d="M4.500 4.500l15 15M19 4.500L5 19.500"/>', () => `https://x.com/intent/post?text=${encodeURIComponent(LINE)}&url=${encodeURIComponent(page())}`],
};

const LEGAL = {
  privacy: ['Privacy Policy', () => `
    <p>Scent-Station is in development. This site has no accounts, no analytics and no advertising cookies.</p>
    <h3>What stays in your browser</h3>
    <p>Your bag and wishlist are saved in this browser’s local storage, under the name scent-station.v1. They never leave your device. Clearing this site’s data removes them.</p>
    <h3>What is not collected</h3>
    <p>The site does not ask for your name, address, phone number or payment details. The partner and demo forms write a note on your screen. It is sent only if you email it yourself, and then it is used only to reply to you.</p>
    <h3>Other services</h3>
    <p>Fonts, pictures and code all come from this site. The company hosting it may keep standard access logs, which include IP addresses. Get Directions opens Google Maps, and the email and share buttons open the service they name. Each opens in a new tab, under its own privacy policy.</p>
    <h3>Questions</h3>
    <p>Write to <a href="mailto:${inbox()}">${inbox()}</a>. This policy will be updated before Scent-Station takes any order or personal detail.</p>`],
  terms: ['Terms and Conditions', () => `
    <p>Scent-Station is in development, and this site previews what is planned. By using it you agree to these terms.</p>
    <h3>Nothing is for sale yet</h3>
    <p>Products, prices, ratings and stock are samples. Adding something to the bag is not an order, and no contract is formed. Checkout stops before payment.</p>
    <h3>Stations are samples</h3>
    <p>No machine is installed at any place shown. Please do not travel to one.</p>
    <h3>Plans can change</h3>
    <p>Features, partnerships and dates describe what is planned. They are not promises, and nothing here is an offer of investment.</p>
    <h3>Ownership</h3>
    <p>The site’s text, 3D machine and product pictures were made for Scent-Station. The fonts and software libraries belong to their authors and are used under their own licences.</p>`],
};
const inbox = () => $('#contact-email').textContent.trim();
const legal = document.getElementById('legal');

export function openLegal(id) {
  const [title, text] = LEGAL[id];
  legal.innerHTML = `<div class="legal-in" data-lenis-prevent><h2 id="legal-title" tabindex="-1">${title}</h2><p class="note">Last updated 25 December 2026. </p>${text()}<button class="icon-btn close" data-close aria-label="Close">${icon('close')}</button></div>`;
  openDialog(legal);
  $('#legal-title').focus({ preventScroll: true });
}

export function setupFooter() {
  setupDialog(legal);
  $('#foot-shop').innerHTML = FILTERS.map(([id, l]) => `<li><a href="#store" data-shop-filter="${id}">${l}</a></li>`).join('');
  $('#foot-partners').innerHTML = OPPORTUNITIES.map((o) => `<li><a href="#explorer" data-opportunity="${o.id}">${o.title}</a></li>`).join('');
  $('#socials').innerHTML = Object.entries(SHARE).map(([name, [art, href]]) => `<li><a class="icon-btn" href="${href()}" target="_blank" rel="noopener" aria-label="Share on ${name}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round">${art}</svg></a></li>`).join('') + `<li><button class="icon-btn" data-copy-link aria-label="Copy the link">${icon('copy')}</button></li>`;
  $('.foot').addEventListener('click', (e) => {
    const on = (s) => e.target.closest(s);
    if (on('[data-copy-link]')) navigator.clipboard.writeText(page()).then(() => toast('Link copied'), () => toast(page()));
    else if (on('[data-legal]')) openLegal(on('[data-legal]').dataset.legal);
    else if (on('[data-shop-filter]')) dispatchEvent(new CustomEvent('shop-filter', { detail: on('[data-shop-filter]').dataset.shopFilter }));
    else if (on('[data-opportunity]')) {
      const { opportunity } = on('[data-opportunity]').dataset;
      loadAll().then(() => dispatchEvent(new CustomEvent('show-opportunity', { detail: opportunity })));
    }
  });
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
}
